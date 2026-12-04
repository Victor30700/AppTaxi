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
  { maxWidth: number; maxHeight: number; quality: number; smartSubsample: boolean }
> = {
  AVATAR: {
    maxWidth: 512,
    maxHeight: 512,
    quality: 80,
    smartSubsample: true,
  },
  VEHICLE: {
    maxWidth: 1280,
    maxHeight: 1280,
    quality: 80,
    smartSubsample: true,
  },
  // CI y placa requieren mayor nitidez de caracteres para el futuro worker OCR
  DOCUMENT_OCR: {
    maxWidth: 1600,
    maxHeight: 1600,
    quality: 88,
    smartSubsample: false,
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
      const optimizedBuffer = await sharp(file.buffer)
        .rotate()
        .resize({
          width: cfg.maxWidth,
          height: cfg.maxHeight,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({
          quality: cfg.quality,
          effort: 4,
          smartSubsample: cfg.smartSubsample,
        })
        .toBuffer();

      const parsed = path.parse(file.originalName || 'image');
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
