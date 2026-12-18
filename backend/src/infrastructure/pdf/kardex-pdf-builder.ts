import {
  DriverKardexPdfPayload,
  KardexPdfFilterTag,
  VehicleKardexPdfPayload,
} from '../../domain/ports/kardex-pdf-generator.port';

interface PdfMakeModule {
  addFonts(fonts: Record<string, Record<string, string>>): void;
  setUrlAccessPolicy?: (policy: (url: string) => boolean) => void;
  setLocalAccessPolicy?: (policy: (path: string) => boolean) => void;
  createPdf(docDefinition: Record<string, unknown>): {
    getBuffer(): Promise<Buffer>;
  };
}

let initialized = false;
let pdfmakeInstance: PdfMakeModule | null = null;

const ALLOWED_STD_FONTS = new Set([
  'Helvetica',
  'Helvetica-Bold',
  'Helvetica-Oblique',
  'Helvetica-BoldOblique',
]);

/**
 * Paleta oficial del sistema de diseño AppTaxi (tokens.css):
 * Obsidiana (#0B0B0D) + Lima Eléctrico (#D4F066) + Alabastro cálido (#FBF9F4 / #F6F1E7)
 */
const BRAND = {
  obsidian: '#0B0B0D',
  obsidianSoft: '#1B1B21',
  lime: '#D4F066',
  limeDarkInk: '#2F3A05',
  alabasterWhite: '#FFFFFF',
  alabaster100: '#FBF9F4',
  alabaster200: '#F6F1E7',
  alabaster300: '#ECEAE4',
  borderSubtle: '#E2DFD7',
  zinc700: '#3F3F46',
  zinc600: '#52525B',
  zinc500: '#71717A',
  greenBg: '#E7F6EE',
  greenInk: '#0F5132',
  redBg: '#FEF2F2',
  redInk: '#B91C1C',
  blueBg: '#EEF2FF',
  blueInk: '#2D4EC2',
  amberBg: '#FEF9C3',
  amberInk: '#92400E',
  lavenderBg: '#F3F0FA',
  lavenderInk: '#5B4B9A',
  neutralBg: '#F3F1EC',
  neutralInk: '#3F3F46',
};

/**
 * Monograma vectorial oficial de AppTaxi (sin texto para nitidez absoluta en PDF).
 */
const APPTAXI_LOGO_MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48">
  <rect x="0" y="0" width="48" height="48" rx="13" fill="#0B0B0D" />
  <path d="M14.5 34.5L22.1 16.2C22.9 14.2 25.1 14.2 25.9 16.2L33.5 34.5" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M19.2 27.4H28.8" fill="none" stroke="#FFFFFF" stroke-width="3.4" stroke-linecap="round" />
  <circle cx="24" cy="10.5" r="3.4" fill="#D4F066" />
</svg>`;

function getPdfMake(): PdfMakeModule {
  if (!initialized || !pdfmakeInstance) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfmake = require('pdfmake') as PdfMakeModule;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const helvetica = require('pdfmake/standard-fonts/Helvetica') as Record<
      string,
      Record<string, string>
    >;
    if (typeof pdfmake.setUrlAccessPolicy === 'function') {
      pdfmake.setUrlAccessPolicy(() => false);
    }
    if (typeof pdfmake.setLocalAccessPolicy === 'function') {
      pdfmake.setLocalAccessPolicy((resource: string) =>
        ALLOWED_STD_FONTS.has(resource),
      );
    }
    pdfmake.addFonts(helvetica);
    pdfmakeInstance = pdfmake;
    initialized = true;
  }
  return pdfmakeInstance;
}

/**
 * Normaliza caracteres Unicode fuera de WinAnsi (CP1252) manteniendo intactos
 * todos los acentos y signos del español (áéíóúñÑüÜ¿¡°).
 */
function safeText(value: string | null | undefined): string {
  if (!value) {
    return '-';
  }
  return value
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2014/g, '-')
    .replace(/\u2013/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/\u00B7/g, '|')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"');
}

function getMovementBadgeTheme(code: string): { bg: string; color: string } {
  switch (code) {
    case 'ENTRY':
    case 'RETURN_TO_PRIMARY':
      return { bg: BRAND.greenBg, color: BRAND.greenInk };
    case 'EXIT':
      return { bg: BRAND.redBg, color: BRAND.redInk };
    case 'SWAP':
      return { bg: BRAND.blueBg, color: BRAND.blueInk };
    case 'TEMP_REPLACEMENT':
    case 'MOBILE_NUMBER_CHANGE':
      return { bg: BRAND.amberBg, color: BRAND.amberInk };
    case 'PHOTO_UPDATE':
    case 'DOCUMENT_UPDATE':
    case 'PLATE_VERIFICATION_CHANGE':
    case 'VERIFICATION_CHANGE':
      return { bg: BRAND.lavenderBg, color: BRAND.lavenderInk };
    default:
      return { bg: BRAND.neutralBg, color: BRAND.neutralInk };
  }
}

function buildBrandHeader(params: {
  companyName: string;
  logoDataUrl?: string | null;
  title: string;
  subtitle: string;
  branchLabel: string;
  generatedBy: string;
  generatedAtFormatted: string;
  totalRows: number;
  appliedFilters: KardexPdfFilterTag[];
}): unknown[] {
  const filterSpans: unknown[] = [];
  params.appliedFilters.forEach((f, idx) => {
    if (idx > 0) {
      filterSpans.push({ text: '   |   ', color: BRAND.zinc500 });
    }
    filterSpans.push({ text: `${safeText(f.label)}: `, bold: true, color: BRAND.obsidian });
    filterSpans.push({ text: safeText(f.value), color: BRAND.zinc700 });
  });

  const logoColumn = params.logoDataUrl
    ? {
        width: 38,
        image: params.logoDataUrl,
        fit: [34, 34],
        margin: [0, 1, 0, 0],
      }
    : {
        width: 38,
        svg: APPTAXI_LOGO_MARK_SVG,
        fit: [34, 34],
        margin: [0, 1, 0, 0],
      };

  const brandName = safeText(params.companyName || 'AppTaxi');

  return [
    {
      columns: [
        logoColumn,
        {
          width: '*',
          stack: [
            {
              text: [
                { text: brandName, bold: true, color: BRAND.obsidian, fontSize: 9.5 },
                {
                  text: '  |  Panel Administrativo',
                  color: BRAND.zinc500,
                  fontSize: 8.5,
                },
              ],
              margin: [0, 0, 0, 2],
            },
            { text: safeText(params.title), style: 'reportTitle' },
            { text: safeText(params.subtitle), style: 'reportSubtitle' },
          ],
          margin: [4, 0, 0, 0],
        },
        {
          width: 'auto',
          alignment: 'right',
          stack: [
            {
              table: {
                widths: ['auto'],
                body: [
                  [
                    {
                      text: `${params.totalRows} ${params.totalRows === 1 ? 'REGISTRO' : 'REGISTROS'}`,
                      fontSize: 7.5,
                      bold: true,
                      color: BRAND.lime,
                      alignment: 'center',
                      margin: [8, 2.5, 8, 2.5],
                    },
                  ],
                ],
              },
              layout: {
                fillColor: () => BRAND.obsidian,
                hLineWidth: () => 0,
                vLineWidth: () => 0,
                paddingLeft: () => 0,
                paddingRight: () => 0,
                paddingTop: () => 0,
                paddingBottom: () => 0,
              },
              alignment: 'right',
              margin: [0, 0, 0, 4],
            },
            {
              text: [
                { text: 'Sucursal: ', bold: true, color: BRAND.obsidian },
                { text: safeText(params.branchLabel), color: BRAND.zinc700 },
              ],
              style: 'metaRight',
            },
            {
              text: [
                { text: 'Generado: ', bold: true, color: BRAND.obsidian },
                { text: `${safeText(params.generatedAtFormatted)} (Bolivia)`, color: BRAND.zinc700 },
              ],
              style: 'metaRight',
            },
            {
              text: [
                { text: 'Emitido por: ', bold: true, color: BRAND.obsidian },
                { text: safeText(params.generatedBy), color: BRAND.zinc700 },
              ],
              style: 'metaRight',
            },
          ],
        },
      ],
      margin: [0, 0, 0, 6],
    },
    // Barra de identidad: Obsidiana + acento Lima Eléctrico
    {
      canvas: [
        { type: 'rect', x: 0, y: 0, w: 120, h: 2.5, color: BRAND.lime },
        { type: 'rect', x: 120, y: 0, w: 665, h: 2.5, color: BRAND.obsidian },
      ],
      margin: [0, 0, 0, 7],
    },
    // Franja cálida de filtros aplicados
    {
      table: {
        widths: ['*'],
        body: [
          [
            {
              text:
                filterSpans.length > 0
                  ? [
                      { text: 'CRITERIOS:  ', bold: true, fontSize: 7.2, color: BRAND.zinc500 },
                      ...filterSpans,
                    ]
                  : { text: 'CRITERIOS:  Sin filtros adicionales', fontSize: 7.5, color: BRAND.zinc500 },
              fontSize: 7.6,
              margin: [6, 4, 6, 4],
            },
          ],
        ],
      },
      layout: {
        fillColor: () => BRAND.alabaster200,
        hLineWidth: () => 0.4,
        vLineWidth: (i: number) => (i === 0 ? 2.5 : 0.4),
        hLineColor: () => BRAND.borderSubtle,
        vLineColor: (i: number) => (i === 0 ? BRAND.obsidian : BRAND.borderSubtle),
        paddingLeft: () => 0,
        paddingRight: () => 0,
        paddingTop: () => 0,
        paddingBottom: () => 0,
      },
      margin: [0, 0, 0, 9],
    },
  ];
}

function baseDocStyles(): Record<string, unknown> {
  return {
    reportTitle: {
      fontSize: 15,
      bold: true,
      color: BRAND.obsidian,
      margin: [0, 0, 0, 1],
    },
    reportSubtitle: {
      fontSize: 8,
      color: BRAND.zinc500,
    },
    metaRight: {
      fontSize: 7.6,
      margin: [0, 0, 0, 1.5],
    },
    cardLabel: {
      fontSize: 6.8,
      bold: true,
      color: BRAND.zinc500,
      margin: [0, 0, 0, 2],
    },
    cardValue: {
      fontSize: 8.8,
      color: BRAND.obsidian,
    },
    tableHeader: {
      fontSize: 7.3,
      bold: true,
      color: BRAND.alabasterWhite,
      margin: [0, 2, 0, 2],
    },
    cellPrimary: {
      fontSize: 7.5,
      bold: true,
      color: BRAND.obsidian,
    },
    cellSecondary: {
      fontSize: 6.8,
      color: BRAND.zinc600,
    },
    cellBody: {
      fontSize: 7.4,
      color: BRAND.obsidian,
      lineHeight: 1.2,
    },
    cellMuted: {
      fontSize: 7,
      italics: true,
      color: BRAND.zinc500,
    },
    emptyState: {
      fontSize: 9.5,
      italics: true,
      color: BRAND.zinc500,
      alignment: 'center',
      margin: [0, 28, 0, 28],
    },
    footerText: {
      fontSize: 7.2,
      color: BRAND.zinc500,
    },
  };
}

const DATA_TABLE_LAYOUT = {
  fillColor: (rowIndex: number) =>
    rowIndex === 0
      ? BRAND.obsidian
      : rowIndex % 2 === 0
        ? BRAND.alabaster100
        : BRAND.alabasterWhite,
  hLineWidth: (i: number, node: { table: { body: unknown[] } }) => {
    if (i === 1) return 1.8; // Línea lima debajo de la cabecera
    if (i === 0 || i === node.table.body.length) return 0.7;
    return 0.4;
  },
  vLineWidth: () => 0.3,
  hLineColor: (i: number) => (i === 1 ? BRAND.lime : BRAND.alabaster300),
  vLineColor: () => BRAND.alabaster300,
  paddingLeft: () => 5,
  paddingRight: () => 5,
  paddingTop: () => 4.5,
  paddingBottom: () => 4.5,
};

function buildFooter(companyName: string, branchLabel: string) {
  return (currentPage: number, pageCount: number) => ({
    stack: [
      {
        canvas: [
          {
            type: 'line',
            x1: 28,
            y1: 0,
            x2: 813,
            y2: 0,
            lineWidth: 0.5,
            lineColor: BRAND.borderSubtle,
          },
        ],
        margin: [0, 0, 0, 5],
      },
      {
        columns: [
          {
            text: `${safeText(companyName || 'AppTaxi')}  |  ${safeText(branchLabel)}  -  Documento de auditoría interna`,
            style: 'footerText',
            margin: [28, 0, 0, 0],
          },
          {
            text: `Página ${currentPage} de ${pageCount}`,
            style: 'footerText',
            bold: true,
            color: BRAND.obsidian,
            alignment: 'right',
            margin: [0, 0, 28, 0],
          },
        ],
      },
    ],
  });
}

function buildMovementCell(code: string, label: string): unknown {
  const theme = getMovementBadgeTheme(code);
  return {
    table: {
      widths: ['*'],
      body: [
        [
          {
            text: safeText(label),
            fontSize: 7,
            bold: true,
            color: theme.color,
            alignment: 'center',
            margin: [3, 2, 3, 2],
          },
        ],
      ],
    },
    layout: {
      fillColor: () => theme.bg,
      hLineWidth: () => 0,
      vLineWidth: () => 0,
      paddingLeft: () => 0,
      paddingRight: () => 0,
      paddingTop: () => 0,
      paddingBottom: () => 0,
    },
  };
}

function buildMobileCell(mobileLabel: string): unknown {
  if (mobileLabel === 'Sin asignar') {
    return { text: 'Sin asignar', style: 'cellMuted', alignment: 'center' };
  }
  return {
    text: safeText(mobileLabel),
    fontSize: 7.6,
    bold: true,
    color: BRAND.obsidian,
    alignment: 'center',
  };
}

export async function buildVehicleKardexPdfBuffer(
  payload: VehicleKardexPdfPayload,
): Promise<Buffer> {
  const isIndividual = payload.mode === 'VEHICLE' && Boolean(payload.vehicleHeader);
  const title = isIndividual
    ? `Kardex de Vehículo - Placa ${payload.vehicleHeader!.plate}`
    : 'Kardex Global de Vehículos';
  const subtitle = isIndividual
    ? 'Ficha técnica individual e historial cronológico de movimientos y auditoría'
    : 'Registro consolidado de asignaciones, reemplazos, ediciones y verificación de placa';

  const content: unknown[] = [
    ...buildBrandHeader({
      companyName: payload.companyName,
      logoDataUrl: payload.logoDataUrl ?? null,
      title,
      subtitle,
      branchLabel: payload.branchLabel,
      generatedBy: payload.generatedBy,
      generatedAtFormatted: payload.generatedAtFormatted,
      totalRows: payload.rows.length,
      appliedFilters: payload.appliedFilters,
    }),
  ];

  if (isIndividual && payload.vehicleHeader) {
    const vh = payload.vehicleHeader;
    const assignmentContent = vh.currentMobileNumber
      ? [
          {
            text: `Móvil #${vh.currentMobileNumber}`,
            bold: true,
            color: BRAND.obsidian,
            fontSize: 8.8,
          },
          {
            text: vh.currentDriverName
              ? `  -  Conductor: ${safeText(vh.currentDriverName)}`
              : '',
            color: BRAND.zinc700,
            fontSize: 8.5,
          },
        ]
      : { text: 'Sin móvil activo asignado', style: 'cellMuted', fontSize: 8.5 };

    content.push({
      table: {
        widths: ['*', '*', '*', '*'],
        body: [
          [
            {
              stack: [
                { text: 'PLACA DEL VEHÍCULO', style: 'cardLabel' },
                { text: safeText(vh.plate), style: 'cardValue', bold: true, fontSize: 10 },
              ],
            },
            {
              stack: [
                { text: 'MARCA Y MODELO', style: 'cardLabel' },
                { text: safeText(vh.brandModel), style: 'cardValue', bold: true },
              ],
            },
            {
              stack: [
                { text: 'AÑO / COLOR', style: 'cardLabel' },
                { text: `${vh.year}  |  ${safeText(vh.color)}`, style: 'cardValue' },
              ],
            },
            {
              stack: [
                { text: 'ESTADO / VERIFICACIÓN PLACA', style: 'cardLabel' },
                {
                  text: `${safeText(vh.statusLabel)}  |  ${safeText(vh.plateVerificationLabel)}`,
                  style: 'cardValue',
                },
              ],
            },
          ],
          [
            {
              colSpan: 4,
              stack: [
                { text: 'ASIGNACIÓN ACTUAL EN FLOTA', style: 'cardLabel' },
                { text: assignmentContent },
              ],
            },
            {},
            {},
            {},
          ],
        ],
      },
      layout: {
        fillColor: () => BRAND.alabaster100,
        hLineWidth: () => 0.5,
        vLineWidth: (i: number) => (i === 0 ? 3 : 0.4),
        hLineColor: () => BRAND.borderSubtle,
        vLineColor: (i: number) => (i === 0 ? BRAND.lime : BRAND.borderSubtle),
        paddingLeft: () => 8,
        paddingRight: () => 8,
        paddingTop: () => 5,
        paddingBottom: () => 5,
      },
      margin: [0, 0, 0, 10],
    });
  }

  if (payload.rows.length === 0) {
    content.push({
      text: 'No se encontraron movimientos en el kardex de vehículos para los criterios seleccionados.',
      style: 'emptyState',
    });
  } else {
    const headerRow = [
      { text: 'FECHA / HORA', style: 'tableHeader' },
      { text: 'TIPO DE EVENTO', style: 'tableHeader', alignment: 'center' },
      { text: 'MÓVIL', style: 'tableHeader', alignment: 'center' },
      { text: 'VEHÍCULO PRINCIPAL', style: 'tableHeader' },
      { text: 'MOVIMIENTO ENTRANTE / SALIENTE', style: 'tableHeader' },
      { text: 'CAMBIO / AUDITORÍA', style: 'tableHeader' },
      { text: 'MOTIVO', style: 'tableHeader' },
      { text: 'REGISTRADO POR', style: 'tableHeader' },
    ];

    const bodyRows = payload.rows.map((r) => {
      const inOutStack: unknown[] = [];
      if (r.incomingPlate) {
        inOutStack.push({
          text: [
            { text: 'Entra: ', bold: true, color: BRAND.greenInk, fontSize: 6.9 },
            { text: safeText(r.incomingPlate), bold: true, color: BRAND.obsidian, fontSize: 7.2 },
            r.incomingBrandModel
              ? { text: ` (${safeText(r.incomingBrandModel)})`, color: BRAND.zinc600, fontSize: 6.7 }
              : '',
          ],
          margin: [0, 0, 0, r.outgoingPlate ? 2 : 0],
        });
      }
      if (r.outgoingPlate) {
        inOutStack.push({
          text: [
            { text: 'Sale: ', bold: true, color: BRAND.redInk, fontSize: 6.9 },
            { text: safeText(r.outgoingPlate), bold: true, color: BRAND.obsidian, fontSize: 7.2 },
            r.outgoingBrandModel
              ? { text: ` (${safeText(r.outgoingBrandModel)})`, color: BRAND.zinc600, fontSize: 6.7 }
              : '',
          ],
        });
      }

      const detailCell = r.detailTitle
        ? {
            stack: [
              { text: safeText(r.detailTitle), style: 'cellPrimary' },
              ...(r.detailBody
                ? [{ text: safeText(r.detailBody), style: 'cellSecondary', margin: [0, 1, 0, 0] }]
                : []),
            ],
          }
        : { text: 'Movimiento de flota', style: 'cellMuted' };

      return [
        {
          stack: [
            { text: safeText(r.eventDateOnly), style: 'cellPrimary' },
            { text: safeText(r.eventTimeOnly), style: 'cellSecondary' },
          ],
        },
        buildMovementCell(r.movementTypeCode, r.movementTypeLabel),
        buildMobileCell(r.mobileLabel),
        {
          stack: [
            { text: safeText(r.primaryPlate), style: 'cellPrimary' },
            { text: safeText(r.primaryBrandModel), style: 'cellSecondary' },
          ],
        },
        inOutStack.length > 0
          ? { stack: inOutStack }
          : { text: 'Sin cambio de unidad', style: 'cellMuted' },
        detailCell,
        { text: safeText(r.reason), style: 'cellBody' },
        { text: safeText(r.recordedBy), style: 'cellSecondary' },
      ];
    });

    content.push({
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: [56, 82, 48, 92, 126, 118, '*', 74],
        body: [headerRow, ...bodyRows],
      },
      layout: DATA_TABLE_LAYOUT,
    });
  }

  const docDefinition: Record<string, unknown> = {
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: [28, 24, 28, 36],
    defaultStyle: {
      font: 'Helvetica',
      fontSize: 8,
    },
    info: {
      title: safeText(title),
      author: safeText(payload.companyName),
      subject: 'Reporte Kardex de Vehículos - AppTaxi',
    },
    footer: buildFooter(payload.companyName, payload.branchLabel),
    styles: baseDocStyles(),
    content,
  };

  return getPdfMake().createPdf(docDefinition).getBuffer();
}

export async function buildDriverKardexPdfBuffer(
  payload: DriverKardexPdfPayload,
): Promise<Buffer> {
  const isIndividual = payload.mode === 'DRIVER' && Boolean(payload.driverHeader);
  const title = isIndividual
    ? `Kardex de Conductor - ${payload.driverHeader!.fullName}`
    : 'Kardex Global de Conductores';
  const subtitle = isIndividual
    ? 'Ficha individual del conductor e historial cronológico de asignaciones y auditoría'
    : 'Registro consolidado de entradas, salidas, intercambios y verificación documental';

  const content: unknown[] = [
    ...buildBrandHeader({
      companyName: payload.companyName,
      logoDataUrl: payload.logoDataUrl ?? null,
      title,
      subtitle,
      branchLabel: payload.branchLabel,
      generatedBy: payload.generatedBy,
      generatedAtFormatted: payload.generatedAtFormatted,
      totalRows: payload.rows.length,
      appliedFilters: payload.appliedFilters,
    }),
  ];

  if (isIndividual && payload.driverHeader) {
    const dh = payload.driverHeader;
    const assignmentContent = dh.currentMobileNumber
      ? [
          {
            text: `Móvil #${dh.currentMobileNumber}`,
            bold: true,
            color: BRAND.obsidian,
            fontSize: 8.8,
          },
          {
            text: dh.currentVehicleLabel
              ? `  -  Vehículo: ${safeText(dh.currentVehicleLabel)}`
              : '',
            color: BRAND.zinc700,
            fontSize: 8.5,
          },
        ]
      : { text: 'Sin móvil activo asignado', style: 'cellMuted', fontSize: 8.5 };

    content.push({
      table: {
        widths: ['*', '*', '*', '*'],
        body: [
          [
            {
              stack: [
                { text: 'CONDUCTOR', style: 'cardLabel' },
                { text: safeText(dh.fullName), style: 'cardValue', bold: true, fontSize: 9.5 },
              ],
            },
            {
              stack: [
                { text: 'CÉDULA DE IDENTIDAD', style: 'cardLabel' },
                { text: safeText(dh.ciFormatted), style: 'cardValue', bold: true },
              ],
            },
            {
              stack: [
                { text: 'TELÉFONO / CORREO', style: 'cardLabel' },
                {
                  text: `${safeText(dh.phone)}  |  ${safeText(dh.email)}`,
                  style: 'cardValue',
                },
              ],
            },
            {
              stack: [
                { text: 'ESTADO / VERIFICACIÓN CI', style: 'cardLabel' },
                {
                  text: `${safeText(dh.statusLabel)}  |  ${safeText(dh.verificationStatusLabel)}`,
                  style: 'cardValue',
                },
              ],
            },
          ],
          [
            {
              stack: [
                { text: 'TIPO DE AFILIADO', style: 'cardLabel' },
                { text: safeText(dh.affiliateTypeLabel), style: 'cardValue' },
              ],
            },
            {
              stack: [
                { text: 'FECHA DE NACIMIENTO', style: 'cardLabel' },
                { text: safeText(dh.birthDate), style: 'cardValue' },
              ],
            },
            {
              colSpan: 2,
              stack: [
                { text: 'ASIGNACIÓN ACTUAL EN FLOTA', style: 'cardLabel' },
                { text: assignmentContent },
              ],
            },
            {},
          ],
        ],
      },
      layout: {
        fillColor: () => BRAND.alabaster100,
        hLineWidth: () => 0.5,
        vLineWidth: (i: number) => (i === 0 ? 3 : 0.4),
        hLineColor: () => BRAND.borderSubtle,
        vLineColor: (i: number) => (i === 0 ? BRAND.lime : BRAND.borderSubtle),
        paddingLeft: () => 8,
        paddingRight: () => 8,
        paddingTop: () => 5,
        paddingBottom: () => 5,
      },
      margin: [0, 0, 0, 10],
    });
  }

  if (payload.rows.length === 0) {
    content.push({
      text: 'No se encontraron movimientos en el kardex de conductores para los criterios seleccionados.',
      style: 'emptyState',
    });
  } else {
    const headerRow = [
      { text: 'FECHA / HORA', style: 'tableHeader' },
      { text: 'TIPO DE EVENTO', style: 'tableHeader', alignment: 'center' },
      { text: 'MÓVIL', style: 'tableHeader', alignment: 'center' },
      { text: 'CONDUCTOR ENTRANTE', style: 'tableHeader' },
      { text: 'CONDUCTOR SALIENTE', style: 'tableHeader' },
      { text: 'CAMBIO / AUDITORÍA', style: 'tableHeader' },
      { text: 'MOTIVO', style: 'tableHeader' },
      { text: 'REGISTRADO POR', style: 'tableHeader' },
    ];

    const bodyRows = payload.rows.map((r) => {
      const incomingCell = r.incomingName
        ? {
            stack: [
              { text: safeText(r.incomingName), style: 'cellPrimary' },
              ...(r.incomingCi
                ? [{ text: `CI ${safeText(r.incomingCi)}`, style: 'cellSecondary' }]
                : []),
            ],
          }
        : { text: 'No aplica', style: 'cellMuted' };

      const outgoingCell = r.outgoingName
        ? {
            stack: [
              { text: safeText(r.outgoingName), style: 'cellPrimary' },
              ...(r.outgoingCi
                ? [{ text: `CI ${safeText(r.outgoingCi)}`, style: 'cellSecondary' }]
                : []),
            ],
          }
        : { text: 'No aplica', style: 'cellMuted' };

      const detailCell = r.detailTitle
        ? {
            stack: [
              { text: safeText(r.detailTitle), style: 'cellPrimary' },
              ...(r.detailBody
                ? [{ text: safeText(r.detailBody), style: 'cellSecondary', margin: [0, 1, 0, 0] }]
                : []),
            ],
          }
        : { text: 'Movimiento en móvil', style: 'cellMuted' };

      return [
        {
          stack: [
            { text: safeText(r.eventDateOnly), style: 'cellPrimary' },
            { text: safeText(r.eventTimeOnly), style: 'cellSecondary' },
          ],
        },
        buildMovementCell(r.movementTypeCode, r.movementTypeLabel),
        buildMobileCell(r.mobileLabel),
        incomingCell,
        outgoingCell,
        detailCell,
        { text: safeText(r.reason), style: 'cellBody' },
        { text: safeText(r.recordedBy), style: 'cellSecondary' },
      ];
    });

    content.push({
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: [56, 82, 48, 108, 108, 118, '*', 74],
        body: [headerRow, ...bodyRows],
      },
      layout: DATA_TABLE_LAYOUT,
    });
  }

  const docDefinition: Record<string, unknown> = {
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: [28, 24, 28, 36],
    defaultStyle: {
      font: 'Helvetica',
      fontSize: 8,
    },
    info: {
      title: safeText(title),
      author: safeText(payload.companyName),
      subject: 'Reporte Kardex de Conductores - AppTaxi',
    },
    footer: buildFooter(payload.companyName, payload.branchLabel),
    styles: baseDocStyles(),
    content,
  };

  return getPdfMake().createPdf(docDefinition).getBuffer();
}
