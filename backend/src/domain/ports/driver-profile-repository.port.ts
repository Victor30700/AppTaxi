import { DriverProfile } from '../entities/driver-profile.entity';
import { User } from '../entities/user.entity';
import { DriverDocumentType } from '../enums/kardex.enum';
import {
  AffiliateType,
  ExpedidoCode,
  VerificationStatus,
} from '../enums/user-role.enum';
import { CreateDriverKardexEntryInput } from './kardex-repository.port';

export interface DriverCurrentDocumentRef {
  id: string;
  documentType: DriverDocumentType;
  storagePath: string;
}

export interface DriverCurrentDocuments {
  ciFront: DriverCurrentDocumentRef | null;
  ciBack: DriverCurrentDocumentRef | null;
}

export interface DriverWithUser {
  user: User;
  profile: DriverProfile;
}

export interface CreateDriverProfileInput {
  userId: string;
  branchId: string;
  birthDate: Date;
  ciNumber: string;
  ciComplement: string | null;
  ciIssuedDept: ExpedidoCode;
  address: string;
  ciFrontPath?: string | null;
  ciBackPath?: string | null;
  affiliateType?: AffiliateType;
}

export interface UpdateDriverProfileInput {
  branchId?: string;
  birthDate?: Date;
  ciNumber?: string;
  ciComplement?: string | null;
  ciIssuedDept?: ExpedidoCode;
  address?: string;
  ciFrontPath?: string | null;
  ciBackPath?: string | null;
  affiliateType?: AffiliateType;
  verificationStatus?: VerificationStatus;
  verificationNotes?: string | null;
  archiveCurrentCiDocuments?: boolean;
  driverKardexEntries?: CreateDriverKardexEntryInput[];
}

export interface UpsertDriverDocumentOptions {
  resetVerification?: boolean;
  kardexEntries?: CreateDriverKardexEntryInput[];
}

export interface DriverCursor {
  createdAt: Date;
  id: string;
}

export interface DriverFilter {
  branchId?: string | null;
  verificationStatus?: VerificationStatus;
  onlyAvailable?: boolean;
  search?: string;
  cursor?: DriverCursor;
  limit?: number;
}

export abstract class DriverProfileRepositoryPort {
  abstract findByUserId(userId: string): Promise<DriverWithUser | null>;
  abstract findWithUserByCiNumber(
    ciNumber: string,
    ciComplement?: string | null,
  ): Promise<DriverWithUser | null>;
  abstract findByCi(
    ciNumber: string,
    ciComplement: string | null,
    ciIssuedDept: ExpedidoCode,
  ): Promise<DriverProfile | null>;
  abstract findAll(filter?: DriverFilter): Promise<DriverWithUser[]>;
  abstract create(input: CreateDriverProfileInput): Promise<DriverProfile>;
  abstract update(
    userId: string,
    input: UpdateDriverProfileInput,
  ): Promise<DriverProfile>;
  abstract findCurrentDocuments(userId: string): Promise<DriverCurrentDocuments>;
  abstract findPendingCiVerifications(limit: number): Promise<DriverWithUser[]>;
  abstract updateVerification(
    userId: string,
    status: VerificationStatus,
    notes: string | null,
    kardexEntries?: CreateDriverKardexEntryInput[],
    ciExpiresAt?: Date | null,
  ): Promise<DriverProfile>;
  abstract upsertCiDocument(
    userId: string,
    documentType: DriverDocumentType,
    storagePath: string,
    options?: UpsertDriverDocumentOptions,
  ): Promise<{ profile: DriverProfile; documentId: string }>;
}
