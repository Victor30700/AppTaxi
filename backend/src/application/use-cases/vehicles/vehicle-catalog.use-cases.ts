import {
  ConflictDomainException,
  EntityNotFoundException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { VehicleCatalogRepositoryPort } from '../../../domain/ports/vehicle-catalog-repository.port';
import {
  toVehicleBrandView,
  toVehicleModelView,
  VehicleBrandView,
  VehicleModelView,
} from './vehicle-views';

export class ListVehicleBrandsUseCase {
  constructor(private readonly catalogRepo: VehicleCatalogRepositoryPort) {}

  async execute(): Promise<VehicleBrandView[]> {
    const brands = await this.catalogRepo.findAllBrands();
    return brands.map(toVehicleBrandView);
  }
}

export class CreateVehicleBrandUseCase {
  constructor(private readonly catalogRepo: VehicleCatalogRepositoryPort) {}

  async execute(name: string): Promise<VehicleBrandView> {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new ValidationDomainException('El nombre de la marca es obligatorio.');
    }

    const existing = await this.catalogRepo.findBrandByName(trimmed);
    if (existing) {
      throw new ConflictDomainException(
        `Ya existe la marca de vehículo "${existing.name}".`,
      );
    }

    const created = await this.catalogRepo.createBrand(trimmed);
    return toVehicleBrandView(created);
  }
}

export class ListVehicleModelsUseCase {
  constructor(private readonly catalogRepo: VehicleCatalogRepositoryPort) {}

  async execute(brandId?: string): Promise<VehicleModelView[]> {
    if (brandId) {
      const brand = await this.catalogRepo.findBrandById(brandId);
      if (!brand) {
        throw new EntityNotFoundException('Marca de vehículo', brandId);
      }
    }

    const models = await this.catalogRepo.findModels(brandId);
    return models.map(toVehicleModelView);
  }
}

export class CreateVehicleModelUseCase {
  constructor(private readonly catalogRepo: VehicleCatalogRepositoryPort) {}

  async execute(brandId: string, name: string): Promise<VehicleModelView> {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new ValidationDomainException('El nombre del modelo es obligatorio.');
    }

    const brand = await this.catalogRepo.findBrandById(brandId);
    if (!brand) {
      throw new EntityNotFoundException('Marca de vehículo', brandId);
    }

    const existing = await this.catalogRepo.findModelByBrandAndName(
      brandId,
      trimmed,
    );
    if (existing) {
      throw new ConflictDomainException(
        `Ya existe el modelo "${existing.name}" para la marca "${brand.name}".`,
      );
    }

    const created = await this.catalogRepo.createModel(brandId, trimmed);
    return toVehicleModelView(created);
  }
}
