import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CarFront, Loader2, Plus, Tag } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Badge, Button, Input, Modal } from '../../../components/ui';
import { ApiError } from '../../../lib/api-client';
import { cn } from '../../../lib/cn';
import {
  createVehicleBrandSchema,
  createVehicleModelSchema,
  type CreateVehicleBrandFormValues,
  type CreateVehicleModelFormValues,
} from '../../../lib/validators';
import type {
  VehicleBrandView,
  VehicleModelView,
} from '../../../types/vehicle.types';
import { vehiclesApi } from '../api/vehicles.api';

interface VehicleCatalogModalProps {
  open: boolean;
  onClose: () => void;
  initialBrandId?: string | null;
  onBrandCreated?: (brand: VehicleBrandView) => void;
  onModelCreated?: (model: VehicleModelView) => void;
}

/**
 * Gestor global del catálogo en cascada Marcas -> Modelos.
 * Puede abrirse desde /vehicles o al vuelo dentro del formulario de vehículo.
 */
export function VehicleCatalogModal({
  open,
  onClose,
  initialBrandId,
  onBrandCreated,
  onModelCreated,
}: VehicleCatalogModalProps) {
  const queryClient = useQueryClient();
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [brandError, setBrandError] = useState<string | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);

  const { data: brands = [], isLoading: loadingBrands } = useQuery({
    queryKey: ['vehicle-brands'],
    queryFn: () => vehiclesApi.listBrands(),
    enabled: open,
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (!open) return;
    setBrandError(null);
    setModelError(null);
    if (initialBrandId && brands.some((b) => b.id === initialBrandId)) {
      setSelectedBrandId(initialBrandId);
    } else if (!selectedBrandId && brands.length > 0) {
      setSelectedBrandId(brands[0].id);
    }
  }, [open, initialBrandId, brands, selectedBrandId]);

  const { data: models = [], isLoading: loadingModels } = useQuery({
    queryKey: ['vehicle-models', selectedBrandId],
    queryFn: () => vehiclesApi.listModels(selectedBrandId),
    enabled: open && Boolean(selectedBrandId),
    staleTime: 1000 * 60 * 5,
  });

  const brandForm = useForm<CreateVehicleBrandFormValues>({
    resolver: zodResolver(createVehicleBrandSchema),
    defaultValues: { name: '' },
  });

  const modelForm = useForm<CreateVehicleModelFormValues>({
    resolver: zodResolver(createVehicleModelSchema),
    defaultValues: { brandId: '', name: '' },
  });

  useEffect(() => {
    modelForm.setValue('brandId', selectedBrandId);
  }, [selectedBrandId, modelForm]);

  const onCreateBrand = async (values: CreateVehicleBrandFormValues) => {
    setBrandError(null);
    try {
      const created = await vehiclesApi.createBrand({ name: values.name });
      await queryClient.invalidateQueries({ queryKey: ['vehicle-brands'] });
      brandForm.reset({ name: '' });
      setSelectedBrandId(created.id);
      toast.success(`Marca "${created.name}" creada.`);
      onBrandCreated?.(created);
    } catch (err) {
      setBrandError(
        err instanceof ApiError ? err.message : 'No se pudo crear la marca.',
      );
    }
  };

  const onCreateModel = async (values: CreateVehicleModelFormValues) => {
    setModelError(null);
    try {
      const created = await vehiclesApi.createModel({
        brandId: values.brandId,
        name: values.name,
      });
      await queryClient.invalidateQueries({
        queryKey: ['vehicle-models', values.brandId],
      });
      modelForm.reset({ brandId: values.brandId, name: '' });
      toast.success(`Modelo "${created.brandName} ${created.name}" creado.`);
      onModelCreated?.(created);
    } catch (err) {
      setModelError(
        err instanceof ApiError ? err.message : 'No se pudo crear el modelo.',
      );
    }
  };

  const activeBrand = brands.find((b) => b.id === selectedBrandId);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Catálogo de Marcas y Modelos"
      description="Administra el catálogo global compartido entre todas las sucursales."
      size="lg"
    >
      <div className="grid gap-6 md:grid-cols-2">
        {/* Columna izquierda: Marcas */}
        <div className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
              <Tag className="h-4 w-4 text-[var(--brand-yellow)]" />
              Marcas
            </span>
            <Badge variant="neutral" showDot={false}>
              {brands.length}
            </Badge>
          </div>

          <form
            onSubmit={brandForm.handleSubmit(onCreateBrand)}
            noValidate
            className="flex items-start gap-2"
          >
            <Input
              placeholder="Nueva marca (ej. Toyota)"
              containerClassName="flex-1"
              error={brandForm.formState.errors.name?.message}
              {...brandForm.register('name')}
            />
            <Button
              type="submit"
              variant="primary"
              isLoading={brandForm.formState.isSubmitting}
              leftIcon={<Plus className="h-4 w-4" />}
              className="h-[44px]"
            >
              Crear
            </Button>
          </form>

          {brandError && (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-xs text-[var(--status-danger-text)]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {brandError}
            </p>
          )}

          <div className="max-h-64 overflow-y-auto rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-1.5">
            {loadingBrands ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-yellow)]" />
                Cargando marcas...
              </div>
            ) : brands.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                Sin marcas registradas aún.
              </p>
            ) : (
              <div className="flex flex-col gap-1">
                {brands.map((brand) => {
                  const isSelected = brand.id === selectedBrandId;
                  return (
                    <button
                      key={brand.id}
                      type="button"
                      onClick={() => {
                        setSelectedBrandId(brand.id);
                        setModelError(null);
                      }}
                      className={cn(
                        'flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-left text-sm transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-[var(--brand-yellow)]/18 font-semibold text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--glass-pill-bg)] hover:text-[var(--text-primary)]',
                      )}
                    >
                      <span>{brand.name}</span>
                      {isSelected && (
                        <span className="h-2 w-2 rounded-full bg-[var(--brand-yellow)]" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Columna derecha: Modelos de la marca seleccionada */}
        <div className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
              <CarFront className="h-4 w-4 text-[var(--brand-yellow)]" />
              Modelos {activeBrand ? `· ${activeBrand.name}` : ''}
            </span>
            <Badge variant="neutral" showDot={false}>
              {models.length}
            </Badge>
          </div>

          <form
            onSubmit={modelForm.handleSubmit(onCreateModel)}
            noValidate
            className="flex items-start gap-2"
          >
            <input type="hidden" {...modelForm.register('brandId')} />
            <Input
              placeholder={
                activeBrand
                  ? `Nuevo modelo de ${activeBrand.name}`
                  : 'Selecciona una marca primero'
              }
              disabled={!selectedBrandId}
              containerClassName="flex-1"
              error={modelForm.formState.errors.name?.message}
              {...modelForm.register('name')}
            />
            <Button
              type="submit"
              variant="primary"
              disabled={!selectedBrandId}
              isLoading={modelForm.formState.isSubmitting}
              leftIcon={<Plus className="h-4 w-4" />}
              className="h-[44px]"
            >
              Crear
            </Button>
          </form>

          {modelError && (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-xs text-[var(--status-danger-text)]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {modelError}
            </p>
          )}

          <div className="max-h-64 overflow-y-auto rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-2">
            {!selectedBrandId ? (
              <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                Selecciona una marca para ver sus modelos.
              </p>
            ) : loadingModels ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-yellow)]" />
                Cargando modelos...
              </div>
            ) : models.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                Esta marca aún no tiene modelos registrados.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {models.map((model) => (
                  <span
                    key={model.id}
                    className="glass-pill inline-flex items-center rounded-full px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                  >
                    {model.name}
                  </span>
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
