import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AppController } from './api/app.controller';
import { AuthController } from './api/controllers/auth.controller';
import { BranchesController } from './api/controllers/branches.controller';
import { DriversController } from './api/controllers/drivers.controller';
import { InternalVerificationsController } from './api/controllers/internal-verifications.controller';
import { KardexController } from './api/controllers/kardex.controller';
import { MobileUnitsController } from './api/controllers/mobile-units.controller';
import { PartnersController } from './api/controllers/partners.controller';
import { ShiftsController } from './api/controllers/shifts.controller';
import { SystemSettingsController } from './api/controllers/system-settings.controller';
import { UploadsController } from './api/controllers/uploads.controller';
import { UsersController } from './api/controllers/users.controller';
import { VehicleCatalogController } from './api/controllers/vehicle-catalog.controller';
import { VehiclesController } from './api/controllers/vehicles.controller';
import { ZonesController } from './api/controllers/zones.controller';
import { AllExceptionsFilter } from './api/filters/all-exceptions.filter';
import { RolesGuard } from './api/guards/roles.guard';
import { SupabaseAuthGuard } from './api/guards/supabase-auth.guard';
import { WorkerApiKeyGuard } from './api/guards/worker-api-key.guard';
import { ChangePasswordUseCase } from './application/use-cases/auth/change-password.use-case';
import { ForgotPasswordUseCase } from './application/use-cases/auth/forgot-password.use-case';
import { GetCurrentUserUseCase } from './application/use-cases/auth/get-current-user.use-case';
import { LoginUseCase } from './application/use-cases/auth/login.use-case';
import { RefreshTokenUseCase } from './application/use-cases/auth/refresh-token.use-case';
import { RegisterPassengerUseCase } from './application/use-cases/auth/register-passenger.use-case';
import { ResetPasswordUseCase } from './application/use-cases/auth/reset-password.use-case';
import { CreateBranchUseCase } from './application/use-cases/branches/create-branch.use-case';
import { ListBranchesUseCase } from './application/use-cases/branches/list-branches.use-case';
import { GetDriverDetailUseCase } from './application/use-cases/drivers/get-driver-detail.use-case';
import { ListDriversUseCase } from './application/use-cases/drivers/list-drivers.use-case';
import { RegisterDriverUseCase } from './application/use-cases/drivers/register-driver.use-case';
import { UpdateDriverUseCase } from './application/use-cases/drivers/update-driver.use-case';
import { VerifyDriverUseCase } from './application/use-cases/drivers/verify-driver.use-case';
import {
  GetDriverKardexByDriverUseCase,
  ListDriverKardexUseCase,
} from './application/use-cases/kardex/driver-kardex.use-case';
import {
  ExportDriverKardexPdfUseCase,
  ExportVehicleKardexPdfUseCase,
} from './application/use-cases/kardex/export-kardex-pdf.use-cases';
import {
  GetVehicleKardexByPlateUseCase,
  ListVehicleKardexUseCase,
} from './application/use-cases/kardex/vehicle-kardex.use-cases';
import {
  CreateMobileGroupUseCase,
  CreateMobileTypeUseCase,
  GetAvailableMobileNumbersUseCase,
  ListMobileGroupsUseCase,
  ListMobileTypesUseCase,
  UpdateMobileGroupUseCase,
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
import { ListBranchAdminsUseCase } from './application/use-cases/users/list-branch-admins.use-case';
import { UpdateOwnProfileUseCase } from './application/use-cases/users/update-own-profile.use-case';
import {
  GetVehicleDetailUseCase,
  ListVehiclesUseCase,
} from './application/use-cases/vehicles/list-vehicles.use-case';
import { RegisterVehicleUseCase } from './application/use-cases/vehicles/register-vehicle.use-case';
import { UpdateVehicleUseCase } from './application/use-cases/vehicles/update-vehicle.use-case';
import { VerifyVehiclePlateUseCase } from './application/use-cases/vehicles/verify-vehicle-plate.use-case';
import {
  CreateVehicleBrandUseCase,
  CreateVehicleModelUseCase,
  ListVehicleBrandsUseCase,
  ListVehicleModelsUseCase,
} from './application/use-cases/vehicles/vehicle-catalog.use-cases';
import {
  CreateShiftAssignmentUseCase,
  CreateShiftTemplateUseCase,
  DeleteShiftAssignmentUseCase,
  GenerateShiftScheduleUseCase,
  GetCurrentActiveShiftsUseCase,
  GetShiftCalendarUseCase,
  ListShiftTemplatesUseCase,
  UpdateShiftAssignmentUseCase,
  UpdateShiftTemplateUseCase,
} from './application/use-cases/shifts/shift.use-cases';
import {
  CreateZoneUseCase,
  DeleteZoneUseCase,
  GetZoneByIdUseCase,
  ListZonesUseCase,
  LookupZoneByPointUseCase,
  UpdateZoneUseCase,
} from './application/use-cases/zones/zone.use-cases';
import {
  ListPendingDriverCiVerificationsUseCase,
  ListPendingPlateVerificationsUseCase,
  RecordDriverCiVerificationResultUseCase,
  RecordPlateVerificationResultUseCase,
} from './application/use-cases/verifications/internal-verification.use-cases';
import {
  GetPublicSystemSettingsUseCase,
  GetSystemMapConfigUseCase,
  UpdateSystemBrandingUseCase,
  UploadSystemLogoUseCase,
} from './application/use-cases/system-settings/system-settings.use-cases';
import { AuthGatewayPort } from './domain/ports/auth-gateway.port';
import { BranchRepositoryPort } from './domain/ports/branch-repository.port';
import { DriverProfileRepositoryPort } from './domain/ports/driver-profile-repository.port';
import { EmailSenderPort } from './domain/ports/email-sender.port';
import { ImageOptimizerPort } from './domain/ports/image-optimizer.port';
import { KardexPdfGeneratorPort } from './domain/ports/kardex-pdf-generator.port';
import { KardexRepositoryPort } from './domain/ports/kardex-repository.port';
import { MediaStoragePort } from './domain/ports/media-storage.port';
import { MobileUnitRepositoryPort } from './domain/ports/mobile-unit-repository.port';
import { PartnerRepositoryPort } from './domain/ports/partner-repository.port';
import { PassengerProfileRepositoryPort } from './domain/ports/passenger-profile-repository.port';
import { PasswordResetRepositoryPort } from './domain/ports/password-reset-repository.port';
import { ShiftRepositoryPort } from './domain/ports/shift-repository.port';
import { SystemSettingsRepositoryPort } from './domain/ports/system-settings-repository.port';
import { UserRepositoryPort } from './domain/ports/user-repository.port';
import { VehicleCatalogRepositoryPort } from './domain/ports/vehicle-catalog-repository.port';
import { VehicleRepositoryPort } from './domain/ports/vehicle-repository.port';
import { ZoneRepositoryPort } from './domain/ports/zone-repository.port';
import { SupabaseAuthAdapter } from './infrastructure/auth/supabase-auth.adapter';
import { DatabaseModule } from './infrastructure/database/database.module';
import { PgBranchRepository } from './infrastructure/database/repositories/pg-branch.repository';
import { PgDriverProfileRepository } from './infrastructure/database/repositories/pg-driver-profile.repository';
import { PgKardexRepository } from './infrastructure/database/repositories/pg-kardex.repository';
import { PgMobileUnitRepository } from './infrastructure/database/repositories/pg-mobile-unit.repository';
import { PgPartnerRepository } from './infrastructure/database/repositories/pg-partner.repository';
import { PgPassengerProfileRepository } from './infrastructure/database/repositories/pg-passenger-profile.repository';
import { PgPasswordResetRepository } from './infrastructure/database/repositories/pg-password-reset.repository';
import { PgShiftRepository } from './infrastructure/database/repositories/pg-shift.repository';
import { PgSystemSettingsRepository } from './infrastructure/database/repositories/pg-system-settings.repository';
import { PgUserRepository } from './infrastructure/database/repositories/pg-user.repository';
import { PgVehicleCatalogRepository } from './infrastructure/database/repositories/pg-vehicle-catalog.repository';
import { PgVehicleRepository } from './infrastructure/database/repositories/pg-vehicle.repository';
import { PgZoneRepository } from './infrastructure/database/repositories/pg-zone.repository';
import { BrevoEmailAdapter } from './infrastructure/email/brevo-email.adapter';
import { SharpImageOptimizerAdapter } from './infrastructure/media/sharp-image-optimizer.adapter';
import { PdfmakeKardexPdfAdapter } from './infrastructure/pdf/pdfmake-kardex-pdf.adapter';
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
    KardexController,
    UploadsController,
    ZonesController,
    ShiftsController,
    SystemSettingsController,
    InternalVerificationsController,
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
    {
      provide: KardexRepositoryPort,
      useClass: PgKardexRepository,
    },
    {
      provide: ZoneRepositoryPort,
      useClass: PgZoneRepository,
    },
    {
      provide: ShiftRepositoryPort,
      useClass: PgShiftRepository,
    },
    {
      provide: SystemSettingsRepositoryPort,
      useClass: PgSystemSettingsRepository,
    },
    { provide: MediaStoragePort, useClass: SupabaseStorageAdapter },
    { provide: ImageOptimizerPort, useClass: SharpImageOptimizerAdapter },
    {
      provide: PasswordResetRepositoryPort,
      useClass: PgPasswordResetRepository,
    },
    { provide: EmailSenderPort, useClass: BrevoEmailAdapter },
    { provide: KardexPdfGeneratorPort, useClass: PdfmakeKardexPdfAdapter },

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
      provide: ChangePasswordUseCase,
      useFactory: (auth: AuthGatewayPort, users: UserRepositoryPort) =>
        new ChangePasswordUseCase(auth, users),
      inject: [AuthGatewayPort, UserRepositoryPort],
    },
    {
      provide: ForgotPasswordUseCase,
      useFactory: (
        users: UserRepositoryPort,
        passwordResets: PasswordResetRepositoryPort,
        emailSender: EmailSenderPort,
      ) => new ForgotPasswordUseCase(users, passwordResets, emailSender),
      inject: [
        UserRepositoryPort,
        PasswordResetRepositoryPort,
        EmailSenderPort,
      ],
    },
    {
      provide: ResetPasswordUseCase,
      useFactory: (
        auth: AuthGatewayPort,
        users: UserRepositoryPort,
        passwordResets: PasswordResetRepositoryPort,
      ) => new ResetPasswordUseCase(auth, users, passwordResets),
      inject: [
        AuthGatewayPort,
        UserRepositoryPort,
        PasswordResetRepositoryPort,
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
        emailSender: EmailSenderPort,
      ) => new CreateBranchAdminUseCase(auth, users, branches, emailSender),
      inject: [
        AuthGatewayPort,
        UserRepositoryPort,
        BranchRepositoryPort,
        EmailSenderPort,
      ],
    },
    {
      provide: ListBranchAdminsUseCase,
      useFactory: (users: UserRepositoryPort) =>
        new ListBranchAdminsUseCase(users),
      inject: [UserRepositoryPort],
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
        emailSender: EmailSenderPort,
      ) =>
        new RegisterDriverUseCase(
          auth,
          users,
          branches,
          drivers,
          storage,
          emailSender,
        ),
      inject: [
        AuthGatewayPort,
        UserRepositoryPort,
        BranchRepositoryPort,
        DriverProfileRepositoryPort,
        MediaStoragePort,
        EmailSenderPort,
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
        mobileUnits: MobileUnitRepositoryPort,
      ) =>
        new UpdateDriverUseCase(
          users,
          drivers,
          branches,
          storage,
          auth,
          mobileUnits,
        ),
      inject: [
        UserRepositoryPort,
        DriverProfileRepositoryPort,
        BranchRepositoryPort,
        MediaStoragePort,
        AuthGatewayPort,
        MobileUnitRepositoryPort,
      ],
    },
    {
      provide: VerifyDriverUseCase,
      useFactory: (
        drivers: DriverProfileRepositoryPort,
        storage: MediaStoragePort,
        mobileUnits: MobileUnitRepositoryPort,
      ) => new VerifyDriverUseCase(drivers, storage, mobileUnits),
      inject: [
        DriverProfileRepositoryPort,
        MediaStoragePort,
        MobileUnitRepositoryPort,
      ],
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
        mobileUnits: MobileUnitRepositoryPort,
        storage: MediaStoragePort,
        optimizer: ImageOptimizerPort,
      ) =>
        new UploadDriverDocumentUseCase(drivers, mobileUnits, storage, optimizer),
      inject: [
        DriverProfileRepositoryPort,
        MobileUnitRepositoryPort,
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
        mobileUnits: MobileUnitRepositoryPort,
      ) => new UpdateVehicleUseCase(vehicles, catalog, mobileUnits),
      inject: [
        VehicleRepositoryPort,
        VehicleCatalogRepositoryPort,
        MobileUnitRepositoryPort,
      ],
    },
    {
      provide: VerifyVehiclePlateUseCase,
      useFactory: (
        vehicles: VehicleRepositoryPort,
        mobileUnits: MobileUnitRepositoryPort,
      ) => new VerifyVehiclePlateUseCase(vehicles, mobileUnits),
      inject: [VehicleRepositoryPort, MobileUnitRepositoryPort],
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
      provide: UpdateMobileGroupUseCase,
      useFactory: (mobileUnits: MobileUnitRepositoryPort) =>
        new UpdateMobileGroupUseCase(mobileUnits),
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
    {
      provide: ListVehicleKardexUseCase,
      useFactory: (kardex: KardexRepositoryPort) =>
        new ListVehicleKardexUseCase(kardex),
      inject: [KardexRepositoryPort],
    },
    {
      provide: GetVehicleKardexByPlateUseCase,
      useFactory: (
        vehicles: VehicleRepositoryPort,
        mobileUnits: MobileUnitRepositoryPort,
        kardex: KardexRepositoryPort,
      ) => new GetVehicleKardexByPlateUseCase(vehicles, mobileUnits, kardex),
      inject: [
        VehicleRepositoryPort,
        MobileUnitRepositoryPort,
        KardexRepositoryPort,
      ],
    },
    {
      provide: ListDriverKardexUseCase,
      useFactory: (kardex: KardexRepositoryPort, storage: MediaStoragePort) =>
        new ListDriverKardexUseCase(kardex, storage),
      inject: [KardexRepositoryPort, MediaStoragePort],
    },
    {
      provide: GetDriverKardexByDriverUseCase,
      useFactory: (
        drivers: DriverProfileRepositoryPort,
        mobileUnits: MobileUnitRepositoryPort,
        kardex: KardexRepositoryPort,
        storage: MediaStoragePort,
      ) =>
        new GetDriverKardexByDriverUseCase(
          drivers,
          mobileUnits,
          kardex,
          storage,
        ),
      inject: [
        DriverProfileRepositoryPort,
        MobileUnitRepositoryPort,
        KardexRepositoryPort,
        MediaStoragePort,
      ],
    },
    {
      provide: ExportVehicleKardexPdfUseCase,
      useFactory: (
        vehicles: VehicleRepositoryPort,
        mobileUnits: MobileUnitRepositoryPort,
        kardex: KardexRepositoryPort,
        branches: BranchRepositoryPort,
        pdfGenerator: KardexPdfGeneratorPort,
        systemSettings: SystemSettingsRepositoryPort,
        storage: MediaStoragePort,
      ) =>
        new ExportVehicleKardexPdfUseCase(
          vehicles,
          mobileUnits,
          kardex,
          branches,
          pdfGenerator,
          systemSettings,
          storage,
        ),
      inject: [
        VehicleRepositoryPort,
        MobileUnitRepositoryPort,
        KardexRepositoryPort,
        BranchRepositoryPort,
        KardexPdfGeneratorPort,
        SystemSettingsRepositoryPort,
        MediaStoragePort,
      ],
    },
    {
      provide: ExportDriverKardexPdfUseCase,
      useFactory: (
        drivers: DriverProfileRepositoryPort,
        mobileUnits: MobileUnitRepositoryPort,
        kardex: KardexRepositoryPort,
        branches: BranchRepositoryPort,
        pdfGenerator: KardexPdfGeneratorPort,
        systemSettings: SystemSettingsRepositoryPort,
        storage: MediaStoragePort,
      ) =>
        new ExportDriverKardexPdfUseCase(
          drivers,
          mobileUnits,
          kardex,
          branches,
          pdfGenerator,
          systemSettings,
          storage,
        ),
      inject: [
        DriverProfileRepositoryPort,
        MobileUnitRepositoryPort,
        KardexRepositoryPort,
        BranchRepositoryPort,
        KardexPdfGeneratorPort,
        SystemSettingsRepositoryPort,
        MediaStoragePort,
      ],
    },
    {
      provide: ListZonesUseCase,
      useFactory: (zones: ZoneRepositoryPort) => new ListZonesUseCase(zones),
      inject: [ZoneRepositoryPort],
    },
    {
      provide: GetZoneByIdUseCase,
      useFactory: (zones: ZoneRepositoryPort) => new GetZoneByIdUseCase(zones),
      inject: [ZoneRepositoryPort],
    },
    {
      provide: CreateZoneUseCase,
      useFactory: (
        zones: ZoneRepositoryPort,
        branches: BranchRepositoryPort,
      ) => new CreateZoneUseCase(zones, branches),
      inject: [ZoneRepositoryPort, BranchRepositoryPort],
    },
    {
      provide: UpdateZoneUseCase,
      useFactory: (zones: ZoneRepositoryPort) => new UpdateZoneUseCase(zones),
      inject: [ZoneRepositoryPort],
    },
    {
      provide: DeleteZoneUseCase,
      useFactory: (zones: ZoneRepositoryPort) => new DeleteZoneUseCase(zones),
      inject: [ZoneRepositoryPort],
    },
    {
      provide: LookupZoneByPointUseCase,
      useFactory: (zones: ZoneRepositoryPort) =>
        new LookupZoneByPointUseCase(zones),
      inject: [ZoneRepositoryPort],
    },
    {
      provide: ListShiftTemplatesUseCase,
      useFactory: (
        shifts: ShiftRepositoryPort,
        branches: BranchRepositoryPort,
      ) => new ListShiftTemplatesUseCase(shifts, branches),
      inject: [ShiftRepositoryPort, BranchRepositoryPort],
    },
    {
      provide: CreateShiftTemplateUseCase,
      useFactory: (
        shifts: ShiftRepositoryPort,
        branches: BranchRepositoryPort,
      ) => new CreateShiftTemplateUseCase(shifts, branches),
      inject: [ShiftRepositoryPort, BranchRepositoryPort],
    },
    {
      provide: UpdateShiftTemplateUseCase,
      useFactory: (shifts: ShiftRepositoryPort) =>
        new UpdateShiftTemplateUseCase(shifts),
      inject: [ShiftRepositoryPort],
    },
    {
      provide: GetShiftCalendarUseCase,
      useFactory: (
        shifts: ShiftRepositoryPort,
        branches: BranchRepositoryPort,
      ) => new GetShiftCalendarUseCase(shifts, branches),
      inject: [ShiftRepositoryPort, BranchRepositoryPort],
    },
    {
      provide: GenerateShiftScheduleUseCase,
      useFactory: (
        shifts: ShiftRepositoryPort,
        branches: BranchRepositoryPort,
        mobileUnits: MobileUnitRepositoryPort,
      ) => new GenerateShiftScheduleUseCase(shifts, branches, mobileUnits),
      inject: [
        ShiftRepositoryPort,
        BranchRepositoryPort,
        MobileUnitRepositoryPort,
      ],
    },
    {
      provide: CreateShiftAssignmentUseCase,
      useFactory: (
        shifts: ShiftRepositoryPort,
        mobileUnits: MobileUnitRepositoryPort,
      ) => new CreateShiftAssignmentUseCase(shifts, mobileUnits),
      inject: [ShiftRepositoryPort, MobileUnitRepositoryPort],
    },
    {
      provide: UpdateShiftAssignmentUseCase,
      useFactory: (
        shifts: ShiftRepositoryPort,
        mobileUnits: MobileUnitRepositoryPort,
      ) => new UpdateShiftAssignmentUseCase(shifts, mobileUnits),
      inject: [ShiftRepositoryPort, MobileUnitRepositoryPort],
    },
    {
      provide: DeleteShiftAssignmentUseCase,
      useFactory: (shifts: ShiftRepositoryPort) =>
        new DeleteShiftAssignmentUseCase(shifts),
      inject: [ShiftRepositoryPort],
    },
    {
      provide: GetCurrentActiveShiftsUseCase,
      useFactory: (
        shifts: ShiftRepositoryPort,
        branches: BranchRepositoryPort,
      ) => new GetCurrentActiveShiftsUseCase(shifts, branches),
      inject: [ShiftRepositoryPort, BranchRepositoryPort],
    },
    {
      provide: ListPendingPlateVerificationsUseCase,
      useFactory: (vehicles: VehicleRepositoryPort) =>
        new ListPendingPlateVerificationsUseCase(vehicles),
      inject: [VehicleRepositoryPort],
    },
    {
      provide: ListPendingDriverCiVerificationsUseCase,
      useFactory: (
        drivers: DriverProfileRepositoryPort,
        mediaStorage: MediaStoragePort,
      ) => new ListPendingDriverCiVerificationsUseCase(drivers, mediaStorage),
      inject: [DriverProfileRepositoryPort, MediaStoragePort],
    },
    {
      provide: RecordPlateVerificationResultUseCase,
      useFactory: (
        vehicles: VehicleRepositoryPort,
        mobileUnits: MobileUnitRepositoryPort,
      ) => new RecordPlateVerificationResultUseCase(vehicles, mobileUnits),
      inject: [VehicleRepositoryPort, MobileUnitRepositoryPort],
    },
    {
      provide: RecordDriverCiVerificationResultUseCase,
      useFactory: (
        drivers: DriverProfileRepositoryPort,
        mobileUnits: MobileUnitRepositoryPort,
      ) => new RecordDriverCiVerificationResultUseCase(drivers, mobileUnits),
      inject: [DriverProfileRepositoryPort, MobileUnitRepositoryPort],
    },
    {
      provide: GetPublicSystemSettingsUseCase,
      useFactory: (settings: SystemSettingsRepositoryPort) =>
        new GetPublicSystemSettingsUseCase(settings),
      inject: [SystemSettingsRepositoryPort],
    },
    {
      provide: GetSystemMapConfigUseCase,
      useFactory: (settings: SystemSettingsRepositoryPort) =>
        new GetSystemMapConfigUseCase(settings),
      inject: [SystemSettingsRepositoryPort],
    },
    {
      provide: UpdateSystemBrandingUseCase,
      useFactory: (settings: SystemSettingsRepositoryPort) =>
        new UpdateSystemBrandingUseCase(settings),
      inject: [SystemSettingsRepositoryPort],
    },
    {
      provide: UploadSystemLogoUseCase,
      useFactory: (
        settings: SystemSettingsRepositoryPort,
        storage: MediaStoragePort,
        optimizer: ImageOptimizerPort,
      ) => new UploadSystemLogoUseCase(settings, storage, optimizer),
      inject: [
        SystemSettingsRepositoryPort,
        MediaStoragePort,
        ImageOptimizerPort,
      ],
    },

    // Seguridad y Filtros Globales (api)
    WorkerApiKeyGuard,
    { provide: APP_GUARD, useClass: SupabaseAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
