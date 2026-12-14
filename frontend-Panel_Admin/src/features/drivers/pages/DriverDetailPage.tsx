import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock,
  History,
  IdCard,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Star,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  DetailPageTemplate,
  ImageDropzone,
} from '../../../ui';
import { ApiError } from '../../../lib/api-client';
import { cn } from '../../../lib/cn';
import {
  formatDateBo,
  formatDateTimeBo,
  formatDriverAffiliateType,
  formatStatusLabel,
  formatVerificationStatus,
} from '../../../lib/formatters';
import {
  calculateAgeYears,
  validateImageFile,
  verifyDriverSchema,
  type VerifyDriverFormValues,
} from '../../../lib/validators';
import type {
  DriverView,
  VerificationStatus,
} from '../../../types/driver.types';
import { UserStatusDialog } from '../../branches/components/UserStatusDialog';
import { driversApi } from '../api/drivers.api';

interface StagedImage {
  file: File;
  previewUrl: string;
}

const VERIFY_OPTIONS: Array<{
  value: VerificationStatus;
  label: string;
  description: string;
  icon: typeof CheckCircle2;
  activeClass: string;
}> = [
  {
    value: 'APPROVED',
    label: 'Aprobar',
    description: 'Documentación legible y vigente',
    icon: CheckCircle2,
    activeClass:
      'border-[var(--badge-success-border)] bg-[var(--badge-success-bg)] text-[var(--badge-success-text)]',
  },
  {
    value: 'PENDING',
    label: 'Pendiente',
    description: 'Mantener en cola de revisión',
    icon: Clock,
    activeClass:
      'border-[var(--badge-warning-border)] bg-[var(--badge-warning-bg)] text-[var(--badge-warning-text)]',
  },
  {
    value: 'REJECTED',
    label: 'Rechazar',
    description: 'CI borroso, vencido o no coincide',
    icon: XCircle,
    activeClass:
      'border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] text-[var(--badge-danger-text)]',
  },
];

export function DriverDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [stagedFront, setStagedFront] = useState<StagedImage | null>(null);
  const [stagedBack, setStagedBack] = useState<StagedImage | null>(null);
  const [uploadingCiPair, setUploadingCiPair] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  // Limpieza de URLs temporales de previsualización
  useEffect(() => {
    return () => {
      if (stagedFront) URL.revokeObjectURL(stagedFront.previewUrl);
    };
  }, [stagedFront]);

  useEffect(() => {
    return () => {
      if (stagedBack) URL.revokeObjectURL(stagedBack.previewUrl);
    };
  }, [stagedBack]);

  const {
    data: driver,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['driver', id],
    queryFn: () => driversApi.getDriver(id!),
    enabled: Boolean(id),
    staleTime: 180_000,
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<VerifyDriverFormValues>({
    resolver: zodResolver(verifyDriverSchema),
    defaultValues: {
      status: 'PENDING',
      notes: '',
    },
  });

  useEffect(() => {
    if (driver) {
      reset({
        status: driver.profile.verificationStatus,
        notes: driver.profile.verificationNotes ?? '',
      });
    }
  }, [driver, reset]);

  const selectedVerifyStatus = watch('status');

  const updateDriverCache = (updater: (current: DriverView) => DriverView) => {
    if (!id) return;
    queryClient.setQueryData<DriverView>(['driver', id], (old) =>
      old ? updater(old) : old,
    );
  };

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !id) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setUploadingAvatar(true);
    try {
      const { avatarUrl } = await driversApi.uploadDriverAvatar(id, file);
      updateDriverCache((curr) => ({
        ...curr,
        user: { ...curr.user, avatarUrl },
      }));
      await queryClient.invalidateQueries({ queryKey: ['drivers'] });
      toast.success('Foto de perfil del conductor actualizada.');
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : 'Error al subir la foto de perfil.',
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleStageCiFile = (side: 'ci-front' | 'ci-back', file: File) => {
    const previewUrl = URL.createObjectURL(file);
    if (side === 'ci-front') {
      setStagedFront({ file, previewUrl });
    } else {
      setStagedBack({ file, previewUrl });
    }
  };

  const handleUploadBothCiSides = async () => {
    if (!id || !stagedFront || !stagedBack) return;
    setUploadingCiPair(true);
    try {
      const [frontRes, backRes] = await Promise.all([
        driversApi.uploadDriverCi(id, 'ci-front', stagedFront.file),
        driversApi.uploadDriverCi(id, 'ci-back', stagedBack.file),
      ]);

      updateDriverCache((curr) => ({
        ...curr,
        profile: {
          ...curr.profile,
          ciFrontUrl: frontRes.signedUrl,
          ciBackUrl: backRes.signedUrl,
        },
      }));
      setStagedFront(null);
      setStagedBack(null);
      await queryClient.invalidateQueries({ queryKey: ['drivers'] });
      toast.success('Ambas caras del CI se subieron correctamente.');
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : 'No se pudieron subir las imágenes del CI.',
      );
    } finally {
      setUploadingCiPair(false);
    }
  };

  const onVerifySubmit = async (values: VerifyDriverFormValues) => {
    if (!id) return;
    setVerifyError(null);
    try {
      const updated = await driversApi.verifyDriver(id, {
        status: values.status,
        notes: values.notes.trim(),
      });
      queryClient.setQueryData(['driver', id], updated);
      await queryClient.invalidateQueries({ queryKey: ['drivers'] });
      toast.success(
        `Verificación actualizada a "${formatVerificationStatus(updated.profile.verificationStatus)}".`,
      );
    } catch (err) {
      setVerifyError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo guardar la verificación.',
      );
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2.5 py-20 text-sm text-[var(--text-secondary)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-periwinkle)]" />
        <span>Cargando ficha del conductor...</span>
      </div>
    );
  }

  if (isError || !driver) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
          <AlertCircle className="h-8 w-8 text-[var(--status-danger-dot)]" />
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              No se pudo cargar el conductor
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {error instanceof ApiError
                ? error.message
                : 'El registro no existe o no tienes acceso.'}
            </p>
          </div>
          <Link to="/drivers">
            <Button variant="secondary" size="sm">
              Volver a conductores
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const { user: driverUser, profile } = driver;
  const age = calculateAgeYears(profile.birthDate);
  const quotaPaidUntilDate = profile.dailyQuotaPaidUntil
    ? new Date(profile.dailyQuotaPaidUntil)
    : null;
  const isQuotaActive = Boolean(
    quotaPaidUntilDate &&
      !Number.isNaN(quotaPaidUntilDate.getTime()) &&
      quotaPaidUntilDate.getTime() > Date.now(),
  );

  const hasCiFront = Boolean(profile.ciFrontUrl);
  const hasCiBack = Boolean(profile.ciBackUrl);
  const hasBothCiPhotos = hasCiFront && hasCiBack;
  const isMissingCiPhotos =
    !hasBothCiPhotos && profile.verificationStatus === 'PENDING';

  const verifyVariant =
    profile.verificationStatus === 'APPROVED'
      ? 'success'
      : profile.verificationStatus === 'REJECTED'
        ? 'danger'
        : isMissingCiPhotos
          ? 'warning'
          : 'info';

  const missingCiMessage = !hasCiFront && !hasCiBack
    ? 'Faltan las fotos del anverso y reverso del CI. Cárgalas en la sección superior para completar la revisión.'
    : !hasCiFront
      ? 'Falta la foto del anverso (frente) del CI.'
      : 'Falta la foto del reverso (dorso) del CI.';

  const accountVariant =
    driverUser.status === 'ACTIVE'
      ? 'success'
      : driverUser.status === 'PENDING_VERIFICATION'
        ? 'warning'
        : 'danger';

  const frontDisplayUrl = stagedFront?.previewUrl ?? profile.ciFrontUrl;
  const backDisplayUrl = stagedBack?.previewUrl ?? profile.ciBackUrl;
  const stagedCount = Number(Boolean(stagedFront)) + Number(Boolean(stagedBack));
  const canUploadPair = Boolean(stagedFront && stagedBack) && !uploadingCiPair;

  return (
    <DetailPageTemplate
      backTo="/drivers"
      backLabel="Volver a conductores"
      header={
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[24px] font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-[28px]">
                {driverUser.fullName}
              </h1>
              <Badge variant={verifyVariant}>
                {isMissingCiPhotos
                  ? 'Falta foto CI'
                  : `CI ${formatVerificationStatus(profile.verificationStatus)}`}
              </Badge>
              <Badge variant={accountVariant}>
                {formatStatusLabel(driverUser.status)}
              </Badge>
            </div>
            <p className="mt-1 tabular-nums text-xs text-[var(--text-secondary)] sm:text-sm">
              CI {profile.ciFormatted}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to={`/kardex/drivers/${driverUser.id}`}>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<History className="h-4 w-4" />}
              >
                Buscar Kardex
              </Button>
            </Link>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ShieldAlert className="h-4 w-4" />}
              onClick={() => setStatusDialogOpen(true)}
            >
              Cambiar estado
            </Button>
            <Link to={`/drivers/${driverUser.id}/edit`}>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Pencil className="h-4 w-4" />}
              >
                Editar datos
              </Button>
            </Link>
          </div>
        </div>
      }
    >

      {/* Bloque principal: Ficha + Documentos CI */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Columna izquierda: Avatar y datos */}
        <div className="flex flex-col gap-5 lg:col-span-4">
          <section className="bento-card flex flex-col items-center gap-4 rounded-[26px] p-6 text-center">
            <div className="relative">
              <Avatar src={driverUser.avatarUrl} name={driverUser.fullName} size="xl" />
              {uploadingAvatar && (
                <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55 backdrop-blur-xs">
                  <Loader2 className="h-6 w-6 animate-spin text-[var(--accent-lime)]" />
                </div>
              )}
            </div>

            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarChange}
              className="hidden"
            />

            <Button
              variant="secondary"
              size="sm"
              isLoading={uploadingAvatar}
              leftIcon={<Camera className="h-3.5 w-3.5" />}
              onClick={() => avatarInputRef.current?.click()}
            >
              {driverUser.avatarUrl ? 'Cambiar foto' : 'Subir foto'}
            </Button>

            <div className="grid w-full grid-cols-2 gap-2.5 border-t border-[var(--border-subtle)] pt-4">
              <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] p-3">
                <p className="text-[11px] text-[var(--text-tertiary)]">
                  Calificación
                </p>
                <p className="tabular-nums mt-1 inline-flex items-center justify-center gap-1 text-base font-bold text-[var(--text-primary)]">
                  <Star className="h-4 w-4 fill-[#DBF168] text-[#8FA80E] dark:text-[#DBF168]" />
                  {Number(profile.ratingAvg ?? 5).toFixed(1)}
                </p>
              </div>
              <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] p-3">
                <p className="text-[11px] text-[var(--text-tertiary)]">
                  Viajes totales
                </p>
                <p className="tabular-nums mt-1 text-base font-bold text-[var(--text-primary)]">
                  {profile.totalTrips}
                </p>
              </div>
            </div>
          </section>

          <section className="bento-card rounded-[26px] p-6">
            <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Datos personales
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Información registrada del conductor
            </p>

            <div className="mt-4 flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-row)] pb-2.5">
                <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <IdCard className="h-3.5 w-3.5" /> CI
                </span>
                <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                  {profile.ciFormatted}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-row)] pb-2.5">
                <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <Phone className="h-3.5 w-3.5" /> Celular
                </span>
                <span className="tabular-nums font-medium text-[var(--text-primary)]">
                  {driverUser.phone}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-row)] pb-2.5">
                <span className="text-[var(--text-secondary)]">Correo</span>
                <span className="truncate font-medium text-[var(--text-primary)]">
                  {driverUser.email ?? 'Sin correo'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-row)] pb-2.5">
                <span className="text-[var(--text-secondary)]">Nacimiento</span>
                <span className="tabular-nums font-medium text-[var(--text-primary)]">
                  {formatDateBo(profile.birthDate)}
                  {age !== null ? ` (${age} años)` : ''}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-row)] pb-2.5">
                <span className="text-[var(--text-secondary)]">Afiliación</span>
                <Badge variant="neutral" showDot={false}>
                  {formatDriverAffiliateType(profile.affiliateType)}
                </Badge>
              </div>

              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-row)] pb-2.5">
                <span className="text-[var(--text-secondary)]">Cuota diaria</span>
                <div className="text-right">
                  <Badge variant={isQuotaActive ? 'success' : 'warning'}>
                    {isQuotaActive ? 'Al día' : 'Sin cuota vigente'}
                  </Badge>
                  {profile.dailyQuotaPaidUntil && (
                    <p className="tabular-nums mt-0.5 text-[11px] text-[var(--text-tertiary)]">
                      Hasta {formatDateTimeBo(profile.dailyQuotaPaidUntil)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1 border-b border-[var(--border-row)] pb-2.5">
                <span className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  <MapPin className="h-3.5 w-3.5" /> Dirección
                </span>
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  {profile.address}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-tertiary)]">
                <span>Registrado</span>
                <span className="tabular-nums">
                  {formatDateTimeBo(driverUser.createdAt)}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Columna derecha: Documentos CI con precarga + Verificación obligatoria */}
        <div className="flex flex-col gap-5 lg:col-span-8">
          <section className="bento-card rounded-[26px] p-6 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                  Documentación de Identidad (CI)
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Precarga ambas caras del carnet para previsualizarlas y enviarlas juntas.
                </p>
              </div>
              <Badge
                variant={
                  profile.ciFrontUrl && profile.ciBackUrl ? 'success' : 'warning'
                }
              >
                {profile.ciFrontUrl && profile.ciBackUrl
                  ? '2/2 caras guardadas'
                  : `${Number(Boolean(profile.ciFrontUrl)) + Number(Boolean(profile.ciBackUrl))}/2 caras guardadas`}
              </Badge>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <ImageDropzone
                  label="CI — Anverso (Frente)"
                  description="Foto clara del frente del carnet"
                  imageUrl={frontDisplayUrl}
                  isUploading={uploadingCiPair}
                  onSelectFile={(file) => handleStageCiFile('ci-front', file)}
                  onRefreshUrl={
                    stagedFront
                      ? undefined
                      : async () => {
                          await refetch();
                        }
                  }
                />
                {stagedFront && (
                  <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[var(--badge-info-border)] bg-[var(--badge-info-bg)] px-3 py-1.5 text-xs">
                    <span className="truncate font-semibold text-[var(--badge-info-text)]">
                      Precargado: {stagedFront.file.name}
                    </span>
                    <button
                      type="button"
                      disabled={uploadingCiPair}
                      onClick={() => setStagedFront(null)}
                      aria-label="Quitar anverso precargado"
                      className="shrink-0 rounded-full p-0.5 text-[var(--text-secondary)] hover:bg-black/10 hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <ImageDropzone
                  label="CI — Reverso (Dorso)"
                  description="Foto legible del reverso del carnet"
                  imageUrl={backDisplayUrl}
                  isUploading={uploadingCiPair}
                  onSelectFile={(file) => handleStageCiFile('ci-back', file)}
                  onRefreshUrl={
                    stagedBack
                      ? undefined
                      : async () => {
                          await refetch();
                        }
                  }
                />
                {stagedBack && (
                  <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[var(--badge-info-border)] bg-[var(--badge-info-bg)] px-3 py-1.5 text-xs">
                    <span className="truncate font-semibold text-[var(--badge-info-text)]">
                      Precargado: {stagedBack.file.name}
                    </span>
                    <button
                      type="button"
                      disabled={uploadingCiPair}
                      onClick={() => setStagedBack(null)}
                      aria-label="Quitar reverso precargado"
                      className="shrink-0 rounded-full p-0.5 text-[var(--text-secondary)] hover:bg-black/10 hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Barra de envío: solo se habilita cuando ambas caras están precargadas */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <p className="text-xs text-[var(--text-secondary)]">
                {stagedCount === 2
                  ? 'Ambas caras están precargadas y listas para enviar.'
                  : stagedCount === 1
                    ? 'Falta precargar la otra cara del CI para habilitar el envío.'
                    : 'Selecciona el anverso y reverso del CI para previsualizar y enviar.'}
              </p>

              <div className="flex items-center gap-2">
                {stagedCount > 0 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={uploadingCiPair}
                    onClick={() => {
                      setStagedFront(null);
                      setStagedBack(null);
                    }}
                  >
                    Limpiar selección
                  </Button>
                )}
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={!canUploadPair}
                  isLoading={uploadingCiPair}
                  leftIcon={<Upload className="h-3.5 w-3.5" />}
                  onClick={() => void handleUploadBothCiSides()}
                >
                  {uploadingCiPair ? 'Subiendo fotos...' : 'Enviar fotos del CI'}
                </Button>
              </div>
            </div>
          </section>

          {/* Panel de Verificación Documental */}
          <section className="bento-card rounded-[26px] p-6 sm:p-7">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--anchor-surface-bg)] text-[var(--anchor-surface-ink)] dark:bg-[var(--accent-forest)]">
                <ShieldCheck className="h-4.5 w-4.5" strokeWidth={1.9} />
              </span>
              <div>
                <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                  Verificación documental
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Aprueba o rechaza la identidad del conductor tras revisar el anverso y reverso del CI.
                </p>
              </div>
            </div>

            <div className="mt-5">
              {!hasBothCiPhotos && (
                <div
                  role="status"
                  className="mb-4 flex items-start gap-2.5 rounded-[14px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-4 py-3 text-xs text-[var(--status-warning-text)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning-dot)]" />
                  <span>{missingCiMessage}</span>
                </div>
              )}

              {verifyError && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-3 text-xs text-[var(--status-danger-text)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{verifyError}</span>
                </div>
              )}

              <form
                onSubmit={handleSubmit(onVerifySubmit)}
                noValidate
                className="flex flex-col gap-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {VERIFY_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const isSelected = selectedVerifyStatus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setValue('status', opt.value)}
                        className={cn(
                          'flex flex-col items-start gap-1 rounded-[16px] border p-3.5 text-left transition-all active:scale-[0.98] cursor-pointer',
                          isSelected
                            ? opt.activeClass
                            : 'border-[var(--border-input)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-input-hover)]',
                        )}
                      >
                        <div className="flex items-center gap-1.5 text-sm font-semibold">
                          <Icon className="h-4 w-4" strokeWidth={1.9} />
                          <span>{opt.label}</span>
                        </div>
                        <span className="text-[11.5px] opacity-85">
                          {opt.description}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="verification-notes"
                    className="text-[13px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]"
                  >
                    Observaciones de revisión <span className="text-[var(--status-danger-dot)]">*</span>
                  </label>
                  <textarea
                    id="verification-notes"
                    rows={3}
                    required
                    placeholder="Ej. CI anverso y reverso legibles y vigentes."
                    aria-invalid={Boolean(errors.notes)}
                    className={cn(
                      'w-full rounded-[14px] border bg-[var(--bg-input)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-colors focus:bg-[var(--bg-input-focus)] focus:outline-none focus:ring-4 focus:ring-[var(--focus-ring)]',
                      errors.notes
                        ? 'border-[var(--status-danger-dot)] focus:border-[var(--status-danger-dot)] focus:ring-red-500/20'
                        : 'border-[var(--border-input)] hover:border-[var(--border-input-hover)] focus:border-[var(--focus-border)]',
                    )}
                    {...register('notes')}
                  />
                  {errors.notes?.message && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[var(--status-danger-text)]"
                    >
                      {errors.notes.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end border-t border-[var(--border-subtle)] pt-4">
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={isSubmitting}
                    leftIcon={<ShieldCheck className="h-4 w-4" />}
                  >
                    Guardar verificación
                  </Button>
                </div>
              </form>
            </div>
          </section>
        </div>
      </div>

      <UserStatusDialog
        open={statusDialogOpen}
        onClose={() => setStatusDialogOpen(false)}
        targetUser={driverUser}
        onUpdated={(updatedUser) => {
          updateDriverCache((curr) => ({ ...curr, user: updatedUser }));
          void queryClient.invalidateQueries({ queryKey: ['drivers'] });
        }}
      />
    </DetailPageTemplate>
  );
}
