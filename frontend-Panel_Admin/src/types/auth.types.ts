export type UserRole = 'ADMIN' | 'BRANCH_ADMIN' | 'DRIVER' | 'PASSENGER';

export type UserStatus =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'SUSPENDED'
  | 'PENDING_VERIFICATION';

export type TariffStrategy = 'ZONE' | 'TAXIMETER';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
}

export interface UserSummary {
  id: string;
  role: UserRole;
  branchId: string | null;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string | null;
  phone: string;
  phoneCountryCode?: string;
  phoneNumber?: string;
  avatarUrl: string | null;
  status: UserStatus;
  mustChangePassword?: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface BranchSummary {
  id: string;
  departmentCode: string;
  name: string;
  tariffStrategy: TariffStrategy;
  isActive: boolean;
}

export interface AuthSessionResponse {
  tokens: AuthTokens;
  user: UserSummary;
  branch: BranchSummary | null;
  driverProfile: Record<string, unknown> | null;
  passengerProfile: Record<string, unknown> | null;
}

export interface AuthMeResponse {
  user: UserSummary;
  branch: BranchSummary | null;
  driverProfile: Record<string, unknown> | null;
  passengerProfile: Record<string, unknown> | null;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface UpdateMePayload {
  firstName?: string;
  lastName?: string;
  phoneCountryCode?: string;
  phone?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  message: string;
  tokens: AuthTokens;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
  expiresInSeconds: number;
}

export interface ResetPasswordPayload {
  email: string;
  code: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  message: string;
}

export interface UploadAvatarResponse {
  avatarUrl: string;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  database: {
    connected: boolean;
    schema?: string;
    postgresVersion?: string;
    postgisVersion?: string | null;
    error?: string;
  };
  timestamp: string;
}

export const WEB_ADMIN_ROLES: readonly UserRole[] = ['ADMIN', 'BRANCH_ADMIN'];

export function isWebAdminRole(role: UserRole): boolean {
  return WEB_ADMIN_ROLES.includes(role);
}
