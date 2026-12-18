import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class UpdateSystemBrandingDto {
  @ApiPropertyOptional({
    example: 'Radio Móvil 15 de Abril',
    description:
      'Nombre visible del sistema o sindicato (usado en Panel Admin, PDFs de Kardex y correos Brevo).',
    minLength: 2,
    maxLength: 120,
  })
  @IsOptional()
  @IsString({ message: 'El nombre del sistema debe ser una cadena de texto.' })
  @MinLength(2, {
    message: 'El nombre del sistema debe tener al menos 2 caracteres.',
  })
  @MaxLength(120, {
    message: 'El nombre del sistema no puede superar los 120 caracteres.',
  })
  appName?: string;

  @ApiPropertyOptional({
    example: '+591',
    default: '+591',
    description:
      'Código telefónico de país para supportPhone (default "+591" para Bolivia).',
  })
  @IsOptional()
  @IsString({
    message: 'El código de país del teléfono de soporte debe ser texto.',
  })
  @Matches(/^\+?[1-9][0-9]{0,3}$/, {
    message:
      'supportPhoneCountryCode debe tener formato internacional válido (ej. +591).',
  })
  supportPhoneCountryCode?: string;

  @ApiPropertyOptional({
    example: '70012345',
    nullable: true,
    description:
      'Número de teléfono o WhatsApp de soporte sin código de país (se valida y normaliza a E.164 junto con supportPhoneCountryCode). Enviar null o cadena vacía para limpiar.',
    maxLength: 40,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== '')
  @IsString({ message: 'El teléfono de soporte debe ser una cadena de texto.' })
  @MaxLength(40, {
    message: 'El teléfono de soporte no puede superar los 40 caracteres.',
  })
  supportPhone?: string | null;

  @ApiPropertyOptional({
    example: 'soporte@radiomovil.bo',
    nullable: true,
    description:
      'Correo electrónico de soporte del sindicato. Enviar null o cadena vacía para limpiar.',
    maxLength: 160,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== '')
  @IsEmail(
    {},
    { message: 'El correo electrónico de soporte no tiene un formato válido.' },
  )
  @MaxLength(160, {
    message:
      'El correo electrónico de soporte no puede superar los 160 caracteres.',
  })
  supportEmail?: string | null;
}
