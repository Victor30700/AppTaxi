import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Building2, Gauge, MapPin } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button, Input, Modal, Select } from '../../../components/ui';
import { ApiError } from '../../../lib/api-client';
import { cn } from '../../../lib/cn';
import {
  createBranchSchema,
  type CreateBranchFormValues,
} from '../../../lib/validators';
import type { BranchView, DepartmentCode } from '../../../types/branch.types';
import { branchesApi } from '../api/branches.api';

interface CreateBranchModalProps {
  open: boolean;
  onClose: () => void;
  existingBranches: BranchView[];
}

export function CreateBranchModal({
  open,
  onClose,
  existingBranches,
}: CreateBranchModalProps) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const [nameWasEdited, setNameWasEdited] = useState(false);

  const { data: departments = [], isLoading: loadingDepartments } = useQuery({
    queryKey: ['catalogs', 'bolivia-departments'],
    queryFn: () => branchesApi.listBoliviaDepartments(),
    staleTime: 1000 * 60 * 60,
    enabled: open,
  });

  const takenCodes = new Set(existingBranches.map((b) => b.departmentCode));

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateBranchFormValues>({
    resolver: zodResolver(createBranchSchema),
    defaultValues: {
      departmentCode: undefined,
      name: '',
      tariffStrategy: 'TAXIMETER',
    },
  });

  const selectedCode = watch('departmentCode');
  const tariffStrategy = watch('tariffStrategy');

  useEffect(() => {
    if (!open) {
      reset({
        departmentCode: undefined,
        name: '',
        tariffStrategy: 'TAXIMETER',
      });
      setServerError(null);
      setNameWasEdited(false);
    }
  }, [open, reset]);

  // Autocompleta nombre sugerido al elegir departamento si el usuario no lo editó manualmente
  useEffect(() => {
    if (!selectedCode || nameWasEdited) return;
    const dept = departments.find((d) => d.code === selectedCode);
    if (dept) {
      setValue('name', `Sucursal ${dept.name}`, { shouldValidate: true });
    }
  }, [selectedCode, departments, nameWasEdited, setValue]);

  const departmentOptions = departments.map((dept) => {
    const isTaken = takenCodes.has(dept.code);
    return {
      value: dept.code,
      label: isTaken
        ? `${dept.code} — ${dept.name} (Ya registrada)`
        : `${dept.code} — ${dept.name}`,
      disabled: isTaken,
    };
  });

  const onSubmit = async (values: CreateBranchFormValues) => {
    setServerError(null);
    try {
      const created = await branchesApi.createBranch({
        departmentCode: values.departmentCode as DepartmentCode,
        name: values.name,
        tariffStrategy: values.tariffStrategy,
      });
      await queryClient.invalidateQueries({ queryKey: ['branches'] });
      toast.success(`Sucursal "${created.name}" (${created.departmentCode}) creada.`);
      onClose();
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo crear la sucursal. Inténtalo nuevamente.',
      );
    }
  };

  const nameField = register('name');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nueva sucursal departamental"
      description="Registra una oficina operativa para un departamento de Bolivia."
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
          label="Departamento"
          placeholder={
            loadingDepartments
              ? 'Cargando departamentos...'
              : 'Selecciona un departamento'
          }
          disabled={loadingDepartments}
          options={departmentOptions}
          error={errors.departmentCode?.message}
          {...register('departmentCode')}
        />

        <Input
          label="Nombre de la sucursal"
          placeholder="Ej. Sucursal Santa Cruz"
          leftIcon={<Building2 className="h-4 w-4" strokeWidth={1.75} />}
          error={errors.name?.message}
          {...nameField}
          onChange={(event) => {
            setNameWasEdited(event.target.value.trim().length > 0);
            void nameField.onChange(event);
          }}
        />

        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-[var(--text-primary)]">
            Estrategia tarifaria
          </span>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setValue('tariffStrategy', 'TAXIMETER')}
              className={cn(
                'flex flex-col items-start gap-1 rounded-[14px] border p-3.5 text-left transition-all active:scale-[0.98] cursor-pointer',
                tariffStrategy === 'TAXIMETER'
                  ? 'border-[var(--brand-yellow)] bg-[var(--brand-yellow)]/12 text-[var(--text-primary)] shadow-[0_0_0_1px_var(--brand-yellow)]'
                  : 'border-[var(--border-input)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--glass-border-strong)]',
              )}
            >
              <Gauge
                className={cn(
                  'h-4 w-4',
                  tariffStrategy === 'TAXIMETER'
                    ? 'text-[var(--brand-yellow)]'
                    : 'text-[var(--text-tertiary)]',
                )}
              />
              <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                Taxímetro
              </span>
              <span className="text-[11.5px] text-[var(--text-secondary)]">
                Cobro dinámico por distancia y tiempo
              </span>
            </button>

            <button
              type="button"
              onClick={() => setValue('tariffStrategy', 'ZONE')}
              className={cn(
                'flex flex-col items-start gap-1 rounded-[14px] border p-3.5 text-left transition-all active:scale-[0.98] cursor-pointer',
                tariffStrategy === 'ZONE'
                  ? 'border-[var(--brand-yellow)] bg-[var(--brand-yellow)]/12 text-[var(--text-primary)] shadow-[0_0_0_1px_var(--brand-yellow)]'
                  : 'border-[var(--border-input)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--glass-border-strong)]',
              )}
            >
              <MapPin
                className={cn(
                  'h-4 w-4',
                  tariffStrategy === 'ZONE'
                    ? 'text-[var(--brand-yellow)]'
                    : 'text-[var(--text-tertiary)]',
                )}
              />
              <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                Por Zonas
              </span>
              <span className="text-[11.5px] text-[var(--text-secondary)]">
                Tarifario fijo entre zonas urbanas
              </span>
            </button>
          </div>
          {errors.tariffStrategy?.message && (
            <p role="alert" className="text-xs font-medium text-[var(--status-danger-text)]">
              {errors.tariffStrategy.message}
            </p>
          )}
        </div>

        <div className="mt-2 flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            Crear sucursal
          </Button>
        </div>
      </form>
    </Modal>
  );
}
