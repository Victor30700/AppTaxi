import { Controller, Get, Inject, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  GetDriverKardexByDriverUseCase,
  ListDriverKardexUseCase,
} from '../../application/use-cases/kardex/driver-kardex.use-case';
import {
  GetVehicleKardexByPlateUseCase,
  ListVehicleKardexUseCase,
} from '../../application/use-cases/kardex/vehicle-kardex.use-cases';
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Roles } from '../decorators/auth.decorators';
import {
  DriverKardexByDriverQueryDto,
  ListDriverKardexQueryDto,
  ListVehicleKardexQueryDto,
  VehicleKardexByPlateQueryDto,
} from '../dto/kardex.dto';

@ApiTags('Kardex')
@ApiBearerAuth()
@Controller('kardex')
export class KardexController {
  constructor(
    @Inject(ListVehicleKardexUseCase)
    private readonly listVehicleKardexUseCase: ListVehicleKardexUseCase,
    @Inject(GetVehicleKardexByPlateUseCase)
    private readonly getVehicleKardexByPlateUseCase: GetVehicleKardexByPlateUseCase,
    @Inject(ListDriverKardexUseCase)
    private readonly listDriverKardexUseCase: ListDriverKardexUseCase,
    @Inject(GetDriverKardexByDriverUseCase)
    private readonly getDriverKardexByDriverUseCase: GetDriverKardexByDriverUseCase,
  ) {}

  @Get('vehicles')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Lista el kardex global de vehículos con paginación por cursor y filtros por placa, marca/modelo, motivo y fechas',
  })
  @ApiOkResponse({
    description:
      'Listado paginado de movimientos de vehículos ({ data: VehicleKardexItemView[], pagination: { limit, nextCursor, hasMore } }).',
  })
  @ApiBadRequestResponse({
    description: 'Filtros, rango de fechas o cursor de paginación inválidos.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  listVehicleKardex(
    @CurrentUser() actor: User,
    @Query() query: ListVehicleKardexQueryDto,
  ) {
    return this.listVehicleKardexUseCase.execute(actor, query);
  }

  @Get('vehicles/by-plate')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Consulta el kardex completo de un vehículo por su placa, incluyendo ficha del vehículo y asignación actual (móvil y conductor)',
  })
  @ApiOkResponse({
    description:
      'Ficha del vehículo, asignación actual (si está activo en un móvil) y movimientos del kardex paginados por cursor.',
  })
  @ApiBadRequestResponse({
    description: 'Placa faltante, rango de fechas o cursor de paginación inválidos.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({
    description: 'Sin permisos sobre la sucursal del vehículo.',
  })
  @ApiNotFoundResponse({
    description: 'No existe un vehículo registrado con la placa indicada.',
  })
  getVehicleKardexByPlate(
    @CurrentUser() actor: User,
    @Query() query: VehicleKardexByPlateQueryDto,
  ) {
    return this.getVehicleKardexByPlateUseCase.execute(actor, query);
  }

  @Get('drivers')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Lista el kardex de conductores en móviles con paginación por cursor y filtros por nombre/CI/móvil, tipo y fechas',
  })
  @ApiOkResponse({
    description:
      'Listado paginado de movimientos de conductores ({ data: DriverKardexItemView[], pagination: { limit, nextCursor, hasMore } }).',
  })
  @ApiBadRequestResponse({
    description: 'Filtros, rango de fechas o cursor de paginación inválidos.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  listDriverKardex(
    @CurrentUser() actor: User,
    @Query() query: ListDriverKardexQueryDto,
  ) {
    return this.listDriverKardexUseCase.execute(actor, query);
  }

  @Get('drivers/by-driver')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Consulta el kardex completo de un conductor específico (por driverId o ciNumber) con rango de fechas opcional, ficha del conductor y asignación actual',
  })
  @ApiOkResponse({
    description:
      'Ficha del conductor, asignación actual (móvil y vehículo si está activo) e historial de kardex paginado por cursor.',
  })
  @ApiBadRequestResponse({
    description: 'Falta driverId/ciNumber, rango de fechas o cursor inválido.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({
    description: 'Sin permisos sobre la sucursal del conductor.',
  })
  @ApiNotFoundResponse({
    description: 'No existe un conductor con el driverId o CI indicado.',
  })
  getDriverKardexByDriver(
    @CurrentUser() actor: User,
    @Query() query: DriverKardexByDriverQueryDto,
  ) {
    return this.getDriverKardexByDriverUseCase.execute(actor, query);
  }
}
