# V&C Systems – Help Desk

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

| Rol | Correo | Nombre | Contraseña |
|---|---|---|
| Supervisor | `c26luis@gmail.com` | Luis Carlos Salazar Quesquén (Supervisor) | luis123 | 
| Técnico | `marco@gmail.com` | Marco Ballesteros Suarez (Técnico) | marco123 |
| Cliente | `diego@gmail.com` | Diego Antonio Porras Bravo (Cliente) | diego123 |
