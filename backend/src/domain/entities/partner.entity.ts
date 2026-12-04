import { PartnerAffiliateType } from '../enums/fleet.enum';
import { PhoneNumber } from '../value-objects/phone-number.vo';

export interface PartnerProps {
  id: string;
  branchId: string;
  firstName: string;
  lastName: string;
  phone: string;
  entryDate: Date;
  affiliateType: PartnerAffiliateType;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class Partner {
  readonly id: string;
  readonly branchId: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly phone: string;
  readonly phoneCountryCode: string;
  readonly phoneNumber: string;
  readonly entryDate: Date;
  readonly affiliateType: PartnerAffiliateType;
  readonly isActive: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: PartnerProps) {
    const validatedPhone = PhoneNumber.parse(props.phone);
    this.id = props.id;
    this.branchId = props.branchId;
    this.firstName = props.firstName.trim();
    this.lastName = props.lastName.trim();
    this.phone = validatedPhone.e164;
    this.phoneCountryCode = validatedPhone.countryCode;
    this.phoneNumber = validatedPhone.nationalNumber;
    this.entryDate = props.entryDate;
    this.affiliateType = props.affiliateType;
    this.isActive = props.isActive;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  get fullName(): string {
    return `${this.firstName} ${this.lastName}`.trim();
  }
}
