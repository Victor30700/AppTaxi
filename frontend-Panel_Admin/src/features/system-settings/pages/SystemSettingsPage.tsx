import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  Building,
  ImagePlus,
  Loader2,
  Mail,
  Save,
} from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { Navigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { useAuth } from '../../../context/AuthContext';
import { useBranding } from '../../../context/BrandingContext';
import { ApiError } from '../../../lib/api-client';
import {
  DEFAULT_PHONE_COUNTRY,
  getPhoneCountryByDialCode,
  PhoneCountryCode,
  splitPhoneParts,
} from '../../../lib/phone-countries';
import { MAX_IMAGE_BYTES } from '../../../lib/validators';
import { AccentPill, BrandMark, Button, Input, PhoneInput } from '../../../ui';
import { systemSettingsApi } from '../api/system-settings.api';

const ALLOWED_LOGO_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
] as const;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const brandingFormSchema = z
  .object({
    appName: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(80, 'El nombre no puede superar los 80 caracteres.'),
    supportPhoneCountryCode: z.nativeEnum(PhoneCountryCode),
    supportPhone: z.string().trim(),
    supportEmail: z.string().trim(),
  })
  .superRefine((data, ctx) => {
    if (data.supportEmail.length > 0 && !EMAIL_REGEX.test(data.supportEmail)) {
      ctx.addIssue({
        code: 'custom',
        path: ['supportEmail'],
        message: 'Ingresa un correo electrónico válido.',
      });
    }

    if (data.supportPhone.length > 0) {
      if (!/^\d+$/.test(data.supportPhone)) {
        ctx.addIssue({
          code: 'custom',
          path: ['supportPhone'],
          message: 'Ingresa solo dígitos numéricos.',
        });
        return;
      }

      const country = getPhoneCountryByDialCode(data.supportPhoneCountryCode);
      if (data.supportPhoneCountryCode === PhoneCountryCode.BO) {
        if (!/^[567]\d{7}$/.test(data.supportPhone)) {
          ctx.addIssue({
            code: 'custom',
            path: ['supportPhone'],
            message: 'Para Bolivia ingresa 8 dígitos iniciando en 5, 6 o 7.',
          });
        }
        return;
      }

      if (
        data.supportPhone.length < country.minDigits ||
        data.supportPhone.length > country.maxDigits
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['supportPhone'],
          message:
            country.minDigits === country.maxDigits
              ? `Para ${country.name} ingresa ${country.minDigits} dígitos.`
              : `Para ${country.name} ingresa entre ${country.minDigits} y ${country.maxDigits} dígitos.`,
        });
      }
    }
  });

type BrandingFormValues = z.infer<typeof brandingFormSchema>;

function validateLogoFile(file: File): string | null {
  if (
    !(ALLOWED_LOGO_MIME_TYPES as readonly string[]).includes(file.type)
  ) {
    return 'Formato no permitido. Usa JPG, PNG, WEBP o SVG.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'El archivo supera el límite máximo de 5 MB.';
  }
  return null;
}

export function SystemSettingsPage() {
  const { user } = useAuth();
  const { branding, updatedAt, setBrandingData } = useBranding();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const initialPhone = splitPhoneParts(
    branding.supportPhone,
    branding.supportPhoneCountryCode,
    branding.supportPhoneNumber,
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<BrandingFormValues>({
    resolver: zodResolver(brandingFormSchema),
    defaultValues: {
      appName: branding.appName,
      supportPhoneCountryCode:
        initialPhone.countryCode ?? DEFAULT_PHONE_COUNTRY,
      supportPhone: initialPhone.localNumber,
      supportEmail: branding.supportEmail ?? '',
    },
  });

  useEffect(() => {
    const parts = splitPhoneParts(
      branding.supportPhone,
      branding.supportPhoneCountryCode,
      branding.supportPhoneNumber,
    );
    reset({
      appName: branding.appName,
      supportPhoneCountryCode: parts.countryCode ?? DEFAULT_PHONE_COUNTRY,
      supportPhone: parts.localNumber,
      supportEmail: branding.supportEmail ?? '',
    });
  }, [branding, reset]);

  if (user && user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  const selectedCountryCode = watch('supportPhoneCountryCode');
  const previewAppName = watch('appName')?.trim() || branding.appName;

  const handleLogoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validationError = validateLogoFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setUploadingLogo(true);
    try {
      const response = await systemSettingsApi.uploadLogo(file);
      setBrandingData({
        branding: response.branding,
        updatedAt: response.updatedAt,
      });
      toast.success('Logotipo actualizado correctamente.');
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'No se pudo subir el logotipo. Inténtalo nuevamente.';
      toast.error(message);
    } finally {
      setUploadingLogo(false);
    }
  };

  const onSaveBranding = async (values: BrandingFormValues) => {
    setFormError(null);
    const trimmedPhone = values.supportPhone.trim();
    const trimmedEmail = values.supportEmail.trim();

    try {
      const response = await systemSettingsApi.updateBranding({
        appName: values.appName.trim(),
        supportPhoneCountryCode: trimmedPhone
          ? values.supportPhoneCountryCode
          : null,
        supportPhone: trimmedPhone || null,
        supportEmail: trimmedEmail || null,
      });
      setBrandingData(response);
      toast.success('Configuración guardada correctamente.');
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
      } else {
        setFormError(
          'No se pudo guardar la configuración. Inténtalo nuevamente.',
        );
      }
    }
  };

  const formattedUpdatedAt = updatedAt
    ? new Intl.DateTimeFormat('es-BO', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(updatedAt))
    : null;

  return (
    <div className="flex flex-col gap-5 pb-8 sm:gap-6">
      {/* Encabezado */}
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-[28px]">
            Configuración del sistema
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
            Personaliza el nombre, logotipo y datos de contacto de soporte de tu
            organización.
          </p>
        </div>

        {formattedUpdatedAt && (
          <span className="text-[11.5px] font-medium text-[var(--text-tertiary)]">
            Última actualización: {formattedUpdatedAt}
          </span>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Columna izquierda: Logotipo + Vista previa en claro y obsidiana */}
        <aside className="lg:col-span-4">
          <div className="bento-card flex flex-col items-center rounded-[26px] p-6 text-center sm:p-7">
            <div className="relative">
              <BrandMark
                size="lg"
                logoUrl={branding.logoUrl}
                alt={previewAppName}
                className="h-20 w-20 rounded-[22px]"
              />

              {uploadingLogo && (
                <div className="absolute inset-0 flex items-center justify-center rounded-[22px] bg-black/55 backdrop-blur-xs">
                  <Loader2 className="h-6 w-6 animate-spin text-[var(--accent-lime)]" />
                </div>
              )}
            </div>

            <h2 className="mt-4 text-[18px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              {previewAppName}
            </h2>

            <AccentPill tone="lime" className="mt-1.5 px-3 text-[11.5px]">
              Identidad institucional
            </AccentPill>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/svg+xml"
              onChange={handleLogoChange}
              className="hidden"
            />

            <Button
              variant="secondary"
              size="sm"
              isLoading={uploadingLogo}
              leftIcon={<ImagePlus className="h-3.5 w-3.5" strokeWidth={1.9} />}
              onClick={() => fileInputRef.current?.click()}
              className="mt-4"
            >
              {uploadingLogo
                ? 'Subiendo...'
                : branding.logoUrl
                  ? 'Cambiar logotipo'
                  : 'Subir logotipo'}
            </Button>

            <p className="mt-2 text-[11px] text-[var(--text-tertiary)]">
              JPG, PNG, WEBP o SVG · Máx. 5 MB
            </p>

            {/* Vista previa rápida en barra lateral oscura */}
            <div className="mt-6 w-full border-t border-[var(--border-subtle)] pt-5 text-left">
              <span className="mb-2.5 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-tertiary)]">
                Vista previa en menú lateral
              </span>
              <div className="bento-card-obsidian flex items-center gap-3 rounded-[18px] p-3.5 text-white">
                <BrandMark
                  size="sm"
                  variant="inverted"
                  logoUrl={branding.logoUrl}
                  alt={previewAppName}
                />
                <div className="min-w-0">
                  <span className="block truncate text-[14px] font-bold leading-tight text-white">
                    {previewAppName}
                  </span>
                  <span className="block text-[11px] text-zinc-400">
                    Panel Admin
                  </span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Columna derecha: Formulario de Branding y Soporte */}
        <section className="lg:col-span-8">
          <div className="bento-card rounded-[26px] p-6 sm:p-7">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                  Marca y datos de soporte
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  El nombre se aplicará automáticamente en el panel, correos
                  electrónicos y reportes PDF.
                </p>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-3 text-[13px] leading-snug text-[var(--status-danger-text)]"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={1.9}
                />
                <span>{formError}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit(onSaveBranding)}
              noValidate
              className="flex flex-col gap-5"
            >
              <Input
                label="Nombre de la aplicación"
                placeholder="Ej. Radio Móvil 15 de Abril"
                leftIcon={<Building className="h-4 w-4" strokeWidth={1.8} />}
                hint="Visible en la pantalla de acceso, menú lateral, correos y reportes."
                error={errors.appName?.message}
                {...register('appName')}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Controller
                  name="supportPhone"
                  control={control}
                  render={({ field }) => (
                    <PhoneInput
                      label="Teléfono de soporte (opcional)"
                      countryCode={selectedCountryCode}
                      phoneNumber={field.value}
                      onCountryCodeChange={(nextCode) =>
                        setValue('supportPhoneCountryCode', nextCode, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      onPhoneNumberChange={field.onChange}
                      onBlur={field.onBlur}
                      error={errors.supportPhone?.message}
                      hint="Déjalo vacío si no deseas mostrar un número de soporte."
                    />
                  )}
                />

                <Input
                  label="Correo de soporte (opcional)"
                  type="email"
                  autoComplete="email"
                  placeholder="soporte@tuempresa.bo"
                  leftIcon={<Mail className="h-4 w-4" strokeWidth={1.8} />}
                  hint="Déjalo vacío para quitar el correo de soporte."
                  error={errors.supportEmail?.message}
                  {...register('supportEmail')}
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--border-subtle)] pt-5">
                {isDirty && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setFormError(null);
                      const parts = splitPhoneParts(
                        branding.supportPhone,
                        branding.supportPhoneCountryCode,
                        branding.supportPhoneNumber,
                      );
                      reset({
                        appName: branding.appName,
                        supportPhoneCountryCode:
                          parts.countryCode ?? DEFAULT_PHONE_COUNTRY,
                        supportPhone: parts.localNumber,
                        supportEmail: branding.supportEmail ?? '',
                      });
                    }}
                  >
                    Descartar cambios
                  </Button>
                )}

                <Button
                  type="submit"
                  isLoading={isSubmitting}
                  disabled={!isDirty || isSubmitting}
                  leftIcon={<Save className="h-4 w-4" strokeWidth={1.9} />}
                >
                  Guardar cambios
                </Button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
