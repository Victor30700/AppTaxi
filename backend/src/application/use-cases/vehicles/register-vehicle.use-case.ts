import { User } from '../../../domain/entities/user.entity';
import { Vehicle } from '../../../domain/entities/vehicle.entity';
import { UserRole } from '../../../domain/enums/user-role.enum';
import {
  ConflictDomainException,
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { BranchRepositoryPort } from '../../../domain/ports/branch-repository.port';
import { VehicleCatalogRepositoryPort } from '../../../domain/ports/vehicle-catalog-repository.port';
import { VehicleRepositoryPort } from '../../../domain/ports/vehicle-repository.port';
import {
  normalizeVehiclePlate,
  plateComparisonKey,
} from '../../../domain/value-objects/vehicle-plate.vo';
import { toVehicleView, VehicleView } from './vehicle-views';

export interface RegisterVehicleCommand {
  branchId?: string;
  brandId: string;
  modelId: string;
  plate: string;
  year: number;
  color: string;
}

export class RegisterVehicleUseCase {
  constructor(
    private readonly vehicleRepo: VehicleRepositoryPort,
    private readonly catalogRepo: VehicleCatalogRepositoryPort,
    private readonly branchRepo: BranchRepositoryPort,
  ) {}

  async execute(
    actor: User,
    command: RegisterVehicleCommand,
  ): Promise<VehicleView> {
    let targetBranchId: string;
    if (actor.role === UserRole.ADMIN) {
      if (!command.branchId) {
        throw new ForbiddenBranchScopeException(
          'El administrador general debe especificar el branchId del vehículo.',
        );
      }
      targetBranchId = command.branchId;
    } else if (actor.role === UserRole.BRANCH_ADMIN && actor.branchId) {
      if (command.branchId && command.branchId !== actor.branchId) {
        throw new ForbiddenBranchScopeException(
          'No puedes registrar vehículos en otra sucursal.',
        );
      }
      targetBranchId = actor.branchId;
    } else {
      throw new ForbiddenBranchScopeException();
    }

    const branch = await this.branchRepo.findById(targetBranchId);
    if (!branch) {
      throw new EntityNotFoundException('Sucursal', targetBranchId);
    }

    const brand = await this.catalogRepo.findBrandById(command.brandId);
    if (!brand) {
      throw new EntityNotFoundException('Marca de vehículo', command.brandId);
    }

    const model = await this.catalogRepo.findModelById(command.modelId);
    if (!model) {
      throw new EntityNotFoundException('Modelo de vehículo', command.modelId);
    }
    if (model.brandId !== brand.id) {
      throw new ValidationDomainException(
        `El modelo "${model.name}" no pertenece a la marca "${brand.name}".`,
      );
    }

    Vehicle.assertValidYear(command.year);
    const normalizedPlate = normalizeVehiclePlate(command.plate);
    const existingPlate = await this.vehicleRepo.findByNormalizedPlate(
      plateComparisonKey(normalizedPlate),
    );
    if (existingPlate) {
      throw new ConflictDomainException(
        `Ya existe un vehículo registrado con la placa ${normalizedPlate}.`,
      );
    }

    const created = await this.vehicleRepo.create({
      branchId: targetBranchId,
      brandId: brand.id,
      modelId: model.id,
      plate: normalizedPlate,
      year: command.year,
      color: command.color.trim(),
    });

    return toVehicleView(created);
  }
}
