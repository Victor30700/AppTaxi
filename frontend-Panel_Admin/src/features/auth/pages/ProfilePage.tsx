import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  Building2,
  Camera,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Save,
  User,
} from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button, Input, PhoneInput } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { ApiError, setStoredTokens } from '../../../lib/api-client';
import { formatRoleLabel, getInitials } from '../../../lib/formatters';
import {
  DEFAULT_PHONE_COUNTRY,
  splitPhoneParts,
} from '../../../lib/phone-countries';
import {
  changePasswordSchema,
  updateMeSchema,
  validateImageFile,
  type ChangePasswordFormValues,
  type UpdateMeFormValues,
} from '../../../lib/validators';
import { authApi } from '../api/auth.api';

export function ProfilePage() {
  const { user, branch, updateLocalUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const initialPhone = splitPhoneParts(
    user?.phone,
    user?.phoneCountryCode,
    user?.phoneNumber,
  );

  const {
    register: registerProfile,
    control: profileControl,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    watch: watchProfile,
    setValue: setProfileValue,
    formState: {
      errors: profileErrors,
      isSubmitting: isSavingProfile,
      isDirty: isProfileDirty,
    },
  } = useForm<UpdateMeFormValues>({
    resolver: zodResolver(updateMeSchema),
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      phoneCountryCode: initialPhone.countryCode ?? DEFAULT_PHONE_COUNTRY,
      phone: initialPhone.localNumber,
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { errors: passwordErrors, isSubmitting: isSavingPassword },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (user) {
      const parts = splitPhoneParts(
        user.phone,
        user.phoneCountryCode,
        user.phoneNumber,
      );
      resetProfile({
        firstName: user.firstName,
        lastName: user.lastName,
        phoneCountryCode: parts.countryCode,
        phone: parts.localNumber,
      });
    }
  }, [user, resetProfile]);

  if (!user) return null;

  const selectedCountryCode = watchProfile('phoneCountryCode');

  const onSaveProfile = async (values: UpdateMeFormValues) => {
    setProfileError(null);
    try {
      const updated = await authApi.updateMe({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        phoneCountryCode: values.phoneCountryCode,
        phone: values.phone.trim(),
      });
      updateLocalUser(updated);
      const parts = splitPhoneParts(
        updated.phone,
        updated.phoneCountryCode,
        updated.phoneNumber,
      );
      resetProfile({
        firstName: updated.firstName,
        lastName: updated.lastName,
        phoneCountryCode: parts.countryCode,
        phone: parts.localNumber,
      });
      toast.success('Datos actualizados correctamente.');
    } catch (error) {
      if (error instanceof ApiError) {
        setProfileError(error.message);
      } else {
        setProfileError('No se pudo actualizar tu perfil. Inténtalo nuevamente.');
      }
    }
  };

  const onChangePassword = async (values: ChangePasswordFormValues) => {
    setPasswordError(null);
    setPasswordSuccess(null);
    try {
      const res = await authApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      if (res.tokens) {
        setStoredTokens(res.tokens);
      }
      updateLocalUser({ ...user, mustChangePassword: false });
      resetPassword();
      setPasswordSuccess(res.message || 'Contraseña actualizada correctamente.');
      toast.success('Contraseña actualizada.');
    } catch (error) {
      if (error instanceof ApiError) {
        setPasswordError(error.message);
      } else {
        setPasswordError(
          'No se pudo actualizar la contraseña. Inténtalo nuevamente.',
        );
      }
    }
  };

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setUploadingAvatar(true);
    try {
      const { avatarUrl } = await authApi.uploadOwnAvatar(file);
      updateLocalUser({ ...user, avatarUrl });
      toast.success('Foto de perfil actualizada.');
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Error al subir la foto de perfil.';
      toast.error(message);
    } finally {
      setUploadingAvatar(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-8 sm:gap-6">
      {/* Encabezado limpio */}
      <section>
        <h1 className="text-[24px] font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-[28px]">
          Mi perfil
        </h1>
        <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
          Gestiona tu información personal y la seguridad de tu cuenta.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Columna izquierda: Foto + Información de cuenta (solo Correo y Sucursal) */}
        <aside className="lg:col-span-4">
          <div className="bento-card flex flex-col items-center rounded-[26px] p-6 text-center sm:p-7">
            <div className="relative">
              <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-[var(--bg-canvas)] bg-[#DBF168] text-2xl font-bold text-[#0B0B0D] shadow-[0_12px_28px_-12px_rgba(11,11,13,0.35)]">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(user.fullName)
                )}
              </div>

              {uploadingAvatar && (
                <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55 backdrop-blur-xs">
                  <Loader2 className="h-6 w-6 animate-spin text-[#DBF168]" />
                </div>
              )}
            </div>

            <h2 className="mt-4 text-[18px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              {user.fullName}
            </h2>

            <span className="mt-1.5 inline-flex items-center rounded-full bg-[#DBF168] px-3 py-0.5 text-[11.5px] font-semibold text-[#0B0B0D]">
              {formatRoleLabel(user.role)}
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarChange}
              className="hidden"
            />

            <Button
              variant="secondary"
              size="sm"
              isLoading={uploadingAvatar}
              leftIcon={<Camera className="h-3.5 w-3.5" strokeWidth={1.9} />}
              onClick={() => fileInputRef.current?.click()}
              className="mt-4"
            >
              {uploadingAvatar ? 'Subiendo...' : 'Cambiar foto'}
            </Button>
            <p className="mt-2 text-[11px] text-[var(--text-tertiary)]">
              JPEG, PNG o WEBP · Máx. 5 MB
            </p>

            {/* Información de cuenta (únicamente Correo y Sucursal) */}
            <div className="mt-6 flex w-full flex-col gap-3 border-t border-[var(--border-subtle)] pt-5 text-left">
              <div className="flex items-start gap-3 rounded-[16px] bg-[var(--bg-card-subtle)] p-3.5 border border-[var(--border-subtle)]">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#688AF1]/15 text-[#688AF1]">
                  <Mail className="h-4 w-4" strokeWidth={1.9} />
                </span>
                <div className="min-w-0">
                  <span className="block text-[11px] font-medium text-[var(--text-tertiary)]">
                    Correo electrónico
                  </span>
                  <span className="block truncate text-[13px] font-semibold text-[var(--text-primary)]">
                    {user.email ?? 'Sin correo'}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-[16px] bg-[var(--bg-card-subtle)] p-3.5 border border-[var(--border-subtle)]">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#8FD9BF]/25 text-[#15803d] dark:text-[#8FD9BF]">
                  <Building2 className="h-4 w-4" strokeWidth={1.9} />
                </span>
                <div className="min-w-0">
                  <span className="block text-[11px] font-medium text-[var(--text-tertiary)]">
                    Sucursal
                  </span>
                  <span className="block truncate text-[13px] font-semibold text-[var(--text-primary)]">
                    {branch
                      ? `${branch.name} (${branch.departmentCode})`
                      : 'Global (todas)'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Columna derecha: Datos personales + Seguridad y contraseña */}
        <div className="flex flex-col gap-5 lg:col-span-8">
          {/* Tarjeta 1: Datos personales */}
          <section className="bento-card rounded-[26px] p-6 sm:p-7">
            <div className="mb-5">
              <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                Datos personales
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Actualiza tu nombre, apellido o número de celular.
              </p>
            </div>

            {profileError && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-3 text-[13px] text-[var(--status-danger-text)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            <form
              onSubmit={handleProfileSubmit(onSaveProfile)}
              noValidate
              className="flex flex-col gap-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Nombre(s)"
                  leftIcon={<User className="h-4 w-4" strokeWidth={1.8} />}
                  error={profileErrors.firstName?.message}
                  {...registerProfile('firstName')}
                />
                <Input
                  label="Apellido(s)"
                  leftIcon={<User className="h-4 w-4" strokeWidth={1.8} />}
                  error={profileErrors.lastName?.message}
                  {...registerProfile('lastName')}
                />
              </div>

              <Controller
                name="phone"
                control={profileControl}
                render={({ field }) => (
                  <PhoneInput
                    label="Celular"
                    countryCode={selectedCountryCode}
                    phoneNumber={field.value}
                    onCountryCodeChange={(code) =>
                      setProfileValue('phoneCountryCode', code, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    onPhoneNumberChange={field.onChange}
                    onBlur={field.onBlur}
                    error={profileErrors.phone?.message}
                  />
                )}
              />

              <div className="mt-2 flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
                <Button
                  variant="secondary"
                  disabled={!isProfileDirty || isSavingProfile}
                  onClick={() => {
                    setProfileError(null);
                    resetProfile();
                  }}
                >
                  Descartar
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={!isProfileDirty}
                  isLoading={isSavingProfile}
                  leftIcon={<Save className="h-4 w-4" strokeWidth={1.9} />}
                >
                  Guardar cambios
                </Button>
              </div>
            </form>
          </section>

          {/* Tarjeta 2: Cambio de contraseña */}
          <section className="bento-card rounded-[26px] p-6 sm:p-7">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                  Cambiar contraseña
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Mínimo 6 caracteres, incluyendo al menos una letra y un número.
                </p>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B0B0D] text-[#DBF168] dark:bg-[#DBF168]/15">
                <KeyRound className="h-4 w-4" strokeWidth={1.9} />
              </span>
            </div>

            {passwordError && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-3 text-[13px] text-[var(--status-danger-text)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            {passwordSuccess && (
              <div
                role="status"
                className="mb-5 flex items-start gap-2.5 rounded-[14px] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-4 py-3 text-[13px] text-[var(--status-success-text)]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{passwordSuccess}</span>
              </div>
            )}

            <form
              onSubmit={handlePasswordSubmit(onChangePassword)}
              noValidate
              className="flex flex-col gap-4"
            >
              <Input
                label="Contraseña actual"
                type="password"
                autoComplete="current-password"
                placeholder="Ingresa tu contraseña actual"
                leftIcon={<Lock className="h-4 w-4" strokeWidth={1.8} />}
                error={passwordErrors.currentPassword?.message}
                {...registerPassword('currentPassword')}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Nueva contraseña"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Ej. Clave2026"
                  leftIcon={<Lock className="h-4 w-4" strokeWidth={1.8} />}
                  error={passwordErrors.newPassword?.message}
                  {...registerPassword('newPassword')}
                />
                <Input
                  label="Confirmar nueva contraseña"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repite la nueva contraseña"
                  leftIcon={<Lock className="h-4 w-4" strokeWidth={1.8} />}
                  error={passwordErrors.confirmPassword?.message}
                  {...registerPassword('confirmPassword')}
                />
              </div>

              <div className="mt-2 flex items-center justify-end border-t border-[var(--border-subtle)] pt-4">
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSavingPassword}
                  leftIcon={<KeyRound className="h-4 w-4" strokeWidth={1.9} />}
                >
                  Actualizar contraseña
                </Button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
