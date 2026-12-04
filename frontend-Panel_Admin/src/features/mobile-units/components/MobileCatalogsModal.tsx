import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Layers, Loader2, Plus, Tags } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Badge, Button, Input, Modal } from '../../../components/ui';
import { ApiError } from '../../../lib/api-client';
import {
  createMobileGroupSchema,
  createMobileTypeSchema,
  type CreateMobileGroupFormValues,
  type CreateMobileTypeFormValues,
} from '../../../lib/validators';
import type {
  MobileGroupView,
  MobileTypeView,
} from '../../../types/mobile-unit.types';
import { mobileUnitsApi } from '../api/mobile-units.api';

interface MobileCatalogsModalProps {
  open: boolean;
  onClose: () => void;
  onGroupCreated?: (group: MobileGroupView) => void;
  onTypeCreated?: (type: MobileTypeView) => void;
}

/**
 * Gestor de catálogos globales de Móvil: Grupos (A–Z) y Tipos de Móvil.
 */
export function MobileCatalogsModal({
  open,
  onClose,
  onGroupCreated,
  onTypeCreated,
}: MobileCatalogsModalProps) {
  const queryClient = useQueryClient();
  const [groupError, setGroupError] = useState<string | null>(null);
  const [typeError, setTypeError] = useState<string | null>(null);

  const { data: groups = [], isLoading: loadingGroups } = useQuery({
    queryKey: ['mobile-groups'],
    queryFn: () => mobileUnitsApi.listGroups(),
    enabled: open,
    staleTime: 1000 * 60 * 5,
  });

  const { data: types = [], isLoading: loadingTypes } = useQuery({
    queryKey: ['mobile-types'],
    queryFn: () => mobileUnitsApi.listTypes(),
    enabled: open,
    staleTime: 1000 * 60 * 5,
  });

  const groupForm = useForm<CreateMobileGroupFormValues>({
    resolver: zodResolver(createMobileGroupSchema),
    defaultValues: { code: '', name: '' },
  });

  const typeForm = useForm<CreateMobileTypeFormValues>({
    resolver: zodResolver(createMobileTypeSchema),
    defaultValues: { name: '', description: '' },
  });

  const onCreateGroup = async (values: CreateMobileGroupFormValues) => {
    setGroupError(null);
    try {
      const created = await mobileUnitsApi.createGroup({
        code: values.code,
        name: values.name || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ['mobile-groups'] });
      groupForm.reset({ code: '', name: '' });
      toast.success(`Grupo "${created.name}" creado.`);
      onGroupCreated?.(created);
    } catch (err) {
      setGroupError(
        err instanceof ApiError ? err.message : 'No se pudo crear el grupo.',
      );
    }
  };

  const onCreateType = async (values: CreateMobileTypeFormValues) => {
    setTypeError(null);
    try {
      const created = await mobileUnitsApi.createType({
        name: values.name,
        description: values.description || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ['mobile-types'] });
      typeForm.reset({ name: '', description: '' });
      toast.success(`Tipo de móvil "${created.name}" creado.`);
      onTypeCreated?.(created);
    } catch (err) {
      setTypeError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo crear el tipo de móvil.',
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Grupos y Tipos de Móvil"
      description="Catálogos globales para clasificar las unidades móviles en todas las sucursales."
      size="lg"
    >
      <div className="grid gap-6 md:grid-cols-2">
        {/* Columna izquierda: Grupos */}
        <div className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
              <Layers className="h-4 w-4 text-[var(--brand-yellow)]" />
              Grupos de móvil
            </span>
            <Badge variant="neutral" showDot={false}>
              {groups.length}
            </Badge>
          </div>

          <form
            onSubmit={groupForm.handleSubmit(onCreateGroup)}
            noValidate
            className="flex flex-col gap-2.5"
          >
            <div className="grid grid-cols-3 gap-2">
              <Input
                placeholder="Código (AA)"
                className="uppercase"
                error={groupForm.formState.errors.code?.message}
                {...groupForm.register('code')}
              />
              <Input
                placeholder="Nombre (opcional)"
                containerClassName="col-span-2"
                error={groupForm.formState.errors.name?.message}
                {...groupForm.register('name')}
              />
            </div>

            {groupError && (
              <p
                role="alert"
                className="flex items-center gap-1.5 text-xs text-[var(--status-danger-text)]"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {groupError}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={groupForm.formState.isSubmitting}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Agregar grupo
            </Button>
          </form>

          <div className="max-h-56 overflow-y-auto rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-2.5">
            {loadingGroups ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-yellow)]" />
                Cargando grupos...
              </div>
            ) : groups.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                Sin grupos registrados.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {groups.map((group) => (
                  <span
                    key={group.id}
                    className="glass-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                  >
                    <span className="font-bold text-[var(--brand-yellow)]">
                      {group.code}
                    </span>
                    <span className="text-[var(--text-secondary)]">
                      {group.name}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Columna derecha: Tipos de móvil */}
        <div className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
              <Tags className="h-4 w-4 text-[var(--brand-yellow)]" />
              Tipos de móvil
            </span>
            <Badge variant="neutral" showDot={false}>
              {types.length}
            </Badge>
          </div>

          <form
            onSubmit={typeForm.handleSubmit(onCreateType)}
            noValidate
            className="flex flex-col gap-2.5"
          >
            <Input
              placeholder="Nombre (ej. Camioneta)"
              error={typeForm.formState.errors.name?.message}
              {...typeForm.register('name')}
            />
            <Input
              placeholder="Descripción breve (opcional)"
              error={typeForm.formState.errors.description?.message}
              {...typeForm.register('description')}
            />

            {typeError && (
              <p
                role="alert"
                className="flex items-center gap-1.5 text-xs text-[var(--status-danger-text)]"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {typeError}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={typeForm.formState.isSubmitting}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Agregar tipo
            </Button>
          </form>

          <div className="max-h-56 overflow-y-auto rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-2">
            {loadingTypes ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-yellow)]" />
                Cargando tipos...
              </div>
            ) : types.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                Sin tipos registrados.
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {types.map((type) => (
                  <div
                    key={type.id}
                    className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2"
                  >
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {type.name}
                    </p>
                    {type.description && (
                      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        {type.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 flex justify-end border-t border-[var(--border-subtle)] pt-4">
        <Button variant="secondary" onClick={onClose}>
          Listo
        </Button>
      </div>
    </Modal>
  );
}
