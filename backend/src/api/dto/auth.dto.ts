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

  @ApiProperty({ minLength: 6, example: 'MiPassword123*' })
  @IsString()
  @MinLength(6)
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
