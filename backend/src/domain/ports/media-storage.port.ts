import { VehiclePhotoTag } from '../enums/fleet.enum';

export interface UploadFileInput {
  buffer: Uint8Array;
  mimeType: string;
  originalName: string;
}

export abstract class MediaStoragePort {
  abstract uploadAvatar(userId: string, file: UploadFileInput): Promise<string>;

  abstract uploadDriverDocument(
    branchId: string,
    driverUserId: string,
    side: 'ci-front' | 'ci-back',
    file: UploadFileInput,
  ): Promise<string>;

  abstract uploadVehiclePhoto(
    branchId: string,
    vehicleId: string,
    tag: VehiclePhotoTag,
    file: UploadFileInput,
  ): Promise<string>;

  abstract getSignedDriverDocumentUrl(
    storagePath: string | null,
    expiresInSeconds?: number,
  ): Promise<string | null>;

  abstract deleteAvatarByUrl(publicUrl: string | null): Promise<void>;

  abstract deleteDriverDocument(storagePath: string | null): Promise<void>;

  abstract deleteVehiclePhotoByUrl(publicUrl: string | null): Promise<void>;

  abstract uploadSystemLogo(
    file: UploadFileInput,
  ): Promise<{ storagePath: string; publicUrl: string }>;

  abstract deleteSystemLogo(storagePath: string | null): Promise<void>;

  abstract downloadSystemLogo(
    storagePath: string | null,
  ): Promise<Buffer | null>;
}
