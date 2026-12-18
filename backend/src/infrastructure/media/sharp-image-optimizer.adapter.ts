import path from 'node:path';
import { Injectable } from '@nestjs/common';
import sharp from 'sharp';
import { ValidationDomainException } from '../../domain/exceptions/domain.exception';
import {
  ImageOptimizationPreset,
  ImageOptimizerPort,
} from '../../domain/ports/image-optimizer.port';
import { UploadFileInput } from '../../domain/ports/media-storage.port';

const PRESET_CONFIG: Record<
  ImageOptimizationPreset,
  {
    maxWidth: number;
    maxHeight: number;
    quality: number;
    smartSubsample: boolean;
    format: 'webp' | 'png';
  }
> = {
  AVATAR: {
    maxWidth: 512,
    maxHeight: 512,
    quality: 80,
    smartSubsample: true,
    format: 'webp',
  },
  VEHICLE: {
    maxWidth: 1280,
    maxHeight: 1280,
    quality: 80,
    smartSubsample: true,
    format: 'webp',
  },
  // CI y placa requieren mayor nitidez de caracteres para el futuro worker OCR
  DOCUMENT_OCR: {
    maxWidth: 1600,
    maxHeight: 1600,
    quality: 88,
    smartSubsample: false,
    format: 'webp',
  },
  // PNG optimizado con transparencia para compatibilidad directa en Web y pdfmake
  SYSTEM_LOGO: {
    maxWidth: 512,
    maxHeight: 512,
    quality: 90,
    smartSubsample: false,
    format: 'png',
  },
};

@Injectable()
export class SharpImageOptimizerAdapter extends ImageOptimizerPort {
  async optimize(
    file: UploadFileInput,
    preset: ImageOptimizationPreset,
  ): Promise<UploadFileInput> {
    const cfg = PRESET_CONFIG[preset];

    try {
      const sharpOptions =
        file.mimeType === 'image/svg+xml' ? { density: 300 } : undefined;
      const pipeline = sharp(file.buffer, sharpOptions)
        .rotate()
        .resize({
          width: cfg.maxWidth,
          height: cfg.maxHeight,
          fit: 'inside',
          withoutEnlargement: true,
        });

      const parsed = path.parse(file.originalName || 'image');

      if (cfg.format === 'png') {
        const optimizedBuffer = await pipeline
          .png({
            compressionLevel: 9,
            adaptiveFiltering: true,
          })
          .toBuffer();

        return {
          buffer: optimizedBuffer,
          mimeType: 'image/png',
          originalName: `${parsed.name || 'logo'}.png`,
        };
      }

      const optimizedBuffer = await pipeline
        .webp({
          quality: cfg.quality,
          effort: 4,
          smartSubsample: cfg.smartSubsample,
        })
        .toBuffer();

      return {
        buffer: optimizedBuffer,
        mimeType: 'image/webp',
        originalName: `${parsed.name || 'image'}.webp`,
      };
    } catch {
      throw new ValidationDomainException(
        'El archivo enviado no es una imagen válida o se encuentra dañado.',
      );
    }
  }
}
