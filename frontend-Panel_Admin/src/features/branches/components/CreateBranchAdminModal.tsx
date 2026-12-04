import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Lock, Mail, Phone, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button, Input, Modal, Select } from '../../../components/ui';
import { ApiError } from '../../../lib/api-client';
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
  const [serverError, setServerError] = useState<string | null>(null);

  const activeBranches = branches.filter((b) => b.isActive);
  const initialBranchId =
    defaultBranchId && activeBranches.some((b) => b.id === defaultBranchId)
      ? defaultBranchId
      : (activeBranches[0]?.id ?? '');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateBranchAdminFormValues>({
    resolver: zodResolver(createBranchAdminSchema),
    defaultValues: {
      branchId: initialBranchId,
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        branchId: initialBranchId,
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        password: '',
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
      const created = await branchesApi.createBranchAdmin(values);
      toast.success(
        `Administrador "${created.fullName}" creado correctamente.`,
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
      description="Esta cuenta (BRANCH_ADMIN) tendrá acceso exclusivo a los datos de la sucursal asignada."
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[12px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-3 text-[13px] text-[var(--status-danger-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <Select
          label="Sucursal asignada"
          placeholder="Selecciona una sucursal"
          options={branchOptions}
          error={errors.branchId?.message}
          {...register('branchId')}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Nombre(s)"
            placeholder="Carlos"
            leftIcon={<User className="h-4 w-4" strokeWidth={1.75} />}
            error={errors.firstName?.message}
            {...register('firstName')}
          />
          <Input
            label="Apellido(s)"
            placeholder="Quispe Flores"
            leftIcon={<User className="h-4 w-4" strokeWidth={1.75} />}
            error={errors.lastName?.message}
            {...register('lastName')}
          />
        </div>

        <Input
          label="Correo electrónico"
          type="email"
          placeholder="admin.sc@taxiapp.bo"
          leftIcon={<Mail className="h-4 w-4" strokeWidth={1.75} />}
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Celular"
            placeholder="71500001"
            hint="8 dígitos o +591..."
            className="tabular-nums"
            leftIcon={<Phone className="h-4 w-4" strokeWidth={1.75} />}
            error={errors.phone?.message}
            {...register('phone')}
          />
          <Input
            label="Contraseña inicial"
            type="password"
            placeholder="Mínimo 6 caracteres"
            leftIcon={<Lock className="h-4 w-4" strokeWidth={1.75} />}
            error={errors.password?.message}
            {...register('password')}
          />
        </div>

        <div className="mt-2 flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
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
