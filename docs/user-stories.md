# Backlog Sprint 1 — NovaBank

## US-01: Autenticación y control de acceso por rol
Como usuario de NovaBank, quiero iniciar sesión con mi correo y contraseña para consultar mi saldo y operar según mis permisos.

**Criterios de Aceptación:**
- AC-1.1: Credenciales válidas devuelven HTTP 200 con un token JWT y los datos del usuario.
- AC-1.2: Credenciales inválidas devuelven HTTP 401 y un mensaje de error en pantalla.
- AC-1.3: Cualquier endpoint protegido sin token o con token inválido devuelve HTTP 401.
- AC-1.4: Solo usuarios con rol `admin` pueden acceder a `GET /api/admin/audit`; un rol `customer` debe recibir HTTP 403.

## US-02: Transferencias bancarias
Como cliente autenticado, quiero transferir dinero a otra cuenta y ver mi saldo actualizado inmediatamente.

**Criterios de Aceptación:**
- AC-2.1: El monto de la transferencia debe ser estrictamente mayor a 0; montos iguales o menores a 0 deben rechazarse con HTTP 400.
- AC-2.2: No se permite transferir un monto mayor al saldo disponible (HTTP 400).
- AC-2.3: Una transferencia exitosa devuelve HTTP 201, aparece en el historial y **actualiza el saldo visible en pantalla de inmediato sin recargar la página**.

## US-03: Auditoría administrativa y contrato API
Como administrador, quiero consultar el resumen de auditoría cumpliendo estrictamente el contrato OpenAPI (`/api-docs.json`).

**Criterios de Aceptación:**
- AC-3.1: `GET /api/admin/audit` debe devolver `totalUsers` (integer), `totalTransactions` (integer) y `totalVolume` (number).

## US-04: Rendimiento del reporte financiero
Como usuario, quiero que el endpoint `GET /api/reports/summary` mantenga tiempos de respuesta estables bajo carga concurrente.

**Criterios de Aceptación:**
- AC-4.1: El percentil 95 (P95) de tiempo de respuesta debe mantenerse por debajo de 1500 ms con 10 usuarios concurrentes y tasa de error de 0%.