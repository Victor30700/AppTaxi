import { apiRequest, cleanPayload } from '../../../lib/api-client';
import type {
  AuthMeResponse,
  AuthSessionResponse,
  ChangePasswordPayload,
  ChangePasswordResponse,
  ForgotPasswordPayload,
  ForgotPasswordResponse,
  HealthResponse,
  LoginPayload,
  ResetPasswordPayload,
  ResetPasswordResponse,
  UpdateMePayload,
  UploadAvatarResponse,
  UserSummary,
} from '../../../types/auth.types';

export const authApi = {
  login(payload: LoginPayload): Promise<AuthSessionResponse> {
    return apiRequest<AuthSessionResponse>('/auth/login', {
      method: 'POST',
      body: {
        identifier: payload.identifier.trim(),
        password: payload.password,
      },
      skipAuth: true,
      skipAuthRefresh: true,
    });
  },

  refreshToken(refreshToken: string): Promise<AuthSessionResponse> {
    return apiRequest<AuthSessionResponse>('/auth/refresh-token', {
      method: 'POST',
      body: { refreshToken },
      skipAuth: true,
      skipAuthRefresh: true,
    });
  },

  getMe(): Promise<AuthMeResponse> {
    return apiRequest<AuthMeResponse>('/auth/me');
  },

  updateMe(payload: UpdateMePayload): Promise<UserSummary> {
    return apiRequest<UserSummary>('/users/me', {
      method: 'PATCH',
      body: cleanPayload(payload as Record<string, unknown>),
    });
  },

  uploadOwnAvatar(file: File): Promise<UploadAvatarResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<UploadAvatarResponse>('/uploads/profile-avatar', {
      method: 'POST',
      body: formData,
    });
  },

  changePassword(
    payload: ChangePasswordPayload,
  ): Promise<ChangePasswordResponse> {
    return apiRequest<ChangePasswordResponse>('/auth/password', {
      method: 'PATCH',
      body: {
        currentPassword: payload.currentPassword,
        newPassword: payload.newPassword,
      },
    });
  },

  forgotPassword(
    payload: ForgotPasswordPayload,
  ): Promise<ForgotPasswordResponse> {
    return apiRequest<ForgotPasswordResponse>('/auth/forgot-password', {
      method: 'POST',
      body: {
        email: payload.email.trim(),
      },
      skipAuth: true,
      skipAuthRefresh: true,
    });
  },

  resetPassword(payload: ResetPasswordPayload): Promise<ResetPasswordResponse> {
    return apiRequest<ResetPasswordResponse>('/auth/reset-password', {
      method: 'POST',
      body: {
        email: payload.email.trim(),
        code: payload.code.trim(),
        newPassword: payload.newPassword,
      },
      skipAuth: true,
      skipAuthRefresh: true,
    });
  },

  getHealth(): Promise<HealthResponse> {
    return apiRequest<HealthResponse>('/health', {
      skipAuth: true,
      skipAuthRefresh: true,
    });
  },
};
