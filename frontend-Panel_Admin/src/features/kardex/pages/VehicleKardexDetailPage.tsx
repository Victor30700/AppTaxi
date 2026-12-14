import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CarFront,
  FileDown,
  FileSearch,
  Loader2,
  Radio,
  RotateCcw,
  User,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useCursorPagination } from '../../../hooks/useCursorPagination';
import { ApiError, triggerBlobDownload } from '../../../lib/api-client';
import {
  formatPlateVerificationStatus,
  formatVehicleStatus,
} from '../../../lib/formatters';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CursorPaginationBar,
  DatePicker,
  DetailPageTemplate,
  Input,
  UnitBadge,
} from '../../../ui';
import { kardexApi } from '../api/kardex.api';
import {
  KardexEvidenceModal,
  type EvidenceComparisonData,
} from '../components/KardexEvidenceModal';
import { VehicleKardexTable } from '../components/VehicleKardexTable';

export function VehicleKardexDetailPage() {
  const { plate: rawPlateParam = '' } = useParams<{ plate: string }>();
  const decodedPlate = decodeURIComponent(rawPlateParam);
  const navigate = useNavigate();

  const [searchPlate, setSearchPlate] = useState(decodedPlate);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [activeEvidence, setActiveEvidence] =
    useState<EvidenceComparisonData | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    setSearchPlate(decodedPlate);
  }, [decodedPlate]);

  const filterKey = JSON.stringify({
    plate: decodedPlate.trim().toUpperCase(),
    fromDate,
    toDate,
  });

  const { cursor, limit, pageNumber, goToNext, goToPrev, changeLimit } =
    useCursorPagination(filterKey, 25);

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ['kardex', 'vehicle-by-plate', filterKey, cursor, limit],
    queryFn: () =>
      kardexApi.getVehicleKardexByPlate({
        plate: decodedPlate,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        cursor,
        limit,
      }),
    enabled: Boolean(decodedPlate.trim()),
    retry: false,
    staleTime: 30_000,
  });

  const handleSearchOtherPlate = () => {
    const cleaned = searchPlate.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/kardex/vehicles/${encodeURIComponent(cleaned)}`);
  };

  const handleExportPdf = async () => {
    const targetPlate = data?.vehicle.plate ?? decodedPlate.trim();
    if (!targetPlate) return;

    setExportingPdf(true);
    try {
      const result = await kardexApi.exportVehicleKardexPdf({
        plate: targetPlate,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      triggerBlobDownload(result.blob, result.filename);
      toast.success(
        result.rowCount !== null
          ? `PDF descargado (${result.rowCount} registro${result.rowCount === 1 ? '' : 's'}).`
          : 'Reporte PDF descargado correctamente.',
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : 'No se pudo generar el reporte PDF del vehículo.',
      );
    } finally {
      setExportingPdf(false);
    }
  };

  const vehicle = data?.vehicle;
  const assignment = data?.currentAssignment;
  const items = data?.data ?? [];
  const pagination = data?.pagination;

  const statusVariant =
    vehicle?.status === 'ACTIVE'
      ? 'success'
      : vehicle?.status === 'MAINTENANCE'
        ? 'warning'
        : 'neutral';

  const plateVerifVariant =
    vehicle?.plateVerificationStatus === 'APPROVED'
      ? 'success'
      : vehicle?.plateVerificationStatus === 'REJECTED'
        ? 'danger'
        : 'warning';

  return (
    <DetailPageTemplate
      backTo="/kardex/vehicles"
      backLabel="Volver a Kardex de vehículos"
      header={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="tabular-nums text-[26px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
              Kardex del vehículo {vehicle?.plate ?? decodedPlate.toUpperCase()}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Ficha individual, asignación actual e historial completo de movimientos.
            </p>
          </div>
          {vehicle && (
            <Button
              type="button"
              variant="secondary"
              isLoading={exportingPdf}
              disabled={exportingPdf}
              onClick={() => void handleExportPdf()}
              leftIcon={<FileDown className="h-4 w-4" strokeWidth={1.9} />}
            >
              Exportar PDF
            </Button>
          )}
        </div>
      }
    >
      {/* Buscador rápido de otra placa */}
      <Card>
        <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Buscar otra placa"
              placeholder="Ej. 2458-XYZ"
              value={searchPlate}
              onChange={(e) => setSearchPlate(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                  e.preventDefault();
                  handleSearchOtherPlate();
                }
              }}
              autoCorrect="off"
              spellCheck={false}
              className="tabular-nums uppercase"
              leftIcon={<CarFront className="h-4 w-4" strokeWidth={1.85} />}
            />
          </div>
          <Button
            type="button"
            variant="primary"
            disabled={!searchPlate.trim()}
            onClick={handleSearchOtherPlate}
            leftIcon={<FileSearch className="h-4 w-4" strokeWidth={1.9} />}
          >
            Consultar placa
          </Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2.5 py-20 text-sm text-[var(--text-secondary)]">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--text-primary)]" />
          <span>Cargando ficha e historial del vehículo...</span>
        </div>
      ) : error ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]">
              <AlertCircle className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              No se pudo consultar el vehículo
            </h2>
            <p className="max-w-md text-sm text-[var(--text-secondary)]">
              {error instanceof ApiError
                ? error.message
                : 'Verifica la placa ingresada e intenta nuevamente.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        vehicle && (
          <>
            {/* Ficha resumen + Bloque obsidiana de asignación actual */}
            <div className="grid gap-5 lg:grid-cols-12">
              <Card className="lg:col-span-7">
                <CardContent className="flex flex-col gap-4 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                        Ficha del vehículo
                      </span>
                      <h2 className="tabular-nums mt-1 text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                        {vehicle.plate}
                      </h2>
                      <p className="text-sm font-medium text-[var(--text-secondary)]">
                        {vehicle.brandName} {vehicle.modelName}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={statusVariant}>
                        {formatVehicleStatus(vehicle.status)}
                      </Badge>
                      <Badge variant={plateVerifVariant}>
                        Placa: {formatPlateVerificationStatus(vehicle.plateVerificationStatus)}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-3">
                    <div>
                      <span className="text-[11px] font-medium text-[var(--text-tertiary)]">
                        Año
                      </span>
                      <p className="tabular-nums text-sm font-semibold text-[var(--text-primary)]">
                        {vehicle.year}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] font-medium text-[var(--text-tertiary)]">
                        Color
                      </span>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {vehicle.color}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] font-medium text-[var(--text-tertiary)]">
                        Estado de asignación
                      </span>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {vehicle.isAssigned ? 'Asignado a móvil' : 'Libre'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Bloque ancla obsidiana */}
              <div className="flex flex-col justify-between gap-4 rounded-[24px] bg-[var(--bg-obsidian)] p-6 text-white shadow-sm lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    <Radio className="h-4 w-4 text-[var(--accent-lime)]" aria-hidden="true" />
                    Asignación actual
                  </span>
                  {assignment && (
                    <UnitBadge
                      unitNumber={assignment.mobileNumber}
                      size="md"
                      tone="lime"
                    />
                  )}
                </div>

                {assignment ? (
                  <div className="flex flex-col gap-2">
                    <p className="text-xs text-zinc-400">Conductor asignado</p>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-[var(--accent-lime)]">
                        <User className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="text-base font-bold text-white">
                        {assignment.driver.fullName}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-[16px] border border-white/10 bg-white/[0.04] px-4 py-4">
                    <p className="text-sm font-semibold text-white">
                      Sin móvil asignado
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      Este vehículo no se encuentra vinculado a un móvil activo actualmente.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Historial del vehículo */}
            <Card>
              <CardContent className="flex flex-col gap-4 pt-5">
                <search className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div className="grid flex-1 gap-3.5 sm:max-w-lg sm:grid-cols-2">
                    <DatePicker
                      label="Desde"
                      placeholder="Fecha inicial"
                      value={fromDate}
                      maxDate={toDate || undefined}
                      onChange={setFromDate}
                    />
                    <DatePicker
                      label="Hasta"
                      placeholder="Fecha final"
                      value={toDate}
                      minDate={fromDate || undefined}
                      onChange={setToDate}
                    />
                  </div>

                  {(fromDate || toDate) && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setFromDate('');
                        setToDate('');
                      }}
                      leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                    >
                      Limpiar fechas
                    </Button>
                  )}
                </search>

                <VehicleKardexTable
                  items={items}
                  onInspectEvidence={setActiveEvidence}
                  showPlateLinks={false}
                  caption={`Historial del vehículo ${vehicle.plate}`}
                />

                <CursorPaginationBar
                  itemCount={items.length}
                  pageNumber={pageNumber}
                  limit={limit}
                  hasMore={Boolean(pagination?.hasMore)}
                  isFetching={isFetching}
                  onPrev={goToPrev}
                  onNext={() => goToNext(pagination?.nextCursor)}
                  onLimitChange={changeLimit}
                />
              </CardContent>
            </Card>
          </>
        )
      )}

      <KardexEvidenceModal
        open={Boolean(activeEvidence)}
        onClose={() => setActiveEvidence(null)}
        evidence={activeEvidence}
      />
    </DetailPageTemplate>
  );
}
