import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MinLength,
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

  @ApiProperty({ example: 'admin.lp@taxiapp.bo' })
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

  @ApiProperty({ minLength: 6, example: 'AdminSucursal2026*' })
  @IsString()
  @MinLength(6)
  password!: string;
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
