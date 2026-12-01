import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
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
  CreateVehicleBrandUseCase,
  CreateVehicleModelUseCase,
  ListVehicleBrandsUseCase,
  ListVehicleModelsUseCase,
} from '../../application/use-cases/vehicles/vehicle-catalog.use-cases';
import { UserRole } from '../../domain/enums/user-role.enum';
import { Roles } from '../decorators/auth.decorators';
import {
  CreateVehicleBrandDto,
  CreateVehicleModelDto,
  ListVehicleModelsQueryDto,
} from '../dto/vehicle.dto';

@ApiTags('Vehicles')
@ApiBearerAuth()
@Controller()
export class VehicleCatalogController {
  constructor(
    @Inject(ListVehicleBrandsUseCase)
    private readonly listBrandsUseCase: ListVehicleBrandsUseCase,
    @Inject(CreateVehicleBrandUseCase)
    private readonly createBrandUseCase: CreateVehicleBrandUseCase,
    @Inject(ListVehicleModelsUseCase)
    private readonly listModelsUseCase: ListVehicleModelsUseCase,
    @Inject(CreateVehicleModelUseCase)
    private readonly createModelUseCase: CreateVehicleModelUseCase,
  ) {}

  @Get('vehicle-brands')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary: 'Lista todas las marcas de vehículos disponibles (catálogo global)',
  })
  @ApiOkResponse({ description: 'Listado de marcas ordenadas alfabéticamente.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  listBrands() {
    return this.listBrandsUseCase.execute();
  }

  @Post('vehicle-brands')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary: 'Crea una nueva marca de vehículo en el catálogo global',
  })
  @ApiCreatedResponse({ description: 'Marca creada correctamente.' })
  @ApiBadRequestResponse({ description: 'Nombre de marca vacío o inválido.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  @ApiConflictResponse({ description: 'Ya existe una marca con ese nombre.' })
  createBrand(@Body() dto: CreateVehicleBrandDto) {
    return this.createBrandUseCase.execute(dto.name);
  }

  @Get('vehicle-models')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Lista modelos de vehículos (filtrable por brandId para cascada Marca -> Modelo)',
  })
  @ApiOkResponse({ description: 'Listado de modelos.' })
  @ApiBadRequestResponse({ description: 'brandId no es un UUID válido.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  @ApiNotFoundResponse({ description: 'Marca especificada en brandId no encontrada.' })
  listModels(@Query() query: ListVehicleModelsQueryDto) {
    return this.listModelsUseCase.execute(query.brandId);
  }

  @Post('vehicle-models')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary: 'Crea un nuevo modelo asociado a una marca existente',
  })
  @ApiCreatedResponse({ description: 'Modelo creado correctamente.' })
  @ApiBadRequestResponse({ description: 'brandId o nombre inválido.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  @ApiNotFoundResponse({ description: 'La marca indicada no existe.' })
  @ApiConflictResponse({ description: 'Ya existe ese modelo para la marca indicada.' })
  createModel(@Body() dto: CreateVehicleModelDto) {
    return this.createModelUseCase.execute(dto.brandId, dto.name);
  }
}
