import {
  Body,
  Controller,
  Get,
  Header,
  Inject,
  Patch,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import {
  GetPublicSystemSettingsUseCase,
  GetSystemMapConfigUseCase,
  UpdateSystemBrandingUseCase,
} from '../../application/use-cases/system-settings/system-settings.use-cases';
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Public, Roles } from '../decorators/auth.decorators';
import { UpdateSystemBrandingDto } from '../dto/system-settings.dto';

@ApiTags('System Settings')
@Controller('system-settings')
export class SystemSettingsController {
  constructor(
    @Inject(GetPublicSystemSettingsUseCase)
    private readonly getPublicSettingsUseCase: GetPublicSystemSettingsUseCase,
    @Inject(GetSystemMapConfigUseCase)
    private readonly getMapConfigUseCase: GetSystemMapConfigUseCase,
    @Inject(UpdateSystemBrandingUseCase)
    private readonly updateBrandingUseCase: UpdateSystemBrandingUseCase,
  ) {}

  @Public()
  @Get()
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOperation({
    summary:
      'Obtiene la configuración pública de branding del sistema (nombre, logo y datos de soporte)',
    description:
      'Endpoint público pensado para cargar la identidad visual en la pantalla de Login y Panel Admin. Por seguridad NO expone la URL del mapa ni configuraciones de infraestructura.',
  })
  @ApiOkResponse({
    description:
      'Branding vigente del sistema: { branding: { appName, logoUrl, supportPhone, supportEmail }, updatedAt }.',
  })
  getPublicSettings() {
    return this.getPublicSettingsUseCase.execute();
  }

  @Get('map')
  @ApiBearerAuth()
  @ApiQuery({
    name: 'refresh',
    required: false,
    type: Boolean,
    description:
      'Si se envía true (por ejemplo, si el frontend recibe 404/403 al cargar el .pmtiles), fuerza al backend a releer la BD respetando un cooldown global anti-abuso de 30 segundos.',
  })
  @ApiOperation({
    summary:
      'Obtiene la configuración de teselas PMTiles del mapa (requiere sesión JWT)',
    description:
      'Devuelve { pmtilesUrl, glyphsUrl, spritesUrl, maxZoom, updatedAt } únicamente a usuarios autenticados. El backend cachea la configuración en RAM por 10 minutos fijos; si el cliente detecta un error cargando el mapa puede enviar ?refresh=true (con cooldown global de 30 s). La configuración del mapa solo se modifica desde la CLI interna del servidor.',
  })
  @ApiOkResponse({
    description: 'Configuración de mapa PMTiles vigente.',
  })
  @ApiUnauthorizedResponse({ description: 'Token JWT faltante o inválido.' })
  getMapConfig(
    @Query('refresh') refresh: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const forceRefresh = refresh === 'true' || refresh === '1';
    res.setHeader(
      'Cache-Control',
      forceRefresh ? 'no-store' : 'private, max-age=300',
    );
    return this.getMapConfigUseCase.execute({ forceRefresh });
  }

  @Patch()
  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary:
      'Actualiza el branding del sistema (nombre, teléfono y correo de soporte) — Solo ADMIN',
    description:
      'Solo permite modificar branding (appName, supportPhone, supportEmail). El impacto es inmediato en el panel web, reportes PDF de Kardex y correos Brevo. No permite modificar la URL del mapa.',
  })
  @ApiOkResponse({
    description: 'Branding actualizado correctamente.',
  })
  @ApiBadRequestResponse({
    description: 'Datos inválidos o cuerpo vacío sin campos a actualizar.',
  })
  @ApiUnauthorizedResponse({ description: 'Token JWT faltante o inválido.' })
  @ApiForbiddenResponse({
    description: 'Solo un administrador global (ADMIN) puede ejecutar esta acción.',
  })
  updateBranding(
    @CurrentUser() actor: User,
    @Body() dto: UpdateSystemBrandingDto,
  ) {
    return this.updateBrandingUseCase.execute(actor, {
      appName: dto.appName,
      supportPhoneCountryCode: dto.supportPhoneCountryCode,
      supportPhone: dto.supportPhone,
      supportEmail: dto.supportEmail,
    });
  }
}
