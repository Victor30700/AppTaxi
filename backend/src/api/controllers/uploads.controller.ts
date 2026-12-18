import {
  BadRequestException,
  Controller,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  UploadDriverDocumentUseCase,
  UploadProfileAvatarUseCase,
  UploadVehiclePhotoUseCase,
} from '../../application/use-cases/uploads/upload-media.use-cases';
import { UploadSystemLogoUseCase } from '../../application/use-cases/system-settings/system-settings.use-cases';
import { User } from '../../domain/entities/user.entity';
import { VehiclePhotoTag } from '../../domain/enums/fleet.enum';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Roles } from '../decorators/auth.decorators';

interface UploadedImageFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
}

const IMAGE_UPLOAD_LIMITS = {
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
};

@ApiTags('Uploads')
@ApiBearerAuth()
@Controller('uploads')
export class UploadsController {
  constructor(
    @Inject(UploadProfileAvatarUseCase)
    private readonly uploadProfileAvatarUseCase: UploadProfileAvatarUseCase,
    @Inject(UploadDriverDocumentUseCase)
    private readonly uploadDriverDocumentUseCase: UploadDriverDocumentUseCase,
    @Inject(UploadVehiclePhotoUseCase)
    private readonly uploadVehiclePhotoUseCase: UploadVehiclePhotoUseCase,
    @Inject(UploadSystemLogoUseCase)
    private readonly uploadSystemLogoUseCase: UploadSystemLogoUseCase,
  ) {}

  @Post('profile-avatar')
  @UseInterceptors(FileInterceptor('file', IMAGE_UPLOAD_LIMITS))
  @ApiConsumes('multipart/form-data')
  @ApiQuery({
    name: 'targetUserId',
    required: false,
    format: 'uuid',
    description:
      'Opcional para ADMIN/BRANCH_ADMIN al subir foto de otro usuario o conductor. Si se omite, actualiza la foto del usuario autenticado (token).',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
      required: ['file'],
    },
  })
  @ApiOperation({
    summary:
      'Sube y optimiza (WebP <= 512px) foto de perfil al bucket público avatars, guarda URL en BD y elimina la foto anterior del bucket',
  })
  @ApiCreatedResponse({ description: 'Avatar optimizado a WebP y URL pública guardada en BD.' })
  @ApiBadRequestResponse({ description: 'targetUserId inválido, falta archivo, formato inválido o imagen dañada.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre targetUserId.' })
  @ApiNotFoundResponse({ description: 'Usuario objetivo no encontrado.' })
  uploadAvatar(
    @CurrentUser() actor: User,
    @UploadedFile() file: UploadedImageFile | undefined,
    @Query('targetUserId', new ParseUUIDPipe({ optional: true }))
    targetUserId?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Debes adjuntar un archivo en el campo "file".');
    }
    return this.uploadProfileAvatarUseCase.execute(
      actor,
      targetUserId ?? actor.id,
      {
        buffer: file.buffer,
        mimeType: file.mimetype,
        originalName: file.originalname,
      },
    );
  }

  @Post('driver-ci/:driverId/:side')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN, UserRole.DRIVER)
  @UseInterceptors(FileInterceptor('file', IMAGE_UPLOAD_LIMITS))
  @ApiConsumes('multipart/form-data')
  @ApiParam({ name: 'driverId', format: 'uuid' })
  @ApiParam({ name: 'side', enum: ['ci-front', 'ci-back'] })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
      required: ['file'],
    },
  })
  @ApiOperation({
    summary:
      'Sube y optimiza (WebP alta nitidez para OCR) foto del CI anverso o reverso al bucket privado driver-documents, elimina el archivo anterior y devuelve Signed URL',
  })
  @ApiCreatedResponse({ description: 'Foto del CI optimizada en bucket privado + Signed URL temporal.' })
  @ApiBadRequestResponse({ description: 'UUID/side inválido, falta archivo, formato no permitido o imagen dañada.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre el conductor o sucursal.' })
  @ApiNotFoundResponse({ description: 'Conductor no encontrado.' })
  uploadDriverCi(
    @CurrentUser() actor: User,
    @Param('driverId', ParseUUIDPipe) driverId: string,
    @Param('side') side: 'ci-front' | 'ci-back',
    @UploadedFile() file: UploadedImageFile | undefined,
  ) {
    if (side !== 'ci-front' && side !== 'ci-back') {
      throw new BadRequestException('El parámetro side debe ser "ci-front" o "ci-back".');
    }
    if (!file) {
      throw new BadRequestException('Debes adjuntar un archivo en el campo "file".');
    }
    return this.uploadDriverDocumentUseCase.execute(actor, driverId, side, {
      buffer: file.buffer,
      mimeType: file.mimetype,
      originalName: file.originalname,
    });
  }

  @Post('vehicle-photo/:vehicleId/:tag')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN, UserRole.DRIVER)
  @UseInterceptors(FileInterceptor('file', IMAGE_UPLOAD_LIMITS))
  @ApiConsumes('multipart/form-data')
  @ApiParam({ name: 'vehicleId', format: 'uuid' })
  @ApiParam({
    name: 'tag',
    enum: VehiclePhotoTag,
    description:
      'Ángulo o tipo de foto del vehículo (PLATE se optimiza en alta nitidez para OCR)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
      required: ['file'],
    },
  })
  @ApiOperation({
    summary:
      'Sube y optimiza (WebP) una foto etiquetada del vehículo, elimina la foto anterior de ese tag y usa FRONT como portada por defecto',
  })
  @ApiCreatedResponse({
    description: 'Foto del vehículo optimizada a WebP y asociada al tag en BD.',
  })
  @ApiBadRequestResponse({
    description: 'UUID o tag inválido, falta archivo, formato inválido o imagen dañada.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({
    description:
      'Sin permisos sobre el vehículo (un DRIVER solo puede subir fotos del vehículo de su móvil activo).',
  })
  @ApiNotFoundResponse({ description: 'Vehículo no encontrado.' })
  uploadVehiclePhoto(
    @CurrentUser() actor: User,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Param('tag') rawTag: string,
    @UploadedFile() file: UploadedImageFile | undefined,
  ) {
    const normalizedTag = rawTag.toUpperCase() as VehiclePhotoTag;
    if (!Object.values(VehiclePhotoTag).includes(normalizedTag)) {
      throw new BadRequestException(
        `El parámetro tag debe ser uno de: ${Object.values(VehiclePhotoTag).join(', ')}.`,
      );
    }
    if (!file) {
      throw new BadRequestException('Debes adjuntar un archivo en el campo "file".');
    }
    return this.uploadVehiclePhotoUseCase.execute(actor, vehicleId, normalizedTag, {
      buffer: file.buffer,
      mimeType: file.mimetype,
      originalName: file.originalname,
    });
  }

  @Post('system-logo')
  @Roles(UserRole.ADMIN)
  @UseInterceptors(FileInterceptor('file', IMAGE_UPLOAD_LIMITS))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
      required: ['file'],
    },
  })
  @ApiOperation({
    summary:
      'Sube y optimiza (PNG <= 512px) el logotipo del sistema/sindicato — Solo ADMIN',
    description:
      'Reemplaza el logotipo anterior en Supabase Storage, actualiza system_settings y lo aplica automáticamente en el Panel Admin y reportes PDF de Kardex.',
  })
  @ApiCreatedResponse({
    description: 'Logotipo optimizado a PNG y guardado en configuración del sistema.',
  })
  @ApiBadRequestResponse({
    description: 'Falta archivo, formato inválido o imagen dañada.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({
    description: 'Solo un administrador global (ADMIN) puede subir el logotipo del sistema.',
  })
  uploadSystemLogo(
    @CurrentUser() actor: User,
    @UploadedFile() file: UploadedImageFile | undefined,
  ) {
    if (!file) {
      throw new BadRequestException(
        'Debes adjuntar un archivo en el campo "file".',
      );
    }
    return this.uploadSystemLogoUseCase.execute(actor, {
      buffer: file.buffer,
      mimeType: file.mimetype,
      originalName: file.originalname,
    });
  }
}
