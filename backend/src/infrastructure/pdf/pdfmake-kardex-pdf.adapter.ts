import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { Worker } from 'node:worker_threads';
import {
  DriverKardexPdfPayload,
  KardexPdfGeneratorPort,
  VehicleKardexPdfPayload,
} from '../../domain/ports/kardex-pdf-generator.port';
import {
  KardexPdfWorkerInput,
  KardexPdfWorkerResult,
} from './kardex-pdf.worker';

const DEFAULT_MAX_CONCURRENCY = 2;
const MAX_ALLOWED_CONCURRENCY = 8;
const WORKER_TIMEOUT_MS = 60_000;

@Injectable()
export class PdfmakeKardexPdfAdapter extends KardexPdfGeneratorPort {
  private readonly logger = new Logger(PdfmakeKardexPdfAdapter.name);
  private readonly maxConcurrency: number;
  private activeWorkers = 0;
  private readonly waitQueue: Array<() => void> = [];

  constructor() {
    super();
    const raw = Number(process.env.KARDEX_PDF_MAX_CONCURRENCY);
    this.maxConcurrency =
      Number.isInteger(raw) && raw >= 1
        ? Math.min(raw, MAX_ALLOWED_CONCURRENCY)
        : DEFAULT_MAX_CONCURRENCY;
  }

  generateVehicleKardexPdf(payload: VehicleKardexPdfPayload): Promise<Buffer> {
    return this.runInWorker({ kind: 'vehicle', payload });
  }

  generateDriverKardexPdf(payload: DriverKardexPdfPayload): Promise<Buffer> {
    return this.runInWorker({ kind: 'driver', payload });
  }

  private acquireSlot(): Promise<void> {
    if (this.activeWorkers < this.maxConcurrency) {
      this.activeWorkers += 1;
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      this.waitQueue.push(() => {
        this.activeWorkers += 1;
        resolve();
      });
    });
  }

  private releaseSlot(): void {
    this.activeWorkers = Math.max(0, this.activeWorkers - 1);
    const next = this.waitQueue.shift();
    if (next) {
      next();
    }
  }

  private resolveWorkerEntry(): { scriptPath: string; execArgv: string[] } {
    const jsPath = path.join(__dirname, 'kardex-pdf.worker.js');
    if (fs.existsSync(jsPath)) {
      return { scriptPath: jsPath, execArgv: [] };
    }
    const tsPath = path.join(__dirname, 'kardex-pdf.worker.ts');
    return {
      scriptPath: tsPath,
      execArgv: process.execArgv.filter(
        (arg) => arg !== '--watch' && !arg.startsWith('--watch-'),
      ),
    };
  }

  private async runInWorker(input: KardexPdfWorkerInput): Promise<Buffer> {
    await this.acquireSlot();
    try {
      return await new Promise<Buffer>((resolve, reject) => {
        const { scriptPath, execArgv } = this.resolveWorkerEntry();
        const worker = new Worker(scriptPath, {
          workerData: input,
          execArgv,
        });

        let settled = false;
        const finish = (fn: () => void) => {
          if (settled) {
            return;
          }
          settled = true;
          clearTimeout(timeoutHandle);
          fn();
        };

        const timeoutHandle = setTimeout(() => {
          finish(() => {
            this.logger.error(
              `Worker PDF excedió el tiempo máximo de ${WORKER_TIMEOUT_MS}ms; terminando hilo.`,
            );
            void worker.terminate();
            reject(
              new Error(
                'La generación del reporte PDF excedió el tiempo máximo permitido.',
              ),
            );
          });
        }, WORKER_TIMEOUT_MS);

        const onMessage = (raw: unknown) => {
          if (
            !raw ||
            typeof raw !== 'object' ||
            (raw as { type?: unknown }).type !== 'kardex-pdf-result'
          ) {
            // Ignora mensajes internos de Node.js (ej. watch:require / watch:import en --watch)
            return;
          }
          const result = raw as KardexPdfWorkerResult;
          worker.off('message', onMessage);
          finish(() => {
            if (result.ok) {
              resolve(Buffer.from(result.bytes));
            } else {
              const error = new Error(
                result.error || 'Error generando el reporte PDF.',
              );
              if (result.stack) {
                this.logger.error(
                  `Fallo en worker PDF: ${error.message}`,
                  result.stack,
                );
              }
              reject(error);
            }
          });
        };

        worker.on('message', onMessage);

        worker.once('error', (err) => {
          finish(() => {
            this.logger.error('Error en worker de generación PDF', err);
            reject(err);
          });
        });

        worker.once('exit', (code) => {
          finish(() => {
            if (code !== 0) {
              reject(
                new Error(
                  `El worker de generación PDF finalizó inesperadamente (código ${code}).`,
                ),
              );
            } else {
              reject(
                new Error(
                  'El worker de generación PDF terminó sin devolver un documento.',
                ),
              );
            }
          });
        });
      });
    } finally {
      this.releaseSlot();
    }
  }
}
