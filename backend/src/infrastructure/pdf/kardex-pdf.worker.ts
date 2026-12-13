import { parentPort, workerData } from 'node:worker_threads';
import {
  DriverKardexPdfPayload,
  VehicleKardexPdfPayload,
} from '../../domain/ports/kardex-pdf-generator.port';
import {
  buildDriverKardexPdfBuffer,
  buildVehicleKardexPdfBuffer,
} from './kardex-pdf-builder';

export type KardexPdfWorkerInput =
  | { kind: 'vehicle'; payload: VehicleKardexPdfPayload }
  | { kind: 'driver'; payload: DriverKardexPdfPayload };

export type KardexPdfWorkerResult =
  | { type: 'kardex-pdf-result'; ok: true; bytes: Uint8Array }
  | { type: 'kardex-pdf-result'; ok: false; error: string; stack?: string };

async function run(): Promise<void> {
  const port = parentPort;
  if (!port) {
    return;
  }

  try {
    const input = workerData as KardexPdfWorkerInput;
    const buffer =
      input.kind === 'vehicle'
        ? await buildVehicleKardexPdfBuffer(input.payload)
        : await buildDriverKardexPdfBuffer(input.payload);

    const bytes = new Uint8Array(buffer.byteLength);
    bytes.set(buffer);
    const result: KardexPdfWorkerResult = {
      type: 'kardex-pdf-result',
      ok: true,
      bytes,
    };
    port.postMessage(result, [bytes.buffer]);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message || err.name || 'Error inesperado generando el reporte PDF.'
        : typeof err === 'string' && err.trim()
          ? err
          : 'Error inesperado generando el reporte PDF.';
    const stack = err instanceof Error ? err.stack : undefined;
    const result: KardexPdfWorkerResult = {
      type: 'kardex-pdf-result',
      ok: false,
      error: message,
      stack,
    };
    port.postMessage(result);
  }
}

void run();
