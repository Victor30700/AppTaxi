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
  GetVehicleKardexByPlateUseCase,
  ListVehicleKardexUseCase,
} from '../../application/use-cases/kardex/vehicle-kardex.use-cases';
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Roles } from '../decorators/auth.decorators';
import {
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
}
