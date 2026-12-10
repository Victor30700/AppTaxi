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
  GetVehicleDetailUseCase,
  ListVehiclesUseCase,
} from '../../application/use-cases/vehicles/list-vehicles.use-case';
import { RegisterVehicleUseCase } from '../../application/use-cases/vehicles/register-vehicle.use-case';
import { UpdateVehicleUseCase } from '../../application/use-cases/vehicles/update-vehicle.use-case';
import { VerifyVehiclePlateUseCase } from '../../application/use-cases/vehicles/verify-vehicle-plate.use-case';
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Roles } from '../decorators/auth.decorators';
import {
  ListVehiclesQueryDto,
  RegisterVehicleDto,
  UpdateVehicleDto,
  VerifyVehiclePlateDto,
} from '../dto/vehicle.dto';

@ApiTags('Vehicles')
@ApiBearerAuth()
@Controller('vehicles')
export class VehiclesController {
  constructor(
    @Inject(RegisterVehicleUseCase)
    private readonly registerVehicleUseCase: RegisterVehicleUseCase,
    @Inject(ListVehiclesUseCase)
    private readonly listVehiclesUseCase: ListVehiclesUseCase,
    @Inject(GetVehicleDetailUseCase)
    private readonly getVehicleDetailUseCase: GetVehicleDetailUseCase,
    @Inject(UpdateVehicleUseCase)
    private readonly updateVehicleUseCase: UpdateVehicleUseCase,
    @Inject(VerifyVehiclePlateUseCase)
    private readonly verifyVehiclePlateUseCase: VerifyVehiclePlateUseCase,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Registra un vehículo nuevo indicando solo modelId (la marca se deduce automáticamente)',
  })
  @ApiCreatedResponse({ description: 'Vehículo registrado correctamente.' })
  @ApiBadRequestResponse({
    description: 'Datos inválidos, año fuera de rango o placa inválida.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({
    description: 'Requiere ADMIN o BRANCH_ADMIN dentro de su sucursal.',
  })
  @ApiNotFoundResponse({ description: 'Sucursal o modelo no encontrado.' })
  @ApiConflictResponse({ description: 'Ya existe un vehículo con esa placa.' })
  register(@CurrentUser() actor: User, @Body() dto: RegisterVehicleDto) {
    return this.registerVehicleUseCase.execute(actor, dto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Lista y busca vehículos por placa con paginación por cursor (DTO liviano, soporta onlyAvailable=true)',
  })
  @ApiOkResponse({
    description:
      'Respuesta paginada por cursor ({ data: VehicleListItemView[], pagination: { limit, nextCursor, hasMore } }).',
  })
  @ApiBadRequestResponse({ description: 'Parámetros o cursor de paginación inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  list(@CurrentUser() actor: User, @Query() query: ListVehiclesQueryDto) {
    return this.listVehiclesUseCase.execute(actor, query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary: 'Obtiene el detalle completo de un vehículo incluyendo todas sus fotos etiquetadas (photos[])',
  })
  @ApiOkResponse({ description: 'Detalle completo del vehículo.' })
  @ApiBadRequestResponse({ description: 'El parámetro id no es un UUID válido.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre la sucursal del vehículo.' })
  @ApiNotFoundResponse({ description: 'Vehículo no encontrado.' })
  detail(@CurrentUser() actor: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.getVehicleDetailUseCase.execute(actor, id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Actualiza placa, modelo (deduce marca automáticamente), año, color o estado de un vehículo',
  })
  @ApiOkResponse({ description: 'Vehículo actualizado correctamente.' })
  @ApiBadRequestResponse({
    description: 'UUID inválido o año/placa inválidos.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre la sucursal del vehículo.' })
  @ApiNotFoundResponse({ description: 'Vehículo o modelo no encontrado.' })
  @ApiConflictResponse({ description: 'Ya existe otro vehículo con esa placa.' })
  update(
    @CurrentUser() actor: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleDto,
  ) {
    return this.updateVehicleUseCase.execute(actor, id, dto);
  }

  @Patch(':id/verify-plate')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Aprueba, rechaza o marca pendiente la verificación de la placa del vehículo (registra cambio en el kardex)',
  })
  @ApiOkResponse({ description: 'Estado de verificación de placa actualizado.' })
  @ApiBadRequestResponse({
    description:
      'UUID/estado inválido o intento de aprobar sin foto de placa vigente cargada.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre la sucursal del vehículo.' })
  @ApiNotFoundResponse({ description: 'Vehículo no encontrado.' })
  verifyPlate(
    @CurrentUser() actor: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VerifyVehiclePlateDto,
  ) {
    return this.verifyVehiclePlateUseCase.execute(
      actor,
      id,
      dto.status,
      dto.notes,
    );
  }
}
