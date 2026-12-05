import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { PaymentMethod } from '../../domain/enums/user-role.enum';

export class LoginDto {
  @ApiProperty({
    description: 'Correo electrónico o número de celular (nacional o E.164)',
    example: 'admin@taxiapp.bo',
  })
  @IsString()
  @IsNotEmpty()
  identifier!: string;

  @ApiPropertyOptional({
    description:
      'Código telefónico de país cuando identifier es un celular nacional (default "+591")',
    example: '+591',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\+?[1-9][0-9]{0,3}$/, {
    message: 'phoneCountryCode debe tener formato internacional válido (ej. +591).',
  })
  phoneCountryCode?: string;

  @ApiProperty({ example: 'AdminTaxi2026*' })
  @IsString()
  @MinLength(6)
  password!: string;
}

export class RegisterPassengerDto {
  @ApiProperty({ example: 'Ana' })
  @IsString()
  @IsNotEmpty()
  firstName!: string;

  @ApiProperty({ example: 'Pérez Mamani' })
  @IsString()
  @IsNotEmpty()
  lastName!: string;

  @ApiPropertyOptional({
    description: 'Código telefónico de país (default "+591" para Bolivia)',
    example: '+591',
    default: '+591',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\+?[1-9][0-9]{0,3}$/, {
    message: 'phoneCountryCode debe tener formato internacional válido (ej. +591).',
  })
  phoneCountryCode?: string;

  @ApiProperty({
    description: 'Número celular nacional (en Bolivia +591: 8 dígitos iniciando en 5, 6 o 7)',
    example: '70012345',
  })
  @IsString()
  @IsNotEmpty()
  phone!: string;

  @ApiPropertyOptional({ example: 'ana.perez@correo.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({
    minLength: 6,
    description: 'Mínimo 6 caracteres, debe incluir al menos una letra y un número',
    example: 'MiPassword123',
  })
  @IsString()
  @MinLength(6)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).{6,}$/, {
    message: 'password debe tener al menos 6 caracteres e incluir letras y números.',
  })
  password!: string;

  @ApiPropertyOptional({ enum: PaymentMethod, default: PaymentMethod.CASH })
  @IsOptional()
  @IsEnum(PaymentMethod)
  defaultPaymentMethod?: PaymentMethod;

  @ApiPropertyOptional({ example: 'Luis Pérez' })
  @IsOptional()
  @IsString()
  emergencyContactName?: string;

  @ApiPropertyOptional({
    description: 'Código telefónico de país del contacto de emergencia (default "+591")',
    example: '+591',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\+?[1-9][0-9]{0,3}$/, {
    message:
      'emergencyContactPhoneCountryCode debe tener formato internacional válido (ej. +591).',
  })
  emergencyContactPhoneCountryCode?: string;

  @ApiPropertyOptional({ example: '71500002' })
  @IsOptional()
  @IsString()
  emergencyContactPhone?: string;
}

export class RefreshTokenDto {
  @ApiProperty({ description: 'Refresh token emitido por Supabase Auth' })
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}

export class ChangePasswordDto {
  @ApiProperty({
    description: 'Contraseña actual del usuario autenticado',
    example: 'TempPass123',
  })
  @IsString()
  @IsNotEmpty()
  currentPassword!: string;

  @ApiProperty({
    minLength: 6,
    description:
      'Nueva contraseña (mínimo 6 caracteres, debe incluir al menos una letra y un número)',
    example: 'MiClave2026',
  })
  @IsString()
  @MinLength(6)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).{6,}$/, {
    message:
      'newPassword debe tener al menos 6 caracteres e incluir letras y números.',
  })
  newPassword!: string;
}

export class ForgotPasswordDto {
  @ApiProperty({
    description: 'Correo electrónico registrado de la cuenta',
    example: 'conductor@taxiapp.bo',
  })
  @IsEmail()
  email!: string;
}

export class ResetPasswordDto {
  @ApiProperty({
    description: 'Correo electrónico registrado de la cuenta',
    example: 'conductor@taxiapp.bo',
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: 'Código OTP de 6 dígitos enviado al correo electrónico',
    example: '482910',
  })
  @IsString()
  @Matches(/^\d{6}$/, {
    message: 'code debe tener exactamente 6 dígitos numéricos.',
  })
  code!: string;

  @ApiProperty({
    minLength: 6,
    description:
      'Nueva contraseña (mínimo 6 caracteres, debe incluir al menos una letra y un número)',
    example: 'MiClave2026',
  })
  @IsString()
  @MinLength(6)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).{6,}$/, {
    message:
      'newPassword debe tener al menos 6 caracteres e incluir letras y números.',
  })
  newPassword!: string;
}
