# Documentación de la API REST – V&C Systems Help Desk

Base URL local: `http://localhost:4000/api`

Todas las rutas protegidas requieren cabecera HTTP:
```text
Authorization: Bearer <JWT_TOKEN>
```

## 1. Salud del servicio
- `GET /api/health` — Verifica el estado del servidor y la conexión activa a PostgreSQL en Supabase (`SELECT 1`).

## 2. Autenticación
- `POST /api/auth/login` — Inicia sesión con `{ email, password }`. Retorna `{ token, user }`.
- `POST /api/auth/logout` — Cierra la sesión actual (requiere JWT).
- `GET /api/auth/me` — Devuelve el perfil del usuario autenticado (requiere JWT).

## 3. Usuarios y Empresas (Solo `SUPERVISOR`)
- `GET /api/users` — Lista paginada de usuarios con búsqueda y filtro por rol.
- `GET /api/users/technicians` — Lista técnicos activos y su carga actual de tickets abiertos/en proceso.
- `POST /api/users` — Registra un nuevo usuario (`fullName`, `email`, `password`, `role`, `companyId`, `slaId`).
- `GET /api/users/:id` — Detalle de un usuario.
- `PUT /api/users/:id` — Actualiza datos, rol o empresa de un usuario.
- `PATCH /api/users/:id/status` — Activa o desactiva un usuario `{ isActive: boolean }`.
- `GET /api/companies` — Lista empresas clientes.
- `POST /api/companies` — Crea empresa cliente y su SLA asociado.
- `PUT /api/companies/:id` — Actualiza empresa cliente.
- `PATCH /api/companies/:id/status` — Activa o desactiva empresa.

## 4. Categorías
- `GET /api/categories` — Lista categorías (`?onlyActive=true` para formularios). Accesible a cualquier usuario autenticado.
- `POST /api/categories` — Crea categoría (Solo `SUPERVISOR`).
- `PUT /api/categories/:id` — Edita categoría (Solo `SUPERVISOR`).
- `PATCH /api/categories/:id/status` — Activa o desactiva categoría `{ isActive }` (Solo `SUPERVISOR`).

## 5. Tickets e Historial
- `GET /api/tickets/my-tickets` — (`CLIENT`) Tickets propios con paginación, búsqueda y filtros (`status`, `priority`, `sortOrder`).
- `GET /api/tickets/assigned` — (`TECHNICIAN`) Tickets asignados al técnico autenticado.
- `GET /api/tickets` — (`SUPERVISOR`) Todos los tickets con filtros (`status`, `priority`, `categoryId`, `technicianId`, `unassignedOnly=true`).
- `POST /api/tickets` — (`CLIENT`) Registra incidencia (`multipart/form-data` o JSON con `subject`, `description`, `categoryId`, `priority`, y archivo opcional `attachment`). Genera código `VYC-000001`.
- `GET /api/tickets/:id` — Detalle completo del ticket (Cliente solo propio; Técnico solo asignado; Supervisor todos).
- `PUT /api/tickets/:id` — Actualiza asunto/descripción/categoría/prioridad mientras esté `OPEN` (`CLIENT` propio o `SUPERVISOR`).
- `PATCH /api/tickets/:id/assign` — (`SUPERVISOR`) Asigna o reasigna técnico `{ technicianId, notes? }`, conservando historial en `ticket_assignments`.
- `PATCH /api/tickets/:id/status` — (`TECHNICIAN` asignado o `SUPERVISOR`) Actualiza estado `{ status, observation? }` validando transiciones oficiales (`OPEN -> IN_PROGRESS -> RESOLVED -> CLOSED` y reapertura `RESOLVED -> IN_PROGRESS`). Envía notificación SMTP sin revertir el estado si SMTP falla.
- `GET /api/tickets/:id/history` — Línea de tiempo histórica del ticket.
- `POST /api/tickets/:id/comments` — Agrega comentario `{ content, isInternal? }` (notas internas ocultas al cliente).

## 6. SLA y Notificaciones (Solo `SUPERVISOR`)
- `GET /api/slas` — Lista configuraciones de SLA.
- `POST /api/slas` — Crea configuración de SLA (`CALENDAR_HOURS` o `BUSINESS_HOURS`).
- `PUT /api/slas/:id` — Actualiza configuración de SLA.
- `GET /api/notifications` — Consulta historial y errores de envío SMTP (`?status=FAILED|SENT|PENDING`).

## 7. Reportes e Indicadores (Solo `SUPERVISOR`)
Todos aceptan filtros por query: `startDate`, `endDate`, `categoryId`, `technicianId`, `status`.
- `GET /api/reports/summary` — Resumen completo del dashboard.
- `GET /api/reports/tickets-by-status` — Conteo agrupado por estado.
- `GET /api/reports/tickets-by-technician` — Conteo de tickets por técnico.
- `GET /api/reports/tickets-by-category` — Conteo de tickets por categoría.
- `GET /api/reports/average-attention-time` — Tiempo promedio de resolución y primera atención.
- `GET /api/reports/sla-compliance` — Porcentaje de cumplimiento de SLA: `(cumplen / evaluables) * 100`.
