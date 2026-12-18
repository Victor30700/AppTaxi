import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { BrandMark, Button, Input, ThemeToggleButton } from '../../../ui';
import { useAuth } from '../../../context/AuthContext';
import { useBranding } from '../../../context/BrandingContext';
import { ApiError } from '../../../lib/api-client';
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  type ForgotPasswordFormValues,
  type LoginFormValues,
  type ResetPasswordFormValues,
} from '../../../lib/validators';
import { authApi } from '../api/auth.api';

interface LocationState {
  from?: { pathname?: string };
}

type AuthViewMode = 'login' | 'forgot' | 'reset';

/**
 * Ilustración SVG personalizada de movilidad urbana para la pantalla de acceso:
 * Retícula de ciudad minimalista, ruta trazada y nodos de flota en la paleta oficial
 * (Obsidiana, Electric Lime #DBF168, Periwinkle #688AF1 y Mint #8FD9BF).
 */
function LoginMobilityArtwork() {
  return (
    <aside
      aria-hidden="true"
      className="bento-card-obsidian relative hidden overflow-hidden rounded-[22px] p-7 text-white lg:flex lg:flex-col lg:justify-between"
    >
      {/* Brillo ambiental muy sutil */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#688AF1]/12 blur-[70px]" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-[#DBF168]/10 blur-[70px]" />

      {/* Etiqueta superior */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-[11.5px] font-medium text-zinc-200">
          <ShieldCheck className="h-3.5 w-3.5 text-[#DBF168]" strokeWidth={2} />
          Entorno administrativo seguro
        </span>
      </div>

      {/* Ilustración SVG de mapa urbano y ruta */}
      <div className="relative z-10 my-4 flex flex-1 items-center justify-center">
        <svg
          viewBox="0 0 380 250"
          fill="none"
          className="h-auto w-full max-w-[360px]"
        >
          <defs>
            <linearGradient id="route-grad" x1="56" y1="196" x2="318" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#688AF1" />
              <stop offset="55%" stopColor="#8FD9BF" />
              <stop offset="100%" stopColor="#DBF168" />
            </linearGradient>
            <radialGradient id="beacon-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#DBF168" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#DBF168" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="origin-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#688AF1" stopOpacity="0.36" />
              <stop offset="100%" stopColor="#688AF1" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Cuadrícula arquitectónica de ciudad */}
          <g stroke="rgba(255,255,255,0.06)" strokeWidth="1">
            <line x1="20" y1="45" x2="360" y2="45" />
            <line x1="20" y1="95" x2="360" y2="95" />
            <line x1="20" y1="145" x2="360" y2="145" />
            <line x1="20" y1="195" x2="360" y2="195" />
            <line x1="65" y1="16" x2="65" y2="234" />
            <line x1="140" y1="16" x2="140" y2="234" />
            <line x1="215" y1="16" x2="215" y2="234" />
            <line x1="290" y1="16" x2="290" y2="234" />
          </g>

          {/* Manzanas urbanas sutiles */}
          <g fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.05)" strokeWidth="1">
            <rect x="75" y="55" width="55" height="30" rx="6" />
            <rect x="150" y="55" width="55" height="30" rx="6" />
            <rect x="225" y="105" width="55" height="30" rx="6" />
            <rect x="75" y="155" width="55" height="30" rx="6" />
            <rect x="225" y="155" width="55" height="30" rx="6" />
            <rect x="300" y="105" width="46" height="30" rx="6" />
          </g>

          {/* Avenidas secundarias */}
          <path
            d="M28 118 C 95 118, 128 72, 200 72 C 260 72, 290 128, 355 128"
            stroke="rgba(255,255,255,0.11)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="4 6"
          />

          {/* Sombra luminosa de la ruta principal */}
          <path
            d="M65 195 L140 195 Q152 195 152 183 L152 145 Q152 133 164 133 L215 133 Q227 133 227 121 L227 72 Q227 60 239 60 L306 60"
            stroke="url(#route-grad)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.16"
          />

          {/* Ruta activa principal */}
          <path
            d="M65 195 L140 195 Q152 195 152 183 L152 145 Q152 133 164 133 L215 133 Q227 133 227 121 L227 72 Q227 60 239 60 L306 60"
            stroke="url(#route-grad)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Nodos secundarios de flota */}
          <circle cx="102" cy="84" r="4" fill="#8E86C6" opacity="0.8" />
          <circle cx="290" cy="176" r="4" fill="#8FD9BF" opacity="0.8" />
          <circle cx="322" cy="144" r="3" fill="#688AF1" opacity="0.7" />

          {/* Nodo de origen (Periwinkle) */}
          <circle cx="65" cy="195" r="20" fill="url(#origin-glow)" />
          <circle cx="65" cy="195" r="8" fill="#0B0B0D" stroke="#688AF1" strokeWidth="3" />
          <circle cx="65" cy="195" r="2.8" fill="#FFFFFF" />

          {/* Marcador de vehículo en trayecto (cápsula geométrica) */}
          <g transform="translate(174, 118)">
            <rect
              x="0"
              y="0"
              width="34"
              height="30"
              rx="10"
              fill="#18181F"
              stroke="#DBF168"
              strokeWidth="1.6"
            />
            <rect x="12.5" y="6.5" width="9" height="2.4" rx="1.2" fill="#DBF168" />
            <rect x="8.5" y="10.5" width="17" height="10" rx="3.2" fill="#FFFFFF" />
            <rect x="10.5" y="12.3" width="13" height="4.2" rx="1.5" fill="#18181F" />
            <circle cx="11.5" cy="18.3" r="1.2" fill="#DBF168" />
            <circle cx="22.5" cy="18.3" r="1.2" fill="#DBF168" />
          </g>

          {/* Nodo de destino (Electric Lime) */}
          <circle cx="306" cy="60" r="24" fill="url(#beacon-glow)" />
          <circle cx="306" cy="60" r="9.5" fill="#DBF168" />
          <circle cx="306" cy="60" r="3.6" fill="#0B0B0D" />
        </svg>
      </div>

      {/* Pie editorial de contexto */}
      <div className="relative z-10">
        <h2 className="text-[20px] font-bold leading-snug tracking-[-0.025em] text-white">
          Gestión operativa en cada ruta
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-400">
          Control centralizado de sucursales, conductores, socios y unidades móviles.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[var(--accent-lime)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-lime-ink)]">
            Multi-sucursal
          </span>
          <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-zinc-200">
            Acceso por roles
          </span>
          <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-zinc-200">
            Sesión protegida
          </span>
        </div>
      </div>
    </aside>
  );
}

/**
 * Pantalla de inicio de sesión con recuperación de contraseña por código OTP (6 dígitos).
 */
export function LoginPage() {
  const { login } = useAuth();
  const { branding } = useBranding();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;
  const redirectTarget = state?.from?.pathname || '/';

  const [mode, setMode] = useState<AuthViewMode>('login');
  const [serverError, setServerError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [recoveryEmail, setRecoveryEmail] = useState<string>('');
  const [otpSecondsLeft, setOtpSecondsLeft] = useState<number>(0);
  const [resendingOtp, setResendingOtp] = useState<boolean>(false);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  });

  const forgotForm = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  const resetForm = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      code: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (otpSecondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setOtpSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpSecondsLeft]);

  const switchMode = (nextMode: AuthViewMode) => {
    setServerError(null);
    if (nextMode !== 'login') {
      setStatusMessage(null);
    }
    setMode(nextMode);
  };

  const onLoginSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    setStatusMessage(null);
    try {
      await login(values);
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

  const onForgotSubmit = async (values: ForgotPasswordFormValues) => {
    setServerError(null);
    setStatusMessage(null);
    try {
      const res = await authApi.forgotPassword({ email: values.email });
      setRecoveryEmail(values.email.trim());
      setOtpSecondsLeft(res.expiresInSeconds ?? 60);
      resetForm.reset();
      setMode('reset');
    } catch (error) {
      if (error instanceof ApiError) {
        setServerError(error.message);
      } else {
        setServerError(
          'No se pudo enviar el código de recuperación. Inténtalo nuevamente.',
        );
      }
    }
  };

  const handleResendOtp = async () => {
    if (!recoveryEmail || resendingOtp || otpSecondsLeft > 0) return;
    setServerError(null);
    setResendingOtp(true);
    try {
      const res = await authApi.forgotPassword({ email: recoveryEmail });
      setOtpSecondsLeft(res.expiresInSeconds ?? 60);
    } catch (error) {
      if (error instanceof ApiError) {
        setServerError(error.message);
      } else {
        setServerError('No se pudo reenviar el código. Inténtalo nuevamente.');
      }
    } finally {
      setResendingOtp(false);
    }
  };

  const onResetSubmit = async (values: ResetPasswordFormValues) => {
    setServerError(null);
    try {
      const res = await authApi.resetPassword({
        email: recoveryEmail,
        code: values.code,
        newPassword: values.newPassword,
      });
      loginForm.setValue('identifier', recoveryEmail);
      loginForm.setValue('password', '');
      resetForm.reset();
      setStatusMessage(
        res.message ||
          'Contraseña restablecida correctamente. Ya puedes iniciar sesión.',
      );
      setMode('login');
    } catch (error) {
      if (error instanceof ApiError) {
        setServerError(error.message);
      } else {
        setServerError(
          'No se pudo restablecer la contraseña. Verifica el código e inténtalo de nuevo.',
        );
      }
    }
  };

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[var(--bg-canvas)] px-3.5 py-4 transition-colors duration-200 sm:px-6 sm:py-6">
      {/* Contenedor Bento compacto para encajar en una sola vista */}
      <main className="bento-shell w-full max-w-[960px] rounded-[28px] p-2.5 sm:rounded-[30px] sm:p-3.5">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Columna izquierda: Acceso o Recuperación OTP */}
          <section className="bento-card flex flex-col justify-between rounded-[22px] p-5 sm:p-8 lg:p-9">
            {/* Cabecera de marca + selector de tema */}
            <header className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <BrandMark
                  size="sm"
                  logoUrl={branding.logoUrl}
                  alt={branding.appName}
                  className="sm:h-11 sm:w-11 sm:rounded-[14px]"
                />
                <div>
                  <span className="block text-[16px] font-bold leading-tight tracking-[-0.03em] text-[var(--text-primary)] sm:text-[17px]">
                    {branding.appName}
                  </span>
                  <span className="block text-[11.5px] font-medium text-[var(--text-tertiary)]">
                    Panel Administrativo
                  </span>
                </div>
              </div>

              <ThemeToggleButton
                showLabel
                className="h-9 px-3 text-xs sm:h-10 sm:px-3.5 sm:text-[13px]"
              />
            </header>

            {/* Bloque central dinámico */}
            <div className="my-6 sm:my-7">
              {mode === 'login' && (
                <>
                  <h1 className="text-[24px] font-bold leading-[1.12] tracking-[-0.035em] text-[var(--text-primary)] sm:text-[30px]">
                    Bienvenido de nuevo
                  </h1>
                  <p className="mt-2 max-w-[36ch] text-[13.5px] leading-relaxed text-[var(--text-secondary)] sm:text-[14px]">
                    Ingresa tus credenciales para acceder al panel de administración.
                  </p>

                  {statusMessage && (
                    <div
                      role="status"
                      className="mt-4 flex items-start gap-2.5 rounded-[14px] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-3.5 py-3 text-[13px] leading-snug text-[var(--status-success-text)]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.9} />
                      <span>{statusMessage}</span>
                    </div>
                  )}

                  {serverError && (
                    <div
                      role="alert"
                      className="mt-4 flex items-start gap-2.5 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-3 text-[13px] leading-snug text-[var(--status-danger-text)]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.9} />
                      <span>{serverError}</span>
                    </div>
                  )}

                  <form
                    onSubmit={loginForm.handleSubmit(onLoginSubmit)}
                    noValidate
                    className="mt-5 flex flex-col gap-4 sm:mt-6"
                  >
                    <Input
                      label="Correo electrónico o celular"
                      type="text"
                      autoComplete="username"
                      placeholder="usuario@ejemplo.com o 71234567"
                      leftIcon={<Mail className="h-4 w-4" strokeWidth={1.8} />}
                      error={loginForm.formState.errors.identifier?.message}
                      {...loginForm.register('identifier')}
                    />

                    <div className="flex flex-col gap-1.5">
                      <Input
                        label="Contraseña"
                        type="password"
                        autoComplete="current-password"
                        placeholder="Ingresa tu contraseña"
                        leftIcon={<Lock className="h-4 w-4" strokeWidth={1.8} />}
                        error={loginForm.formState.errors.password?.message}
                        {...loginForm.register('password')}
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            const currentId = loginForm.getValues('identifier').trim();
                            if (currentId.includes('@')) {
                              forgotForm.setValue('email', currentId);
                            }
                            switchMode('forgot');
                          }}
                          className="text-xs font-semibold text-[var(--accent-periwinkle)] transition-opacity hover:underline cursor-pointer"
                        >
                          ¿Olvidaste tu contraseña?
                        </button>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      isLoading={loginForm.formState.isSubmitting}
                      rightIcon={<ArrowRight className="h-4 w-4" strokeWidth={2.2} />}
                      className="mt-1 h-[48px] w-full text-[14.5px] tracking-[-0.01em]"
                    >
                      {loginForm.formState.isSubmitting
                        ? 'Verificando acceso...'
                        : 'Ingresar al panel'}
                    </Button>
                  </form>
                </>
              )}

              {mode === 'forgot' && (
                <>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Volver al inicio de sesión
                  </button>

                  <h1 className="text-[24px] font-bold leading-[1.12] tracking-[-0.035em] text-[var(--text-primary)] sm:text-[28px]">
                    Recuperar contraseña
                  </h1>
                  <p className="mt-2 max-w-[38ch] text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                    Ingresa tu correo electrónico registrado y te enviaremos un código de 6 dígitos.
                  </p>

                  {serverError && (
                    <div
                      role="alert"
                      className="mt-4 flex items-start gap-2.5 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-3 text-[13px] leading-snug text-[var(--status-danger-text)]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.9} />
                      <span>{serverError}</span>
                    </div>
                  )}

                  <form
                    onSubmit={forgotForm.handleSubmit(onForgotSubmit)}
                    noValidate
                    className="mt-5 flex flex-col gap-4"
                  >
                    <Input
                      label="Correo electrónico"
                      type="email"
                      autoComplete="email"
                      placeholder="usuario@ejemplo.com"
                      leftIcon={<Mail className="h-4 w-4" strokeWidth={1.8} />}
                      error={forgotForm.formState.errors.email?.message}
                      {...forgotForm.register('email')}
                    />

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      isLoading={forgotForm.formState.isSubmitting}
                      rightIcon={<ArrowRight className="h-4 w-4" strokeWidth={2.2} />}
                      className="mt-1 h-[48px] w-full text-[14.5px]"
                    >
                      {forgotForm.formState.isSubmitting
                        ? 'Enviando código...'
                        : 'Enviar código'}
                    </Button>
                  </form>
                </>
              )}

              {mode === 'reset' && (
                <>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Volver al inicio de sesión
                  </button>

                  <h1 className="text-[22px] font-bold leading-[1.15] tracking-[-0.03em] text-[var(--text-primary)] sm:text-[26px]">
                    Restablecer contraseña
                  </h1>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                    Ingresa el código de 6 dígitos enviado a{' '}
                    <strong className="font-semibold text-[var(--text-primary)]">
                      {recoveryEmail}
                    </strong>
                    .
                  </p>

                  {serverError && (
                    <div
                      role="alert"
                      className="mt-3.5 flex items-start gap-2.5 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-[12.5px] leading-snug text-[var(--status-danger-text)]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.9} />
                      <span>{serverError}</span>
                    </div>
                  )}

                  <form
                    onSubmit={resetForm.handleSubmit(onResetSubmit)}
                    noValidate
                    className="mt-4 flex flex-col gap-3.5"
                  >
                    <div>
                      <Input
                        label="Código de verificación (6 dígitos)"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        autoComplete="one-time-code"
                        placeholder="000000"
                        className="tabular-nums tracking-[0.25em] font-semibold"
                        leftIcon={<KeyRound className="h-4 w-4" strokeWidth={1.8} />}
                        error={resetForm.formState.errors.code?.message}
                        {...resetForm.register('code', {
                          onChange: (e) => {
                            e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
                          },
                        })}
                      />
                      <div className="mt-1.5 flex items-center justify-between text-[11.5px]">
                        <span className="tabular-nums text-[var(--text-tertiary)]">
                          {otpSecondsLeft > 0
                            ? `El código expira en ${otpSecondsLeft}s`
                            : '¿No recibiste el código?'}
                        </span>
                        <button
                          type="button"
                          disabled={otpSecondsLeft > 0 || resendingOtp}
                          onClick={handleResendOtp}
                          className="font-semibold text-[var(--accent-periwinkle)] hover:underline disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                        >
                          {resendingOtp ? 'Reenviando...' : 'Reenviar código'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Input
                        label="Nueva contraseña"
                        type="password"
                        autoComplete="new-password"
                        placeholder="Mín. 6 caracteres"
                        leftIcon={<Lock className="h-4 w-4" strokeWidth={1.8} />}
                        error={resetForm.formState.errors.newPassword?.message}
                        {...resetForm.register('newPassword')}
                      />
                      <Input
                        label="Confirmar"
                        type="password"
                        autoComplete="new-password"
                        placeholder="Repite tu clave"
                        leftIcon={<Lock className="h-4 w-4" strokeWidth={1.8} />}
                        error={resetForm.formState.errors.confirmPassword?.message}
                        {...resetForm.register('confirmPassword')}
                      />
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      isLoading={resetForm.formState.isSubmitting}
                      rightIcon={<ArrowRight className="h-4 w-4" strokeWidth={2.2} />}
                      className="mt-1 h-[46px] w-full text-[14px]"
                    >
                      {resetForm.formState.isSubmitting
                        ? 'Actualizando...'
                        : 'Restablecer contraseña'}
                    </Button>
                  </form>
                </>
              )}
            </div>

            {/* Pie limpio y discreto */}
            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 text-[11.5px] text-[var(--text-tertiary)]">
              <span>
                © {new Date().getFullYear()} {branding.appName}
              </span>
              <span>Acceso exclusivo para administradores</span>
            </footer>
          </section>

          {/* Columna derecha: Ilustración SVG de movilidad urbana */}
          <LoginMobilityArtwork />
        </div>
      </main>
    </div>
  );
}
