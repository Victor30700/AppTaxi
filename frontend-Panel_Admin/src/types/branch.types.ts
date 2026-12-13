import type { TariffStrategy, UserStatus } from './auth.types';
import type { CursorPaginatedResponse } from './pagination.types';

export type DepartmentCode =
  | 'LP'
  | 'CB'
  | 'SC'
  | 'OR'
  | 'PT'
  | 'TJ'
  | 'CH'
  | 'BE'
  | 'PD';

export interface BoliviaDepartment {
  code: DepartmentCode;
  name: string;
}

export interface BranchView {
  id: string;
  departmentCode: DepartmentCode;
  name: string;
  tariffStrategy: TariffStrategy;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBranchPayload {
  departmentCode: DepartmentCode;
  name: string;
  tariffStrategy?: TariffStrategy;
}

export interface CreateBranchAdminPayload {
  branchId: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneCountryCode?: string;
  phone: string;
}

export interface BranchAdminListItem {
  id: string;
  branchId: string;
  branchName: string;
  branchDepartmentCode: DepartmentCode;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  phoneCountryCode: string;
  phoneNumber: string;
  avatarUrl: string | null;
  status: UserStatus;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface ListBranchAdminsParams {
  branchId?: string;
  status?: UserStatus;
  search?: string;
  limit?: number;
  cursor?: string;
}

export type PaginatedBranchAdminsResponse =
  CursorPaginatedResponse<BranchAdminListItem>;

export interface UpdateUserStatusPayload {
  status: UserStatus;
}
