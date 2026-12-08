import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, User } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import {
  Button,
  DatePicker,
  DropdownSelect,
  Input,
  Modal,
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
  createPartnerSchema,
  updatePartnerSchema,
  type CreatePartnerFormValues,
  type UpdatePartnerFormValues,
} from '../../../lib/validators';
import type {
  PartnerAffiliateType,
  PartnerView,
} from '../../../types/partner.types';
import { partnersApi } from '../api/partners.api';

interface PartnerFormModalProps {
  open: boolean;
  onClose: () => void;
  partner?: PartnerView | null;
  defaultBranchId?: string | null;
  onSaved?: (partner: PartnerView) => void;
}

const AFFILIATE_CHOICES: Array<{
  value: PartnerAffiliateType;
  label: string;
  description: string;
}> = [
  {
    value: 'SOCIO',
    label: 'Socio',
    description: 'Titular propietario de línea/vehículo',
  },
  {
    value: 'INQUILINO',
    label: 'Inquilino',
    description: 'Propietario en modalidad inquilino',
  },
];

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Modal reutilizable para alta y edición de socios/inquilinos (usado en /partners y en Nuevo Móvil).
 */
export function PartnerFormModal({
  open,
  onClose,
  partner,
  defaultBranchId,
  onSaved,
}: PartnerFormModalProps) {
  const isEdit = Boolean(partner);
  const queryClient = useQueryClient();
  const { user, branch: userBranch } = useAuth();
  const { branches, selectedBranchId } = useBranch();
  const isGlobalAdmin = user?.role === 'ADMIN';

  const [serverError, setServerError] = useState<string | null>(null);

  const activeBranches = branches.filter((b) => b.isActive);
  const resolvedDefaultBranchId =
    defaultBranchId && activeBranches.some((b) => b.id === defaultBranchId)
      ? defaultBranchId
      : selectedBranchId && activeBranches.some((b) => b.id === selectedBranchId)
        ? selectedBranchId
        : (activeBranches[0]?.id ?? '');

  const createForm = useForm<CreatePartnerFormValues>({
    resolver: zodResolver(createPartnerSchema),
    defaultValues: {
      branchId: resolvedDefaultBranchId,
      firstName: '',
      lastName: '',
      phoneCountryCode: DEFAULT_PHONE_COUNTRY,
      phone: '',
      entryDate: getTodayIsoDate(),
      affiliateType: 'SOCIO',
    },
  });

  const editForm = useForm<UpdatePartnerFormValues>({
    resolver: zodResolver(updatePartnerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      phoneCountryCode: DEFAULT_PHONE_COUNTRY,
      phone: '',
      entryDate: getTodayIsoDate(),
      affiliateType: 'SOCIO',
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    if (partner) {
      const phoneParts = splitPhoneParts(
        partner.phone,
        partner.phoneCountryCode,
        partner.phoneNumber,
      );
      editForm.reset({
        firstName: partner.firstName,
        lastName: partner.lastName,
        phoneCountryCode: phoneParts.countryCode,
        phone: phoneParts.localNumber,
        entryDate: partner.entryDate.slice(0, 10),
        affiliateType: partner.affiliateType,
        isActive: partner.isActive,
      });
    } else {
      createForm.reset({
        branchId: resolvedDefaultBranchId,
        firstName: '',
        lastName: '',
        phoneCountryCode: DEFAULT_PHONE_COUNTRY,
        phone: '',
        entryDate: getTodayIsoDate(),
        affiliateType: 'SOCIO',
      });
    }
  }, [open, partner, resolvedDefaultBranchId, createForm, editForm]);

  const branchIdValue = createForm.watch('branchId');
  const selectedCountryCode = isEdit
    ? editForm.watch('phoneCountryCode')
    : createForm.watch('phoneCountryCode');
  const affiliateValue = isEdit
    ? editForm.watch('affiliateType')
    : createForm.watch('affiliateType');
  const isActiveValue = isEdit ? editForm.watch('isActive') : true;

  const branchOptions = activeBranches.map((branch) => ({
    value: branch.id,
    label: `${branch.departmentCode} — ${branch.name}`,
  }));

  const handleCreate = async (values: CreatePartnerFormValues) => {
    setServerError(null);
    if (isGlobalAdmin && !values.branchId) {
      createForm.setError('branchId', {
        type: 'manual',
        message: 'Selecciona una sucursal.',
      });
      return;
    }

    try {
      const created = await partnersApi.createPartner({
        branchId: isGlobalAdmin ? values.branchId : undefined,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        phoneCountryCode: values.phoneCountryCode,
        phone: values.phone.trim(),
        entryDate: values.entryDate,
        affiliateType: values.affiliateType,
      });
      await queryClient.invalidateQueries({ queryKey: ['partners'] });
      toast.success(`Socio "${created.fullName}" registrado.`);
      onSaved?.(created);
      onClose();
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo registrar el socio.',
      );
    }
  };

  const handleEdit = async (values: UpdatePartnerFormValues) => {
    if (!partner) return;
    setServerError(null);
    try {
      const updated = await partnersApi.updatePartner(partner.id, {
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        phoneCountryCode: values.phoneCountryCode,
        phone: values.phone.trim(),
        entryDate: values.entryDate,
        affiliateType: values.affiliateType,
        isActive: values.isActive,
      });
      await queryClient.invalidateQueries({ queryKey: ['partners'] });
      toast.success(`Datos de "${updated.fullName}" actualizados.`);
      onSaved?.(updated);
      onClose();
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo actualizar el socio.',
      );
    }
  };

  const isSubmitting = isEdit
    ? editForm.formState.isSubmitting
    : createForm.formState.isSubmitting;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Editar socio / inquilino' : 'Registrar socio / inquilino'}
      description="Propietario de línea o vehículo cuando el titular no es el mismo conductor."
      size="md"
    >
      <form
        onSubmit={
          isEdit
            ? editForm.handleSubmit(handleEdit)
            : createForm.handleSubmit(handleCreate)
        }
        noValidate
        className="flex flex-col gap-4"
      >
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[12px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-3 text-[13px] text-[var(--status-danger-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        {!isEdit &&
          (isGlobalAdmin ? (
            <DropdownSelect
              label="Sucursal"
              placeholder="Selecciona una sucursal"
              value={branchIdValue ?? ''}
              onChange={(nextBranchId) =>
                createForm.setValue('branchId', nextBranchId, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              options={branchOptions}
              error={createForm.formState.errors.branchId?.message}
            />
          ) : (
            <Input
              label="Sucursal"
              readOnly
              value={
                userBranch
                  ? `${userBranch.name} (${userBranch.departmentCode})`
                  : 'Tu sucursal actual'
              }
            />
          ))}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Nombre(s)"
            placeholder="Roberto"
            autoComplete="given-name"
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
            placeholder="Vargas Torrico"
            autoComplete="family-name"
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

        {isEdit ? (
          <Controller
            name="phone"
            control={editForm.control}
            render={({ field }) => (
              <PhoneInput
                label="Celular"
                hint="Único por sucursal."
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
                hint="Único por sucursal."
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

        <DatePicker
          label="Fecha de ingreso"
          placeholder="Selecciona fecha de ingreso"
          value={
            (isEdit
              ? editForm.watch('entryDate')
              : createForm.watch('entryDate')) ?? ''
          }
          onChange={(nextIso) => {
            if (isEdit) {
              editForm.setValue('entryDate', nextIso, {
                shouldValidate: true,
              });
            } else {
              createForm.setValue('entryDate', nextIso, {
                shouldValidate: true,
              });
            }
          }}
          error={
            isEdit
              ? editForm.formState.errors.entryDate?.message
              : createForm.formState.errors.entryDate?.message
          }
        />

        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-[var(--text-primary)]">
            Tipo de afiliado
          </span>
          <div className="grid grid-cols-2 gap-3">
            {AFFILIATE_CHOICES.map((opt) => {
              const isSelected = affiliateValue === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    if (isEdit) {
                      editForm.setValue('affiliateType', opt.value, {
                        shouldDirty: true,
                      });
                    } else {
                      createForm.setValue('affiliateType', opt.value);
                    }
                  }}
                  className={cn(
                    'flex flex-col items-start gap-0.5 rounded-[14px] border p-3.5 text-left transition-all active:scale-[0.98] cursor-pointer',
                    isSelected
                      ? 'border-[var(--action-primary-bg)] bg-[var(--bg-surface-muted)] ring-1 ring-[var(--action-primary-bg)]'
                      : 'border-[var(--border-input)] bg-[var(--bg-input)] hover:border-[var(--border-strong)]',
                  )}
                >
                  <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                    {opt.label}
                  </span>
                  <span className="text-[11.5px] text-[var(--text-secondary)]">
                    {opt.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {isEdit && (
          <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3">
            <div>
              <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                Estado del socio
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Los socios inactivos no aparecen disponibles al crear un nuevo móvil.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isActiveValue}
              onClick={() => editForm.setValue('isActive', !isActiveValue)}
              className={cn(
                'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer',
                isActiveValue
                  ? 'border-emerald-500/40 bg-emerald-500'
                  : 'border-[var(--border-input)] bg-[var(--status-neutral-bg)]',
              )}
            >
              <span
                className={cn(
                  'inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform',
                  isActiveValue ? 'translate-x-5.5' : 'translate-x-0.5',
                )}
              />
            </button>
          </div>
        )}

        <div className="mt-2 flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {isEdit ? 'Guardar cambios' : 'Registrar socio'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
