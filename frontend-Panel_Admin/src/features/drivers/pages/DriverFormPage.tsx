import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  IdCard,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Save,
  User,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
  Select,
} from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { useBranch } from '../../../context/BranchContext';
import { ApiError } from '../../../lib/api-client';
import { cn } from '../../../lib/cn';
import {
  calculateAgeYears,
  createDriverSchema,
  updateDriverSchema,
  type CreateDriverFormValues,
  type UpdateDriverFormValues,
} from '../../../lib/validators';
import type { DepartmentCode } from '../../../types/branch.types';
import type { DriverAffiliateType } from '../../../types/driver.types';
import { branchesApi } from '../../branches/api/branches.api';
import { driversApi } from '../api/drivers.api';

const AFFILIATE_OPTIONS: Array<{
  value: DriverAffiliateType;
  label: string;
  hint: string;
}> = [
  {
    value: 'SOCIO_TITULAR',
    label: 'Socio titular',
    hint: 'Propietario afiliado al sindicato/radiotaxi',
  },
  {
    value: 'INQUILINO',
    label: 'Inquilino',
    hint: 'Opera una línea o vehículo en alquiler',
  },
  {
    value: 'ASALARIADO',
    label: 'Asalariado',
    hint: 'Conductor contratado por un propietario',
  },
];

export function DriverFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { user, branch: userBranch } = useAuth();
  const { branches, selectedBranchId } = useBranch();
  const isGlobalAdmin = user?.role === 'ADMIN';

  const [serverError, setServerError] = useState<string | null>(null);

  const { data: departments = [], isLoading: loadingDepartments } = useQuery({
    queryKey: ['catalogs', 'bolivia-departments'],
    queryFn: () => branchesApi.listBoliviaDepartments(),
    staleTime: 1000 * 60 * 60,
  });

  const { data: existingDriver, isLoading: loadingDriver } = useQuery({
    queryKey: ['driver', id],
    queryFn: () => driversApi.getDriver(id!),
    enabled: isEdit && Boolean(id),
    staleTime: 60_000,
  });

  const activeBranches = branches.filter((b) => b.isActive);
  const defaultBranchId =
    selectedBranchId && activeBranches.some((b) => b.id === selectedBranchId)
      ? selectedBranchId
      : (activeBranches[0]?.id ?? '');

  // Formulario de creación
  const createForm = useForm<CreateDriverFormValues>({
    resolver: zodResolver(createDriverSchema),
    defaultValues: {
      branchId: defaultBranchId,
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      birthDate: '',
      ciNumber: '',
      ciComplement: '',
      ciIssuedDept: 'LP',
      address: '',
      affiliateType: 'SOCIO_TITULAR',
    },
  });

  // Formulario de edición (estricto: solo campos permitidos por PATCH /drivers/:id)
  const editForm = useForm<UpdateDriverFormValues>({
    resolver: zodResolver(updateDriverSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      phone: '',
      birthDate: '',
      ciNumber: '',
      ciComplement: '',
      ciIssuedDept: 'LP',
      address: '',
      affiliateType: 'SOCIO_TITULAR',
    },
  });

  useEffect(() => {
    if (!isEdit && isGlobalAdmin && defaultBranchId && !createForm.getValues('branchId')) {
      createForm.setValue('branchId', defaultBranchId);
    }
  }, [isEdit, isGlobalAdmin, defaultBranchId, createForm]);

  useEffect(() => {
    if (isEdit && existingDriver) {
      editForm.reset({
        firstName: existingDriver.user.firstName,
        lastName: existingDriver.user.lastName,
        phone: existingDriver.user.phone,
        birthDate: existingDriver.profile.birthDate.slice(0, 10),
        ciNumber: existingDriver.profile.ciNumber,
        ciComplement: existingDriver.profile.ciComplement ?? '',
        ciIssuedDept: existingDriver.profile.ciIssuedDept,
        address: existingDriver.profile.address,
        affiliateType: existingDriver.profile.affiliateType,
      });
    }
  }, [isEdit, existingDriver, editForm]);

  const birthDateValue = isEdit
    ? editForm.watch('birthDate')
    : createForm.watch('birthDate');
  const computedAge = birthDateValue ? calculateAgeYears(birthDateValue) : null;

  const affiliateValue = isEdit
    ? editForm.watch('affiliateType')
    : createForm.watch('affiliateType');

  const departmentOptions = departments.map((dept) => ({
    value: dept.code,
    label: `${dept.code} — ${dept.name}`,
  }));

  const branchOptions = activeBranches.map((branch) => ({
    value: branch.id,
    label: `${branch.departmentCode} — ${branch.name}`,
  }));

  const handleCreateSubmit = async (values: CreateDriverFormValues) => {
    setServerError(null);
    if (isGlobalAdmin && !values.branchId) {
      createForm.setError('branchId', {
        type: 'manual',
        message: 'Selecciona la sucursal del conductor.',
      });
      return;
    }

    try {
      const created = await driversApi.createDriver({
        branchId: isGlobalAdmin ? values.branchId : undefined,
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email || undefined,
        phone: values.phone,
        password: values.password,
        birthDate: values.birthDate,
        ciNumber: values.ciNumber,
        ciComplement: values.ciComplement || undefined,
        ciIssuedDept: values.ciIssuedDept as DepartmentCode,
        address: values.address,
        affiliateType: values.affiliateType,
      });

      await queryClient.invalidateQueries({ queryKey: ['drivers'] });
      toast.success(
        `Conductor "${created.user.fullName}" registrado. Ahora puedes subir su foto y CI.`,
      );
      navigate(`/drivers/${created.user.id}`, { replace: true });
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo registrar al conductor.',
      );
    }
  };

  const handleEditSubmit = async (values: UpdateDriverFormValues) => {
    if (!id) return;
    setServerError(null);
    try {
      const updated = await driversApi.updateDriver(id, {
        firstName: values.firstName,
        lastName: values.lastName,
        phone: values.phone,
        birthDate: values.birthDate,
        ciNumber: values.ciNumber,
        ciComplement: values.ciComplement || undefined,
        ciIssuedDept: values.ciIssuedDept as DepartmentCode,
        address: values.address,
        affiliateType: values.affiliateType,
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['drivers'] }),
        queryClient.invalidateQueries({ queryKey: ['driver', id] }),
      ]);
      toast.success(`Datos de "${updated.user.fullName}" actualizados.`);
      navigate(`/drivers/${id}`, { replace: true });
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo actualizar el conductor.',
      );
    }
  };

  if (isEdit && loadingDriver) {
    return (
      <div className="flex items-center justify-center gap-2.5 py-20 text-sm text-[var(--text-secondary)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-yellow)]" />
        <span>Cargando datos del conductor...</span>
      </div>
    );
  }

  const isSubmitting = isEdit
    ? editForm.formState.isSubmitting
    : createForm.formState.isSubmitting;

  return (
    <div className="mx-auto flex max-w-[920px] flex-col gap-6 pb-8">
      {/* Encabezado */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to={isEdit && id ? `/drivers/${id}` : '/drivers'}>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
            >
              Volver
            </Button>
          </Link>
          <div>
            <h1 className="text-[24px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
              {isEdit ? 'Editar conductor' : 'Registrar nuevo conductor'}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              {isEdit
                ? 'Modifica datos personales, CI o afiliación. El celular se sincroniza con Supabase Auth.'
                : 'Al guardar pasarás directo a su ficha para subir avatar y fotos de CI.'}
            </p>
          </div>
        </div>
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-3.5 text-[13.5px] text-[var(--status-danger-text)] backdrop-blur-md"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form
        onSubmit={
          isEdit
            ? editForm.handleSubmit(handleEditSubmit)
            : createForm.handleSubmit(handleCreateSubmit)
        }
        noValidate
        className="flex flex-col gap-6"
      >
        {/* Bloque 1: Cuenta y Sucursal */}
        <Card>
          <CardHeader>
            <CardTitle>Datos de cuenta y acceso</CardTitle>
            <CardDescription>
              Información de inicio de sesión para la aplicación móvil del conductor.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 pt-4">
            {!isEdit && (
              isGlobalAdmin ? (
                <Select
                  label="Sucursal asignada"
                  placeholder="Selecciona una sucursal"
                  options={branchOptions}
                  error={createForm.formState.errors.branchId?.message}
                  {...createForm.register('branchId')}
                />
              ) : (
                <Input
                  label="Sucursal asignada"
                  readOnly
                  value={
                    userBranch
                      ? `${userBranch.name} (${userBranch.departmentCode})`
                      : 'Tu sucursal actual'
                  }
                  hint="Como Admin de Sucursal, el conductor queda vinculado automáticamente a tu oficina."
                />
              )
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Nombre(s)"
                placeholder="Juan Pablo"
                leftIcon={<User className="h-4 w-4" strokeWidth={1.75} />}
                error={
                  isEdit
                    ? editForm.formState.errors.firstName?.message
                    : createForm.formState.errors.firstName?.message
                }
                {...(isEdit
                  ? editForm.register('firstName')
                  : createForm.register('firstName'))}
              />

              <Input
                label="Apellido(s)"
                placeholder="Mamani Condori"
                leftIcon={<User className="h-4 w-4" strokeWidth={1.75} />}
                error={
                  isEdit
                    ? editForm.formState.errors.lastName?.message
                    : createForm.formState.errors.lastName?.message
                }
                {...(isEdit
                  ? editForm.register('lastName')
                  : createForm.register('lastName'))}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Celular"
                placeholder="72011223 o +59172011223"
                hint="8 dígitos bolivianos o formato E.164."
                className="tabular-nums"
                leftIcon={<Phone className="h-4 w-4" strokeWidth={1.75} />}
                error={
                  isEdit
                    ? editForm.formState.errors.phone?.message
                    : createForm.formState.errors.phone?.message
                }
                {...(isEdit
                  ? editForm.register('phone')
                  : createForm.register('phone'))}
              />

              {!isEdit ? (
                <Input
                  label="Correo electrónico (opcional)"
                  type="email"
                  placeholder="conductor@taxiapp.bo"
                  leftIcon={<Mail className="h-4 w-4" strokeWidth={1.75} />}
                  error={createForm.formState.errors.email?.message}
                  {...createForm.register('email')}
                />
              ) : (
                <Input
                  label="Correo electrónico"
                  readOnly
                  value={existingDriver?.user.email ?? 'Sin correo registrado'}
                  hint="El correo no se modifica desde este formulario."
                />
              )}
            </div>

            {!isEdit && (
              <Input
                label="Contraseña inicial"
                type="password"
                placeholder="Mínimo 6 caracteres"
                leftIcon={<Lock className="h-4 w-4" strokeWidth={1.75} />}
                error={createForm.formState.errors.password?.message}
                {...createForm.register('password')}
              />
            )}
          </CardContent>
        </Card>

        {/* Bloque 2: Identidad Boliviana y Afiliación */}
        <Card>
          <CardHeader>
            <CardTitle>Documentación boliviana y afiliación</CardTitle>
            <CardDescription>
              Cédula de identidad (CI), expedición departamental y relación con la línea.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 pt-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Número de CI"
                placeholder="8345120"
                className="tabular-nums"
                leftIcon={<IdCard className="h-4 w-4" strokeWidth={1.75} />}
                error={
                  isEdit
                    ? editForm.formState.errors.ciNumber?.message
                    : createForm.formState.errors.ciNumber?.message
                }
                {...(isEdit
                  ? editForm.register('ciNumber')
                  : createForm.register('ciNumber'))}
              />

              <Input
                label="Complemento (opcional)"
                placeholder="Ej. 1A"
                error={
                  isEdit
                    ? editForm.formState.errors.ciComplement?.message
                    : createForm.formState.errors.ciComplement?.message
                }
                {...(isEdit
                  ? editForm.register('ciComplement')
                  : createForm.register('ciComplement'))}
              />

              <Select
                label="Expedido en"
                disabled={loadingDepartments}
                options={departmentOptions}
                error={
                  isEdit
                    ? editForm.formState.errors.ciIssuedDept?.message
                    : createForm.formState.errors.ciIssuedDept?.message
                }
                {...(isEdit
                  ? editForm.register('ciIssuedDept')
                  : createForm.register('ciIssuedDept'))}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Input
                  label="Fecha de nacimiento"
                  type="date"
                  className="tabular-nums"
                  leftIcon={<Calendar className="h-4 w-4" strokeWidth={1.75} />}
                  error={
                    isEdit
                      ? editForm.formState.errors.birthDate?.message
                      : createForm.formState.errors.birthDate?.message
                  }
                  {...(isEdit
                    ? editForm.register('birthDate')
                    : createForm.register('birthDate'))}
                />
                {computedAge !== null && (
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={computedAge >= 18 ? 'success' : 'danger'}
                      showDot={false}
                    >
                      {computedAge >= 18
                        ? `${computedAge} años · Mayor de edad`
                        : `${computedAge} años · Requiere >= 18`}
                    </Badge>
                  </div>
                )}
              </div>

              <Input
                label="Dirección de domicilio"
                placeholder="Av. 6 de Agosto #1420, Sopocachi"
                leftIcon={<MapPin className="h-4 w-4" strokeWidth={1.75} />}
                error={
                  isEdit
                    ? editForm.formState.errors.address?.message
                    : createForm.formState.errors.address?.message
                }
                {...(isEdit
                  ? editForm.register('address')
                  : createForm.register('address'))}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-[var(--text-primary)]">
                Tipo de afiliado
              </span>
              <div className="grid gap-3 sm:grid-cols-3">
                {AFFILIATE_OPTIONS.map((option) => {
                  const isSelected = affiliateValue === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        if (isEdit) {
                          editForm.setValue('affiliateType', option.value, {
                            shouldDirty: true,
                          });
                        } else {
                          createForm.setValue('affiliateType', option.value);
                        }
                      }}
                      className={cn(
                        'flex flex-col items-start gap-1 rounded-[14px] border p-3.5 text-left transition-all active:scale-[0.98] cursor-pointer',
                        isSelected
                          ? 'border-[var(--brand-yellow)] bg-[var(--brand-yellow)]/12 shadow-[0_0_0_1px_var(--brand-yellow)]'
                          : 'border-[var(--border-input)] bg-[var(--bg-input)] hover:border-[var(--glass-border-strong)]',
                      )}
                    >
                      <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                        {option.label}
                      </span>
                      <span className="text-[11.5px] leading-snug text-[var(--text-secondary)]">
                        {option.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Acciones finales */}
        <div className="flex items-center justify-end gap-3">
          <Link to={isEdit && id ? `/drivers/${id}` : '/drivers'}>
            <Button variant="secondary" disabled={isSubmitting}>
              Cancelar
            </Button>
          </Link>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            leftIcon={<Save className="h-4 w-4" strokeWidth={1.85} />}
          >
            {isEdit ? 'Guardar cambios' : 'Registrar conductor'}
          </Button>
        </div>
      </form>
    </div>
  );
}
