import { User } from '../../../domain/entities/user.entity';
import { UserRole } from '../../../domain/enums/user-role.enum';
import { VehicleStatus } from '../../../domain/enums/vehicle-status.enum';
import {
  EntityNotFoundException,
  ForbiddenBranchScopeException,
} from '../../../domain/exceptions/domain.exception';
import { VehicleRepositoryPort } from '../../../domain/ports/vehicle-repository.port';
import { toVehicleView, VehicleView } from './vehicle-views';

export interface ListVehiclesQuery {
  branchId?: string;
  status?: VehicleStatus;
  onlyAvailable?: boolean;
  brandId?: string;
  modelId?: string;
  search?: string;
  limit?: number;
}

export class ListVehiclesUseCase {
  constructor(private readonly vehicleRepo: VehicleRepositoryPort) {}

  async execute(actor: User, query: ListVehiclesQuery): Promise<VehicleView[]> {
    let scopedBranchId: string | undefined;

    if (actor.role === UserRole.ADMIN) {
      scopedBranchId = query.branchId;
    } else if (actor.role === UserRole.BRANCH_ADMIN && actor.branchId) {
      scopedBranchId = actor.branchId;
    } else {
      throw new ForbiddenBranchScopeException();
    }

    const vehicles = await this.vehicleRepo.findAll({
      branchId: scopedBranchId,
      status: query.status,
      onlyAvailable: query.onlyAvailable,
      brandId: query.brandId,
      modelId: query.modelId,
      search: query.search?.trim() || undefined,
      limit: query.limit,
    });

    return vehicles.map(toVehicleView);
  }
}

export class GetVehicleDetailUseCase {
  constructor(private readonly vehicleRepo: VehicleRepositoryPort) {}

  async execute(actor: User, vehicleId: string): Promise<VehicleView> {
    const vehicle = await this.vehicleRepo.findById(vehicleId);
    if (!vehicle) {
      throw new EntityNotFoundException('Vehículo', vehicleId);
    }

    const isAdmin = actor.role === UserRole.ADMIN;
    const isSameBranchAdmin =
      actor.role === UserRole.BRANCH_ADMIN &&
      vehicle.branchId === actor.branchId;

    if (!isAdmin && !isSameBranchAdmin) {
      throw new ForbiddenBranchScopeException();
    }

    return toVehicleView(vehicle);
  }
}
