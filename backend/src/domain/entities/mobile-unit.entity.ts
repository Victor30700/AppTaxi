import { PartnerAffiliateType } from '../enums/fleet.enum';
import { VerificationStatus } from '../enums/user-role.enum';
import { VehicleStatus } from '../enums/vehicle-status.enum';

export interface MobileGroupProps {
  id: string;
  code: string;
  name: string;
  rangeStart: number | null;
  rangeEnd: number | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class MobileGroup {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly rangeStart: number | null;
  readonly rangeEnd: number | null;
  readonly isActive: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: MobileGroupProps) {
    this.id = props.id;
    this.code = props.code;
    this.name = props.name;
    this.rangeStart = props.rangeStart;
    this.rangeEnd = props.rangeEnd;
    this.isActive = props.isActive;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}

export interface MobileTypeProps {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class MobileType {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly isActive: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: MobileTypeProps) {
    this.id = props.id;
    this.name = props.name;
    this.description = props.description;
    this.isActive = props.isActive;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}

export interface MobileUnitProps {
  id: string;
  branchId: string;
  mobileNumber: string;
  driverId: string;
  driverFirstName: string;
  driverLastName: string;
  driverPhone: string;
  driverCiFormatted: string;
  driverVerificationStatus: VerificationStatus;
  vehicleId: string;
  vehiclePlate: string;
  vehicleBrandName: string;
  vehicleModelName: string;
  vehicleYear: number;
  vehicleColor: string;
  vehiclePhotoUrl: string | null;
  vehicleStatus: VehicleStatus;
  vehiclePlateVerificationStatus: VerificationStatus;
  primaryVehicleId: string;
  primaryVehiclePlate: string;
  primaryVehicleBrandName: string;
  primaryVehicleModelName: string;
  groupId: string;
  groupCode: string;
  groupName: string;
  mobileTypeId: string;
  mobileTypeName: string;
  driverIsOwner: boolean;
  ownerPartnerId: string | null;
  ownerDriverId: string | null;
  ownerFirstName: string;
  ownerLastName: string;
  ownerPhone: string;
  entryDate: Date;
  affiliateType: PartnerAffiliateType;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class MobileUnit {
  readonly id: string;
  readonly branchId: string;
  readonly mobileNumber: string;
  readonly driverId: string;
  readonly driverFirstName: string;
  readonly driverLastName: string;
  readonly driverPhone: string;
  readonly driverCiFormatted: string;
  readonly driverVerificationStatus: VerificationStatus;
  readonly vehicleId: string;
  readonly vehiclePlate: string;
  readonly vehicleBrandName: string;
  readonly vehicleModelName: string;
  readonly vehicleYear: number;
  readonly vehicleColor: string;
  readonly vehiclePhotoUrl: string | null;
  readonly vehicleStatus: VehicleStatus;
  readonly vehiclePlateVerificationStatus: VerificationStatus;
  readonly primaryVehicleId: string;
  readonly primaryVehiclePlate: string;
  readonly primaryVehicleBrandName: string;
  readonly primaryVehicleModelName: string;
  readonly groupId: string;
  readonly groupCode: string;
  readonly groupName: string;
  readonly mobileTypeId: string;
  readonly mobileTypeName: string;
  readonly driverIsOwner: boolean;
  readonly ownerPartnerId: string | null;
  readonly ownerDriverId: string | null;
  readonly ownerFirstName: string;
  readonly ownerLastName: string;
  readonly ownerPhone: string;
  readonly entryDate: Date;
  readonly affiliateType: PartnerAffiliateType;
  readonly isActive: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: MobileUnitProps) {
    this.id = props.id;
    this.branchId = props.branchId;
    this.mobileNumber = props.mobileNumber;
    this.driverId = props.driverId;
    this.driverFirstName = props.driverFirstName;
    this.driverLastName = props.driverLastName;
    this.driverPhone = props.driverPhone;
    this.driverCiFormatted = props.driverCiFormatted;
    this.driverVerificationStatus = props.driverVerificationStatus;
    this.vehicleId = props.vehicleId;
    this.vehiclePlate = props.vehiclePlate;
    this.vehicleBrandName = props.vehicleBrandName;
    this.vehicleModelName = props.vehicleModelName;
    this.vehicleYear = props.vehicleYear;
    this.vehicleColor = props.vehicleColor;
    this.vehiclePhotoUrl = props.vehiclePhotoUrl;
    this.vehicleStatus = props.vehicleStatus;
    this.vehiclePlateVerificationStatus = props.vehiclePlateVerificationStatus;
    this.primaryVehicleId = props.primaryVehicleId;
    this.primaryVehiclePlate = props.primaryVehiclePlate;
    this.primaryVehicleBrandName = props.primaryVehicleBrandName;
    this.primaryVehicleModelName = props.primaryVehicleModelName;
    this.groupId = props.groupId;
    this.groupCode = props.groupCode;
    this.groupName = props.groupName;
    this.mobileTypeId = props.mobileTypeId;
    this.mobileTypeName = props.mobileTypeName;
    this.driverIsOwner = props.driverIsOwner;
    this.ownerPartnerId = props.ownerPartnerId;
    this.ownerDriverId = props.ownerDriverId;
    this.ownerFirstName = props.ownerFirstName;
    this.ownerLastName = props.ownerLastName;
    this.ownerPhone = props.ownerPhone;
    this.entryDate = props.entryDate;
    this.affiliateType = props.affiliateType;
    this.isActive = props.isActive;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}
