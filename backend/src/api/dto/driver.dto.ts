import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';
import {
  AffiliateType,
  BoliviaDepartment,
  ExpedidoCode,
  VerificationStatus,
} from '../../domain/enums/user-role.enum';

export class RegisterDriverDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Obligatorio para ADMIN general; para BRANCH_ADMIN se toma automáticamente su sucursal.',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiProperty({ example: 'Juan Pablo' })
  @IsString()
  @IsNotEmpty()
  firstName!: string;

  @ApiProperty({ example: 'Mamani Condori' })
  @IsString()
  @IsNotEmpty()
  lastName!: string;

  @ApiProperty({
    description:
      'Correo electrónico obligatorio; allí se enviará la contraseña temporal autogenerada',
    example: 'juan.conductor@taxiapp.bo',
  })
  @IsEmail()
  email!: string;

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
    example: '72011223',
  })
  @IsString()
  @IsNotEmpty()
  phone!: string;

  @ApiProperty({ example: '1992-05-14' })
  @IsDateString()
  birthDate!: string;

  @ApiProperty({ example: '8345120' })
  @IsString()
  @IsNotEmpty()
  ciNumber!: string;

  @ApiPropertyOptional({ example: '1A' })
  @IsOptional()
  @IsString()
  ciComplement?: string;

  @ApiProperty({ enum: BoliviaDepartment, example: BoliviaDepartment.LP })
  @IsEnum(BoliviaDepartment)
  ciIssuedDept!: ExpedidoCode;

  @ApiProperty({ example: 'Av. 6 de Agosto #1420, Sopocachi' })
  @IsString()
  @IsNotEmpty()
  address!: string;

  @ApiPropertyOptional({
    enum: AffiliateType,
    default: AffiliateType.SOCIO_TITULAR,
  })
  @IsOptional()
  @IsEnum(AffiliateType)
  affiliateType?: AffiliateType;
}

export class UpdateDriverDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Solo ADMIN general: permite trasladar el conductor a otra sucursal.',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ example: 'Juan Pablo' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  firstName?: string;

  @ApiPropertyOptional({ example: 'Mamani Condori' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  lastName?: string;

  @ApiPropertyOptional({
    example: 'juan.conductor@taxiapp.bo',
    description: 'Se sincroniza automáticamente con Supabase Auth (auth.users).',
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({
    description: 'Código telefónico de país (enviar junto con phone; default "+591")',
    example: '+591',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\+?[1-9][0-9]{0,3}$/, {
    message: 'phoneCountryCode debe tener formato internacional válido (ej. +591).',
  })
  phoneCountryCode?: string;

  @ApiPropertyOptional({
    description: 'Número celular nacional (se sincroniza con Supabase Auth).',
    example: '72011224',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  phone?: string;

  @ApiPropertyOptional({ example: '1992-05-14' })
  @IsOptional()
  @IsDateString()
  birthDate?: string;

  @ApiPropertyOptional({ example: '8345120' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  ciNumber?: string;

  @ApiPropertyOptional({ example: '1A', nullable: true })
  @IsOptional()
  @IsString()
  ciComplement?: string | null;

  @ApiPropertyOptional({ enum: BoliviaDepartment })
  @IsOptional()
  @IsEnum(BoliviaDepartment)
  ciIssuedDept?: ExpedidoCode;

  @ApiPropertyOptional({ example: 'Zona Miraflores, Calle 3 #45' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  address?: string;

  @ApiPropertyOptional({ enum: AffiliateType })
  @IsOptional()
  @IsEnum(AffiliateType)
  affiliateType?: AffiliateType;

  @ApiPropertyOptional({
    example: 'Actualización de número celular a solicitud del conductor',
    description:
      'Motivo opcional para los registros automáticos en el kardex de conductores. Si se omite, se genera un motivo descriptivo por cada campo editado.',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class VerifyDriverDto {
  @ApiProperty({ enum: VerificationStatus, example: VerificationStatus.APPROVED })
  @IsEnum(VerificationStatus)
  status!: VerificationStatus;

  @ApiPropertyOptional({ example: 'CI anverso y reverso legibles y vigentes.' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class ListDriversQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: VerificationStatus })
  @IsOptional()
  @IsEnum(VerificationStatus)
  verificationStatus?: VerificationStatus;

  @ApiPropertyOptional({
    type: Boolean,
    description:
      'Si es true, devuelve solo conductores activos sin móvil activo asignado',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean()
  onlyAvailable?: boolean;

  @ApiPropertyOptional({
    description: 'Búsqueda por nombre, apellido, número de CI o celular',
    example: '8345120',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description:
      'Token cursor Base64URL devuelto en pagination.nextCursor para obtener la siguiente página',
  })
  @IsOptional()
  @IsString()
  cursor?: string;

  @ApiPropertyOptional({
    description: 'Cantidad de registros por página (recomendado: 25, 50 o 100; default 25)',
    example: 25,
    default: 25,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
