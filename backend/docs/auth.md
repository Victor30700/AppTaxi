# Módulo: Auth

Base URL: `/api/v1/auth`

---

## 1. Iniciar sesión

- **Método y ruta:** `POST /api/v1/auth/login`
- **Acceso:** Público (todos los roles: `ADMIN`, `BRANCH_ADMIN`, `DRIVER`, `PASSENGER`)
- **Headers:**
  - `Content-Type: application/json`

### Body
```json
{
  "identifier": "xxx@xxxx.com",
  "phoneCountryCode": "+591",
  "password": "xxxxxxx"
}
```
- `identifier` (`string`, requerido): correo electrónico o celular (8 dígitos bolivianos comenzando en `5`, `6` o `7`, o formato E.164 `+591...`).
- `phoneCountryCode` (`string`, opcional, default `"+591"`): prefijo telefónico cuando `identifier` es un número nacional.
- `password` (`string`, requerido, mínimo 6 caracteres, debe incluir letras y números).

### Respuesta (`200 OK`)
```json
{
  "tokens": {
    "accessToken": "eyJhbGciOi...",
    "refreshToken": "v1.MR...",
    "expiresIn": 3600,
    "tokenType": "bearer"
  },
  "user": {
    "id": "uuid",
    "role": "ADMIN | BRANCH_ADMIN | DRIVER | PASSENGER",
    "branchId": "uuid | null",
    "firstName": "Administrador",
    "lastName": "General",
    "fullName": "Administrador General",
    "email": "admin@taxiapp.bo",
    "phone": "+59170000000",
    "phoneCountryCode": "+591",
    "phoneNumber": "70000000",
    "avatarUrl": "string | null",
    "status": "ACTIVE",
    "mustChangePassword": false,
    "lastLoginAt": "2026-11-30T16:00:00.000Z",
    "createdAt": "2026-11-17T20:00:00.000Z"
  },
  "branch": {
    "id": "uuid",
    "departmentCode": "LP",
    "name": "Sucursal La Paz",
    "tariffStrategy": "ZONE | TAXIMETER",
    "isActive": true
  },
  "driverProfile": null,
  "passengerProfile": null
}
```
*(Según el rol, `branch`, `driverProfile` o `passengerProfile` vienen poblados o en `null`.)*

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` | Campos faltantes, tipos inválidos o contraseña menor a 6 caracteres. |
| `400` | `VALIDATION_ERROR` | Celular con formato inválido. |
| `401` | `UNAUTHORIZED` | Credenciales incorrectas, cuenta sin perfil o cuenta en estado distinto a `ACTIVE`. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 2. Registro de pasajero

- **Método y ruta:** `POST /api/v1/auth/register-passenger`
- **Acceso:** Público (`PASSENGER`)
- **Headers:**
  - `Content-Type: application/json`

### Body
```json
{
  "firstName": "Ana",
  "lastName": "Pérez Mamani",
  "phoneCountryCode": "+591",
  "phone": "70012345",
  "email": "ana.perez@correo.com",
  "password": "MiPassword123*",
  "defaultPaymentMethod": "CASH",
  "emergencyContactName": "Luis Pérez",
  "emergencyContactPhoneCountryCode": "+591",
  "emergencyContactPhone": "71500002"
}
```
- `firstName` (`string`, requerido)
- `lastName` (`string`, requerido)
- `phoneCountryCode` (`string`, opcional, default `"+591"`)
- `phone` (`string`, requerido, único): para Bolivia (`+591`), 8 dígitos iniciando en `5`, `6` o `7`
- `email` (`string`, opcional, único): formato de correo válido
- `password` (`string`, requerido, mínimo 6 caracteres, debe incluir letras y números)
- `defaultPaymentMethod` (`"CASH" | "QR"`, opcional, default `"CASH"`, preferencia por defecto del pasajero)
- `emergencyContactName` (`string`, opcional)
- `emergencyContactPhoneCountryCode` (`string`, opcional, default `"+591"`)
- `emergencyContactPhone` (`string`, opcional)

### Respuesta (`201 Created`)
```json
{
  "tokens": {
    "accessToken": "eyJhbGciOi...",
    "refreshToken": "v1.MR...",
    "expiresIn": 3600,
    "tokenType": "bearer"
  },
  "user": {
    "id": "uuid",
    "role": "PASSENGER",
    "branchId": null,
    "firstName": "Ana",
    "lastName": "Pérez Mamani",
    "fullName": "Ana Pérez Mamani",
    "email": "ana.perez@correo.com",
    "phone": "+59170012345",
    "phoneCountryCode": "+591",
    "phoneNumber": "70012345",
    "avatarUrl": null,
    "status": "ACTIVE",
    "mustChangePassword": false,
    "lastLoginAt": null,
    "createdAt": "2026-11-30T16:00:00.000Z"
  },
  "branch": null,
  "driverProfile": null,
  "passengerProfile": {
    "userId": "uuid",
    "defaultPaymentMethod": "CASH",
    "emergencyContactName": "Luis Pérez",
    "emergencyContactPhone": "+59171500002",
    "isPhoneVerified": false,
    "ratingAvg": 5,
    "totalTrips": 0
  }
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` | Campos inválidos o propiedades no permitidas. |
| `400` | `VALIDATION_ERROR` | Formato de teléfono inválido. |
| `409` | `CONFLICT` | Ya existe una cuenta con ese celular o correo electrónico. |
| `401` | `UNAUTHORIZED` | Fallo al crear/iniciar sesión en Supabase Auth (ej. registro sin correo con Phone provider deshabilitado). |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 3. Renovar token de sesión

- **Método y ruta:** `POST /api/v1/auth/refresh-token`
- **Acceso:** Público
- **Headers:**
  - `Content-Type: application/json`

### Body
```json
{
  "refreshToken": "v1.MR..."
}
```
- `refreshToken` (`string`, requerido).

### Respuesta (`200 OK`)
Devuelve la misma estructura que `POST /api/v1/auth/login` (`tokens`, `user`, `branch`, `driverProfile`, `passengerProfile`) con un nuevo `accessToken` y `refreshToken`.

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` | `refreshToken` vacío o faltante. |
| `401` | `UNAUTHORIZED` | Refresh token inválido/expirado o cuenta inactiva/inexistente. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 4. Obtener perfil del usuario autenticado

- **Método y ruta:** `GET /api/v1/auth/me`
- **Acceso:** Autenticado (todos los roles)
- **Headers:**
  - `Authorization: Bearer <accessToken>`

### Body
No requiere.

### Respuesta (`200 OK`)
```json
{
  "user": {
    "id": "uuid",
    "role": "ADMIN | BRANCH_ADMIN | DRIVER | PASSENGER",
    "branchId": "uuid | null",
    "firstName": "string",
    "lastName": "string",
    "fullName": "string",
    "email": "string | null",
    "phone": "+59170000000",
    "phoneCountryCode": "+591",
    "phoneNumber": "70000000",
    "avatarUrl": "string | null",
    "status": "ACTIVE",
    "mustChangePassword": false,
    "lastLoginAt": "2026-11-30T16:00:00.000Z",
    "createdAt": "2026-11-17T20:00:00.000Z"
  },
  "branch": null,
  "driverProfile": null,
  "passengerProfile": null
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `401` | `UNAUTHORIZED` | Falta el header `Authorization`, JWT inválido/expirado o cuenta no activa. |
| `404` | `NOT_FOUND` | Usuario no encontrado en la base de datos. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno del servidor. |

---

## 5. Cambiar contraseña (usuario autenticado)

- **Método y ruta:** `PATCH /api/v1/auth/password`
- **Acceso:** Autenticado (todos los roles: `ADMIN`, `BRANCH_ADMIN`, `DRIVER`, `PASSENGER`). Usa el usuario del JWT.
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`

### Body
```json
{
  "currentPassword": "TempPass123",
  "newPassword": "MiClave2026"
}
```
- `currentPassword` (`string`, requerido): contraseña actual del usuario.
- `newPassword` (`string`, requerido): mínimo 6 caracteres, debe incluir al menos una letra y un número, y ser distinta a `currentPassword`.

### Respuesta (`200 OK`)
Actualiza la contraseña en Supabase Auth, marca `mustChangePassword = false` y devuelve nuevos tokens para mantener la sesión activa:
```json
{
  "message": "Contraseña actualizada correctamente.",
  "tokens": {
    "accessToken": "eyJhbGciOi...",
    "refreshToken": "v1.MR...",
    "expiresIn": 3600,
    "tokenType": "bearer"
  }
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | `newPassword` no cumple formato (mín. 6 caracteres con letras y números) o es igual a `currentPassword`. |
| `401` | `UNAUTHORIZED` | Token inválido o `currentPassword` incorrecta. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno o en Supabase Auth. |

---

## 6. Solicitar código de recuperación de contraseña (OTP por correo)

- **Método y ruta:** `POST /api/v1/auth/forgot-password`
- **Acceso:** Público
- **Headers:**
  - `Content-Type: application/json`

### Body
```json
{
  "email": "conductor@taxiapp.bo"
}
```
- `email` (`string`, requerido): correo electrónico registrado.

### Respuesta (`200 OK`)
Si el correo existe y la cuenta está activa, genera un código OTP de 6 dígitos (almacenado hasheado en `taxiapp.password_reset_codes`), invalida códigos anteriores y lo envía vía Brevo con vigencia de **60 segundos** (`PASSWORD_RESET_OTP_TTL_SECONDS`, default `60`). Siempre responde con mensaje genérico para no exponer correos registrados:
```json
{
  "message": "Si el correo electrónico está registrado, enviamos un código de verificación de 6 dígitos.",
  "expiresInSeconds": 60
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Correo electrónico faltante o formato inválido. |
| `500` | `INTERNAL_SERVER_ERROR` | Error al enviar correo con Brevo o error interno. |

---

## 7. Restablecer contraseña con código OTP

- **Método y ruta:** `POST /api/v1/auth/reset-password`
- **Acceso:** Público
- **Headers:**
  - `Content-Type: application/json`

### Body
```json
{
  "email": "conductor@taxiapp.bo",
  "code": "482910",
  "newPassword": "MiClave2026"
}
```
- `email` (`string`, requerido).
- `code` (`string`, requerido): código OTP de exactamente 6 dígitos numéricos (un solo uso, máx. 5 intentos, vigente 60 segundos).
- `newPassword` (`string`, requerido): mínimo 6 caracteres con al menos una letra y un número.

### Respuesta (`200 OK`)
Actualiza la contraseña en Supabase Auth, invalida el OTP y marca `mustChangePassword = false`:
```json
{
  "message": "Contraseña restablecida correctamente. Ya puedes iniciar sesión con tu nueva contraseña."
}
```

### Errores
| HTTP | `code` | Motivo |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Código inválido, expirado, intentos agotados o `newPassword` no cumple formato. |
| `500` | `INTERNAL_SERVER_ERROR` | Error interno o en Supabase Auth. |
