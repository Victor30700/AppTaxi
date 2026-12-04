import { UserRole, UserStatus } from '../enums/user-role.enum';
import { ValidationDomainException } from '../exceptions/domain.exception';
import { Email } from '../value-objects/email.vo';
import { PhoneNumber } from '../value-objects/phone-number.vo';

export interface UserProps {
  id: string;
  role: UserRole;
  branchId: string | null;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string;
  avatarUrl: string | null;
  status: UserStatus;
  mustChangePassword?: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class User {
  readonly id: string;
  readonly role: UserRole;
  readonly branchId: string | null;
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string | null;
  readonly phone: string;
  readonly phoneCountryCode: string;
  readonly phoneNumber: string;
  readonly avatarUrl: string | null;
  readonly status: UserStatus;
  readonly mustChangePassword: boolean;
  readonly lastLoginAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: UserProps) {
    User.assertRoleBranchInvariant(props.role, props.branchId);
    const validatedEmail = Email.createOptional(props.email);
    const validatedPhone = PhoneNumber.parse(props.phone);
    this.id = props.id;
    this.role = props.role;
    this.branchId = props.branchId;
    this.firstName = props.firstName.trim();
    this.lastName = props.lastName.trim();
    this.email = validatedEmail ? validatedEmail.value : null;
    this.phone = validatedPhone.e164;
    this.phoneCountryCode = validatedPhone.countryCode;
    this.phoneNumber = validatedPhone.nationalNumber;
    this.avatarUrl = props.avatarUrl;
    this.status = props.status;
    this.mustChangePassword = props.mustChangePassword ?? false;
    this.lastLoginAt = props.lastLoginAt;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  get fullName(): string {
    return `${this.firstName} ${this.lastName}`.trim();
  }

  isActive(): boolean {
    return this.status === UserStatus.ACTIVE;
  }

  static assertRoleBranchInvariant(
    role: UserRole,
    branchId: string | null,
  ): void {
    if (
      (role === UserRole.ADMIN || role === UserRole.PASSENGER) &&
      branchId !== null
    ) {
      throw new ValidationDomainException(
        `El rol ${role} no debe estar asignado a una sucursal fija.`,
      );
    }
    if (
      (role === UserRole.BRANCH_ADMIN || role === UserRole.DRIVER) &&
      !branchId
    ) {
      throw new ValidationDomainException(
        `El rol ${role} requiere obligatoriamente un branchId asignado.`,
      );
    }
  }
}
