import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CarFront,
  Loader2,
  Palette,
  Plus,
  Save,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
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
  createVehicleSchema,
  getMaxVehicleYear,
  updateVehicleSchema,
  type CreateVehicleFormValues,
  type UpdateVehicleFormValues,
} from '../../../lib/validators';
import type { VehicleStatus } from '../../../types/vehicle.types';
import { vehiclesApi } from '../api/vehicles.api';
import { VehicleCatalogModal } from '../components/VehicleCatalogModal';

const VEHICLE_STATUS_CHOICES: Array<{
  value: VehicleStatus;
  label: string;
  description: string;
}> = [
  {
    value: 'ACTIVE',
    label: 'Activo',
    description: 'Habilitado para operar o asignarse a un móvil',
  },
  {
    value: 'MAINTENANCE',
    label: 'Mantenimiento',
    description: 'Fuera de servicio temporal por taller',
  },
  {
    value: 'INACTIVE',
    label: 'Inactivo',
    description: 'Vehículo dado de baja o pausado',
  },
];

export function VehicleFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { user, branch: userBranch } = useAuth();
  const { branches, selectedBranchId } = useBranch();
  const isGlobalAdmin = user?.role === 'ADMIN';

  const [serverError, setServerError] = useState<string | null>(null);
  const [catalogOpen, setCatalogOpen] = useState(false);

  const activeBranches = branches.filter((b) => b.isActive);
  const defaultBranchId =
    selectedBranchId && activeBranches.some((b) => b.id === selectedBranchId)
      ? selectedBranchId
      : (activeBranches[0]?.id ?? '');

  const { data: existingVehicle, isLoading: loadingVehicle } = useQuery({
    queryKey: ['vehicle', id],
    queryFn: () => vehiclesApi.getVehicle(id!),
    enabled: isEdit && Boolean(id),
    staleTime: 60_000,
  });

  const createForm = useForm<CreateVehicleFormValues>({
    resolver: zodResolver(createVehicleSchema),
    defaultValues: {
      branchId: defaultBranchId,
      brandId: '',
      modelId: '',
      plate: '',
      year: new Date().getFullYear(),
      color: '',
    },
  });

  const editForm = useForm<UpdateVehicleFormValues>({
    resolver: zodResolver(updateVehicleSchema),
    defaultValues: {
      brandId: '',
      modelId: '',
      plate: '',
      year: new Date().getFullYear(),
      color: '',
      status: 'ACTIVE',
    },
  });

  useEffect(() => {
    if (!isEdit && isGlobalAdmin && defaultBranchId && !createForm.getValues('branchId')) {
      createForm.setValue('branchId', defaultBranchId);
    }
  }, [isEdit, isGlobalAdmin, defaultBranchId, createForm]);

  useEffect(() => {
    if (isEdit && existingVehicle) {
      editForm.reset({
        brandId: existingVehicle.brandId,
        modelId: existingVehicle.modelId,
        plate: existingVehicle.plate,
        year: existingVehicle.year,
        color: existingVehicle.color,
        status: existingVehicle.status,
      });
    }
  }, [isEdit, existingVehicle, editForm]);

  const currentBrandId = isEdit
    ? editForm.watch('brandId')
    : createForm.watch('brandId');
  const currentStatus = isEdit ? editForm.watch('status') : 'ACTIVE';

  const { data: brands = [], isLoading: loadingBrands } = useQuery({
    queryKey: ['vehicle-brands'],
    queryFn: () => vehiclesApi.listBrands(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: models = [], isLoading: loadingModels } = useQuery({
    queryKey: ['vehicle-models', currentBrandId],
    queryFn: () => vehiclesApi.listModels(currentBrandId),
    enabled: Boolean(currentBrandId),
    staleTime: 1000 * 60 * 5,
  });

  const handleBrandChange = (nextBrandId: string) => {
    if (isEdit) {
      editForm.setValue('brandId', nextBrandId, { shouldValidate: true });
      editForm.setValue('modelId', '', { shouldValidate: false });
    } else {
      createForm.setValue('brandId', nextBrandId, { shouldValidate: true });
      createForm.setValue('modelId', '', { shouldValidate: false });
    }
  };

  const handleCreate = async (values: CreateVehicleFormValues) => {
    setServerError(null);
    if (isGlobalAdmin && !values.branchId) {
      createForm.setError('branchId', {
        type: 'manual',
        message: 'Selecciona la sucursal del vehículo.',
      });
      return;
    }

    try {
      const created = await vehiclesApi.createVehicle({
        branchId: isGlobalAdmin ? values.branchId : undefined,
        brandId: values.brandId,
        modelId: values.modelId,
        plate: values.plate,
        year: values.year,
        color: values.color,
      });
      await queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      toast.success(
        `Vehículo ${created.plate} registrado. Ahora puedes cargar sus 6 fotos.`,
      );
      navigate(`/vehicles/${created.id}`, { replace: true });
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo registrar el vehículo.',
      );
    }
  };

  const handleEdit = async (values: UpdateVehicleFormValues) => {
    if (!id) return;
    setServerError(null);
    try {
      const updated = await vehiclesApi.updateVehicle(id, {
        brandId: values.brandId,
        modelId: values.modelId,
        plate: values.plate,
        year: values.year,
        color: values.color,
        status: values.status,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['vehicles'] }),
        queryClient.invalidateQueries({ queryKey: ['vehicle', id] }),
      ]);
      toast.success(`Vehículo ${updated.plate} actualizado.`);
      navigate(`/vehicles/${id}`, { replace: true });
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo actualizar el vehículo.',
      );
    }
  };

  if (isEdit && loadingVehicle) {
    return (
      <div className="flex items-center justify-center gap-2.5 py-20 text-sm text-[var(--text-secondary)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-yellow)]" />
        <span>Cargando datos del vehículo...</span>
      </div>
    );
  }

  const isSubmitting = isEdit
    ? editForm.formState.isSubmitting
    : createForm.formState.isSubmitting;

  const branchOptions = activeBranches.map((branch) => ({
    value: branch.id,
    label: `${branch.departmentCode} — ${branch.name}`,
  }));

  const brandOptions = brands.map((brand) => ({
    value: brand.id,
    label: brand.name,
  }));

  const modelOptions = models.map((model) => ({
    value: model.id,
    label: model.name,
  }));

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to={isEdit && id ? `/vehicles/${id}` : '/vehicles'}>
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
              {isEdit ? 'Editar vehículo' : 'Registrar nuevo vehículo'}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              {isEdit
                ? 'Actualiza placa, catálogo marca/modelo, color o estado operativo.'
                : 'Al guardar pasarás directo a la galería para subir las 6 fotos etiquetadas.'}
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
            ? editForm.handleSubmit(handleEdit)
            : createForm.handleSubmit(handleCreate)
        }
        noValidate
        className="flex flex-col gap-6"
      >
        <Card>
          <CardHeader>
            <CardTitle>Identificación y catálogo (Marca → Modelo)</CardTitle>
            <CardDescription>
              Elige la marca para filtrar sus modelos o agrega una nueva marca/modelo al vuelo.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 pt-4">
            {!isEdit &&
              (isGlobalAdmin ? (
                <Select
                  label="Sucursal"
                  placeholder="Selecciona una sucursal"
                  options={branchOptions}
                  error={createForm.formState.errors.branchId?.message}
                  {...createForm.register('branchId')}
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
              <div className="flex items-end gap-2">
                <Select
                  label="Marca"
                  placeholder={
                    loadingBrands ? 'Cargando marcas...' : 'Selecciona una marca'
                  }
                  disabled={loadingBrands}
                  options={brandOptions}
                  containerClassName="flex-1"
                  value={currentBrandId}
                  onChange={(e) => handleBrandChange(e.target.value)}
                  error={
                    isEdit
                      ? editForm.formState.errors.brandId?.message
                      : createForm.formState.errors.brandId?.message
                  }
                />
                <Button
                  variant="secondary"
                  title="Crear nueva marca o modelo"
                  aria-label="Gestionar marcas y modelos"
                  onClick={() => setCatalogOpen(true)}
                  className="h-[44px] w-[44px] shrink-0 px-0"
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  <span className="sr-only">Nueva marca</span>
                </Button>
              </div>

              <div className="flex items-end gap-2">
                <Select
                  label="Modelo"
                  placeholder={
                    !currentBrandId
                      ? 'Elige una marca primero'
                      : loadingModels
                        ? 'Cargando modelos...'
                        : 'Selecciona un modelo'
                  }
                  disabled={!currentBrandId || loadingModels}
                  options={modelOptions}
                  containerClassName="flex-1"
                  error={
                    isEdit
                      ? editForm.formState.errors.modelId?.message
                      : createForm.formState.errors.modelId?.message
                  }
                  {...(isEdit
                    ? editForm.register('modelId')
                    : createForm.register('modelId'))}
                />
                <Button
                  variant="secondary"
                  disabled={!currentBrandId}
                  title="Agregar nuevo modelo a esta marca"
                  aria-label="Agregar nuevo modelo"
                  onClick={() => setCatalogOpen(true)}
                  className="h-[44px] w-[44px] shrink-0 px-0"
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  <span className="sr-only">Nuevo modelo</span>
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Placa"
                placeholder="2458-XYZ"
                hint="Única (normalizada sin espacios)."
                className="tabular-nums uppercase"
                leftIcon={<CarFront className="h-4 w-4" strokeWidth={1.75} />}
                error={
                  isEdit
                    ? editForm.formState.errors.plate?.message
                    : createForm.formState.errors.plate?.message
                }
                {...(isEdit
                  ? editForm.register('plate')
                  : createForm.register('plate'))}
              />

              <Input
                label="Año"
                type="number"
                min={1950}
                max={getMaxVehicleYear()}
                placeholder="2022"
                className="tabular-nums"
                leftIcon={<Calendar className="h-4 w-4" strokeWidth={1.75} />}
                error={
                  isEdit
                    ? editForm.formState.errors.year?.message
                    : createForm.formState.errors.year?.message
                }
                {...(isEdit
                  ? editForm.register('year', { valueAsNumber: true })
                  : createForm.register('year', { valueAsNumber: true }))}
              />

              <Input
                label="Color"
                placeholder="Blanco Perla"
                leftIcon={<Palette className="h-4 w-4" strokeWidth={1.75} />}
                error={
                  isEdit
                    ? editForm.formState.errors.color?.message
                    : createForm.formState.errors.color?.message
                }
                {...(isEdit
                  ? editForm.register('color')
                  : createForm.register('color'))}
              />
            </div>

            {isEdit && (
              <div className="flex flex-col gap-1.5 pt-1">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Estado operativo
                </span>
                <div className="grid gap-3 sm:grid-cols-3">
                  {VEHICLE_STATUS_CHOICES.map((opt) => {
                    const isSelected = currentStatus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          editForm.setValue('status', opt.value, {
                            shouldDirty: true,
                          })
                        }
                        className={cn(
                          'flex flex-col items-start gap-0.5 rounded-[14px] border p-3.5 text-left transition-all active:scale-[0.98] cursor-pointer',
                          isSelected
                            ? 'border-[var(--brand-yellow)] bg-[var(--brand-yellow)]/12 shadow-[0_0_0_1px_var(--brand-yellow)]'
                            : 'border-[var(--border-input)] bg-[var(--bg-input)] hover:border-[var(--glass-border-strong)]',
                        )}
                      >
                        <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                          {opt.label}
                        </span>
                        <span className="text-[11.5px] leading-snug text-[var(--text-secondary)]">
                          {opt.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Link to={isEdit && id ? `/vehicles/${id}` : '/vehicles'}>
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
            {isEdit ? 'Guardar cambios' : 'Registrar vehículo'}
          </Button>
        </div>
      </form>

      <VehicleCatalogModal
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        initialBrandId={currentBrandId || null}
        onBrandCreated={(brand) => handleBrandChange(brand.id)}
        onModelCreated={(model) => {
          if (isEdit) {
            editForm.setValue('brandId', model.brandId, { shouldValidate: true });
            editForm.setValue('modelId', model.id, { shouldValidate: true });
          } else {
            createForm.setValue('brandId', model.brandId, { shouldValidate: true });
            createForm.setValue('modelId', model.id, { shouldValidate: true });
          }
        }}
      />
    </div>
  );
}
