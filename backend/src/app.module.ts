import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AppController } from './api/app.controller';
import { AuthController } from './api/controllers/auth.controller';
import { BranchesController } from './api/controllers/branches.controller';
import { DriversController } from './api/controllers/drivers.controller';
import { MobileUnitsController } from './api/controllers/mobile-units.controller';
import { PartnersController } from './api/controllers/partners.controller';
import { UploadsController } from './api/controllers/uploads.controller';
import { UsersController } from './api/controllers/users.controller';
import { VehicleCatalogController } from './api/controllers/vehicle-catalog.controller';
import { VehiclesController } from './api/controllers/vehicles.controller';
import { AllExceptionsFilter } from './api/filters/all-exceptions.filter';
import { RolesGuard } from './api/guards/roles.guard';
import { SupabaseAuthGuard } from './api/guards/supabase-auth.guard';
import { GetCurrentUserUseCase } from './application/use-cases/auth/get-current-user.use-case';
import { LoginUseCase } from './application/use-cases/auth/login.use-case';
import { RefreshTokenUseCase } from './application/use-cases/auth/refresh-token.use-case';
import { RegisterPassengerUseCase } from './application/use-cases/auth/register-passenger.use-case';
import { CreateBranchUseCase } from './application/use-cases/branches/create-branch.use-case';
import { ListBranchesUseCase } from './application/use-cases/branches/list-branches.use-case';
import { GetDriverDetailUseCase } from './application/use-cases/drivers/get-driver-detail.use-case';
import { ListDriversUseCase } from './application/use-cases/drivers/list-drivers.use-case';
import { RegisterDriverUseCase } from './application/use-cases/drivers/register-driver.use-case';
import { UpdateDriverUseCase } from './application/use-cases/drivers/update-driver.use-case';
import { VerifyDriverUseCase } from './application/use-cases/drivers/verify-driver.use-case';
import {
  CreateMobileGroupUseCase,
  CreateMobileTypeUseCase,
  GetAvailableMobileNumbersUseCase,
  ListMobileGroupsUseCase,
  ListMobileTypesUseCase,
} from './application/use-cases/mobile-units/mobile-catalog.use-cases';
import {
  CreateMobileUnitUseCase,
  GetMobileUnitDetailUseCase,
  ListMobileUnitsUseCase,
  UpdateMobileUnitUseCase,
} from './application/use-cases/mobile-units/mobile-unit.use-cases';
import {
  GetPartnerDetailUseCase,
  ListPartnersUseCase,
  RegisterPartnerUseCase,
  UpdatePartnerUseCase,
} from './application/use-cases/partners/partner.use-cases';
import {
  UploadDriverDocumentUseCase,
  UploadProfileAvatarUseCase,
  UploadVehiclePhotoUseCase,
} from './application/use-cases/uploads/upload-media.use-cases';
import { ChangeUserStatusUseCase } from './application/use-cases/users/change-user-status.use-case';
import { CreateBranchAdminUseCase } from './application/use-cases/users/create-branch-admin.use-case';
import { UpdateOwnProfileUseCase } from './application/use-cases/users/update-own-profile.use-case';
import {
  GetVehicleDetailUseCase,
  ListVehiclesUseCase,
} from './application/use-cases/vehicles/list-vehicles.use-case';
import { RegisterVehicleUseCase } from './application/use-cases/vehicles/register-vehicle.use-case';
import { UpdateVehicleUseCase } from './application/use-cases/vehicles/update-vehicle.use-case';
import {
  CreateVehicleBrandUseCase,
  CreateVehicleModelUseCase,
  ListVehicleBrandsUseCase,
  ListVehicleModelsUseCase,
} from './application/use-cases/vehicles/vehicle-catalog.use-cases';
import { AuthGatewayPort } from './domain/ports/auth-gateway.port';
import { BranchRepositoryPort } from './domain/ports/branch-repository.port';
import { DriverProfileRepositoryPort } from './domain/ports/driver-profile-repository.port';
import { ImageOptimizerPort } from './domain/ports/image-optimizer.port';
import { MediaStoragePort } from './domain/ports/media-storage.port';
import { MobileUnitRepositoryPort } from './domain/ports/mobile-unit-repository.port';
import { PartnerRepositoryPort } from './domain/ports/partner-repository.port';
import { PassengerProfileRepositoryPort } from './domain/ports/passenger-profile-repository.port';
import { UserRepositoryPort } from './domain/ports/user-repository.port';
import { VehicleCatalogRepositoryPort } from './domain/ports/vehicle-catalog-repository.port';
import { VehicleRepositoryPort } from './domain/ports/vehicle-repository.port';
import { SupabaseAuthAdapter } from './infrastructure/auth/supabase-auth.adapter';
import { DatabaseModule } from './infrastructure/database/database.module';
import { PgBranchRepository } from './infrastructure/database/repositories/pg-branch.repository';
import { PgDriverProfileRepository } from './infrastructure/database/repositories/pg-driver-profile.repository';
import { PgMobileUnitRepository } from './infrastructure/database/repositories/pg-mobile-unit.repository';
import { PgPartnerRepository } from './infrastructure/database/repositories/pg-partner.repository';
import { PgPassengerProfileRepository } from './infrastructure/database/repositories/pg-passenger-profile.repository';
import { PgUserRepository } from './infrastructure/database/repositories/pg-user.repository';
import { PgVehicleCatalogRepository } from './infrastructure/database/repositories/pg-vehicle-catalog.repository';
import { PgVehicleRepository } from './infrastructure/database/repositories/pg-vehicle.repository';
import { SharpImageOptimizerAdapter } from './infrastructure/media/sharp-image-optimizer.adapter';
import { SupabaseStorageAdapter } from './infrastructure/storage/supabase-storage.adapter';

@Module({
  imports: [DatabaseModule],
  controllers: [
    AppController,
    AuthController,
    BranchesController,
    UsersController,
    DriversController,
    VehicleCatalogController,
    VehiclesController,
    PartnersController,
    MobileUnitsController,
    UploadsController,
  ],
  providers: [
    // Bindings de Puertos (domain) -> Adaptadores (infrastructure)
    { provide: AuthGatewayPort, useClass: SupabaseAuthAdapter },
    { provide: BranchRepositoryPort, useClass: PgBranchRepository },
    { provide: UserRepositoryPort, useClass: PgUserRepository },
    {
      provide: DriverProfileRepositoryPort,
      useClass: PgDriverProfileRepository,
    },
    {
      provide: PassengerProfileRepositoryPort,
      useClass: PgPassengerProfileRepository,
    },
    {
      provide: VehicleCatalogRepositoryPort,
      useClass: PgVehicleCatalogRepository,
    },
    {
      provide: VehicleRepositoryPort,
      useClass: PgVehicleRepository,
    },
    {
      provide: PartnerRepositoryPort,
      useClass: PgPartnerRepository,
    },
    {
      provide: MobileUnitRepositoryPort,
      useClass: PgMobileUnitRepository,
    },
    { provide: MediaStoragePort, useClass: SupabaseStorageAdapter },
    { provide: ImageOptimizerPort, useClass: SharpImageOptimizerAdapter },

    // Casos de Uso (application)
    {
      provide: LoginUseCase,
      useFactory: (
        auth: AuthGatewayPort,
        users: UserRepositoryPort,
        branches: BranchRepositoryPort,
        drivers: DriverProfileRepositoryPort,
        passengers: PassengerProfileRepositoryPort,
        storage: MediaStoragePort,
      ) =>
        new LoginUseCase(auth, users, branches, drivers, passengers, storage),
      inject: [
        AuthGatewayPort,
        UserRepositoryPort,
        BranchRepositoryPort,
        DriverProfileRepositoryPort,
        PassengerProfileRepositoryPort,
        MediaStoragePort,
      ],
    },
    {
      provide: RegisterPassengerUseCase,
      useFactory: (
        auth: AuthGatewayPort,
        users: UserRepositoryPort,
        passengers: PassengerProfileRepositoryPort,
      ) => new RegisterPassengerUseCase(auth, users, passengers),
      inject: [
        AuthGatewayPort,
        UserRepositoryPort,
        PassengerProfileRepositoryPort,
      ],
    },
    {
      provide: RefreshTokenUseCase,
      useFactory: (
        auth: AuthGatewayPort,
        users: UserRepositoryPort,
        branches: BranchRepositoryPort,
        drivers: DriverProfileRepositoryPort,
        passengers: PassengerProfileRepositoryPort,
        storage: MediaStoragePort,
      ) =>
        new RefreshTokenUseCase(
          auth,
          users,
          branches,
          drivers,
          passengers,
          storage,
        ),
      inject: [
        AuthGatewayPort,
        UserRepositoryPort,
        BranchRepositoryPort,
        DriverProfileRepositoryPort,
        PassengerProfileRepositoryPort,
        MediaStoragePort,
      ],
    },
    {
      provide: GetCurrentUserUseCase,
      useFactory: (
        users: UserRepositoryPort,
        branches: BranchRepositoryPort,
        drivers: DriverProfileRepositoryPort,
        passengers: PassengerProfileRepositoryPort,
        storage: MediaStoragePort,
      ) =>
        new GetCurrentUserUseCase(
          users,
          branches,
          drivers,
          passengers,
          storage,
        ),
      inject: [
        UserRepositoryPort,
        BranchRepositoryPort,
        DriverProfileRepositoryPort,
        PassengerProfileRepositoryPort,
        MediaStoragePort,
      ],
    },
    {
      provide: CreateBranchUseCase,
      useFactory: (branches: BranchRepositoryPort) =>
        new CreateBranchUseCase(branches),
      inject: [BranchRepositoryPort],
    },
    {
      provide: ListBranchesUseCase,
      useFactory: (branches: BranchRepositoryPort) =>
        new ListBranchesUseCase(branches),
      inject: [BranchRepositoryPort],
    },
    {
      provide: CreateBranchAdminUseCase,
      useFactory: (
        auth: AuthGatewayPort,
        users: UserRepositoryPort,
        branches: BranchRepositoryPort,
      ) => new CreateBranchAdminUseCase(auth, users, branches),
      inject: [AuthGatewayPort, UserRepositoryPort, BranchRepositoryPort],
    },
    {
      provide: UpdateOwnProfileUseCase,
      useFactory: (users: UserRepositoryPort, auth: AuthGatewayPort) =>
        new UpdateOwnProfileUseCase(users, auth),
      inject: [UserRepositoryPort, AuthGatewayPort],
    },
    {
      provide: ChangeUserStatusUseCase,
      useFactory: (users: UserRepositoryPort, auth: AuthGatewayPort) =>
        new ChangeUserStatusUseCase(users, auth),
      inject: [UserRepositoryPort, AuthGatewayPort],
    },
    {
      provide: RegisterDriverUseCase,
      useFactory: (
        auth: AuthGatewayPort,
        users: UserRepositoryPort,
        branches: BranchRepositoryPort,
        drivers: DriverProfileRepositoryPort,
        storage: MediaStoragePort,
      ) =>
        new RegisterDriverUseCase(auth, users, branches, drivers, storage),
      inject: [
        AuthGatewayPort,
        UserRepositoryPort,
        BranchRepositoryPort,
        DriverProfileRepositoryPort,
        MediaStoragePort,
      ],
    },
    {
      provide: ListDriversUseCase,
      useFactory: (drivers: DriverProfileRepositoryPort) =>
        new ListDriversUseCase(drivers),
      inject: [DriverProfileRepositoryPort],
    },
    {
      provide: GetDriverDetailUseCase,
      useFactory: (
        drivers: DriverProfileRepositoryPort,
        storage: MediaStoragePort,
      ) => new GetDriverDetailUseCase(drivers, storage),
      inject: [DriverProfileRepositoryPort, MediaStoragePort],
    },
    {
      provide: UpdateDriverUseCase,
      useFactory: (
        users: UserRepositoryPort,
        drivers: DriverProfileRepositoryPort,
        branches: BranchRepositoryPort,
        storage: MediaStoragePort,
        auth: AuthGatewayPort,
      ) => new UpdateDriverUseCase(users, drivers, branches, storage, auth),
      inject: [
        UserRepositoryPort,
        DriverProfileRepositoryPort,
        BranchRepositoryPort,
        MediaStoragePort,
        AuthGatewayPort,
      ],
    },
    {
      provide: VerifyDriverUseCase,
      useFactory: (
        drivers: DriverProfileRepositoryPort,
        storage: MediaStoragePort,
      ) => new VerifyDriverUseCase(drivers, storage),
      inject: [DriverProfileRepositoryPort, MediaStoragePort],
    },
    {
      provide: UploadProfileAvatarUseCase,
      useFactory: (
        users: UserRepositoryPort,
        storage: MediaStoragePort,
        optimizer: ImageOptimizerPort,
      ) => new UploadProfileAvatarUseCase(users, storage, optimizer),
      inject: [UserRepositoryPort, MediaStoragePort, ImageOptimizerPort],
    },
    {
      provide: UploadDriverDocumentUseCase,
      useFactory: (
        drivers: DriverProfileRepositoryPort,
        storage: MediaStoragePort,
        optimizer: ImageOptimizerPort,
      ) => new UploadDriverDocumentUseCase(drivers, storage, optimizer),
      inject: [
        DriverProfileRepositoryPort,
        MediaStoragePort,
        ImageOptimizerPort,
      ],
    },
    {
      provide: UploadVehiclePhotoUseCase,
      useFactory: (
        vehicles: VehicleRepositoryPort,
        mobileUnits: MobileUnitRepositoryPort,
        storage: MediaStoragePort,
        optimizer: ImageOptimizerPort,
      ) =>
        new UploadVehiclePhotoUseCase(vehicles, mobileUnits, storage, optimizer),
      inject: [
        VehicleRepositoryPort,
        MobileUnitRepositoryPort,
        MediaStoragePort,
        ImageOptimizerPort,
      ],
    },
    {
      provide: ListVehicleBrandsUseCase,
      useFactory: (catalog: VehicleCatalogRepositoryPort) =>
        new ListVehicleBrandsUseCase(catalog),
      inject: [VehicleCatalogRepositoryPort],
    },
    {
      provide: CreateVehicleBrandUseCase,
      useFactory: (catalog: VehicleCatalogRepositoryPort) =>
        new CreateVehicleBrandUseCase(catalog),
      inject: [VehicleCatalogRepositoryPort],
    },
    {
      provide: ListVehicleModelsUseCase,
      useFactory: (catalog: VehicleCatalogRepositoryPort) =>
        new ListVehicleModelsUseCase(catalog),
      inject: [VehicleCatalogRepositoryPort],
    },
    {
      provide: CreateVehicleModelUseCase,
      useFactory: (catalog: VehicleCatalogRepositoryPort) =>
        new CreateVehicleModelUseCase(catalog),
      inject: [VehicleCatalogRepositoryPort],
    },
    {
      provide: RegisterVehicleUseCase,
      useFactory: (
        vehicles: VehicleRepositoryPort,
        catalog: VehicleCatalogRepositoryPort,
        branches: BranchRepositoryPort,
      ) => new RegisterVehicleUseCase(vehicles, catalog, branches),
      inject: [
        VehicleRepositoryPort,
        VehicleCatalogRepositoryPort,
        BranchRepositoryPort,
      ],
    },
    {
      provide: ListVehiclesUseCase,
      useFactory: (vehicles: VehicleRepositoryPort) =>
        new ListVehiclesUseCase(vehicles),
      inject: [VehicleRepositoryPort],
    },
    {
      provide: GetVehicleDetailUseCase,
      useFactory: (vehicles: VehicleRepositoryPort) =>
        new GetVehicleDetailUseCase(vehicles),
      inject: [VehicleRepositoryPort],
    },
    {
      provide: UpdateVehicleUseCase,
      useFactory: (
        vehicles: VehicleRepositoryPort,
        catalog: VehicleCatalogRepositoryPort,
      ) => new UpdateVehicleUseCase(vehicles, catalog),
      inject: [VehicleRepositoryPort, VehicleCatalogRepositoryPort],
    },
    {
      provide: RegisterPartnerUseCase,
      useFactory: (
        partners: PartnerRepositoryPort,
        branches: BranchRepositoryPort,
      ) => new RegisterPartnerUseCase(partners, branches),
      inject: [PartnerRepositoryPort, BranchRepositoryPort],
    },
    {
      provide: ListPartnersUseCase,
      useFactory: (partners: PartnerRepositoryPort) =>
        new ListPartnersUseCase(partners),
      inject: [PartnerRepositoryPort],
    },
    {
      provide: GetPartnerDetailUseCase,
      useFactory: (partners: PartnerRepositoryPort) =>
        new GetPartnerDetailUseCase(partners),
      inject: [PartnerRepositoryPort],
    },
    {
      provide: UpdatePartnerUseCase,
      useFactory: (partners: PartnerRepositoryPort) =>
        new UpdatePartnerUseCase(partners),
      inject: [PartnerRepositoryPort],
    },
    {
      provide: ListMobileGroupsUseCase,
      useFactory: (mobileUnits: MobileUnitRepositoryPort) =>
        new ListMobileGroupsUseCase(mobileUnits),
      inject: [MobileUnitRepositoryPort],
    },
    {
      provide: CreateMobileGroupUseCase,
      useFactory: (mobileUnits: MobileUnitRepositoryPort) =>
        new CreateMobileGroupUseCase(mobileUnits),
      inject: [MobileUnitRepositoryPort],
    },
    {
      provide: ListMobileTypesUseCase,
      useFactory: (mobileUnits: MobileUnitRepositoryPort) =>
        new ListMobileTypesUseCase(mobileUnits),
      inject: [MobileUnitRepositoryPort],
    },
    {
      provide: CreateMobileTypeUseCase,
      useFactory: (mobileUnits: MobileUnitRepositoryPort) =>
        new CreateMobileTypeUseCase(mobileUnits),
      inject: [MobileUnitRepositoryPort],
    },
    {
      provide: GetAvailableMobileNumbersUseCase,
      useFactory: (
        mobileUnits: MobileUnitRepositoryPort,
        branches: BranchRepositoryPort,
      ) => new GetAvailableMobileNumbersUseCase(mobileUnits, branches),
      inject: [MobileUnitRepositoryPort, BranchRepositoryPort],
    },
    {
      provide: CreateMobileUnitUseCase,
      useFactory: (
        mobileUnits: MobileUnitRepositoryPort,
        branches: BranchRepositoryPort,
        drivers: DriverProfileRepositoryPort,
        vehicles: VehicleRepositoryPort,
        partners: PartnerRepositoryPort,
      ) =>
        new CreateMobileUnitUseCase(
          mobileUnits,
          branches,
          drivers,
          vehicles,
          partners,
        ),
      inject: [
        MobileUnitRepositoryPort,
        BranchRepositoryPort,
        DriverProfileRepositoryPort,
        VehicleRepositoryPort,
        PartnerRepositoryPort,
      ],
    },
    {
      provide: ListMobileUnitsUseCase,
      useFactory: (mobileUnits: MobileUnitRepositoryPort) =>
        new ListMobileUnitsUseCase(mobileUnits),
      inject: [MobileUnitRepositoryPort],
    },
    {
      provide: GetMobileUnitDetailUseCase,
      useFactory: (mobileUnits: MobileUnitRepositoryPort) =>
        new GetMobileUnitDetailUseCase(mobileUnits),
      inject: [MobileUnitRepositoryPort],
    },
    {
      provide: UpdateMobileUnitUseCase,
      useFactory: (
        mobileUnits: MobileUnitRepositoryPort,
        drivers: DriverProfileRepositoryPort,
        vehicles: VehicleRepositoryPort,
        partners: PartnerRepositoryPort,
      ) =>
        new UpdateMobileUnitUseCase(
          mobileUnits,
          drivers,
          vehicles,
          partners,
        ),
      inject: [
        MobileUnitRepositoryPort,
        DriverProfileRepositoryPort,
        VehicleRepositoryPort,
        PartnerRepositoryPort,
      ],
    },

    // Seguridad y Filtros Globales (api)
    { provide: APP_GUARD, useClass: SupabaseAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
