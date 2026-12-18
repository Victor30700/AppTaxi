import { UploadFileInput } from './media-storage.port';

export type ImageOptimizationPreset =
  | 'AVATAR'
  | 'VEHICLE'
  | 'DOCUMENT_OCR'
  | 'SYSTEM_LOGO';

/**
 * Puerto para compresión y redimensionamiento de imágenes antes de subirlas a Storage.
 */
export abstract class ImageOptimizerPort {
  abstract optimize(
    file: UploadFileInput,
    preset: ImageOptimizationPreset,
  ): Promise<UploadFileInput>;
}
