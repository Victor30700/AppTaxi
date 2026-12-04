import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, Lock, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Input,
  ThemeToggleButton,
} from '../../../components/ui';
import { BrandMark } from '../../../components/ui/BrandMark';
import { env } from '../../../config/env';
import { useAuth } from '../../../context/AuthContext';
import { ApiError } from '../../../lib/api-client';
import { loginSchema, type LoginFormValues } from '../../../lib/validators';
import { useHealthQuery } from '../hooks/useHealthQuery';

interface LocationState {
  from?: { pathname?: string };
}

/**
 * Pantalla de acceso monolítica de alto porte (Apple Pro / Stealth Obsidian Glass):
 * iluminación arquitectónica sobria, proporción imponente y foco total en la marca y el CTA.
 */
export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;
  const redirectTarget = state?.from?.pathname || '/';

  const [serverError, setServerError] = useState<string | null>(null);
  const { data: health, isLoading: healthLoading, isError: healthError } =
    useHealthQuery();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values);
      toast.success('Sesión iniciada correctamente.');
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setServerError(error.message);
      } else {
        setServerError(
          'Ocurrió un error inesperado al iniciar sesión. Inténtalo nuevamente.',
        );
      }
    }
  };

  const apiHealthy = Boolean(health?.status === 'ok' && health.database.connected);

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#e8ebe6] p-5 transition-colors duration-300 dark:bg-[#050706] sm:p-8 lg:p-10">
      {/* Escenario arquitectónico sobrio (cero neón, iluminación cenital de estudio) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        {/* Luz cenital monocromática suave detrás del monolito de vidrio */}
        <div className="absolute left-1/2 top-[-140px] h-[540px] w-[780px] -translate-x-1/2 rounded-full bg-white/80 blur-[130px] dark:bg-white/[0.055]" />
        {/* Bruma muy tenue de profundidad en esquina inferior (sin saturación) */}
        <div className="absolute bottom-[-220px] right-[-160px] h-[560px] w-[560px] rounded-full bg-stone-400/20 blur-[150px] dark:bg-emerald-950/35" />

        {/* Anillos geométricos de precisión (monocromáticos hairline) */}
        <svg
          viewBox="0 0 1000 1000"
          fill="none"
          className="absolute left-1/2 top-1/2 h-[980px] w-[980px] -translate-x-1/2 -translate-y-1/2"
        >
          <circle
            cx="500"
            cy="500"
            r="230"
            stroke="currentColor"
            strokeWidth="1"
            className="text-black/[0.06] dark:text-white/[0.05]"
          />
          <circle
            cx="500"
            cy="500"
            r="345"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="4 10"
            className="text-black/[0.07] dark:text-white/[0.055]"
          />
          <circle
            cx="500"
            cy="500"
            r="465"
            stroke="currentColor"
            strokeWidth="1"
            className="text-black/[0.045] dark:text-white/[0.035]"
          />
        </svg>
      </div>

      {/* Barra superior minimalista */}
      <header className="relative z-10 mx-auto flex w-full max-w-[1240px] items-center justify-between gap-3">
        <Badge
          variant={
            healthLoading ? 'warning' : apiHealthy ? 'success' : 'danger'
          }
          className="glass-pill px-3.5 py-1.5"
        >
          {healthLoading
            ? 'Comprobando API...'
            : apiHealthy
              ? `Servicio operativo · ${health?.database.schema ?? 'taxiapp'}`
              : healthError
                ? 'Backend desconectado'
                : 'Base de datos degradada'}
        </Badge>

        <ThemeToggleButton showLabel />
      </header>

      {/* Monolito central imponente de cristal esmerilado */}
      <main className="relative z-10 mx-auto my-auto flex w-full max-w-[540px] flex-col items-center py-8">
        <section className="glass-modal relative w-full overflow-hidden rounded-[30px] px-7 py-9 sm:px-12 sm:py-12">
          {/* Filo especular superior */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent dark:via-white/25"
          />

          {/* Marca protagonista */}
          <div className="flex flex-col items-center text-center">
            <BrandMark
              size="md"
              className="h-16 w-16 rounded-[20px] [&_svg]:h-8 [&_svg]:w-8"
            />

            <h1 className="mt-6 text-[34px] font-bold leading-[1.08] tracking-[-0.035em] text-[var(--text-primary)]">
              {env.appName}
            </h1>
            <p className="mt-2.5 max-w-[34ch] text-[15px] leading-relaxed text-[var(--text-secondary)]">
              Centro de control operativo. Ingresa tus credenciales de administrador.
            </p>
          </div>

          <div
            aria-hidden="true"
            className="my-8 h-px w-full bg-gradient-to-r from-transparent via-[var(--border-subtle)] to-transparent"
          />

          {serverError && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-3.5 text-[13.5px] leading-snug text-[var(--status-danger-text)] backdrop-blur-md"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.8}
              />
              <span>{serverError}</span>
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex flex-col gap-5"
          >
            <Input
              label="Correo electrónico o celular"
              type="text"
              autoComplete="username"
              placeholder="admin@taxiapp.bo o 70000000"
              leftIcon={<Mail className="h-4 w-4" strokeWidth={1.75} />}
              className="h-12 text-[14.5px]"
              error={errors.identifier?.message}
              {...register('identifier')}
            />

            <Input
              label="Contraseña"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              leftIcon={<Lock className="h-4 w-4" strokeWidth={1.75} />}
              className="h-12 text-[14.5px]"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              rightIcon={<ArrowRight className="h-4 w-4" strokeWidth={2.2} />}
              className="mt-2 h-[52px] w-full rounded-[14px] text-[15px] tracking-[-0.01em]"
            >
              {isSubmitting ? 'Verificando acceso...' : 'Ingresar al panel'}
            </Button>
          </form>

          <p className="mt-7 text-center text-xs text-[var(--text-tertiary)]">
            Acceso restringido · Administradores globales y de sucursal
          </p>
        </section>
      </main>

      {/* Pie discreto */}
      <footer className="relative z-10 mx-auto flex w-full max-w-[1240px] flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-tertiary)]">
        <span>
          © {new Date().getFullYear()} {env.appName} · Panel Administrativo
        </span>
        <span>Bolivia (BOT · UTC-4)</span>
      </footer>
    </div>
  );
}
