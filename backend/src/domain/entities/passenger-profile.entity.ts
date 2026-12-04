import { PaymentMethod } from '../enums/user-role.enum';
import { PhoneNumber } from '../value-objects/phone-number.vo';

export interface PassengerProfileProps {
  userId: string;
  defaultPaymentMethod: PaymentMethod;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  isPhoneVerified: boolean;
  ratingAvg: number;
  totalTrips: number;
  createdAt: Date;
  updatedAt: Date;
}

export class PassengerProfile {
  readonly userId: string;
  readonly defaultPaymentMethod: PaymentMethod;
  readonly emergencyContactName: string | null;
  readonly emergencyContactPhone: string | null;
  readonly isPhoneVerified: boolean;
  readonly ratingAvg: number;
  readonly totalTrips: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: PassengerProfileProps) {
    const validatedEmergencyPhone = props.emergencyContactPhone
      ? PhoneNumber.parse(props.emergencyContactPhone).e164
      : null;
    this.userId = props.userId;
    this.defaultPaymentMethod = props.defaultPaymentMethod;
    this.emergencyContactName = props.emergencyContactName?.trim() || null;
    this.emergencyContactPhone = validatedEmergencyPhone;
    this.isPhoneVerified = props.isPhoneVerified;
    this.ratingAvg = props.ratingAvg;
    this.totalTrips = props.totalTrips;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}
