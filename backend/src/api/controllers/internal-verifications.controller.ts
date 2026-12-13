import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  ListPendingDriverCiVerificationsUseCase,
  ListPendingPlateVerificationsUseCase,
  RecordDriverCiVerificationResultUseCase,
  RecordPlateVerificationResultUseCase,
} from '../../application/use-cases/verifications/internal-verification.use-cases';
import { Public } from '../decorators/auth.decorators';
import {
  PendingVerificationsQueryDto,
  RecordDriverCiVerificationResultDto,
  RecordPlateVerificationResultDto,
} from '../dto/internal-verification.dto';
import { WorkerApiKeyGuard } from '../guards/worker-api-key.guard';

@ApiTags('Internal OCR Worker')
@ApiHeader({
  name: 'X-Worker-Api-Key',
  description: 'Clave secreta compartida para autenticar el worker efímero OCR.',
  required: true,
})
@Public()
@UseGuards(WorkerApiKeyGuard)
@Controller('internal/verifications')
export class InternalVerificationsController {
  constructor(
    @Inject(ListPendingPlateVerificationsUseCase)
    private readonly listPendingPlatesUseCase: ListPendingPlateVerificationsUseCase,
    @Inject(ListPendingDriverCiVerificationsUseCase)
    private readonly listPendingDriversUseCase: ListPendingDriverCiVerificationsUseCase,
    @Inject(RecordPlateVerificationResultUseCase)
    private readonly recordPlateResultUseCase: RecordPlateVerificationResultUseCase,
    @Inject(RecordDriverCiVerificationResultUseCase)
    private readonly recordDriverResultUseCase: RecordDriverCiVerificationResultUseCase,
  ) {}

  @Get('plates/pending')
  @ApiOperation({
    summary:
      'Obtiene un lote de vehículos pendientes de verificación de placa con foto vigente',
  })
  @ApiOkResponse({ description: 'Lote de placas pendientes.' })
  @ApiUnauthorizedResponse({ description: 'API Key de worker inválida o faltante.' })
  listPendingPlates(@Query() query: PendingVerificationsQueryDto) {
    return this.listPendingPlatesUseCase.execute(query.limit ?? 15);
  }

  @Get('drivers/pending')
  @ApiOperation({
    summary:
      'Obtiene un lote de conductores pendientes de verificación de CI con anverso y reverso cargados',
  })
  @ApiOkResponse({
    description: 'Lote de conductores pendientes con URLs firmadas temporales.',
  })
  @ApiUnauthorizedResponse({ description: 'API Key de worker inválida o faltante.' })
  listPendingDrivers(@Query() query: PendingVerificationsQueryDto) {
    return this.listPendingDriversUseCase.execute(query.limit ?? 15);
  }

  @Post('plates/:vehicleId/result')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Registra el resultado de la verificación automática de placa (APPROVED/REJECTED) y audita en Kardex como Worker Automático',
  })
  @ApiOkResponse({ description: 'Estado de verificación de placa actualizado.' })
  @ApiBadRequestResponse({ description: 'UUID o cuerpo de solicitud inválido.' })
  @ApiUnauthorizedResponse({ description: 'API Key de worker inválida o faltante.' })
  @ApiNotFoundResponse({ description: 'Vehículo no encontrado.' })
  @ApiConflictResponse({
    description:
      'Los datos o la foto de placa cambiaron (o ya fue verificado) durante el procesamiento; resultado descartado.',
  })
  recordPlateResult(
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Body() dto: RecordPlateVerificationResultDto,
  ) {
    return this.recordPlateResultUseCase.execute(vehicleId, dto);
  }

  @Post('drivers/:driverId/result')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Registra el resultado de la verificación automática de CI (APPROVED/REJECTED), guarda ciExpiresAt y audita en Kardex como Worker Automático',
  })
  @ApiOkResponse({ description: 'Estado de verificación de CI actualizado.' })
  @ApiBadRequestResponse({ description: 'UUID o cuerpo de solicitud inválido.' })
  @ApiUnauthorizedResponse({ description: 'API Key de worker inválida o faltante.' })
  @ApiNotFoundResponse({ description: 'Conductor no encontrado.' })
  @ApiConflictResponse({
    description:
      'Los datos o fotos del CI cambiaron (o ya fue verificado) durante el procesamiento; resultado descartado.',
  })
  recordDriverResult(
    @Param('driverId', ParseUUIDPipe) driverId: string,
    @Body() dto: RecordDriverCiVerificationResultDto,
  ) {
    return this.recordDriverResultUseCase.execute(driverId, dto);
  }
}
