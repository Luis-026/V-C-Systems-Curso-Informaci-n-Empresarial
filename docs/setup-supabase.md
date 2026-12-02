# Guía de Configuración de Supabase (Base de Datos Compartida)

Todos los integrantes del equipo deben conectarse al **mismo proyecto de Supabase** (`vc-systems-tickets`) sin instalar PostgreSQL localmente.

## 1. Crear el proyecto en Supabase (solo una vez para el equipo)

1. Ingresa a [https://supabase.com](https://supabase.com) e inicia sesión.
2. Crea un nuevo proyecto con el nombre **`vc-systems-tickets`**.
3. Elige una contraseña segura para la base de datos PostgreSQL y guárdala en un lugar seguro para el equipo.
4. Selecciona la región más cercana al equipo y espera a que el proyecto termine de aprovisionarse.

## 2. Obtener las cadenas de conexión (`DATABASE_URL` y `DIRECT_URL`)

1. En el panel izquierdo de Supabase, ve a **Project Settings** -> **Database** (o haz clic en el botón **Connect** en la barra superior).
2. En **Connection string**, selecciona **URI** / **ORM -> Prisma**:
   - **`DATABASE_URL`** (Transaction Pooler, puerto `6543`): copia la cadena con `?pgbouncer=true&connection_limit=1` para las consultas de la aplicación.
   - **`DIRECT_URL`** (Direct connection o Session pooler, puerto `5432`): copia la cadena directa para ejecutar migraciones de Prisma (`prisma migrate`).
3. Reemplaza `[YOUR-PASSWORD]` (eliminando los corchetes `[` y `]`) con la contraseña de PostgreSQL definida al crear el proyecto. Si la contraseña contiene caracteres especiales como `&`, `@`, `#` o `/`, codifícalos en formato URL (por ejemplo, `&` → `%26`, `@` → `%40`).
   - *Nota IPv4:* Si tu red local no tiene conectividad IPv6 hacia `db.<ref>.supabase.co`, utiliza la cadena del **Session Pooler** (puerto `5432`, usuario `postgres.<ref>`) tanto en `DATABASE_URL` como en `DIRECT_URL`.

## 3. Configurar `.env` local en cada computadora

1. Copia `backend/.env.example` a `backend/.env`.
2. Pega tus valores reales de `DATABASE_URL` y `DIRECT_URL`, además de `JWT_SECRET` y credenciales SMTP.
3. **Nunca subas el archivo `.env` a GitHub** (ya está protegido en `.gitignore`).
4. Nunca coloques credenciales de PostgreSQL ni claves `service_role` en `frontend/.env`.

## 4. Inicializar tablas y datos de prueba (una vez sobre la BD compartida)

```bash
cd backend
npm run prisma:generate
npm run prisma:deploy
npm run prisma:seed
```

> **Regla de trabajo colaborativo:** El seeder (`npm run prisma:seed`) es idempotente: utiliza `upsert` y solo crea tickets de ejemplo si la tabla `tickets` está vacía, por lo que no sobrescribe ni elimina tickets reales registrados por otros integrantes.

## 5. Seguridad en Supabase

- Todas las operaciones de negocio pasan por el BackEnd Express + Prisma. El FrontEnd nunca se conecta directamente a PostgreSQL ni utiliza `service_role`.
- Si adicionalmente habilitan la API REST pública de Supabase (PostgREST), activen **Row Level Security (RLS)** en las tablas desde Supabase Dashboard -> Table Editor para bloquear lecturas anónimas desde el navegador.
