import { apiRequest, cleanPayload } from '../../../lib/api-client';
import type { UserSummary } from '../../../types/auth.types';
import type {
  BoliviaDepartment,
  BranchView,
  CreateBranchAdminPayload,
  CreateBranchPayload,
  UpdateUserStatusPayload,
} from '../../../types/branch.types';

export const branchesApi = {
  listBranches(): Promise<BranchView[]> {
    return apiRequest<BranchView[]>('/branches');
  },

  createBranch(payload: CreateBranchPayload): Promise<BranchView> {
    return apiRequest<BranchView>('/branches', {
      method: 'POST',
      body: cleanPayload(payload as unknown as Record<string, unknown>),
    });
  },

  listBoliviaDepartments(): Promise<BoliviaDepartment[]> {
    return apiRequest<BoliviaDepartment[]>('/catalogs/bolivia-departments', {
      skipAuth: true,
      skipAuthRefresh: true,
    });
  },

  createBranchAdmin(payload: CreateBranchAdminPayload): Promise<UserSummary> {
    return apiRequest<UserSummary>('/users/branch-admins', {
      method: 'POST',
      body: cleanPayload(payload as unknown as Record<string, unknown>),
    });
  },

  updateUserStatus(
    userId: string,
    payload: UpdateUserStatusPayload,
  ): Promise<UserSummary> {
    return apiRequest<UserSummary>(`/users/${userId}/status`, {
      method: 'PATCH',
      body: payload,
    });
  },
};
