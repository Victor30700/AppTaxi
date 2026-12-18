import {
  SystemBrandingView,
  SystemMapConfigView,
} from '../../../domain/entities/system-settings.entity';
import { User } from '../../../domain/entities/user.entity';
import { UserRole } from '../../../domain/enums/user-role.enum';
import {
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { ImageOptimizerPort } from '../../../domain/ports/image-optimizer.port';
import {
  MediaStoragePort,
  UploadFileInput,
} from '../../../domain/ports/media-storage.port';
import { SystemSettingsRepositoryPort } from '../../../domain/ports/system-settings-repository.port';
import { PhoneNumber } from '../../../domain/value-objects/phone-number.vo';

const ALLOWED_LOGO_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
]);
const MAX_LOGO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface PublicSystemSettingsResponse {
  branding: SystemBrandingView;
  updatedAt: string;
}

export interface SystemMapConfigResponse extends SystemMapConfigView {
  updatedAt: string;
}

export interface UpdateSystemBrandingCommand {
  appName?: string;
  supportPhoneCountryCode?: string;
  supportPhone?: string | null;
  supportEmail?: string | null;
}

export interface UploadSystemLogoResponse {
  logoUrl: string;
  branding: SystemBrandingView;
  updatedAt: string;
}

export class GetPublicSystemSettingsUseCase {
  constructor(
    private readonly settingsRepo: SystemSettingsRepositoryPort,
  ) {}

  async execute(): Promise<PublicSystemSettingsResponse> {
    const settings = await this.settingsRepo.getSettings();
    return {
      branding: settings.toBrandingView(),
      updatedAt: settings.updatedAt.toISOString(),
    };
  }
}

export class GetSystemMapConfigUseCase {
  constructor(
    private readonly settingsRepo: SystemSettingsRepositoryPort,
  ) {}

  async execute(options?: {
    forceRefresh?: boolean;
  }): Promise<SystemMapConfigResponse> {
    const settings = await this.settingsRepo.getSettings({
      forceRefresh: options?.forceRefresh,
    });
    const mapConfig = settings.toMapConfigView();

    return {
      pmtilesUrl:
        mapConfig.pmtilesUrl ??
        (process.env.MAP_PMTILES_URL?.trim() || null),
      glyphsUrl: mapConfig.glyphsUrl,
      spritesUrl: mapConfig.spritesUrl,
      maxZoom: mapConfig.maxZoom,
      updatedAt: settings.updatedAt.toISOString(),
    };
  }
}

export class UpdateSystemBrandingUseCase {
  constructor(
    private readonly settingsRepo: SystemSettingsRepositoryPort,
  ) {}

  async execute(
    actor: User,
    input: UpdateSystemBrandingCommand,
  ): Promise<PublicSystemSettingsResponse> {
    if (actor.role !== UserRole.ADMIN) {
      throw new ForbiddenBranchScopeException(
        'Solo un administrador global (ADMIN) puede modificar la configuración del sistema.',
      );
    }

    if (
      input.supportPhoneCountryCode !== undefined &&
      input.supportPhone === undefined
    ) {
      throw new ValidationDomainException(
        'Debes enviar supportPhone junto con supportPhoneCountryCode.',
      );
    }

    const hasAnyField =
      input.appName !== undefined ||
      input.supportPhone !== undefined ||
      input.supportEmail !== undefined;

    if (!hasAnyField) {
      throw new ValidationDomainException(
        'Debes enviar al menos un campo de branding para actualizar (appName, supportPhone o supportEmail).',
      );
    }

    let normalizedAppName: string | undefined;
    if (input.appName !== undefined) {
      const trimmed = input.appName.trim();
      if (trimmed.length < 2 || trimmed.length > 120) {
        throw new ValidationDomainException(
          'El nombre del sistema (appName) debe tener entre 2 y 120 caracteres.',
        );
      }
      normalizedAppName = trimmed;
    }

    let normalizedPhone: string | null | undefined;
    let normalizedPhoneCountryCode: string | null | undefined;
    if (input.supportPhone !== undefined) {
      const trimmed = input.supportPhone?.trim() ?? '';
      if (trimmed.length === 0) {
        normalizedPhone = null;
        normalizedPhoneCountryCode = null;
      } else {
        const parsedPhone = PhoneNumber.parse(
          trimmed,
          input.supportPhoneCountryCode,
        );
        normalizedPhone = parsedPhone.e164;
        normalizedPhoneCountryCode = parsedPhone.countryCode;
      }
    }

    let normalizedEmail: string | null | undefined;
    if (input.supportEmail !== undefined) {
      const trimmed = input.supportEmail?.trim().toLowerCase() ?? '';
      normalizedEmail = trimmed.length > 0 ? trimmed : null;
    }

    const updated = await this.settingsRepo.updateBranding({
      appName: normalizedAppName,
      supportPhone: normalizedPhone,
      supportPhoneCountryCode: normalizedPhoneCountryCode,
      supportEmail: normalizedEmail,
      updatedByUserId: actor.id,
    });

    return {
      branding: updated.toBrandingView(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }
}

export class UploadSystemLogoUseCase {
  constructor(
    private readonly settingsRepo: SystemSettingsRepositoryPort,
    private readonly storage: MediaStoragePort,
    private readonly imageOptimizer: ImageOptimizerPort,
  ) {}

  async execute(
    actor: User,
    file: UploadFileInput,
  ): Promise<UploadSystemLogoResponse> {
    if (actor.role !== UserRole.ADMIN) {
      throw new ForbiddenBranchScopeException(
        'Solo un administrador global (ADMIN) puede actualizar el logotipo del sistema.',
      );
    }

    if (!file.buffer || file.buffer.byteLength === 0) {
      throw new ValidationDomainException('El archivo enviado está vacío.');
    }
    if (file.buffer.byteLength > MAX_LOGO_SIZE_BYTES) {
      throw new ValidationDomainException(
        'El logotipo excede el tamaño máximo permitido de 5 MB.',
      );
    }
    if (!ALLOWED_LOGO_MIME_TYPES.has(file.mimeType)) {
      throw new ValidationDomainException(
        'Formato de imagen no permitido para el logotipo. Solo se aceptan JPG, PNG, WEBP o SVG.',
      );
    }

    const current = await this.settingsRepo.getSettings();
    const previousStoragePath = current.logoStoragePath;

    const optimized = await this.imageOptimizer.optimize(file, 'SYSTEM_LOGO');
    const uploaded = await this.storage.uploadSystemLogo(optimized);

    const updated = await this.settingsRepo.updateLogo({
      logoStoragePath: uploaded.storagePath,
      logoUrl: uploaded.publicUrl,
      updatedByUserId: actor.id,
    });

    if (previousStoragePath && previousStoragePath !== uploaded.storagePath) {
      await this.storage.deleteSystemLogo(previousStoragePath);
    }

    return {
      logoUrl: uploaded.publicUrl,
      branding: updated.toBrandingView(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }
}
