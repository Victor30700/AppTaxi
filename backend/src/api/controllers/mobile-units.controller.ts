import {
  Body,
  Controller,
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
  CreateMobileGroupUseCase,
  CreateMobileTypeUseCase,
  GetAvailableMobileNumbersUseCase,
  ListMobileGroupsUseCase,
  ListMobileTypesUseCase,
  UpdateMobileGroupUseCase,
} from '../../application/use-cases/mobile-units/mobile-catalog.use-cases';
import {
  CreateMobileUnitUseCase,
  GetMobileUnitDetailUseCase,
  ListMobileUnitsUseCase,
  UpdateMobileUnitUseCase,
} from '../../application/use-cases/mobile-units/mobile-unit.use-cases';
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Roles } from '../decorators/auth.decorators';
import {
  AvailableMobileNumbersQueryDto,
  CreateMobileGroupDto,
  CreateMobileTypeDto,
  CreateMobileUnitDto,
  ListMobileUnitsQueryDto,
  UpdateMobileGroupDto,
  UpdateMobileUnitDto,
} from '../dto/mobile-unit.dto';

@ApiTags('Mobile Units')
@ApiBearerAuth()
@Controller()
export class MobileUnitsController {
  constructor(
    @Inject(ListMobileGroupsUseCase)
    private readonly listGroupsUseCase: ListMobileGroupsUseCase,
    @Inject(CreateMobileGroupUseCase)
    private readonly createGroupUseCase: CreateMobileGroupUseCase,
    @Inject(UpdateMobileGroupUseCase)
    private readonly updateGroupUseCase: UpdateMobileGroupUseCase,
    @Inject(ListMobileTypesUseCase)
    private readonly listTypesUseCase: ListMobileTypesUseCase,
    @Inject(CreateMobileTypeUseCase)
    private readonly createTypeUseCase: CreateMobileTypeUseCase,
    @Inject(GetAvailableMobileNumbersUseCase)
    private readonly getAvailableNumbersUseCase: GetAvailableMobileNumbersUseCase,
    @Inject(CreateMobileUnitUseCase)
    private readonly createMobileUnitUseCase: CreateMobileUnitUseCase,
    @Inject(ListMobileUnitsUseCase)
    private readonly listMobileUnitsUseCase: ListMobileUnitsUseCase,
    @Inject(GetMobileUnitDetailUseCase)
    private readonly getMobileUnitDetailUseCase: GetMobileUnitDetailUseCase,
    @Inject(UpdateMobileUnitUseCase)
    private readonly updateMobileUnitUseCase: UpdateMobileUnitUseCase,
  ) {}

  @Get('mobile-groups')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Lista grupos de móviles activos (Grupo A .. Grupo Z)' })
  @ApiOkResponse({ description: 'Listado de grupos.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  listGroups() {
    return this.listGroupsUseCase.execute();
  }

  @Post('mobile-groups')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Crea un nuevo grupo de móvil (opcionalmente con rango de números rangeStart..rangeEnd)',
  })
  @ApiCreatedResponse({ description: 'Grupo creado correctamente.' })
  @ApiBadRequestResponse({ description: 'Código, nombre o rango inválido.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  @ApiConflictResponse({
    description: 'Ya existe un grupo con ese código o el rango se sobrepone con otro grupo activo.',
  })
  createGroup(@Body() dto: CreateMobileGroupDto) {
    return this.createGroupUseCase.execute(dto);
  }

  @Patch('mobile-groups/:id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Actualiza nombre, rango de números (rangeStart..rangeEnd) o estado de un grupo de móvil',
  })
  @ApiOkResponse({ description: 'Grupo actualizado correctamente.' })
  @ApiBadRequestResponse({ description: 'Datos o rango inválido.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  @ApiNotFoundResponse({ description: 'Grupo de móvil no encontrado.' })
  @ApiConflictResponse({
    description: 'El rango se sobrepone con otro grupo activo.',
  })
  updateGroup(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMobileGroupDto,
  ) {
    return this.updateGroupUseCase.execute(id, dto);
  }

  @Get('mobile-types')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary: 'Lista tipos de móvil activos (Automóvil, Minivan, Carga, Vagoneta)',
  })
  @ApiOkResponse({ description: 'Listado de tipos de móvil.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  listTypes() {
    return this.listTypesUseCase.execute();
  }

  @Post('mobile-types')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Crea un nuevo tipo de móvil' })
  @ApiCreatedResponse({ description: 'Tipo de móvil creado correctamente.' })
  @ApiBadRequestResponse({ description: 'Nombre inválido.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  @ApiConflictResponse({ description: 'Ya existe un tipo de móvil con ese nombre.' })
  createType(@Body() dto: CreateMobileTypeDto) {
    return this.createTypeUseCase.execute(dto.name, dto.description);
  }

  @Get('mobile-units/available-numbers')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Retorna los números de móvil ocupados y disponibles en un rango para la sucursal',
  })
  @ApiOkResponse({
    description: 'Lista de números ocupados y sugerencia de números libres en el rango.',
  })
  @ApiBadRequestResponse({ description: 'Rango inválido o parámetros mal formados.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre la sucursal.' })
  @ApiNotFoundResponse({ description: 'Sucursal no encontrada.' })
  availableNumbers(
    @CurrentUser() actor: User,
    @Query() query: AvailableMobileNumbersQueryDto,
  ) {
    return this.getAvailableNumbersUseCase.execute(actor, query);
  }

  @Post('mobile-units')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Crea un nuevo móvil emparejando conductor + vehículo + grupo + tipo + propietario (marca vehículo como asignado)',
  })
  @ApiCreatedResponse({ description: 'Móvil creado correctamente.' })
  @ApiBadRequestResponse({
    description:
      'Datos inválidos, conductor/vehículo inactivo o de otra sucursal, o falta ownerPartnerId / ownerDriverId cuando driverIsOwner es false.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre la sucursal.' })
  @ApiNotFoundResponse({
    description: 'Sucursal, conductor, vehículo, grupo, tipo o socio no encontrado.',
  })
  @ApiConflictResponse({
    description: 'Número de móvil ocupado, conductor ya asignado o vehículo ya asignado.',
  })
  create(@CurrentUser() actor: User, @Body() dto: CreateMobileUnitDto) {
    return this.createMobileUnitUseCase.execute(actor, dto);
  }

  @Get('mobile-units')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Lista y busca móviles con paginación por cursor (DTO liviano; búsqueda por número de móvil, placa o CI del conductor)',
  })
  @ApiOkResponse({
    description:
      'Respuesta paginada por cursor ({ data: MobileUnitListItemView[], pagination: { limit, nextCursor, hasMore } }).',
  })
  @ApiBadRequestResponse({ description: 'Filtros o cursor de paginación inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  list(@CurrentUser() actor: User, @Query() query: ListMobileUnitsQueryDto) {
    return this.listMobileUnitsUseCase.execute(actor, query);
  }

  @Get('mobile-units/:id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Obtiene el detalle completo de un móvil' })
  @ApiOkResponse({ description: 'Detalle del móvil.' })
  @ApiBadRequestResponse({ description: 'UUID inválido.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre la sucursal.' })
  @ApiNotFoundResponse({ description: 'Móvil no encontrado.' })
  detail(@CurrentUser() actor: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.getMobileUnitDetailUseCase.execute(actor, id);
  }

  @Patch('mobile-units/:id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Actualiza un móvil (cambiar vehículo/conductor/grupo/tipo/propietario o desactivar liberando el vehículo)',
  })
  @ApiOkResponse({ description: 'Móvil actualizado correctamente.' })
  @ApiBadRequestResponse({ description: 'Datos o UUID inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre la sucursal.' })
  @ApiNotFoundResponse({ description: 'Móvil o entidad relacionada no encontrada.' })
  @ApiConflictResponse({
    description: 'Número de móvil, conductor o vehículo ya ocupado por otro móvil activo.',
  })
  update(
    @CurrentUser() actor: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMobileUnitDto,
  ) {
    return this.updateMobileUnitUseCase.execute(actor, id, dto);
  }
}
