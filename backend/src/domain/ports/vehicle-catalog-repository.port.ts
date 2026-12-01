import { VehicleBrand } from '../entities/vehicle-brand.entity';
import { VehicleModel } from '../entities/vehicle-model.entity';

export abstract class VehicleCatalogRepositoryPort {
  abstract findAllBrands(): Promise<VehicleBrand[]>;
  abstract findBrandById(id: string): Promise<VehicleBrand | null>;
  abstract findBrandByName(name: string): Promise<VehicleBrand | null>;
  abstract createBrand(name: string): Promise<VehicleBrand>;

  abstract findModels(brandId?: string): Promise<VehicleModel[]>;
  abstract findModelById(id: string): Promise<VehicleModel | null>;
  abstract findModelByBrandAndName(
    brandId: string,
    name: string,
  ): Promise<VehicleModel | null>;
  abstract createModel(brandId: string, name: string): Promise<VehicleModel>;
}
