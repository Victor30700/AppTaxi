import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  Camera,
  Check,
  Loader2,
  Phone,
  Save,
  User,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { ApiError } from '../../../lib/api-client';
import {
  formatDateTimeBo,
  formatRoleLabel,
  formatStatusLabel,
  getInitials,
} from '../../../lib/formatters';
import {
  updateMeSchema,
  validateImageFile,
  type UpdateMeFormValues,
} from '../../../lib/validators';
import { authApi } from '../api/auth.api';

export function ProfilePage() {
  const { user, branch, updateLocalUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UpdateMeFormValues>({
    resolver: zodResolver(updateMeSchema),
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      phone: user?.phone ?? '',
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
      });
    }
  }, [user, reset]);

  if (!user) return null;

  const onSubmit = async (values: UpdateMeFormValues) => {
    setFormError(null);
    try {
      const updated = await authApi.updateMe(values);
      updateLocalUser(updated);
      reset({
        firstName: updated.firstName,
        lastName: updated.lastName,
        phone: updated.phone,
      });
      toast.success('Perfil actualizado correctamente.');
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
      } else {
        setFormError('No se pudo actualizar tu perfil. Inténtalo nuevamente.');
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
    <div className="flex flex-col gap-6 pb-8">
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
          Mi perfil
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Administra tus datos personales y foto de perfil sincronizados con el backend.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Columna izquierda: Avatar y resumen de cuenta */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          <Card variant="elevated">
            <CardHeader>
              <CardTitle>Foto de perfil</CardTitle>
              <CardDescription>
                Formatos JPEG, PNG o WEBP (máximo 5 MB).
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4 pt-4 text-center">
              <div className="relative">
                <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--glass-border-strong)] bg-gradient-to-br from-amber-300 to-amber-500 text-2xl font-bold text-[#111311] shadow-lg">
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
                    <Loader2 className="h-6 w-6 animate-spin text-[#f5c518]" />
                  </div>
                )}
              </div>

              <div>
                <p className="text-base font-semibold text-[var(--text-primary)]">
                  {user.fullName}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {formatRoleLabel(user.role)}
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                className="hidden"
              />

              <Button
                variant="secondary"
                isLoading={uploadingAvatar}
                leftIcon={<Camera className="h-4 w-4" strokeWidth={1.75} />}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadingAvatar ? 'Subiendo foto...' : 'Cambiar foto'}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Información de cuenta</CardTitle>
                <Badge variant={user.status === 'ACTIVE' ? 'success' : 'warning'}>
                  {formatStatusLabel(user.status)}
                </Badge>
              </div>
              <CardDescription>Campos administrados por el sistema</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 pt-4 text-sm">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-row)] pb-2.5">
                <span className="text-[var(--text-secondary)]">Correo</span>
                <span className="font-medium text-[var(--text-primary)]">
                  {user.email ?? 'Sin correo'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-row)] pb-2.5">
                <span className="text-[var(--text-secondary)]">Sucursal</span>
                <span className="font-medium text-[var(--text-primary)]">
                  {branch
                    ? `${branch.name} (${branch.departmentCode})`
                    : 'Global (todas)'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-row)] pb-2.5">
                <span className="text-[var(--text-secondary)]">Creada el</span>
                <span className="tabular-nums text-xs font-medium text-[var(--text-primary)]">
                  {formatDateTimeBo(user.createdAt)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">Último acceso</span>
                <span className="tabular-nums text-xs font-medium text-[var(--text-primary)]">
                  {formatDateTimeBo(user.lastLoginAt)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Columna derecha: Edición de datos personales */}
        <Card className="h-fit lg:col-span-7">
          <CardHeader>
            <CardTitle>Datos personales</CardTitle>
            <CardDescription>
              Actualiza tu nombre, apellido o celular (se sincroniza en PostgreSQL y Supabase Auth).
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {formError && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-[12px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-3 text-[13px] text-[var(--status-danger-text)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="flex flex-col gap-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Nombre(s)"
                  leftIcon={<User className="h-4 w-4" strokeWidth={1.75} />}
                  error={errors.firstName?.message}
                  {...register('firstName')}
                />
                <Input
                  label="Apellido(s)"
                  leftIcon={<User className="h-4 w-4" strokeWidth={1.75} />}
                  error={errors.lastName?.message}
                  {...register('lastName')}
                />
              </div>

              <Input
                label="Celular"
                placeholder="70000000 o +59170000000"
                hint="Formato boliviano de 8 dígitos o E.164 (+591...)."
                leftIcon={<Phone className="h-4 w-4" strokeWidth={1.75} />}
                className="tabular-nums"
                error={errors.phone?.message}
                {...register('phone')}
              />

              <Input
                label="Correo electrónico"
                readOnly
                value={user.email ?? 'No registrado'}
                hint="El correo de acceso es de solo lectura."
              />

              <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  {isDirty ? (
                    'Tienes cambios sin guardar.'
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--status-success-dot)]" />
                      Datos sincronizados.
                    </>
                  )}
                </span>

                <div className="flex items-center gap-2.5">
                  <Button
                    variant="secondary"
                    disabled={!isDirty || isSubmitting}
                    onClick={() => {
                      setFormError(null);
                      reset();
                    }}
                  >
                    Descartar
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={!isDirty}
                    isLoading={isSubmitting}
                    leftIcon={<Save className="h-4 w-4" strokeWidth={1.85} />}
                  >
                    Guardar cambios
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
