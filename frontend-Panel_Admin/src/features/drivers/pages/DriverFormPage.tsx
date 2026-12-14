import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  FileText,
  IdCard,
  Loader2,
  Mail,
  MapPin,
  Save,
  User,
} from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  DatePicker,
  DropdownSelect,
  FormPageTemplate,
  Input,
  PhoneInput,
} from '../../../ui';
import { useAuth } from '../../../context/AuthContext';
import { useBranch } from '../../../context/BranchContext';
import { ApiError } from '../../../lib/api-client';
import { cn } from '../../../lib/cn';
import {
  DEFAULT_PHONE_COUNTRY,
  splitPhoneParts,
} from '../../../lib/phone-countries';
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

  const { user } = useAuth();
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

  // Formulario de creación (sin contraseña: el backend la genera y envía por correo)
  const createForm = useForm<CreateDriverFormValues>({
    resolver: zodResolver(createDriverSchema),
    defaultValues: {
      branchId: defaultBranchId,
      firstName: '',
      lastName: '',
      email: '',
      phoneCountryCode: DEFAULT_PHONE_COUNTRY,
      phone: '',
      birthDate: '',
      ciNumber: '',
      ciComplement: '',
      ciIssuedDept: 'LP',
      address: '',
      affiliateType: 'SOCIO_TITULAR',
    },
  });

  // Formulario de edición (mismo estilo, correo editable y celular con banderas)
  const editForm = useForm<UpdateDriverFormValues>({
    resolver: zodResolver(updateDriverSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phoneCountryCode: DEFAULT_PHONE_COUNTRY,
      phone: '',
      birthDate: '',
      ciNumber: '',
      ciComplement: '',
      ciIssuedDept: 'LP',
      address: '',
      affiliateType: 'SOCIO_TITULAR',
      reason: '',
    },
  });

  useEffect(() => {
    if (!isEdit && isGlobalAdmin && defaultBranchId && !createForm.getValues('branchId')) {
      createForm.setValue('branchId', defaultBranchId);
    }
  }, [isEdit, isGlobalAdmin, defaultBranchId, createForm]);

  useEffect(() => {
    if (isEdit && existingDriver) {
      const phoneParts = splitPhoneParts(
        existingDriver.user.phone,
        existingDriver.user.phoneCountryCode,
        existingDriver.user.phoneNumber,
      );
      editForm.reset({
        firstName: existingDriver.user.firstName,
        lastName: existingDriver.user.lastName,
        email: existingDriver.user.email ?? '',
        phoneCountryCode: phoneParts.countryCode,
        phone: phoneParts.localNumber,
        birthDate: existingDriver.profile.birthDate.slice(0, 10),
        ciNumber: existingDriver.profile.ciNumber,
        ciComplement: existingDriver.profile.ciComplement ?? '',
        ciIssuedDept: existingDriver.profile.ciIssuedDept,
        address: existingDriver.profile.address,
        affiliateType: existingDriver.profile.affiliateType,
        reason: '',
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

  const selectedCountryCode = isEdit
    ? editForm.watch('phoneCountryCode')
    : createForm.watch('phoneCountryCode');

  const ciIssuedDeptValue = isEdit
    ? editForm.watch('ciIssuedDept')
    : createForm.watch('ciIssuedDept');

  const departmentOptions = departments.map((dept) => ({
    value: dept.code,
    label: `${dept.code} — ${dept.name}`,
  }));

  const handleCreateSubmit = async (values: CreateDriverFormValues) => {
    setServerError(null);
    const resolvedBranchId = isGlobalAdmin
      ? values.branchId || defaultBranchId
      : undefined;

    if (isGlobalAdmin && !resolvedBranchId) {
      setServerError(
        'No hay una sucursal activa seleccionada para registrar el conductor.',
      );
      return;
    }

    try {
      const created = await driversApi.createDriver({
        branchId: resolvedBranchId,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        phoneCountryCode: values.phoneCountryCode,
        phone: values.phone.trim(),
        birthDate: values.birthDate,
        ciNumber: values.ciNumber.trim(),
        ciComplement: values.ciComplement?.trim() || undefined,
        ciIssuedDept: values.ciIssuedDept as DepartmentCode,
        address: values.address.trim(),
        affiliateType: values.affiliateType,
      });

      await queryClient.invalidateQueries({ queryKey: ['drivers'] });
      toast.success(
        `Conductor "${created.user.fullName}" registrado. Se enviaron sus credenciales al correo.`,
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
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        phoneCountryCode: values.phoneCountryCode,
        phone: values.phone.trim(),
        birthDate: values.birthDate,
        ciNumber: values.ciNumber.trim(),
        ciComplement: values.ciComplement?.trim() || null,
        ciIssuedDept: values.ciIssuedDept as DepartmentCode,
        address: values.address.trim(),
        affiliateType: values.affiliateType,
        reason: values.reason?.trim() || undefined,
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['drivers'] }),
        queryClient.invalidateQueries({ queryKey: ['driver', id] }),
      ]);
      toast.success(`Datos de "${updated.user.fullName}" actualizados.`);
      navigate('/drivers', { replace: true });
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
        <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-periwinkle)]" />
        <span>Cargando datos del conductor...</span>
      </div>
    );
  }

  const isSubmitting = isEdit
    ? editForm.formState.isSubmitting
    : createForm.formState.isSubmitting;

  return (
    <FormPageTemplate
      backTo="/drivers"
      backLabel="Volver a conductores"
      title={isEdit ? 'Editar conductor' : 'Registrar nuevo conductor'}
      description={
        isEdit
          ? 'Actualiza los datos personales, contacto, CI o afiliación del conductor.'
          : 'Completa los datos del conductor. Las credenciales de acceso se enviarán automáticamente a su correo.'
      }
      className="max-w-[1160px]"
    >

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[16px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-3.5 text-[13.5px] text-[var(--status-danger-text)]"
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
        className="flex flex-col gap-5"
      >
        {/* Bloque 1: Datos de cuenta y contacto */}
        <section className="bento-card rounded-[26px] p-6 sm:p-7">
          <div className="mb-5">
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Datos de cuenta y contacto
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Información personal y medios de acceso para la aplicación móvil.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Nombre(s)"
                placeholder="Juan Pablo"
                autoComplete="given-name"
                leftIcon={<User className="h-4 w-4" strokeWidth={1.8} />}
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
                autoComplete="family-name"
                leftIcon={<User className="h-4 w-4" strokeWidth={1.8} />}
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Correo electrónico"
                type="email"
                placeholder="conductor@ejemplo.com"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                hint={
                  isEdit
                    ? undefined
                    : 'Enviaremos las credenciales de acceso a este correo.'
                }
                leftIcon={<Mail className="h-4 w-4" strokeWidth={1.8} />}
                error={
                  isEdit
                    ? editForm.formState.errors.email?.message
                    : createForm.formState.errors.email?.message
                }
                {...(isEdit
                  ? editForm.register('email')
                  : createForm.register('email'))}
              />

              {isEdit ? (
                <Controller
                  name="phone"
                  control={editForm.control}
                  render={({ field }) => (
                    <PhoneInput
                      label="Celular"
                      countryCode={selectedCountryCode}
                      phoneNumber={field.value}
                      onCountryCodeChange={(code) =>
                        editForm.setValue('phoneCountryCode', code, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      onPhoneNumberChange={field.onChange}
                      onBlur={field.onBlur}
                      error={editForm.formState.errors.phone?.message}
                    />
                  )}
                />
              ) : (
                <Controller
                  name="phone"
                  control={createForm.control}
                  render={({ field }) => (
                    <PhoneInput
                      label="Celular"
                      countryCode={selectedCountryCode}
                      phoneNumber={field.value}
                      onCountryCodeChange={(code) =>
                        createForm.setValue('phoneCountryCode', code, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      onPhoneNumberChange={field.onChange}
                      onBlur={field.onBlur}
                      error={createForm.formState.errors.phone?.message}
                    />
                  )}
                />
              )}
            </div>
          </div>
        </section>

        {/* Bloque 2: Documentación y afiliación */}
        <section className="bento-card rounded-[26px] p-6 sm:p-7">
          <div className="mb-5">
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Documentación y afiliación
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Cédula de identidad (CI), expedición departamental y relación con la línea.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Número de CI"
                placeholder="8345120"
                className="tabular-nums"
                leftIcon={<IdCard className="h-4 w-4" strokeWidth={1.8} />}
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

              <DropdownSelect
                label="Expedido en"
                placeholder="Selecciona departamento"
                searchPlaceholder="Buscar departamento..."
                value={ciIssuedDeptValue ?? ''}
                onChange={(nextDept) => {
                  if (isEdit) {
                    editForm.setValue('ciIssuedDept', nextDept as DepartmentCode, {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                  } else {
                    createForm.setValue('ciIssuedDept', nextDept as DepartmentCode, {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                  }
                }}
                isLoading={loadingDepartments}
                disabled={loadingDepartments}
                options={departmentOptions}
                error={
                  isEdit
                    ? editForm.formState.errors.ciIssuedDept?.message
                    : createForm.formState.errors.ciIssuedDept?.message
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <DatePicker
                  label="Fecha de nacimiento"
                  placeholder="Selecciona fecha de nacimiento"
                  defaultViewYear={1995}
                  maxDate={new Date().toISOString().slice(0, 10)}
                  value={birthDateValue ?? ''}
                  onChange={(nextIso) => {
                    if (isEdit) {
                      editForm.setValue('birthDate', nextIso, {
                        shouldValidate: true,
                      });
                    } else {
                      createForm.setValue('birthDate', nextIso, {
                        shouldValidate: true,
                      });
                    }
                  }}
                  error={
                    isEdit
                      ? editForm.formState.errors.birthDate?.message
                      : createForm.formState.errors.birthDate?.message
                  }
                />
                {computedAge !== null && (
                  <div className="flex items-center gap-2 pt-0.5">
                    <Badge
                      variant={computedAge >= 18 ? 'success' : 'danger'}
                      showDot={false}
                    >
                      {computedAge >= 18
                        ? `${computedAge} años · Mayor de edad`
                        : `${computedAge} años · Requiere ≥ 18`}
                    </Badge>
                  </div>
                )}
              </div>

              <Input
                label="Dirección de domicilio"
                placeholder="Av. 6 de Agosto #1420, Sopocachi"
                autoComplete="street-address"
                leftIcon={<MapPin className="h-4 w-4" strokeWidth={1.8} />}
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

            <div className="flex flex-col gap-2 pt-1">
              <span className="text-[13px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                Tipo de afiliado
              </span>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
                        'flex flex-col items-start gap-1 rounded-[16px] border p-3.5 text-left transition-all active:scale-[0.98] cursor-pointer',
                        isSelected
                          ? 'border-[var(--focus-border)] bg-[var(--badge-warning-bg)] text-[var(--text-primary)]'
                          : 'border-[var(--border-input)] bg-[var(--bg-input)] hover:border-[var(--border-input-hover)]',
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
            {isEdit && (
              <div className="border-t border-[var(--border-subtle)] pt-4">
                <Input
                  label="Motivo del cambio (opcional)"
                  placeholder="Ej. Actualización de número celular o dirección a solicitud del conductor"
                  hint="Si lo dejas vacío, el historial registrará un motivo descriptivo automáticamente."
                  maxLength={300}
                  leftIcon={<FileText className="h-4 w-4" strokeWidth={1.8} />}
                  error={editForm.formState.errors.reason?.message}
                  {...editForm.register('reason')}
                />
              </div>
            )}
          </div>
        </section>

        {/* Acciones finales */}
        <div className="flex items-center justify-end gap-3">
          <Link to="/drivers">
            <Button variant="secondary" disabled={isSubmitting}>
              Cancelar
            </Button>
          </Link>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            leftIcon={<Save className="h-4 w-4" strokeWidth={1.9} />}
          >
            {isEdit ? 'Guardar cambios' : 'Registrar conductor'}
          </Button>
        </div>
      </form>
    </FormPageTemplate>
  );
}
