import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  CreateZoneUseCase,
  DeleteZoneUseCase,
  GetZoneByIdUseCase,
  ListZonesUseCase,
  LookupZoneByPointUseCase,
  UpdateZoneUseCase,
} from '../../application/use-cases/zones/zone.use-cases';
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Roles } from '../decorators/auth.decorators';
import {
  CreateZoneDto,
  ListZonesQueryDto,
  LookupZoneQueryDto,
  UpdateZoneDto,
} from '../dto/zone.dto';

@ApiTags('Zones')
@ApiBearerAuth()
@Controller('zones')
export class ZonesController {
  constructor(
    @Inject(ListZonesUseCase)
    private readonly listZonesUseCase: ListZonesUseCase,
    @Inject(GetZoneByIdUseCase)
    private readonly getZoneByIdUseCase: GetZoneByIdUseCase,
    @Inject(CreateZoneUseCase)
    private readonly createZoneUseCase: CreateZoneUseCase,
    @Inject(UpdateZoneUseCase)
    private readonly updateZoneUseCase: UpdateZoneUseCase,
    @Inject(DeleteZoneUseCase)
    private readonly deleteZoneUseCase: DeleteZoneUseCase,
    @Inject(LookupZoneByPointUseCase)
    private readonly lookupZoneByPointUseCase: LookupZoneByPointUseCase,
  ) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Lista las zonas/polígonos de la sucursal para renderizar el mapa y el panel de gestión',
  })
  @ApiOkResponse({
    description:
      'Listado de zonas con sus coordenadas, centroide (center) y área en m² (areaSqm).',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  listZones(@CurrentUser() actor: User, @Query() query: ListZonesQueryDto) {
    return this.listZonesUseCase.execute(actor, query);
  }

  @Get('lookup')
  @Roles(
    UserRole.ADMIN,
    UserRole.BRANCH_ADMIN,
    UserRole.DRIVER,
    UserRole.PASSENGER,
  )
  @ApiOperation({
    summary:
      'Determina en qué zona/barrio activo cae una coordenada GPS (lat, lng) usando PostGIS',
  })
  @ApiOkResponse({
    description: 'Zona encontrada ({ zone: ZoneView | null }).',
  })
  @ApiBadRequestResponse({ description: 'Coordenadas lat/lng inválidas.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  lookupZone(@CurrentUser() actor: User, @Query() query: LookupZoneQueryDto) {
    return this.lookupZoneByPointUseCase.execute(actor, query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Obtiene el detalle de una zona por su ID' })
  @ApiOkResponse({ description: 'Detalle de la zona.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({
    description: 'Sin permisos sobre la sucursal de la zona.',
  })
  @ApiNotFoundResponse({ description: 'Zona no encontrada.' })
  getZone(
    @CurrentUser() actor: User,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.getZoneByIdUseCase.execute(actor, id);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Crea una zona/polígono en una sucursal (recorta al ras de barrios vecinos si ZONES_AUTO_CLIP=true)',
  })
  @ApiCreatedResponse({
    description:
      'Zona creada con indicadores wasClipped y clippedAgainst si fue ajustada al borde de barrios vecinos.',
  })
  @ApiBadRequestResponse({
    description:
      'Polígono inválido, menos de 3 puntos, área cubierta por completo, fragmentación o solapamiento (si ZONES_AUTO_CLIP=false).',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({
    description: 'Sin permisos sobre la sucursal indicada.',
  })
  @ApiNotFoundResponse({ description: 'Sucursal no encontrada.' })
  @ApiConflictResponse({
    description: 'Ya existe una zona con ese nombre en la sucursal.',
  })
  createZone(@CurrentUser() actor: User, @Body() dto: CreateZoneDto) {
    return this.createZoneUseCase.execute(actor, dto);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Actualiza nombre, color, estado o vértices de una zona (reaplica auto-clip si corresponde)',
  })
  @ApiOkResponse({
    description: 'Zona actualizada con indicadores wasClipped y clippedAgainst.',
  })
  @ApiBadRequestResponse({
    description:
      'Polígono inválido, área cubierta por completo, fragmentación o solapamiento (si ZONES_AUTO_CLIP=false).',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({
    description: 'Sin permisos sobre la sucursal de la zona.',
  })
  @ApiNotFoundResponse({ description: 'Zona no encontrada.' })
  @ApiConflictResponse({
    description: 'Ya existe otra zona con ese nombre en la sucursal.',
  })
  updateZone(
    @CurrentUser() actor: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateZoneDto,
  ) {
    return this.updateZoneUseCase.execute(actor, id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Elimina definitivamente una zona por su ID' })
  @ApiOkResponse({ description: 'Zona eliminada ({ deleted: true, id }).' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({
    description: 'Sin permisos sobre la sucursal de la zona.',
  })
  @ApiNotFoundResponse({ description: 'Zona no encontrada.' })
  deleteZone(
    @CurrentUser() actor: User,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.deleteZoneUseCase.execute(actor, id);
  }
}
