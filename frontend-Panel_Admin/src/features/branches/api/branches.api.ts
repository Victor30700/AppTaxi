import { apiRequest, cleanPayload } from '../../../lib/api-client';
import type { UserSummary } from '../../../types/auth.types';
import type {
  BoliviaDepartment,
  BranchView,
  CreateBranchAdminPayload,
  CreateBranchPayload,
  ListBranchAdminsParams,
  PaginatedBranchAdminsResponse,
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

  listBranchAdmins(
    params: ListBranchAdminsParams = {},
  ): Promise<PaginatedBranchAdminsResponse> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.status) query.set('status', params.status);
    if (params.search && params.search.trim()) {
      query.set('search', params.search.trim());
    }
    if (params.cursor) query.set('cursor', params.cursor);
    if (params.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    return apiRequest<PaginatedBranchAdminsResponse>(
      `/users/branch-admins${qs ? `?${qs}` : ''}`,
    );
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
