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
import { User } from '../../domain/entities/user.entity';
import { VehiclePhotoTag } from '../../domain/enums/fleet.enum';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Roles } from '../decorators/auth.decorators';

interface UploadedImageFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
}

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
  ) {}

  @Post('profile-avatar')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiQuery({
    name: 'targetUserId',
    required: false,
    description:
      'Opcional para ADMIN/BRANCH_ADMIN al subir foto de otro usuario o conductor',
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
    summary: 'Sube foto de perfil al bucket público avatars y guarda URL en BD',
  })
  @ApiCreatedResponse({ description: 'Avatar subido y URL pública guardada en BD.' })
  @ApiBadRequestResponse({ description: 'Falta archivo, formato inválido o peso > 5 MB.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre targetUserId.' })
  @ApiNotFoundResponse({ description: 'Usuario objetivo no encontrado.' })
  uploadAvatar(
    @CurrentUser() actor: User,
    @UploadedFile() file: UploadedImageFile | undefined,
    @Query('targetUserId') targetUserId?: string,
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
  @UseInterceptors(FileInterceptor('file'))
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
      'Sube foto del CI anverso o reverso al bucket privado driver-documents y devuelve Signed URL',
  })
  @ApiCreatedResponse({ description: 'Foto del CI guardada en bucket privado + Signed URL temporal.' })
  @ApiBadRequestResponse({ description: 'UUID/side inválido, falta archivo, formato no permitido o peso > 5 MB.' })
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
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiParam({ name: 'vehicleId', format: 'uuid' })
  @ApiParam({
    name: 'tag',
    enum: VehiclePhotoTag,
    description:
      'Ángulo o tipo de foto del vehículo (PLATE corresponde a la foto enfocada de la placa para OCR)',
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
      'Sube una foto etiquetada del vehículo (FRONT, BACK, SIDE_LEFT, SIDE_RIGHT, INTERIOR, PLATE) al bucket público vehicles',
  })
  @ApiCreatedResponse({
    description: 'Foto del vehículo subida y asociada al tag en BD.',
  })
  @ApiBadRequestResponse({
    description: 'UUID o tag inválido, falta archivo, formato inválido o peso > 5 MB.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre la sucursal del vehículo.' })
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
}
