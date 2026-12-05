import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CarFront,
  Loader2,
  Pencil,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ImageDropzone,
} from '../../../components/ui';
import { useBranch } from '../../../context/BranchContext';
import { ApiError } from '../../../lib/api-client';
import {
  formatDateTimeBo,
  formatVehicleStatus,
  VEHICLE_PHOTO_SLOTS,
} from '../../../lib/formatters';
import type { VehiclePhotoTag, VehicleView } from '../../../types/vehicle.types';
import { vehiclesApi } from '../api/vehicles.api';

export function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { branches } = useBranch();
  const [uploadingTag, setUploadingTag] = useState<VehiclePhotoTag | null>(null);

  const {
    data: vehicle,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['vehicle', id],
    queryFn: () => vehiclesApi.getVehicle(id!),
    enabled: Boolean(id),
    staleTime: 60_000,
  });

  const handleUploadPhoto = async (tag: VehiclePhotoTag, file: File) => {
    if (!id) return;
    setUploadingTag(tag);
    try {
      const { photoUrl } = await vehiclesApi.uploadVehiclePhoto(id, tag, file);
      const nowIso = new Date().toISOString();

      queryClient.setQueryData<VehicleView>(['vehicle', id], (curr) => {
        if (!curr) return curr;
        const otherPhotos = curr.photos.filter((p) => p.tag !== tag);
        const nextPhotos = [
          ...otherPhotos,
          { tag, photoUrl, updatedAt: nowIso },
        ];
        const nextCover =
          tag === 'FRONT' || !curr.photoUrl ? photoUrl : curr.photoUrl;
        return {
          ...curr,
          photoUrl: nextCover,
          photos: nextPhotos,
          updatedAt: nowIso,
        };
      });

      await queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      const slotMeta = VEHICLE_PHOTO_SLOTS.find((s) => s.tag === tag);
      toast.success(
        `${slotMeta?.label ?? tag} actualizada correctamente.`,
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : 'No se pudo subir la foto del vehículo.',
      );
    } finally {
      setUploadingTag(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2.5 py-20 text-sm text-[var(--text-secondary)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--text-primary)]" />
        <span>Cargando ficha del vehículo...</span>
      </div>
    );
  }

  if (isError || !vehicle) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
          <AlertCircle className="h-8 w-8 text-[var(--status-danger-dot)]" />
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              No se pudo cargar el vehículo
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {error instanceof ApiError
                ? error.message
                : 'El registro no existe o pertenece a otra sucursal.'}
            </p>
          </div>
          <Link to="/vehicles">
            <Button variant="secondary" size="sm">
              Volver a vehículos
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const branchInfo = branches.find((b) => b.id === vehicle.branchId);
  const photoMap = new Map(vehicle.photos.map((p) => [p.tag, p]));
  const statusVariant =
    vehicle.status === 'ACTIVE'
      ? 'success'
      : vehicle.status === 'MAINTENANCE'
        ? 'warning'
        : 'neutral';

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Encabezado */}
      <div className="flex flex-col gap-3">
        <div>
          <Link to="/vehicles" className="inline-flex">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              className="-ml-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Volver a vehículos
            </Button>
          </Link>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="tabular-nums text-[28px] font-bold tracking-wide text-[var(--text-primary)]">
                {vehicle.plate}
              </h1>
              <Badge variant={statusVariant}>
                {formatVehicleStatus(vehicle.status)}
              </Badge>
              <Badge
                variant={vehicle.isAssigned ? 'info' : 'success'}
                showDot={!vehicle.isAssigned}
              >
                {vehicle.isAssigned ? 'Asignado a móvil' : 'Disponible'}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {vehicle.brandName} {vehicle.modelName} ({vehicle.year}) ·{' '}
              {vehicle.color}
              {branchInfo
                ? ` · ${branchInfo.name} (${branchInfo.departmentCode})`
                : ''}
            </p>
          </div>

          <Link to={`/vehicles/${vehicle.id}/edit`}>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Pencil className="h-4 w-4" />}
            >
              Editar vehículo
            </Button>
          </Link>
        </div>
      </div>

      {/* Resumen + Portada */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card variant="elevated" className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Portada del vehículo</CardTitle>
              <Badge
                variant={vehicle.photos.length === 6 ? 'success' : 'warning'}
              >
                <Camera className="h-3 w-3" /> {vehicle.photos.length}/6 fotos
              </Badge>
            </div>
            <CardDescription>
              Se actualiza automáticamente al cargar la fotografía frontal.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="aspect-[16/10] w-full overflow-hidden rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]">
              {vehicle.photoUrl ? (
                <img
                  src={vehicle.photoUrl}
                  alt={`Portada ${vehicle.plate}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-center text-[var(--text-tertiary)]">
                  <CarFront className="h-8 w-8" />
                  <span className="text-xs">
                    Sube la foto Frontal para establecer la portada
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Ficha técnica</CardTitle>
            <CardDescription>Datos registrados en la flota</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 pt-4 text-sm sm:grid-cols-2">
            <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5">
              <p className="text-xs text-[var(--text-tertiary)]">Placa</p>
              <p className="tabular-nums mt-1 text-base font-bold text-[var(--text-primary)]">
                {vehicle.plate}
              </p>
            </div>
            <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5">
              <p className="text-xs text-[var(--text-tertiary)]">
                Marca y Modelo
              </p>
              <p className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                {vehicle.brandName} {vehicle.modelName}
              </p>
            </div>
            <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5">
              <p className="text-xs text-[var(--text-tertiary)]">Año</p>
              <p className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                {vehicle.year}
              </p>
            </div>
            <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5">
              <p className="text-xs text-[var(--text-tertiary)]">Color</p>
              <p className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                {vehicle.color}
              </p>
            </div>
            <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5">
              <p className="text-xs text-[var(--text-tertiary)]">Registrado</p>
              <p className="tabular-nums mt-1 text-xs font-medium text-[var(--text-primary)]">
                {formatDateTimeBo(vehicle.createdAt)}
              </p>
            </div>
            <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5">
              <p className="text-xs text-[var(--text-tertiary)]">
                Última actualización
              </p>
              <p className="tabular-nums mt-1 text-xs font-medium text-[var(--text-primary)]">
                {formatDateTimeBo(vehicle.updatedAt)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Galería de 6 Fotos Etiquetadas */}
      <Card>
        <CardHeader>
          <CardTitle>Galería fotográfica (6 ángulos)</CardTitle>
          <CardDescription>
            Sube o reemplaza las fotografías del vehículo. Haz clic sobre cualquier foto para ampliarla.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 pt-4 md:grid-cols-2 lg:grid-cols-3">
          {VEHICLE_PHOTO_SLOTS.map((slot) => {
            const existing = photoMap.get(slot.tag);
            return (
              <div
                key={slot.tag}
                className="flex flex-col gap-2 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 p-4"
              >
                {slot.highlightBadge && (
                  <div className="mb-0.5">
                    <Badge
                      variant={slot.tag === 'FRONT' ? 'info' : 'warning'}
                      showDot={false}
                    >
                      {slot.highlightBadge}
                    </Badge>
                  </div>
                )}

                <ImageDropzone
                  label={slot.label}
                  description={slot.description}
                  imageUrl={existing?.photoUrl ?? null}
                  isUploading={uploadingTag === slot.tag}
                  onSelectFile={(file) => handleUploadPhoto(slot.tag, file)}
                />

                {existing?.updatedAt && (
                  <p className="tabular-nums text-[11px] text-[var(--text-tertiary)]">
                    Actualizada: {formatDateTimeBo(existing.updatedAt)}
                  </p>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
