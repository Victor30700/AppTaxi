import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import {
  BoliviaDepartment,
  ExpedidoCode,
  TariffStrategy,
} from '../../domain/enums/user-role.enum';

export class CreateBranchDto {
  @ApiProperty({
    enum: BoliviaDepartment,
    example: BoliviaDepartment.SC,
  })
  @IsEnum(BoliviaDepartment)
  departmentCode!: ExpedidoCode;

  @ApiProperty({ example: 'Sucursal Santa Cruz' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({
    enum: TariffStrategy,
    default: TariffStrategy.TAXIMETER,
  })
  @IsOptional()
  @IsEnum(TariffStrategy)
  tariffStrategy?: TariffStrategy;
}
