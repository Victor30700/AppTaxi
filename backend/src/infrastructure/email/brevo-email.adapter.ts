import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  EmailSenderPort,
  SendPasswordResetCodeEmailInput,
  SendTemporaryPasswordEmailInput,
} from '../../domain/ports/email-sender.port';
import { SystemSettingsRepositoryPort } from '../../domain/ports/system-settings-repository.port';

const BREVO_SMTP_EMAIL_URL = 'https://api.brevo.com/v3/smtp/email';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

@Injectable()
export class BrevoEmailAdapter extends EmailSenderPort {
  private readonly logger = new Logger(BrevoEmailAdapter.name);

  constructor(
    @Inject(SystemSettingsRepositoryPort)
    private readonly systemSettingsRepo: SystemSettingsRepositoryPort,
  ) {
    super();
  }

  private async resolveCompanyName(): Promise<string> {
    try {
      const settings = await this.systemSettingsRepo.getSettings();
      if (settings.appName?.trim()) {
        return settings.appName.trim();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `No se pudo leer app_name desde system_settings; usando fallback de entorno: ${message}`,
      );
    }
    return (process.env.COMPANY_NAME ?? 'AppTaxi').trim();
  }

  private async getConfig(): Promise<{
    apiKey: string;
    senderEmail: string;
    senderName: string;
    companyName: string;
  }> {
    const apiKey = (
      process.env.BREVO_KEY ??
      process.env.BREVO_API_KEY ??
      ''
    ).trim();
    const senderEmail = (process.env.BREVO_SENDER_EMAIL ?? '').trim();
    const companyName = await this.resolveCompanyName();
    const senderName = (
      companyName ||
      process.env.BREVO_SENDER_NAME ||
      'AppTaxi'
    ).trim();

    if (!apiKey || !senderEmail) {
      throw new Error(
        'Falta configurar BREVO_KEY o BREVO_SENDER_EMAIL en las variables de entorno del servidor.',
      );
    }

    return { apiKey, senderEmail, senderName, companyName };
  }

  private async sendEmail(params: {
    toEmail: string;
    toName: string;
    subject: string;
    htmlContent: string;
    textContent: string;
  }): Promise<void> {
    const { apiKey, senderEmail, senderName } = await this.getConfig();

    const response = await fetch(BREVO_SMTP_EMAIL_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({
        sender: {
          name: senderName,
          email: senderEmail,
        },
        to: [
          {
            email: params.toEmail,
            name: params.toName,
          },
        ],
        subject: params.subject,
        htmlContent: params.htmlContent,
        textContent: params.textContent,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      this.logger.error(
        `Error enviando correo con Brevo (HTTP ${response.status}): ${errorBody}`,
      );
      throw new Error(
        `No se pudo enviar el correo electrónico mediante Brevo (HTTP ${response.status}).`,
      );
    }
  }

  async sendTemporaryPasswordEmail(
    input: SendTemporaryPasswordEmailInput,
  ): Promise<void> {
    const { companyName } = await this.getConfig();
    const safeName = escapeHtml(input.fullName);
    const safeRole = escapeHtml(input.roleLabel);
    const safeEmail = escapeHtml(input.toEmail);
    const safePhone = escapeHtml(input.phone);
    const safePassword = escapeHtml(input.temporaryPassword);
    const safeCompany = escapeHtml(companyName);

    const subject = `Bienvenido a ${companyName} - Tus credenciales de acceso`;
    const htmlContent = `
      <div style="font-family: Arial, Helvetica, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937; line-height: 1.5;">
        <div style="background: #111827; color: #ffffff; padding: 20px 24px; border-radius: 10px 10px 0 0;">
          <h2 style="margin: 0; font-size: 20px;">${safeCompany}</h2>
        </div>
        <div style="border: 1px solid #e5e7eb; border-top: 0; padding: 24px; border-radius: 0 0 10px 10px;">
          <p style="margin-top: 0;">Hola <strong>${safeName}</strong>,</p>
          <p>Tu cuenta como <strong>${safeRole}</strong> fue registrada correctamente. Utiliza las siguientes credenciales para iniciar sesión:</p>
          <div style="background: #f3f4f6; border-radius: 8px; padding: 16px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Correo:</strong> ${safeEmail}</p>
            <p style="margin: 4px 0;"><strong>Celular:</strong> ${safePhone}</p>
            <p style="margin: 10px 0 4px 0;"><strong>Contraseña temporal:</strong></p>
            <div style="font-family: monospace; font-size: 20px; font-weight: bold; letter-spacing: 2px; color: #111827; background: #ffffff; border: 1px dashed #9ca3af; padding: 10px 14px; border-radius: 6px; display: inline-block;">
              ${safePassword}
            </div>
          </div>
          <p style="color: #4b5563; font-size: 14px;">
            Por seguridad, nadie más conoce esta contraseña. Al iniciar sesión por primera vez deberás cambiarla por una contraseña propia (mínimo 6 caracteres con letras y números).
          </p>
        </div>
      </div>
    `.trim();

    const textContent = [
      `Hola ${input.fullName},`,
      '',
      `Tu cuenta como ${input.roleLabel} en ${companyName} fue registrada correctamente.`,
      '',
      `Correo: ${input.toEmail}`,
      `Celular: ${input.phone}`,
      `Contraseña temporal: ${input.temporaryPassword}`,
      '',
      'Por seguridad, al iniciar sesión por primera vez deberás cambiar esta contraseña temporal por una propia (mínimo 6 caracteres con letras y números).',
    ].join('\n');

    await this.sendEmail({
      toEmail: input.toEmail,
      toName: input.fullName,
      subject,
      htmlContent,
      textContent,
    });
  }

  async sendPasswordResetCodeEmail(
    input: SendPasswordResetCodeEmailInput,
  ): Promise<void> {
    const { companyName } = await this.getConfig();
    const safeName = escapeHtml(input.fullName);
    const safeCode = escapeHtml(input.code);
    const safeCompany = escapeHtml(companyName);

    const subject = `${companyName} - Código de recuperación de contraseña`;
    const htmlContent = `
      <div style="font-family: Arial, Helvetica, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937; line-height: 1.5;">
        <div style="background: #111827; color: #ffffff; padding: 20px 24px; border-radius: 10px 10px 0 0;">
          <h2 style="margin: 0; font-size: 20px;">${safeCompany}</h2>
        </div>
        <div style="border: 1px solid #e5e7eb; border-top: 0; padding: 24px; border-radius: 0 0 10px 10px;">
          <p style="margin-top: 0;">Hola <strong>${safeName}</strong>,</p>
          <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta. Ingresa el siguiente código de verificación:</p>
          <div style="text-align: center; margin: 20px 0;">
            <div style="font-family: monospace; font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #111827; background: #f3f4f6; border: 1px solid #d1d5db; padding: 14px 24px; border-radius: 8px; display: inline-block;">
              ${safeCode}
            </div>
          </div>
          <p style="color: #b91c1c; font-size: 14px; font-weight: bold;">
            Este código vence en ${input.expiresInSeconds} segundos y solo puede usarse una vez.
          </p>
          <p style="color: #6b7280; font-size: 13px;">
            Si no solicitaste este cambio, puedes ignorar este correo de forma segura; tu contraseña actual no será modificada.
          </p>
        </div>
      </div>
    `.trim();

    const textContent = [
      `Hola ${input.fullName},`,
      '',
      `Tu código de verificación para restablecer la contraseña en ${companyName} es: ${input.code}`,
      '',
      `Este código vence en ${input.expiresInSeconds} segundos y solo puede usarse una vez.`,
      'Si no solicitaste este cambio, ignora este correo; tu contraseña actual no será modificada.',
    ].join('\n');

    await this.sendEmail({
      toEmail: input.toEmail,
      toName: input.fullName,
      subject,
      htmlContent,
      textContent,
    });
  }
}
