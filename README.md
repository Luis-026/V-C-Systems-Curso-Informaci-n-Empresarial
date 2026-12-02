# V&C Systems – Help Desk

Sistema web Full Stack de gestión de tickets de soporte técnico para **V&C Systems**, desarrollado con **React + TypeScript + Vite + Tailwind CSS** en el FrontEnd, **Node.js + Express + TypeScript + Prisma ORM** en el BackEnd y **PostgreSQL alojado en Supabase**.

## Planificación de referencia

- **Sprint 1 – Gestión centralizada de incidencias** (`27/10/2026` al `09/11/2026`): Autenticación, roles, registro de tickets con código único `VYC-000001`, asignación, bandeja del técnico, actualización de estados e historial.
- **Sprint 2 – Seguimiento, notificaciones y reportes** (`10/11/2026` al `30/11/2026`): Consulta histórica, notificaciones automáticas por correo SMTP (Nodemailer), control de SLA configurable y dashboard de supervisión con indicadores reales.

## Estructura del proyecto

```text
vc-systems-tickets/
├── frontend/          # React + TypeScript + Vite + Tailwind + Recharts + Axios
├── backend/           # Node.js + Express + TypeScript + Prisma + JWT + Nodemailer
│   └── prisma/        # schema.prisma, migrations/ y seed.ts
├── docs/              # Documentación de API, Base de Datos y Supabase
└── README.md
```

## Requisitos previos

- **Node.js** >= 20 LTS y **npm** >= 10.
- Acceso a internet para conectarse al proyecto compartido **`vc-systems-tickets`** en **Supabase**.
- No es necesario instalar PostgreSQL, MySQL ni SQL Server localmente.

## Instalación y ejecución local (para cada integrante)

### 1. Clonar el repositorio e instalar dependencias

```bash
git clone <URL_DEL_REPOSITORIO>
cd vc-systems-tickets

cd backend
npm install

cd ../frontend
npm install
```

### 2. Configurar variables de entorno

#### BackEnd (`backend/.env`)

Crea `backend/.env` a partir de [backend/.env.example](file:///d:/vc-systems-tickets/backend/.env.example):

```env
PORT=4000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres"

JWT_SECRET="cambia_esta_clave_por_una_segura_de_32_caracteres_o_mas"
JWT_EXPIRES_IN="8h"

SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER="tu_correo@gmail.com"
SMTP_PASSWORD="tu_app_password"
SMTP_FROM="V&C Systems Help Desk <tu_correo@gmail.com>"
```

Consulta [docs/setup-supabase.md](file:///d:/vc-systems-tickets/docs/setup-supabase.md) para ver paso a paso dónde copiar `DATABASE_URL` y `DIRECT_URL` desde Supabase Dashboard.

#### FrontEnd (`frontend/.env`)

Crea `frontend/.env` a partir de [frontend/.env.example](file:///d:/vc-systems-tickets/frontend/.env.example):

```env
VITE_API_URL=http://localhost:4000/api
```

### 3. Generar Prisma Client, aplicar migraciones y ejecutar seeders

En `backend/`:

```bash
npm run prisma:generate
npm run prisma:deploy   # Ejecuta las migraciones contra Supabase
npm run prisma:seed     # Inserta roles, usuarios, categorías y datos iniciales si no existen
```

### 4. Iniciar BackEnd y FrontEnd

En una terminal (BackEnd):
```bash
cd backend
npm run dev
```

En otra terminal (FrontEnd):
```bash
cd frontend
npm run dev
```

Accede en el navegador a: `http://localhost:5173`

## Usuarios de prueba sembrados (`seed.ts`)

Contraseña común para todos los usuarios de prueba: `VycSystems2026!`

| Rol | Correo | Nombre |
|---|---|---|
| Supervisor | `supervisor@vcsystems.com` | Carlos Mendoza (Supervisor) |
| Técnico N1 | `tecnico1@vcsystems.com` | Ana Torres (Técnico N1) |
| Técnico N2 | `tecnico2@vcsystems.com` | Luis Paredes (Técnico N2) |
| Cliente (Corp. Andina) | `cliente1@andina.pe` | María Elena Quispe |
| Cliente (Logística Pacífico) | `cliente2@pacifico.pe` | Jorge Salazar |

## Configuración SMTP

Cuando cambia el estado de un ticket, el BackEnd guarda primero el nuevo estado en PostgreSQL, registra la notificación en la tabla `notifications` y luego envía el correo al cliente vía Nodemailer. Si el servidor SMTP no está configurado o falla, **no se revierte el cambio de estado** y el error queda consultable en la pestaña **Notificaciones SMTP** del Supervisor.

Para pruebas de desarrollo sin correo real puedes usar **Mailtrap** o **Ethereal Email** o una contraseña de aplicación de Gmail.

## Pruebas automatizadas

```bash
cd backend
npm test
```

## Solución de errores frecuentes

- **Error `DATABASE_UNAVAILABLE` o `P1001` al conectar a Supabase:** Verifica que `DATABASE_URL` y `DIRECT_URL` tengan la contraseña correcta (si contiene caracteres especiales como `@` o `#`, codifícalos en formato URL) y que el puerto `6543` incluya `?pgbouncer=true&connection_limit=1`.
- **Error de migración con Prisma (`P1001` en `migrate`):** Asegúrate de que `DIRECT_URL` apunte al puerto `5432` (conexión directa o Session Mode) y no al Transaction Pooler.
- **Error CORS en navegador:** Verifica que `FRONTEND_URL` en `backend/.env` coincida exactamente con la URL donde corre Vite (`http://localhost:5173`).
- **Correo SMTP fallido:** Revisa el registro en **Notificaciones SMTP** dentro del panel de Supervisor para ver el mensaje exacto devuelto por el proveedor SMTP.

## Documentación adicional

- [API REST](file:///d:/vc-systems-tickets/docs/api.md)
- [Base de Datos y Prisma](file:///d:/vc-systems-tickets/docs/database.md)
- [Configuración de Supabase](file:///d:/vc-systems-tickets/docs/setup-supabase.md)
