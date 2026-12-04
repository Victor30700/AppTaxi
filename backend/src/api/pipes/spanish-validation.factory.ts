import { BadRequestException, ValidationError } from '@nestjs/common';

function translateConstraint(
  property: string,
  constraintKey: string,
  rawMessage: string,
): string {
  // Si el DTO ya definió un mensaje personalizado en español, respetarlo.
  if (
    /[áéíóúñ¿¡]/i.test(rawMessage) ||
    rawMessage.startsWith('El ') ||
    rawMessage.startsWith('La ') ||
    rawMessage.startsWith('Debes ') ||
    rawMessage.includes(' debe ')
  ) {
    return rawMessage;
  }

  switch (constraintKey) {
    case 'whitelistValidation':
      return `La propiedad "${property}" no está permitida.`;
    case 'isNotEmpty':
      return `El campo "${property}" es obligatorio y no puede estar vacío.`;
    case 'isString':
      return `El campo "${property}" debe ser una cadena de texto.`;
    case 'isEmail':
      return `El campo "${property}" debe ser un correo electrónico válido.`;
    case 'isUuid':
      return `El campo "${property}" debe ser un UUID válido.`;
    case 'isInt':
      return `El campo "${property}" debe ser un número entero.`;
    case 'isNumber':
      return `El campo "${property}" debe ser un número válido.`;
    case 'isBoolean':
      return `El campo "${property}" debe ser un valor booleano (true o false).`;
    case 'isDateString':
      return `El campo "${property}" debe ser una fecha válida en formato ISO (ej. YYYY-MM-DD).`;
    case 'isEnum':
    case 'isIn': {
      const match = /following values:\s*(.+)$/i.exec(rawMessage);
      if (match?.[1]) {
        return `El campo "${property}" debe ser uno de los siguientes valores: ${match[1]}.`;
      }
      return `El campo "${property}" contiene un valor no permitido.`;
    }
    case 'min': {
      const match = /less than\s+(-?\d+(?:\.\d+)?)/i.exec(rawMessage);
      return match?.[1]
        ? `El campo "${property}" debe ser mayor o igual a ${match[1]}.`
        : `El campo "${property}" es menor al mínimo permitido.`;
    }
    case 'max': {
      const match = /greater than\s+(-?\d+(?:\.\d+)?)/i.exec(rawMessage);
      return match?.[1]
        ? `El campo "${property}" debe ser menor o igual a ${match[1]}.`
        : `El campo "${property}" excede el máximo permitido.`;
    }
    case 'minLength': {
      const match = /equal to\s+(\d+)/i.exec(rawMessage);
      return match?.[1]
        ? `El campo "${property}" debe tener al menos ${match[1]} caracteres.`
        : `El campo "${property}" es demasiado corto.`;
    }
    case 'maxLength': {
      const match = /equal to\s+(\d+)/i.exec(rawMessage);
      return match?.[1]
        ? `El campo "${property}" debe tener como máximo ${match[1]} caracteres.`
        : `El campo "${property}" es demasiado largo.`;
    }
    case 'matches':
      return `El campo "${property}" no cumple con el formato requerido.`;
    case 'isArray':
      return `El campo "${property}" debe ser una lista (arreglo).`;
    default:
      return `El campo "${property}" tiene un valor inválido.`;
  }
}

function collectSpanishMessages(
  errors: ValidationError[],
  parentPath = '',
): string[] {
  const messages: string[] = [];

  for (const err of errors) {
    const propertyPath = parentPath
      ? `${parentPath}.${err.property}`
      : err.property;

    if (err.constraints) {
      for (const [key, rawMsg] of Object.entries(err.constraints)) {
        messages.push(translateConstraint(propertyPath, key, rawMsg));
      }
    }

    if (err.children && err.children.length > 0) {
      messages.push(...collectSpanishMessages(err.children, propertyPath));
    }
  }

  return messages;
}

export function spanishValidationExceptionFactory(
  errors: ValidationError[],
): BadRequestException {
  const messages = collectSpanishMessages(errors);
  return new BadRequestException({
    error: 'VALIDATION_ERROR',
    message:
      messages.length > 0
        ? messages
        : ['Los datos enviados no son válidos.'],
  });
}
