import type { TariffStrategy, UserStatus } from './auth.types';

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
  phone: string;
  password: string;
}

export interface UpdateUserStatusPayload {
  status: UserStatus;
}
