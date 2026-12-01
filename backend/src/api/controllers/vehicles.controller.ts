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
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Roles } from '../decorators/auth.decorators';
import {
  ListVehiclesQueryDto,
  RegisterVehicleDto,
  UpdateVehicleDto,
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
  ) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary: 'Registra un vehículo nuevo asociado a una sucursal, marca y modelo',
  })
  @ApiCreatedResponse({ description: 'Vehículo registrado correctamente.' })
  @ApiBadRequestResponse({
    description: 'Datos inválidos, año fuera de rango, placa inválida o modelo no pertenece a la marca.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({
    description: 'Requiere ADMIN o BRANCH_ADMIN dentro de su sucursal.',
  })
  @ApiNotFoundResponse({ description: 'Sucursal, marca o modelo no encontrado.' })
  @ApiConflictResponse({ description: 'Ya existe un vehículo con esa placa.' })
  register(@CurrentUser() actor: User, @Body() dto: RegisterVehicleDto) {
    return this.registerVehicleUseCase.execute(actor, dto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Lista vehículos (soporta onlyAvailable=true para traer solo vehículos activos y sin asignar a un móvil/conductor)',
  })
  @ApiOkResponse({ description: 'Listado de vehículos.' })
  @ApiBadRequestResponse({ description: 'Parámetros de consulta inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  list(@CurrentUser() actor: User, @Query() query: ListVehiclesQueryDto) {
    return this.listVehiclesUseCase.execute(actor, query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Obtiene el detalle de un vehículo' })
  @ApiOkResponse({ description: 'Detalle del vehículo.' })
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
    summary: 'Actualiza placa, marca, modelo, año, color o estado de un vehículo',
  })
  @ApiOkResponse({ description: 'Vehículo actualizado correctamente.' })
  @ApiBadRequestResponse({
    description: 'UUID inválido, año/placa inválidos o modelo no pertenece a la marca.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre la sucursal del vehículo.' })
  @ApiNotFoundResponse({ description: 'Vehículo, marca o modelo no encontrado.' })
  @ApiConflictResponse({ description: 'Ya existe otro vehículo con esa placa.' })
  update(
    @CurrentUser() actor: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleDto,
  ) {
    return this.updateVehicleUseCase.execute(actor, id, dto);
  }
}
