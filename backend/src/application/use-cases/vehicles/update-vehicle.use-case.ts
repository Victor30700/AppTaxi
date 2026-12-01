import { User } from '../../../domain/entities/user.entity';
import { Vehicle } from '../../../domain/entities/vehicle.entity';
import { UserRole } from '../../../domain/enums/user-role.enum';
import { VehicleStatus } from '../../../domain/enums/vehicle-status.enum';
import {
  ConflictDomainException,
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { VehicleCatalogRepositoryPort } from '../../../domain/ports/vehicle-catalog-repository.port';
import { VehicleRepositoryPort } from '../../../domain/ports/vehicle-repository.port';
import {
  normalizeVehiclePlate,
  plateComparisonKey,
} from '../../../domain/value-objects/vehicle-plate.vo';
import { toVehicleView, VehicleView } from './vehicle-views';

export interface UpdateVehicleCommand {
  brandId?: string;
  modelId?: string;
  plate?: string;
  year?: number;
  color?: string;
  status?: VehicleStatus;
}

export class UpdateVehicleUseCase {
  constructor(
    private readonly vehicleRepo: VehicleRepositoryPort,
    private readonly catalogRepo: VehicleCatalogRepositoryPort,
  ) {}

  async execute(
    actor: User,
    vehicleId: string,
    command: UpdateVehicleCommand,
  ): Promise<VehicleView> {
    const existing = await this.vehicleRepo.findById(vehicleId);
    if (!existing) {
      throw new EntityNotFoundException('Vehículo', vehicleId);
    }

    const isAdmin = actor.role === UserRole.ADMIN;
    const isSameBranchAdmin =
      actor.role === UserRole.BRANCH_ADMIN &&
      existing.branchId === actor.branchId;

    if (!isAdmin && !isSameBranchAdmin) {
      throw new ForbiddenBranchScopeException();
    }

    const nextBrandId = command.brandId ?? existing.brandId;
    const nextModelId = command.modelId ?? existing.modelId;

    if (command.brandId !== undefined || command.modelId !== undefined) {
      const brand = await this.catalogRepo.findBrandById(nextBrandId);
      if (!brand) {
        throw new EntityNotFoundException('Marca de vehículo', nextBrandId);
      }
      const model = await this.catalogRepo.findModelById(nextModelId);
      if (!model) {
        throw new EntityNotFoundException('Modelo de vehículo', nextModelId);
      }
      if (model.brandId !== brand.id) {
        throw new ValidationDomainException(
          `El modelo "${model.name}" no pertenece a la marca "${brand.name}".`,
        );
      }
    }

    if (command.year !== undefined) {
      Vehicle.assertValidYear(command.year);
    }

    let normalizedPlate: string | undefined;
    if (command.plate !== undefined) {
      normalizedPlate = normalizeVehiclePlate(command.plate);
      const duplicate = await this.vehicleRepo.findByNormalizedPlate(
        plateComparisonKey(normalizedPlate),
      );
      if (duplicate && duplicate.id !== vehicleId) {
        throw new ConflictDomainException(
          `Ya existe otro vehículo registrado con la placa ${normalizedPlate}.`,
        );
      }
    }

    const updated = await this.vehicleRepo.update(vehicleId, {
      brandId: command.brandId,
      modelId: command.modelId,
      plate: normalizedPlate,
      year: command.year,
      color: command.color?.trim(),
      status: command.status,
    });

    return toVehicleView(updated);
  }
}
