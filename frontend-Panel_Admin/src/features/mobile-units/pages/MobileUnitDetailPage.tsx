import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CarFront,
  ExternalLink,
  Handshake,
  Loader2,
  Pencil,
  Power,
  Printer,
  Radio,
  User,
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
  Modal,
} from '../../../components/ui';
import { useBranch } from '../../../context/BranchContext';
import { ApiError } from '../../../lib/api-client';
import {
  formatDateBo,
  formatDateTimeBo,
  formatPartnerAffiliateType,
} from '../../../lib/formatters';
import { mobileUnitsApi } from '../api/mobile-units.api';

export function MobileUnitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { branches } = useBranch();

  const [toggleModalOpen, setToggleModalOpen] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const {
    data: unit,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['mobile-unit', id],
    queryFn: () => mobileUnitsApi.getMobileUnit(id!),
    enabled: Boolean(id),
    staleTime: 60_000,
  });

  const handleToggleActive = async () => {
    if (!unit || !id) return;
    setToggleError(null);
    setToggling(true);
    const nextActive = !unit.isActive;
    try {
      const updated = await mobileUnitsApi.updateMobileUnit(id, {
        isActive: nextActive,
      });
      queryClient.setQueryData(['mobile-unit', id], updated);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['mobile-units'] }),
        queryClient.invalidateQueries({ queryKey: ['available-numbers'] }),
        queryClient.invalidateQueries({ queryKey: ['vehicles'] }),
        queryClient.invalidateQueries({ queryKey: ['drivers'] }),
      ]);
      toast.success(
        nextActive
          ? `Móvil #${updated.mobileNumber} reactivado.`
          : `Móvil #${updated.mobileNumber} desactivado. El vehículo quedó disponible.`,
      );
      setToggleModalOpen(false);
    } catch (err) {
      setToggleError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cambiar el estado del móvil.',
      );
    } finally {
      setToggling(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2.5 py-20 text-sm text-[var(--text-secondary)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--text-primary)]" />
        <span>Cargando ficha del móvil...</span>
      </div>
    );
  }

  if (isError || !unit) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
          <AlertCircle className="h-8 w-8 text-[var(--status-danger-dot)]" />
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              No se pudo cargar el móvil
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {error instanceof ApiError
                ? error.message
                : 'El móvil no existe o pertenece a otra sucursal.'}
            </p>
          </div>
          <Link to="/mobile-units">
            <Button variant="secondary" size="sm">
              Volver a móviles
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const branchInfo = branches.find((b) => b.id === unit.branchId);

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Barra superior */}
      <div className="flex flex-col gap-3">
        <div className="no-print">
          <Link to="/mobile-units" className="inline-flex">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              className="-ml-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Volver a móviles
            </Button>
          </Link>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="tabular-nums flex h-12 min-w-[62px] items-center justify-center rounded-[14px] bg-[#0B0B0D] px-3 text-lg font-bold text-[#DBF168]">
              #{unit.mobileNumber}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[26px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
                  Móvil #{unit.mobileNumber}
                </h1>
                <Badge variant={unit.isActive ? 'success' : 'neutral'}>
                  {unit.isActive ? 'Activo' : 'Inactivo'}
                </Badge>
              </div>
              <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
                {unit.group.name} · {unit.mobileType.name}
                {branchInfo
                  ? ` · ${branchInfo.name} (${branchInfo.departmentCode})`
                  : ''}
              </p>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Printer className="h-4 w-4" />}
              onClick={() => window.print()}
            >
              Imprimir ficha
            </Button>
            <Button
              variant={unit.isActive ? 'danger' : 'secondary'}
              size="sm"
              leftIcon={<Power className="h-4 w-4" />}
              onClick={() => {
                setToggleError(null);
                setToggleModalOpen(true);
              }}
            >
              {unit.isActive ? 'Desactivar' : 'Reactivar'}
            </Button>
            <Link to={`/mobile-units/${unit.id}/edit`}>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Pencil className="h-4 w-4" />}
              >
                Editar móvil
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* 4 Bloques consolidados */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Resumen Operativo */}
        <Card variant="warm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-[var(--text-secondary)]" />
              <CardTitle>Resumen operativo</CardTitle>
            </div>
            <CardDescription>Clasificación y registro de la unidad</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 pt-4 text-sm">
            <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-2.5">
              <span className="text-[var(--text-secondary)]">Nro. de Móvil</span>
              <span className="tabular-nums font-bold text-[var(--text-primary)]">
                #{unit.mobileNumber}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-2.5">
              <span className="text-[var(--text-secondary)]">Grupo</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {unit.group.name} ({unit.group.code})
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-2.5">
              <span className="text-[var(--text-secondary)]">Tipo de móvil</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {unit.mobileType.name}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-2.5">
              <span className="text-[var(--text-secondary)]">Fecha de ingreso</span>
              <span className="tabular-nums font-medium text-[var(--text-primary)]">
                {formatDateBo(unit.owner.entryDate)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-[var(--text-tertiary)]">
              <span>Última actualización</span>
              <span className="tabular-nums">
                {formatDateTimeBo(unit.updatedAt)}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* 2. Propietario / Titular */}
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Handshake className="h-4 w-4 text-[var(--text-secondary)]" />
                <CardTitle>Propietario de la línea</CardTitle>
              </div>
              <CardDescription>Titularidad y tipo de afiliación</CardDescription>
            </div>
            <Badge
              variant={
                unit.owner.driverIsOwner
                  ? 'success'
                  : unit.owner.ownerType === 'DRIVER'
                    ? 'info'
                    : 'warning'
              }
              showDot={false}
            >
              {unit.owner.driverIsOwner
                ? 'Mismo conductor'
                : unit.owner.ownerType === 'DRIVER'
                  ? 'Otro conductor propietario'
                  : 'Socio propietario'}
            </Badge>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 pt-4 text-sm">
            <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-2.5">
              <span className="text-[var(--text-secondary)]">Nombre completo</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {unit.owner.fullName}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-2.5">
              <span className="text-[var(--text-secondary)]">Celular</span>
              <span className="tabular-nums font-medium text-[var(--text-primary)]">
                {unit.owner.phone}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-2.5">
              <span className="text-[var(--text-secondary)]">Afiliación</span>
              <Badge variant="neutral" showDot={false}>
                {formatPartnerAffiliateType(unit.owner.affiliateType)}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Ingreso</span>
              <span className="tabular-nums font-medium text-[var(--text-primary)]">
                {formatDateBo(unit.owner.entryDate)}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* 3. Conductor Asignado */}
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-[var(--text-secondary)]" />
                <CardTitle>Conductor asignado</CardTitle>
              </div>
              <CardDescription>Operador habilitado del móvil</CardDescription>
            </div>
            <Link to={`/drivers/${unit.driver.id}`} className="no-print">
              <Button
                variant="ghost"
                size="sm"
                rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
              >
                Ver ficha
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 pt-4 text-sm">
            <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-2.5">
              <span className="text-[var(--text-secondary)]">Nombre completo</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {unit.driver.fullName}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-2.5">
              <span className="text-[var(--text-secondary)]">Documento CI</span>
              <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                {unit.driver.ciFormatted}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Celular</span>
              <span className="tabular-nums font-medium text-[var(--text-primary)]">
                {unit.driver.phone}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* 4. Vehículo Asignado */}
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <CarFront className="h-4 w-4 text-[var(--text-secondary)]" />
                <CardTitle>Vehículo asignado</CardTitle>
              </div>
              <CardDescription>Unidad física emparejada al móvil</CardDescription>
            </div>
            <Link to={`/vehicles/${unit.vehicle.id}`} className="no-print">
              <Button
                variant="ghost"
                size="sm"
                rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
              >
                Ver fotos
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="grid items-center gap-4 pt-4 sm:grid-cols-12">
            <div className="aspect-[16/10] overflow-hidden rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] sm:col-span-5">
              {unit.vehicle.photoUrl ? (
                <img
                  src={unit.vehicle.photoUrl}
                  alt={unit.vehicle.plate}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[var(--text-tertiary)]">
                  <CarFront className="h-7 w-7" />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 text-sm sm:col-span-7">
              <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-1.5">
                <span className="text-[var(--text-secondary)]">Placa</span>
                <span className="tabular-nums font-bold text-[var(--text-primary)]">
                  {unit.vehicle.plate}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-1.5">
                <span className="text-[var(--text-secondary)]">Marca / Modelo</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {unit.vehicle.brandName} {unit.vehicle.modelName}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border-row)] pb-1.5">
                <span className="text-[var(--text-secondary)]">Año</span>
                <span className="tabular-nums font-medium text-[var(--text-primary)]">
                  {unit.vehicle.year}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">Color</span>
                <span className="font-medium text-[var(--text-primary)]">
                  {unit.vehicle.color}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Modal confirmar desactivación / reactivación */}
      <Modal
        open={toggleModalOpen}
        onClose={() => setToggleModalOpen(false)}
        title={
          unit.isActive
            ? `Desactivar móvil #${unit.mobileNumber}`
            : `Reactivar móvil #${unit.mobileNumber}`
        }
        description="Esta acción actualiza el estado operativo del móvil y la disponibilidad del vehículo."
        size="sm"
      >
        <div className="flex flex-col gap-4">
          {unit.isActive ? (
            <div className="flex items-start gap-2.5 rounded-[14px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3.5 text-xs leading-relaxed text-[var(--status-warning-text)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Al desactivar el móvil <strong>#{unit.mobileNumber}</strong>, el
                vehículo <strong>{unit.vehicle.plate}</strong> quedará
                automáticamente liberado y tanto el número como el conductor
                volverán a figurar disponibles.
              </span>
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Al reactivar el móvil, se verificará que el número{' '}
              <strong>#{unit.mobileNumber}</strong>, el conductor y el vehículo{' '}
              <strong>{unit.vehicle.plate}</strong> no estén asignados a otro
              móvil activo.
            </p>
          )}

          {toggleError && (
            <p
              role="alert"
              className="text-xs font-medium text-[var(--status-danger-text)]"
            >
              {toggleError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <Button
              variant="secondary"
              onClick={() => setToggleModalOpen(false)}
              disabled={toggling}
            >
              Cancelar
            </Button>
            <Button
              variant={unit.isActive ? 'danger' : 'primary'}
              isLoading={toggling}
              onClick={handleToggleActive}
            >
              {unit.isActive ? 'Confirmar desactivación' : 'Confirmar reactivación'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
