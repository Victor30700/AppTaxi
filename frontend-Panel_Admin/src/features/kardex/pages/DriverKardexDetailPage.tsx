import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CarFront,
  FileDown,
  FileSearch,
  IdCard,
  Loader2,
  Mail,
  Phone,
  Radio,
  RotateCcw,
} from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useCursorPagination } from '../../../hooks/useCursorPagination';
import { ApiError, triggerBlobDownload } from '../../../lib/api-client';
import {
  formatDriverAffiliateType,
  formatVerificationStatus,
} from '../../../lib/formatters';
import type {
  DriverAffiliateType,
  VerificationStatus,
} from '../../../types/driver.types';
import {
  Avatar,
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
import { DriverKardexTable } from '../components/DriverKardexTable';
import {
  KardexEvidenceModal,
  type EvidenceComparisonData,
} from '../components/KardexEvidenceModal';

export function DriverKardexDetailPage() {
  const { driverId } = useParams<{ driverId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const ciNumberParam = searchParams.get('ciNumber')?.trim() ?? '';
  const ciComplementParam = searchParams.get('ciComplement')?.trim() ?? '';
  const isById = Boolean(driverId && driverId !== 'by-ci');

  const [ciInput, setCiInput] = useState(ciNumberParam);
  const [ciCompInput, setCiCompInput] = useState(ciComplementParam);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [activeEvidence, setActiveEvidence] =
    useState<EvidenceComparisonData | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    setCiInput(ciNumberParam);
    setCiCompInput(ciComplementParam);
  }, [ciNumberParam, ciComplementParam]);

  const hasLookup = isById || Boolean(ciNumberParam);

  const filterKey = JSON.stringify({
    driverId: isById ? driverId : null,
    ciNumber: isById ? null : ciNumberParam,
    ciComplement: isById ? null : ciComplementParam,
    fromDate,
    toDate,
  });

  const { cursor, limit, pageNumber, goToNext, goToPrev, changeLimit } =
    useCursorPagination(filterKey, 25);

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ['kardex', 'driver-by-driver', filterKey, cursor, limit],
    queryFn: () =>
      kardexApi.getDriverKardexByDriver({
        driverId: isById ? driverId : undefined,
        ciNumber: !isById ? ciNumberParam : undefined,
        ciComplement:
          !isById && ciComplementParam ? ciComplementParam : undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        cursor,
        limit,
      }),
    enabled: hasLookup,
    retry: false,
    // No cachear URLs firmadas (signedUrl) de documentos de CI
    staleTime: 0,
    gcTime: 0,
  });

  const handleSearchByCi = () => {
    const cleanedCi = ciInput.trim();
    if (!cleanedCi) return;
    const params = new URLSearchParams();
    params.set('ciNumber', cleanedCi);
    if (ciCompInput.trim()) {
      params.set('ciComplement', ciCompInput.trim().toUpperCase());
    }
    navigate(`/kardex/drivers/by-ci?${params.toString()}`);
  };

  const handleExportPdf = async () => {
    if (!data?.driver) return;

    setExportingPdf(true);
    try {
      const result = await kardexApi.exportDriverKardexPdf({
        driverId: isById ? driverId : undefined,
        ciNumber: !isById ? ciNumberParam : undefined,
        ciComplement:
          !isById && ciComplementParam ? ciComplementParam : undefined,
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
          : 'No se pudo generar el reporte PDF del conductor.',
      );
    } finally {
      setExportingPdf(false);
    }
  };

  const driver = data?.driver;
  const assignment = data?.currentAssignment;
  const items = data?.data ?? [];
  const pagination = data?.pagination;

  const verificationVariant =
    driver?.verificationStatus === 'APPROVED'
      ? 'success'
      : driver?.verificationStatus === 'REJECTED'
        ? 'danger'
        : 'warning';

  return (
    <DetailPageTemplate
      backTo="/kardex/drivers"
      backLabel="Volver a Kardex de conductores"
      header={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[26px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
              {driver ? `Kardex de ${driver.fullName}` : 'Kardex individual de conductor'}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Ficha del conductor, asignación vigente e historial de movimientos y documentos.
            </p>
          </div>
          {driver && (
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
      {/* Buscador por CI (+ complemento opcional) */}
      <Card>
        <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-end">
          <div className="grid flex-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-8">
              <Input
                label="Buscar otro conductor por CI"
                placeholder="Número de CI (ej. 8345120)"
                value={ciInput}
                onChange={(e) => setCiInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                    e.preventDefault();
                    handleSearchByCi();
                  }
                }}
                autoCorrect="off"
                spellCheck={false}
                className="tabular-nums"
                leftIcon={<IdCard className="h-4 w-4" strokeWidth={1.85} />}
              />
            </div>
            <div className="sm:col-span-4">
              <Input
                label="Complemento (opcional)"
                placeholder="Ej. 1A"
                value={ciCompInput}
                onChange={(e) => setCiCompInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                    e.preventDefault();
                    handleSearchByCi();
                  }
                }}
                autoCorrect="off"
                spellCheck={false}
                className="uppercase"
              />
            </div>
          </div>

          <Button
            type="button"
            variant="primary"
            disabled={!ciInput.trim()}
            onClick={handleSearchByCi}
            leftIcon={<FileSearch className="h-4 w-4" strokeWidth={1.9} />}
          >
            Consultar por CI
          </Button>
        </CardContent>
      </Card>

      {!hasLookup ? (
        <Card>
          <CardContent className="py-14 text-center text-sm text-[var(--text-secondary)]">
            Ingresa el número de CI de un conductor para consultar su Kardex individual.
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="flex items-center justify-center gap-2.5 py-20 text-sm text-[var(--text-secondary)]">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--text-primary)]" />
          <span>Cargando ficha e historial del conductor...</span>
        </div>
      ) : error ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]">
              <AlertCircle className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              No se pudo consultar el conductor
            </h2>
            <p className="max-w-md text-sm text-[var(--text-secondary)]">
              {error instanceof ApiError
                ? error.message
                : 'Verifica el identificador o CI ingresado e intenta nuevamente.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        driver && (
          <>
            {/* Ficha resumen con Avatar + Bloque obsidiana de asignación actual */}
            <div className="grid gap-5 lg:grid-cols-12">
              <Card className="lg:col-span-7">
                <CardContent className="flex flex-col gap-4 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <Avatar name={driver.fullName} size="lg" />
                      <div>
                        <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                          Ficha del conductor
                        </span>
                        <h2 className="mt-0.5 text-xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                          {driver.fullName}
                        </h2>
                        <p className="tabular-nums text-xs font-semibold text-[var(--text-secondary)]">
                          CI {driver.ciFormatted}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={verificationVariant}>
                        CI:{' '}
                        {formatVerificationStatus(
                          driver.verificationStatus as VerificationStatus,
                        )}
                      </Badge>
                      <Badge variant="neutral" showDot={false}>
                        {formatDriverAffiliateType(
                          driver.affiliateType as DriverAffiliateType,
                        )}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid gap-3 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2">
                    <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--text-tertiary)]" aria-hidden="true" />
                      <span className="tabular-nums font-medium text-[var(--text-primary)]">
                        {driver.phone}
                      </span>
                    </div>
                    {driver.email && (
                      <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--text-tertiary)]" aria-hidden="true" />
                        <span className="truncate font-medium text-[var(--text-primary)]">
                          {driver.email}
                        </span>
                      </div>
                    )}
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
                  <div className="flex flex-col gap-1.5">
                    <p className="text-xs text-zinc-400">Vehículo asignado</p>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-[var(--accent-lime)]">
                        <CarFront className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="tabular-nums text-base font-bold text-white">
                          {assignment.vehicle.plate}
                        </p>
                        <p className="text-xs text-zinc-400">
                          {assignment.vehicle.brandName} {assignment.vehicle.modelName}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-[16px] border border-white/10 bg-white/[0.04] px-4 py-4">
                    <p className="text-sm font-semibold text-white">
                      Sin móvil asignado
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      Este conductor no tiene un móvil activo asignado actualmente.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Historial del conductor */}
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

                <DriverKardexTable
                  items={items}
                  onInspectEvidence={setActiveEvidence}
                  showDriverLinks={false}
                  caption={`Historial del conductor ${driver.fullName}`}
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
