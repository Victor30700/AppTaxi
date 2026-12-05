import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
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
import { UserStatus } from '../../domain/enums/user-role.enum';

export class CreateBranchAdminDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiProperty({ example: 'Carlos' })
  @IsString()
  @IsNotEmpty()
  firstName!: string;

  @ApiProperty({ example: 'Quispe Flores' })
  @IsString()
  @IsNotEmpty()
  lastName!: string;

  @ApiProperty({
    description:
      'Correo electrónico obligatorio; allí se enviará la contraseña temporal autogenerada',
    example: 'admin.lp@taxiapp.bo',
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
    example: '71500001',
  })
  @IsString()
  @IsNotEmpty()
  phone!: string;
}

export class UpdateOwnProfileDto {
  @ApiPropertyOptional({ example: 'Carlos' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  firstName?: string;

  @ApiPropertyOptional({ example: 'Quispe' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  lastName?: string;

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
    description: 'Número celular nacional (en Bolivia +591: 8 dígitos iniciando en 5, 6 o 7)',
    example: '71500009',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  phone?: string;
}

export class ChangeUserStatusDto {
  @ApiProperty({ enum: UserStatus, example: UserStatus.SUSPENDED })
  @IsEnum(UserStatus)
  status!: UserStatus;
}

export class ListBranchAdminsQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Filtra administradores por sucursal específica',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({
    enum: UserStatus,
    description: 'Filtra por estado de la cuenta',
  })
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  @ApiPropertyOptional({
    description: 'Búsqueda por nombre, apellido, correo o celular',
    example: 'Carlos',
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
    description: 'Cantidad de registros por página (default 25, máx. 100)',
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
