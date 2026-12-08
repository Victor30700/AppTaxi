import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Mail, Send, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import {
  Button,
  DropdownSelect,
  Input,
  Modal,
  PhoneInput,
} from '../../../ui';
import { ApiError } from '../../../lib/api-client';
import { PhoneCountryCode } from '../../../lib/phone-countries';
import {
  createBranchAdminSchema,
  type CreateBranchAdminFormValues,
} from '../../../lib/validators';
import type { UserSummary } from '../../../types/auth.types';
import type { BranchView } from '../../../types/branch.types';
import { branchesApi } from '../api/branches.api';

interface CreateBranchAdminModalProps {
  open: boolean;
  onClose: () => void;
  branches: BranchView[];
  defaultBranchId?: string | null;
  onCreated?: (createdAdmin: UserSummary) => void;
}

export function CreateBranchAdminModal({
  open,
  onClose,
  branches,
  defaultBranchId,
  onCreated,
}: CreateBranchAdminModalProps) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const activeBranches = branches.filter((b) => b.isActive);
  const initialBranchId =
    defaultBranchId && activeBranches.some((b) => b.id === defaultBranchId)
      ? defaultBranchId
      : (activeBranches[0]?.id ?? '');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateBranchAdminFormValues>({
    resolver: zodResolver(createBranchAdminSchema),
    defaultValues: {
      branchId: initialBranchId,
      firstName: '',
      lastName: '',
      email: '',
      phoneCountryCode: PhoneCountryCode.BO,
      phone: '',
    },
  });

  const branchIdValue = watch('branchId');
  const phoneCountryCode = watch('phoneCountryCode');
  const phoneValue = watch('phone');

  useEffect(() => {
    if (open) {
      reset({
        branchId: initialBranchId,
        firstName: '',
        lastName: '',
        email: '',
        phoneCountryCode: PhoneCountryCode.BO,
        phone: '',
      });
      setServerError(null);
    }
  }, [open, initialBranchId, reset]);

  const branchOptions = activeBranches.map((branch) => ({
    value: branch.id,
    label: `${branch.departmentCode} — ${branch.name}`,
  }));

  const onSubmit = async (values: CreateBranchAdminFormValues) => {
    setServerError(null);
    try {
      const created = await branchesApi.createBranchAdmin({
        branchId: values.branchId,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim().toLowerCase(),
        phoneCountryCode: values.phoneCountryCode,
        phone: values.phone.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ['branch-admins'] });
      toast.success(
        `Administrador "${created.fullName}" creado. Se enviaron sus credenciales al correo.`,
      );
      onCreated?.(created);
      onClose();
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo crear el administrador de sucursal.',
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nuevo administrador de sucursal"
      description="Asigna una cuenta con acceso operativo exclusivo a la sucursal seleccionada."
      size="md"
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4"
      >
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-3 text-[13px] text-[var(--status-danger-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <DropdownSelect
          label="Sucursal asignada"
          placeholder="Selecciona una sucursal"
          value={branchIdValue ?? ''}
          onChange={(nextBranchId) =>
            setValue('branchId', nextBranchId, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
          options={branchOptions}
          error={errors.branchId?.message}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Nombre(s)"
            placeholder="Carlos"
            autoComplete="given-name"
            leftIcon={<User className="h-4 w-4" strokeWidth={1.75} />}
            error={errors.firstName?.message}
            {...register('firstName')}
          />
          <Input
            label="Apellido(s)"
            placeholder="Quispe Flores"
            autoComplete="family-name"
            leftIcon={<User className="h-4 w-4" strokeWidth={1.75} />}
            error={errors.lastName?.message}
            {...register('lastName')}
          />
        </div>

        <Input
          label="Correo electrónico"
          type="email"
          placeholder="carlos.quispe@ejemplo.com"
          autoComplete="email"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          leftIcon={<Mail className="h-4 w-4" strokeWidth={1.75} />}
          error={errors.email?.message}
          {...register('email')}
        />

        <PhoneInput
          label="Celular"
          countryCode={phoneCountryCode}
          phoneNumber={phoneValue}
          onCountryCodeChange={(code) =>
            setValue('phoneCountryCode', code, { shouldValidate: true })
          }
          onPhoneNumberChange={(digits) =>
            setValue('phone', digits, { shouldValidate: true })
          }
          error={errors.phone?.message}
        />

        <div className="flex items-start gap-2.5 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-3 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
          <Send className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-periwinkle)]" />
          <span>
            El sistema generará una contraseña
            temporal y la enviará automáticamente al correo indicado.
          </span>
        </div>

        <div className="mt-1 flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            disabled={activeBranches.length === 0}
          >
            Crear administrador
          </Button>
        </div>
      </form>
    </Modal>
  );
}
