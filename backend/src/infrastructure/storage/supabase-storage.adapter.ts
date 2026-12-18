import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { VehiclePhotoTag } from '../../domain/enums/fleet.enum';
import {
  MediaStoragePort,
  UploadFileInput,
} from '../../domain/ports/media-storage.port';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class SupabaseStorageAdapter extends MediaStoragePort {
  private readonly logger = new Logger(SupabaseStorageAdapter.name);
  private readonly avatarsBucket: string;
  private readonly documentsBucket: string;
  private readonly vehiclesBucket: string;
  private readonly brandingBucket: string;

  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {
    super();
    this.avatarsBucket = (
      process.env.SUPABASE_AVATARS_BUCKET ?? 'avatars'
    ).trim();
    this.documentsBucket = (
      process.env.SUPABASE_DOCUMENTS_BUCKET ?? 'driver-documents'
    ).trim();
    this.vehiclesBucket = (
      process.env.SUPABASE_VEHICLES_BUCKET ?? 'vehicles'
    ).trim();
    this.brandingBucket = (
      process.env.SUPABASE_BRANDING_BUCKET ?? this.avatarsBucket
    ).trim();
  }

  private resolveExtension(file: UploadFileInput): string {
    if (file.mimeType === 'image/webp') return '.webp';
    if (file.mimeType === 'image/png') return '.png';
    if (file.mimeType === 'image/jpeg') return '.jpg';
    const ext = path.extname(file.originalName).toLowerCase();
    if (ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.webp') {
      return ext;
    }
    return '.jpg';
  }

  private uniqueSuffix(): string {
    return `${Date.now()}-${randomUUID().slice(0, 8)}`;
  }

  extractObjectPathFromPublicUrl(
    publicUrl: string | null,
    bucket: string,
  ): string | null {
    if (!publicUrl) return null;
    const trimmed = publicUrl.trim();
    if (!trimmed) return null;

    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      return trimmed.replace(/^\/+/, '') || null;
    }

    try {
      const parsed = new URL(trimmed);
      const marker = `/storage/v1/object/public/${bucket}/`;
      const idx = parsed.pathname.indexOf(marker);
      if (idx === -1) {
        return null;
      }
      const rawPath = parsed.pathname.slice(idx + marker.length);
      const decoded = decodeURIComponent(rawPath).replace(/^\/+/, '');
      return decoded || null;
    } catch {
      return null;
    }
  }

  private async removeObjectSafely(
    bucket: string,
    objectPath: string | null,
  ): Promise<void> {
    if (!objectPath) return;

    try {
      const admin = this.db.getSupabaseAdmin();
      const { error } = await admin.storage.from(bucket).remove([objectPath]);
      if (error) {
        this.logger.warn(
          `No se pudo eliminar archivo anterior "${objectPath}" en bucket "${bucket}": ${error.message}`,
        );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `Error inesperado eliminando archivo anterior "${objectPath}" en bucket "${bucket}": ${message}`,
      );
    }
  }

  async uploadAvatar(userId: string, file: UploadFileInput): Promise<string> {
    const admin = this.db.getSupabaseAdmin();
    const ext = this.resolveExtension(file);
    const objectPath = `users/${userId}/avatar-${this.uniqueSuffix()}${ext}`;

    const { error } = await admin.storage
      .from(this.avatarsBucket)
      .upload(objectPath, file.buffer, {
        contentType: file.mimeType,
        upsert: true,
      });

    if (error) {
      throw new Error(`Error subiendo foto de perfil: ${error.message}`);
    }

    const { data } = admin.storage
      .from(this.avatarsBucket)
      .getPublicUrl(objectPath);
    return data.publicUrl;
  }

  async uploadDriverDocument(
    branchId: string,
    driverUserId: string,
    side: 'ci-front' | 'ci-back',
    file: UploadFileInput,
  ): Promise<string> {
    const admin = this.db.getSupabaseAdmin();
    const ext = this.resolveExtension(file);
    const objectPath = `branches/${branchId}/drivers/${driverUserId}/${side}-${this.uniqueSuffix()}${ext}`;

    const { error } = await admin.storage
      .from(this.documentsBucket)
      .upload(objectPath, file.buffer, {
        contentType: file.mimeType,
        upsert: true,
      });

    if (error) {
      throw new Error(`Error subiendo documento CI: ${error.message}`);
    }

    return objectPath;
  }

  async uploadVehiclePhoto(
    branchId: string,
    vehicleId: string,
    tag: VehiclePhotoTag,
    file: UploadFileInput,
  ): Promise<string> {
    const admin = this.db.getSupabaseAdmin();
    const ext = this.resolveExtension(file);
    const objectPath = `branches/${branchId}/vehicles/${vehicleId}/${tag.toLowerCase()}-${this.uniqueSuffix()}${ext}`;

    const { error } = await admin.storage
      .from(this.vehiclesBucket)
      .upload(objectPath, file.buffer, {
        contentType: file.mimeType,
        upsert: true,
      });

    if (error) {
      throw new Error(`Error subiendo foto de vehículo: ${error.message}`);
    }

    const { data } = admin.storage
      .from(this.vehiclesBucket)
      .getPublicUrl(objectPath);
    return data.publicUrl;
  }

  async getSignedDriverDocumentUrl(
    storagePath: string | null,
    expiresInSeconds = 300,
  ): Promise<string | null> {
    if (!storagePath) return null;

    const admin = this.db.getSupabaseAdmin();
    const { data, error } = await admin.storage
      .from(this.documentsBucket)
      .createSignedUrl(storagePath, expiresInSeconds);

    if (error || !data?.signedUrl) {
      return null;
    }

    return data.signedUrl;
  }

  async deleteAvatarByUrl(publicUrl: string | null): Promise<void> {
    const objectPath = this.extractObjectPathFromPublicUrl(
      publicUrl,
      this.avatarsBucket,
    );
    await this.removeObjectSafely(this.avatarsBucket, objectPath);
  }

  async deleteDriverDocument(storagePath: string | null): Promise<void> {
    const cleaned = storagePath?.trim().replace(/^\/+/, '') || null;
    await this.removeObjectSafely(this.documentsBucket, cleaned);
  }

  async deleteVehiclePhotoByUrl(publicUrl: string | null): Promise<void> {
    const objectPath = this.extractObjectPathFromPublicUrl(
      publicUrl,
      this.vehiclesBucket,
    );
    await this.removeObjectSafely(this.vehiclesBucket, objectPath);
  }

  async uploadSystemLogo(
    file: UploadFileInput,
  ): Promise<{ storagePath: string; publicUrl: string }> {
    const admin = this.db.getSupabaseAdmin();
    const ext = this.resolveExtension(file);
    const storagePath = `system/logo-${this.uniqueSuffix()}${ext}`;

    const { error } = await admin.storage
      .from(this.brandingBucket)
      .upload(storagePath, file.buffer, {
        contentType: file.mimeType,
        upsert: true,
      });

    if (error) {
      throw new Error(`Error subiendo logotipo del sistema: ${error.message}`);
    }

    const { data } = admin.storage
      .from(this.brandingBucket)
      .getPublicUrl(storagePath);

    return {
      storagePath,
      publicUrl: data.publicUrl,
    };
  }

  async deleteSystemLogo(storagePath: string | null): Promise<void> {
    const cleaned = storagePath?.trim().replace(/^\/+/, '') || null;
    await this.removeObjectSafely(this.brandingBucket, cleaned);
  }

  async downloadSystemLogo(
    storagePath: string | null,
  ): Promise<Buffer | null> {
    const cleaned = storagePath?.trim().replace(/^\/+/, '') || null;
    if (!cleaned) return null;

    try {
      const admin = this.db.getSupabaseAdmin();
      const { data, error } = await admin.storage
        .from(this.brandingBucket)
        .download(cleaned);

      if (error || !data) {
        this.logger.warn(
          `No se pudo descargar logotipo del sistema "${cleaned}": ${error?.message ?? 'sin datos'}`,
        );
        return null;
      }

      const arrayBuffer = await data.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `Error inesperado descargando logotipo del sistema "${cleaned}": ${message}`,
      );
      return null;
    }
  }
}
