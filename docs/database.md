# Modelo de Base de Datos – Supabase PostgreSQL + Prisma

El esquema relacional está definido en [schema.prisma](file:///d:/vc-systems-tickets/backend/prisma/schema.prisma) y versionado mediante migraciones en [backend/prisma/migrations](file:///d:/vc-systems-tickets/backend/prisma/migrations).

## Entidades implementadas

1. **`roles` (`Role`)**: Define los tres roles oficiales (`CLIENT`, `TECHNICIAN`, `SUPERVISOR`).
2. **`slas` (`SLA`)**: Acuerdos de nivel de servicio configurables (`attentionTimeMinutes`, `resolutionTimeMinutes`, `timeRule`: `CALENDAR_HOURS` | `BUSINESS_HOURS`, horario y días laborales).
   - *Nota importante*: Los registros creados por `seed.ts` son **ejemplos provisionales** modificables desde la interfaz de Supervisor, ya que la documentación del proyecto no impone tiempos SLA fijos.
3. **`companies` (`Company`)**: Empresas clientes atendidas por V&C Systems, con referencia opcional a su `SLA`.
4. **`users` (`User`)**: Usuarios del sistema con contraseña cifrada (`bcrypt`), rol (`roleId`), empresa opcional (`companyId`) y SLA específico opcional (`slaId`).
5. **`categories` (`Category`)**: Clasificación de incidencias (Hardware, Software, Redes, Acceso y cuentas, Impresoras, Otros, administrables por el Supervisor).
6. **`tickets` (`Ticket`)**: Entidad central.
   - `id` (UUID) es el identificador interno independiente.
   - `ticketSequence` (autoincrement) + `code` (`UNIQUE`, formato `VYC-000001`) garantizan códigos únicos legibles sin colisiones.
   - Conserva marcas de tiempo (`createdAt`, `assignedAt`, `firstAttentionAt`, `resolvedAt`, `closedAt`, `attentionDueAt`, `resolutionDueAt`) y evaluación de SLA (`slaAttentionMet`, `slaResolutionMet`, `slaMet`).
   - Las relaciones usan `onDelete: Restrict` hacia historial y asignaciones para impedir la eliminación física de tickets con trazabilidad.
7. **`ticket_assignments` (`TicketAssignment`)**: Conserva el historial completo de técnicos asignados y quién realizó cada asignación (`isCurrent`, `assignedAt`, `unassignedAt`).
8. **`ticket_history` (`TicketHistory`)**: Línea de tiempo inmutable de creación, asignaciones, cambios de estado y comentarios públicos (`previousStatus`, `newStatus`, `changedById`, `comment`, `createdAt`).
9. **`ticket_comments` (`TicketComment`)**: Comentarios y notas internas asociadas al ticket.
10. **`notifications` (`Notification`)**: Registro de notificaciones por correo SMTP (`PENDING`, `SENT`, `FAILED`, `errorMessage`, `sentAt`).

## Comandos Prisma frecuentes

```bash
cd backend
npm run prisma:generate   # Generar Prisma Client
npm run prisma:migrate    # Crear/aplicar migraciones en desarrollo
npm run prisma:deploy     # Aplicar migraciones existentes en Supabase
npm run prisma:seed       # Ejecutar seeder idempotente (sin borrar datos reales)
npm run prisma:studio     # Abrir visor visual de tablas
```
