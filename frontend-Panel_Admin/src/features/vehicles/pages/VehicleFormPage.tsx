import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CarFront,
  Check,
  FileText,
  Loader2,
  Palette,
  Plus,
  Save,
  X,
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
  DropdownSelect,
  FormPageTemplate,
  Input,
} from '../../../ui';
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
import type {
  VehicleBrandView,
  VehicleModelView,
  VehicleStatus,
} from '../../../types/vehicle.types';
import { vehiclesApi } from '../api/vehicles.api';

const VEHICLE_STATUS_CHOICES: Array<{
  value: VehicleStatus;
  label: string;
  description: string;
  dotClass: string;
}> = [
  {
    value: 'ACTIVE',
    label: 'Activo',
    description: 'Habilitado para operar o asignarse a un móvil',
    dotClass: 'bg-[var(--accent-mint)]',
  },
  {
    value: 'MAINTENANCE',
    label: 'Mantenimiento',
    description: 'Fuera de servicio temporal por taller',
    dotClass: 'bg-[var(--accent-lime)]',
  },
  {
    value: 'INACTIVE',
    label: 'Inactivo',
    description: 'Vehículo dado de baja o pausado',
    dotClass: 'bg-[var(--text-tertiary)]',
  },
];

function normalizePlateForCompare(plate: string): string {
  return plate.trim().toUpperCase().replace(/[\s-]+/g, '');
}

export function VehicleFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { user } = useAuth();
  const { branches, selectedBranchId } = useBranch();
  const isGlobalAdmin = user?.role === 'ADMIN';

  const [serverError, setServerError] = useState<string | null>(null);

  // Alta rápida inline de Marca
  const [addingBrand, setAddingBrand] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');
  const [savingBrand, setSavingBrand] = useState(false);
  const [brandInlineError, setBrandInlineError] = useState<string | null>(null);

  // Alta rápida inline de Modelo
  const [addingModel, setAddingModel] = useState(false);
  const [newModelName, setNewModelName] = useState('');
  const [savingModel, setSavingModel] = useState(false);
  const [modelInlineError, setModelInlineError] = useState<string | null>(null);

  const activeBranches = branches.filter((b) => b.isActive);
  const effectiveBranchId =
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
      branchId: effectiveBranchId,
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
      reason: '',
    },
  });

  useEffect(() => {
    if (!isEdit && isGlobalAdmin && effectiveBranchId) {
      createForm.setValue('branchId', effectiveBranchId);
    }
  }, [isEdit, isGlobalAdmin, effectiveBranchId, createForm]);

  useEffect(() => {
    if (isEdit && existingVehicle) {
      editForm.reset({
        brandId: existingVehicle.brandId,
        modelId: existingVehicle.modelId,
        plate: existingVehicle.plate,
        year: existingVehicle.year,
        color: existingVehicle.color,
        status: existingVehicle.status,
        reason: '',
      });
    }
  }, [isEdit, existingVehicle, editForm]);

  const currentBrandId = isEdit
    ? editForm.watch('brandId')
    : createForm.watch('brandId');
  const currentModelId = isEdit
    ? editForm.watch('modelId')
    : createForm.watch('modelId');
  const currentStatus = isEdit ? editForm.watch('status') : 'ACTIVE';
  const currentPlate = isEdit ? editForm.watch('plate') : '';
  const plateChanged =
    isEdit &&
    Boolean(existingVehicle) &&
    Boolean(currentPlate?.trim()) &&
    normalizePlateForCompare(currentPlate) !==
      normalizePlateForCompare(existingVehicle!.plate);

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

  const selectedBrandObj = brands.find((b) => b.id === currentBrandId) ?? null;

  const handleBrandChange = (nextBrandId: string) => {
    setAddingModel(false);
    setNewModelName('');
    setModelInlineError(null);
    if (isEdit) {
      editForm.setValue('brandId', nextBrandId, { shouldValidate: true });
      editForm.setValue('modelId', '', { shouldValidate: false });
    } else {
      createForm.setValue('brandId', nextBrandId, { shouldValidate: true });
      createForm.setValue('modelId', '', { shouldValidate: false });
    }
  };

  const handleModelChange = (nextModelId: string) => {
    if (isEdit) {
      editForm.setValue('modelId', nextModelId, { shouldValidate: true });
    } else {
      createForm.setValue('modelId', nextModelId, { shouldValidate: true });
    }
  };

  const handleSaveInlineBrand = async () => {
    const trimmed = newBrandName.trim();
    if (trimmed.length < 2) {
      setBrandInlineError('Ingresa al menos 2 caracteres.');
      return;
    }
    setBrandInlineError(null);
    setSavingBrand(true);
    try {
      const created = await vehiclesApi.createBrand({ name: trimmed });
      queryClient.setQueryData<VehicleBrandView[]>(
        ['vehicle-brands'],
        (prev = []) => {
          const exists = prev.some((b) => b.id === created.id);
          return exists
            ? prev
            : [...prev, created].sort((a, b) => a.name.localeCompare(b.name));
        },
      );
      await queryClient.invalidateQueries({ queryKey: ['vehicle-brands'] });
      handleBrandChange(created.id);
      setNewBrandName('');
      setAddingBrand(false);
      toast.success(`Marca "${created.name}" agregada y seleccionada.`);
    } catch (error) {
      setBrandInlineError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo agregar la marca.',
      );
    } finally {
      setSavingBrand(false);
    }
  };

  const handleSaveInlineModel = async () => {
    if (!currentBrandId) {
      setModelInlineError('Selecciona una marca primero.');
      return;
    }
    const trimmed = newModelName.trim();
    if (trimmed.length < 1) {
      setModelInlineError('Ingresa el nombre del modelo.');
      return;
    }
    setModelInlineError(null);
    setSavingModel(true);
    try {
      const created = await vehiclesApi.createModel({
        brandId: currentBrandId,
        name: trimmed,
      });
      queryClient.setQueryData<VehicleModelView[]>(
        ['vehicle-models', currentBrandId],
        (prev = []) => {
          const exists = prev.some((m) => m.id === created.id);
          return exists
            ? prev
            : [...prev, created].sort((a, b) => a.name.localeCompare(b.name));
        },
      );
      await queryClient.invalidateQueries({
        queryKey: ['vehicle-models', currentBrandId],
      });
      handleModelChange(created.id);
      setNewModelName('');
      setAddingModel(false);
      toast.success(`Modelo "${created.name}" agregado y seleccionado.`);
    } catch (error) {
      setModelInlineError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo agregar el modelo.',
      );
    } finally {
      setSavingModel(false);
    }
  };

  const handleCreate = async (values: CreateVehicleFormValues) => {
    setServerError(null);
    const branchToSend = isGlobalAdmin
      ? values.branchId || effectiveBranchId
      : undefined;

    if (isGlobalAdmin && !branchToSend) {
      setServerError(
        'No hay una sucursal activa disponible para registrar el vehículo.',
      );
      return;
    }

    try {
      const created = await vehiclesApi.createVehicle({
        branchId: branchToSend,
        modelId: values.modelId,
        plate: values.plate,
        year: values.year,
        color: values.color,
      });
      await queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      toast.success(
        `Vehículo ${created.plate} registrado. Ahora puedes cargar sus fotos.`,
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
        modelId: values.modelId,
        plate: values.plate,
        year: values.year,
        color: values.color,
        status: values.status,
        reason: values.reason?.trim() || undefined,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['vehicles'] }),
        queryClient.invalidateQueries({ queryKey: ['vehicle', id] }),
      ]);
      toast.success(`Vehículo ${updated.plate} actualizado.`);
      navigate('/vehicles', { replace: true });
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
        <Loader2 className="h-5 w-5 animate-spin text-[var(--text-primary)]" />
        <span>Cargando datos del vehículo...</span>
      </div>
    );
  }

  const isSubmitting = isEdit
    ? editForm.formState.isSubmitting
    : createForm.formState.isSubmitting;

  const brandOptions = brands.map((brand) => ({
    value: brand.id,
    label: brand.name,
  }));

  const modelOptions = models.map((model) => ({
    value: model.id,
    label: model.name,
  }));

  return (
    <FormPageTemplate
      backTo="/vehicles"
      backLabel="Volver a vehículos"
      title={isEdit ? 'Editar vehículo' : 'Registrar nuevo vehículo'}
      description={
        isEdit
          ? 'Actualiza la marca, modelo, placa, color o estado operativo del vehículo.'
          : 'Completa los datos del vehículo. Al guardar podrás subir sus 6 fotos.'
      }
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
            ? editForm.handleSubmit(handleEdit)
            : createForm.handleSubmit(handleCreate)
        }
        noValidate
        className="flex flex-col gap-6"
      >
        <Card>
          <CardHeader>
            <CardTitle>Datos del vehículo</CardTitle>
            <CardDescription>
              Selecciona marca y modelo o usa el botón + para agregar uno nuevo al instante.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-5 pt-4">
            {/* Marca y Modelo con select personalizado + alta rápida inline */}
            <div className="grid gap-5 sm:grid-cols-2">
              {/* Marca */}
              <div className="flex flex-col gap-2">
                <div className="flex items-end gap-2">
                  <DropdownSelect
                    label="Marca"
                    placeholder={
                      loadingBrands ? 'Cargando marcas...' : 'Selecciona una marca'
                    }
                    searchPlaceholder="Buscar marca..."
                    emptyMessage="No hay marcas que coincidan"
                    searchable
                    disabled={loadingBrands}
                    isLoading={loadingBrands}
                    options={brandOptions}
                    value={currentBrandId}
                    onChange={handleBrandChange}
                    containerClassName="flex-1"
                    error={
                      isEdit
                        ? editForm.formState.errors.brandId?.message
                        : createForm.formState.errors.brandId?.message
                    }
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setAddingBrand((prev) => !prev);
                      setBrandInlineError(null);
                      setNewBrandName('');
                    }}
                    title="Añadir nueva marca"
                    aria-label="Añadir nueva marca"
                    aria-expanded={addingBrand}
                    className={cn(
                      'flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[14px] border transition-all active:scale-95 cursor-pointer',
                      addingBrand
                        ? 'border-[var(--action-primary-bg)] bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)]'
                        : 'border-[var(--border-input)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]',
                    )}
                  >
                    {addingBrand ? (
                      <X className="h-4 w-4" strokeWidth={2.1} />
                    ) : (
                      <Plus className="h-4 w-4" strokeWidth={2.2} />
                    )}
                  </button>
                </div>

                {addingBrand && (
                  <div className="flex flex-col gap-2 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3">
                    <span className="text-[12px] font-semibold text-[var(--text-primary)]">
                      Nueva marca
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newBrandName}
                        onChange={(e) => {
                          setNewBrandName(e.target.value);
                          if (brandInlineError) setBrandInlineError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (e.nativeEvent.isComposing || e.keyCode === 229) {
                              return;
                            }
                            void handleSaveInlineBrand();
                          } else if (e.key === 'Escape') {
                            setAddingBrand(false);
                          }
                        }}
                        placeholder="Ej. Toyota, Suzuki..."
                        autoFocus
                        className="h-10 flex-1 rounded-[10px] border border-[var(--border-input)] bg-[var(--bg-card)] px-3 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--action-primary-bg)] focus:outline-none"
                      />
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        isLoading={savingBrand}
                        onClick={() => void handleSaveInlineBrand()}
                        leftIcon={<Check className="h-3.5 w-3.5" />}
                      >
                        Guardar
                      </Button>
                    </div>
                    {brandInlineError && (
                      <p
                        role="alert"
                        className="text-[11.5px] font-medium text-[var(--status-danger-text)]"
                      >
                        {brandInlineError}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Modelo */}
              <div className="flex flex-col gap-2">
                <div className="flex items-end gap-2">
                  <DropdownSelect
                    label="Modelo"
                    placeholder={
                      !currentBrandId
                        ? 'Elige una marca primero'
                        : loadingModels
                          ? 'Cargando modelos...'
                          : 'Selecciona un modelo'
                    }
                    searchPlaceholder="Buscar modelo..."
                    emptyMessage="Sin modelos para esta marca"
                    searchable
                    disabled={!currentBrandId || loadingModels}
                    isLoading={loadingModels}
                    options={modelOptions}
                    value={currentModelId}
                    onChange={handleModelChange}
                    containerClassName="flex-1"
                    error={
                      isEdit
                        ? editForm.formState.errors.modelId?.message
                        : createForm.formState.errors.modelId?.message
                    }
                  />

                  <button
                    type="button"
                    disabled={!currentBrandId}
                    onClick={() => {
                      setAddingModel((prev) => !prev);
                      setModelInlineError(null);
                      setNewModelName('');
                    }}
                    title={
                      selectedBrandObj
                        ? `Añadir modelo a ${selectedBrandObj.name}`
                        : 'Selecciona una marca primero'
                    }
                    aria-label="Añadir nuevo modelo"
                    aria-expanded={addingModel}
                    className={cn(
                      'flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[14px] border transition-all active:scale-95',
                      !currentBrandId
                        ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-tertiary)] opacity-50'
                        : addingModel
                          ? 'cursor-pointer border-[var(--action-primary-bg)] bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)]'
                          : 'cursor-pointer border-[var(--border-input)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]',
                    )}
                  >
                    {addingModel ? (
                      <X className="h-4 w-4" strokeWidth={2.1} />
                    ) : (
                      <Plus className="h-4 w-4" strokeWidth={2.2} />
                    )}
                  </button>
                </div>

                {addingModel && currentBrandId && (
                  <div className="flex flex-col gap-2 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3">
                    <span className="text-[12px] font-semibold text-[var(--text-primary)]">
                      Nuevo modelo para {selectedBrandObj?.name ?? 'esta marca'}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newModelName}
                        onChange={(e) => {
                          setNewModelName(e.target.value);
                          if (modelInlineError) setModelInlineError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (e.nativeEvent.isComposing || e.keyCode === 229) {
                              return;
                            }
                            void handleSaveInlineModel();
                          } else if (e.key === 'Escape') {
                            setAddingModel(false);
                          }
                        }}
                        placeholder="Ej. Corolla, Swift..."
                        autoFocus
                        className="h-10 flex-1 rounded-[10px] border border-[var(--border-input)] bg-[var(--bg-card)] px-3 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--action-primary-bg)] focus:outline-none"
                      />
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        isLoading={savingModel}
                        onClick={() => void handleSaveInlineModel()}
                        leftIcon={<Check className="h-3.5 w-3.5" />}
                      >
                        Guardar
                      </Button>
                    </div>
                    {modelInlineError && (
                      <p
                        role="alert"
                        className="text-[11.5px] font-medium text-[var(--status-danger-text)]"
                      >
                        {modelInlineError}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Placa, Año y Color */}
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Placa"
                placeholder="2458-XYZ"
                hint="Placa única del vehículo."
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

            {plateChanged && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-[16px] border border-[var(--badge-warning-border)] bg-[var(--badge-warning-bg)] px-4 py-3.5 text-[13px] leading-relaxed text-[var(--badge-warning-text)]"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>
                  Al cambiar la placa, la fotografía anterior quedará archivada en el
                  Kardex del vehículo y deberás cargar una nueva foto para su
                  verificación.
                </span>
              </div>
            )}

            {isEdit && (
              <div className="flex flex-col gap-5 pt-1">
                <div className="flex flex-col gap-2">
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
                            'flex flex-col items-start gap-1 rounded-[16px] border p-3.5 text-left transition-all active:scale-[0.98] cursor-pointer',
                            isSelected
                              ? 'border-[var(--action-primary-bg)] bg-[var(--bg-surface-muted)] ring-1 ring-[var(--action-primary-bg)]'
                              : 'border-[var(--border-input)] bg-[var(--bg-input)] hover:border-[var(--border-strong)]',
                          )}
                        >
                          <span className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[var(--text-primary)]">
                            <span
                              className={cn('h-2 w-2 rounded-full', opt.dotClass)}
                            />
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

                <div className="border-t border-[var(--border-subtle)] pt-4">
                  <Input
                    label="Motivo del cambio (opcional)"
                    placeholder="Ej. Corrección de placa o cambio de color tras pintado"
                    hint="Si lo dejas vacío, el historial registrará un motivo descriptivo automáticamente."
                    maxLength={300}
                    leftIcon={<FileText className="h-4 w-4" strokeWidth={1.75} />}
                    error={editForm.formState.errors.reason?.message}
                    {...editForm.register('reason')}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Link to="/vehicles">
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
    </FormPageTemplate>
  );
}
