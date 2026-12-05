export interface SendTemporaryPasswordEmailInput {
  toEmail: string;
  fullName: string;
  roleLabel: string;
  phone: string;
  temporaryPassword: string;
}

export interface SendPasswordResetCodeEmailInput {
  toEmail: string;
  fullName: string;
  code: string;
  expiresInSeconds: number;
}

export abstract class EmailSenderPort {
  abstract sendTemporaryPasswordEmail(
    input: SendTemporaryPasswordEmailInput,
  ): Promise<void>;

  abstract sendPasswordResetCodeEmail(
    input: SendPasswordResetCodeEmailInput,
  ): Promise<void>;
}
