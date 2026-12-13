import {
  Controller,
  Get,
  Inject,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import {
  GetDriverKardexByDriverUseCase,
  ListDriverKardexUseCase,
} from '../../application/use-cases/kardex/driver-kardex.use-case';
import {
  ExportDriverKardexPdfUseCase,
  ExportVehicleKardexPdfUseCase,
} from '../../application/use-cases/kardex/export-kardex-pdf.use-cases';
import {
  GetVehicleKardexByPlateUseCase,
  ListVehicleKardexUseCase,
} from '../../application/use-cases/kardex/vehicle-kardex.use-cases';
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Roles } from '../decorators/auth.decorators';
import {
  DriverKardexByDriverQueryDto,
  ExportDriverKardexPdfQueryDto,
  ExportVehicleKardexPdfQueryDto,
  ListDriverKardexQueryDto,
  ListVehicleKardexQueryDto,
  VehicleKardexByPlateQueryDto,
} from '../dto/kardex.dto';

@ApiTags('Kardex')
@ApiBearerAuth()
@Controller('kardex')
export class KardexController {
  constructor(
    @Inject(ListVehicleKardexUseCase)
    private readonly listVehicleKardexUseCase: ListVehicleKardexUseCase,
    @Inject(GetVehicleKardexByPlateUseCase)
    private readonly getVehicleKardexByPlateUseCase: GetVehicleKardexByPlateUseCase,
    @Inject(ListDriverKardexUseCase)
    private readonly listDriverKardexUseCase: ListDriverKardexUseCase,
    @Inject(GetDriverKardexByDriverUseCase)
    private readonly getDriverKardexByDriverUseCase: GetDriverKardexByDriverUseCase,
    @Inject(ExportVehicleKardexPdfUseCase)
    private readonly exportVehicleKardexPdfUseCase: ExportVehicleKardexPdfUseCase,
    @Inject(ExportDriverKardexPdfUseCase)
    private readonly exportDriverKardexPdfUseCase: ExportDriverKardexPdfUseCase,
  ) {}

  @Get('vehicles')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Lista el kardex global de vehículos con paginación por cursor y filtros por placa, marca/modelo, motivo y fechas',
  })
  @ApiOkResponse({
    description:
      'Listado paginado de movimientos de vehículos ({ data: VehicleKardexItemView[], pagination: { limit, nextCursor, hasMore } }).',
  })
  @ApiBadRequestResponse({
    description: 'Filtros, rango de fechas o cursor de paginación inválidos.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  listVehicleKardex(
    @CurrentUser() actor: User,
    @Query() query: ListVehicleKardexQueryDto,
  ) {
    return this.listVehicleKardexUseCase.execute(actor, query);
  }

  @Get('vehicles/by-plate')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Consulta el kardex completo de un vehículo por su placa, incluyendo ficha del vehículo y asignación actual (móvil y conductor)',
  })
  @ApiOkResponse({
    description:
      'Ficha del vehículo, asignación actual (si está activo en un móvil) y movimientos del kardex paginados por cursor.',
  })
  @ApiBadRequestResponse({
    description: 'Placa faltante, rango de fechas o cursor de paginación inválidos.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({
    description: 'Sin permisos sobre la sucursal del vehículo.',
  })
  @ApiNotFoundResponse({
    description: 'No existe un vehículo registrado con la placa indicada.',
  })
  getVehicleKardexByPlate(
    @CurrentUser() actor: User,
    @Query() query: VehicleKardexByPlateQueryDto,
  ) {
    return this.getVehicleKardexByPlateUseCase.execute(actor, query);
  }

  @Get('drivers')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Lista el kardex de conductores en móviles con paginación por cursor y filtros por nombre/CI/móvil, tipo y fechas',
  })
  @ApiOkResponse({
    description:
      'Listado paginado de movimientos de conductores ({ data: DriverKardexItemView[], pagination: { limit, nextCursor, hasMore } }).',
  })
  @ApiBadRequestResponse({
    description: 'Filtros, rango de fechas o cursor de paginación inválidos.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  listDriverKardex(
    @CurrentUser() actor: User,
    @Query() query: ListDriverKardexQueryDto,
  ) {
    return this.listDriverKardexUseCase.execute(actor, query);
  }

  @Get('drivers/by-driver')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Consulta el kardex completo de un conductor específico (por driverId o ciNumber) con rango de fechas opcional, ficha del conductor y asignación actual',
  })
  @ApiOkResponse({
    description:
      'Ficha del conductor, asignación actual (móvil y vehículo si está activo) e historial de kardex paginado por cursor.',
  })
  @ApiBadRequestResponse({
    description: 'Falta driverId/ciNumber, rango de fechas o cursor inválido.',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({
    description: 'Sin permisos sobre la sucursal del conductor.',
  })
  @ApiNotFoundResponse({
    description: 'No existe un conductor con el driverId o CI indicado.',
  })
  getDriverKardexByDriver(
    @CurrentUser() actor: User,
    @Query() query: DriverKardexByDriverQueryDto,
  ) {
    return this.getDriverKardexByDriverUseCase.execute(actor, query);
  }

  @Get('vehicles/export/pdf')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiProduces('application/pdf')
  @ApiOperation({
    summary:
      'Exporta a PDF binario (A4 horizontal) el kardex de vehículos: reporte global (por defecto últimos 3 meses) o ficha individual completa si se envía plate',
  })
  @ApiOkResponse({
    description:
      'Archivo PDF binario (Content-Type: application/pdf, Content-Disposition: attachment). Incluye cabecera X-Export-Row-Count con la cantidad exacta de filas exportadas.',
  })
  @ApiBadRequestResponse({
    description:
      'Rango de fechas inválido o superior a 3 meses (modo global), o la consulta supera el máximo de registros permitidos (KARDEX_PDF_MAX_ROWS).',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({
    description: 'Sin permisos o sucursal no autorizada.',
  })
  @ApiNotFoundResponse({
    description: 'No existe un vehículo registrado con la placa indicada.',
  })
  async exportVehicleKardexPdf(
    @CurrentUser() actor: User,
    @Query() query: ExportVehicleKardexPdfQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const result = await this.exportVehicleKardexPdfUseCase.execute(
      actor,
      query,
    );
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${result.filename}"`,
      'X-Export-Row-Count': String(result.rowCount),
    });
    return new StreamableFile(result.buffer);
  }

  @Get('drivers/export/pdf')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiProduces('application/pdf')
  @ApiOperation({
    summary:
      'Exporta a PDF binario (A4 horizontal) el kardex de conductores: reporte global/por móvil (por defecto últimos 3 meses) o ficha individual si se envía driverId o ciNumber',
  })
  @ApiOkResponse({
    description:
      'Archivo PDF binario (Content-Type: application/pdf, Content-Disposition: attachment). Incluye cabecera X-Export-Row-Count con la cantidad exacta de filas exportadas.',
  })
  @ApiBadRequestResponse({
    description:
      'Rango de fechas inválido o superior a 3 meses (modo global), o la consulta supera el máximo de registros permitidos (KARDEX_PDF_MAX_ROWS).',
  })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({
    description: 'Sin permisos o sucursal no autorizada.',
  })
  @ApiNotFoundResponse({
    description: 'No existe un conductor con el driverId o CI indicado.',
  })
  async exportDriverKardexPdf(
    @CurrentUser() actor: User,
    @Query() query: ExportDriverKardexPdfQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const result = await this.exportDriverKardexPdfUseCase.execute(
      actor,
      query,
    );
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${result.filename}"`,
      'X-Export-Row-Count': String(result.rowCount),
    });
    return new StreamableFile(result.buffer);
  }
}
