# platziFC — Plan de Supabase: esquema, RLS, llaves y despliegue

| Campo | Valor |
|---|---|
| Documento fuente | [`platziFC-requerimientos.md`](./platziFC-requerimientos.md) v1.1 (**REQ**: §11, §12, §17) y [`plan-cc.md`](./plan-cc.md) v2.0 (**PLAN**) |
| Versión | 1.0 — 2026-11-26 |
| Qué contiene | Todo lo necesario para construir la base de datos de platziFC en Supabase: guía de proyectos y llaves, **16 migraciones SQL completas (F1–F6)** con tablas, índices, **políticas RLS**, grants, buckets y funciones RPC, cron, semilla de desarrollo, auditoría de seguridad y runbook de despliegue |
| Ejecutor | Claude Code con la **CLI de Supabase (sin Docker)**. Los pasos en el dashboard los hace el usuario (🧑) |
| Entornos | Dos proyectos en la nube: **`platzifc-dev`** (desarrollo, previews y pruebas) y **`platzifc-prod`** (producción) |
| Estado de verificación | El SQL de este documento **se ejecutó y probó** en PostgreSQL (PGlite 0.6, Postgres en WebAssembly) con una simulación de los roles, `auth` y `storage` de Supabase: **216 comprobaciones de comportamiento**, la auditoría de seguridad (§12) y la semilla (§11). **No se ha ejecutado todavía contra un proyecto real de Supabase**: la lista de puntos a confirmar está en §14 |

---

## Índice
0. [Cómo usar este documento](#0-cómo-usar-este-documento)
1. [Decisiones y desviaciones respecto a los requerimientos](#1-decisiones-y-desviaciones-respecto-a-los-requerimientos)
2. [Crear y configurar los proyectos de Supabase 🧑](#2-crear-y-configurar-los-proyectos-de-supabase-)
3. [Llaves, URLs y variables de entorno](#3-llaves-urls-y-variables-de-entorno)
4. [Preparar el repositorio (CLI y scripts)](#4-preparar-el-repositorio-cli-y-scripts)
5. [Modelo de seguridad y política RLS](#5-modelo-de-seguridad-y-política-rls)
6. [Inventario del esquema](#6-inventario-del-esquema)
7. [Migraciones SQL (0001–0016)](#7-migraciones-sql-00010016)
8. [Matriz de acceso (generada del esquema real)](#8-matriz-de-acceso-generada-del-esquema-real)
9. [Funciones RPC, flujos y cron](#9-funciones-rpc-flujos-y-cron)
10. [Consultas típicas del sitio (`supabase-js`)](#10-consultas-típicas-del-sitio-supabase-js)
11. [Datos semilla de desarrollo](#11-datos-semilla-de-desarrollo)
12. [Auditoría de seguridad y pruebas](#12-auditoría-de-seguridad-y-pruebas)
13. [Runbook de despliegue (dev → prod)](#13-runbook-de-despliegue-dev--prod)
14. [Registro de incertidumbres](#14-registro-de-incertidumbres)
15. [Mapeo con las tareas de `plan-cc.md`](#15-mapeo-con-las-tareas-de-plan-ccmd)
16. [Apéndice: convenciones y tipos](#16-apéndice-convenciones-y-tipos)

---

## 0. Cómo usar este documento

### 0.1 Convenciones
- 🧑 = acción humana en el dashboard de Supabase, GitHub o Vercel. 🤖 = lo ejecuta Claude Code.
- **SQL = fuente de verdad.** El esquema vive en `supabase/migrations/*.sql` y se crea **solo** con migraciones. Nunca se crean ni modifican tablas desde el *Table Editor* del dashboard: se perdería el RLS y el repositorio quedaría desincronizado.
- **Orden estricto:** las migraciones dependen unas de otras. Se crean en el orden 0001 → 0016.
- **Una fase a la vez** (opción elegida): cada migración se aplica cuando empieza su fase (§15). 0001–0012 forman el paquete MVP (F1–F3); 0013–0014 se aplican al iniciar F4, 0015 al iniciar F5 y 0016 al iniciar F6. Como el SQL ya está escrito y probado, una decisión de negocio pendiente (IVA de membresías, límites de boletas, etc.) se puede ajustar **antes** de aplicar su migración.
- **Solo hacia adelante:** una migración ya aplicada en `prod` **no se edita**; se corrige con una migración nueva (§13.5).

### 0.2 Lo que NO se hace (porque requiere Docker o rompe la política)
| Prohibido | Motivo |
|---|---|
| `supabase start`, `supabase stop` | Levanta Supabase local con Docker |
| `supabase db reset`, `supabase db diff`, `supabase db pull` (con shadow DB) | Usan una base de sombra local en Docker |
| Crear tablas desde el dashboard | No deja migración ni RLS versionado |
| Usar la clave secreta o `service_role` en el navegador o con prefijo `NEXT_PUBLIC_` | Ignora RLS: expondría toda la base |
| Deshabilitar RLS "temporalmente" | Un solo olvido expone datos |

### 0.3 Prompt plantilla para Claude Code
```text
Ejecuta la Migración <NNNN> de AITools/plan-supabase.md (§7).
1. Crea el archivo con `pnpm db:new <nombre>` y pega EXACTAMENTE el SQL del bloque.
2. Corre `pnpm db:push:dry` y muéstrame lo que se aplicaría; espera mi confirmación si es prod.
3. Aplica con `pnpm db:push`, regenera tipos con `pnpm db:types` y corre `pnpm db:audit`.
4. Ejecuta la "Verificación específica" de la migración y los tests `pnpm test:rls` de las tablas nuevas.
5. Haz commit: "feat(db): migración <NNNN> <nombre>".
Si algo del documento no coincide con lo que ves en Supabase, detente y avísame antes de improvisar.
```

### 0.4 Criterio de "migración terminada"
- [ ] `supabase db push` aplicó sin errores y `supabase migration list` muestra local = remoto.
- [ ] `pnpm db:types` regeneró `src/lib/supabase/database.types.ts` y el repo compila.
- [ ] `pnpm db:audit` devuelve **0 violaciones** (§12).
- [ ] La "Verificación específica" de la migración se cumplió.
- [ ] Hay pruebas de RLS para cada tabla nueva (anónimo, hincha sin rol, rol autorizado, rol no autorizado).

---

## 1. Decisiones y desviaciones respecto a los requerimientos

| # | Decisión | Detalle y motivo |
|---|---|---|
| D1 | **Supabase como backend completo**, sin Payload ni Docker | REQ §11.1 (ADR‑001). El panel `/admin` es propio y se protege con roles + RLS |
| D2 | **Sin tabla `reservations`**: las boletas en estado `pending` son la reserva | Menos tablas y un solo flujo. La boleta pendiente ya guarda al asistente y cuenta contra el inventario y el límite por documento. Actualiza REQ §12.2 |
| D3 | **`audit_log` vive en `public`** (con RLS: solo `admin` lee) | `private` no se expone por la API, así que el admin no podría leerla. Los triggers la escriben con funciones `security definer` |
| D4 | **Las funciones RPC viven en `public` pero solo las ejecuta `service_role`** | PostgREST solo expone el esquema `public`. Se revoca `execute` a `public`, `anon` y `authenticated` (la auditoría lo verifica). La lógica interna queda en `private` |
| D5 | **Tienda, socios y boletas comparten `orders`** | Un solo flujo de pago (`payments`) y un solo webhook. `order_items` es polimórfica (variante, plan o tipo de boleta) |
| D6 | **Órdenes pendientes vencen**: 30 min (tienda y socios) y 10 min (boletas) | El cron `expire-pending-orders` (cada minuto) libera stock, cupos y reservas. **Un pago rechazado no cancela la orden**: el hincha puede reintentar hasta que venza (cambia el diagrama de REQ §11.4) |
| D7 | **Pago tardío tolerado y marcado**: si Wompi aprueba una orden ya vencida, se acepta, se retoma el stock y se marca `needs_review` | Evita perder una venta real; el staff revisa (reembolso o ajuste) |
| D8 | **Rate limiting en la base de datos** (ventana fija) | `public.rate_limit_hit` evita depender de Redis en el MVP. Reemplazable más adelante |
| D9 | **Privilegios por defecto revocados** (`alter default privileges … revoke … from anon, authenticated`) | Una tabla nueva sin `grant` explícito no es accesible. Se combina con `revoke all` + `grant` mínimo en cada migración |
| D10 | **Funciones de `private` cerradas** (`revoke execute … from public, anon, authenticated`), salvo `has_role` y `has_any_role` | Defensa en profundidad: aunque `private` se expusiera por error, nadie podría ejecutarlas |
| D11 | **`slug_text`**: dominio que valida slugs (`^[a-z0-9]+(-[a-z0-9]+)*$`) | Slugs coherentes en todas las tablas |
| D12 | **`profiles.email`** copiado de `auth.users` por trigger | El admin lista usuarios sin llamar a la API de administración |
| D13 | **Sin SVG en buckets públicos** | Un SVG con script ejecutado directamente desde el dominio de Supabase es un riesgo de XSS. Los logos se suben en PNG/WebP |
| D14 | **IVA de membresías y boletas = 0 por defecto** (`vat_rate`) | **Pendiente de confirmar con contabilidad** (REQ §9, D6/D8). Es una columna editable: no requiere migración para cambiarlo |
| D15 | **El validador no lee `tickets` directamente** | Escanea vía un endpoint del servidor que llama a `validate_ticket` (clave secreta). El rol `validator` solo lee `scans` |
| D16 | **Registro público cerrado hasta F4** | El staff entra por invitación. En F4 se activa el registro de hinchas |

---

## 2. Crear y configurar los proyectos de Supabase 🧑

> Los nombres y rutas del dashboard pueden cambiar entre versiones; si una etiqueta no coincide, busca la opción equivalente. Los puntos más sensibles están en §14.

### 2.1 Cuenta, organización y proyectos
1. 🧑 Entra a <https://supabase.com/dashboard> con la cuenta del club (idealmente una cuenta de organización, no personal) y crea una **organización** (`platziFC`).
2. 🧑 Crea **dos proyectos** en esa organización:

| Campo | `platzifc-dev` | `platzifc-prod` |
|---|---|---|
| Nombre | `platzifc-dev` | `platzifc-prod` |
| Región | **East US (North Virginia) `us-east-1`** | **igual** (la región **no se puede cambiar** después; coincide con Vercel `iad1`) |
| Plan | Free | Free hasta el lanzamiento → **Pro antes de abrir al público** (sin pausas, backups diarios) |
| Contraseña de la base de datos | Generada, ≥ 24 caracteres, **solo letras y números** (evita problemas de codificación en URLs), guardada en el gestor de contraseñas | Distinta de la de dev |
| Data API | Habilitada | Habilitada |
| "Automatic RLS" (si el asistente lo ofrece) | **Activar** (defensa extra; compatible con este plan) | **Activar** |

3. 🧑 Anota de cada proyecto: **Project ref** (`<ref>` en `https://<ref>.supabase.co`), la **URL**, la contraseña de DB y la región.

### 2.2 Auth (en ambos proyectos)
| Dónde (aprox.) | Ajuste | Valor |
|---|---|---|
| Authentication → Sign In / Providers | Proveedor **Email** | Activado |
| | **Confirm email** | Activado |
| | **Allow new users to sign up** | **Desactivado** hasta F4 (las invitaciones del admin siguen funcionando) |
| | **Allow anonymous sign-ins** | Desactivado |
| | Longitud mínima de contraseña | 10; exigir minúsculas, mayúsculas y números |
| | **Leaked password protection** | Activado en `prod` (requiere plan Pro) |
| Authentication → URL Configuration | **Site URL** | dev: `http://localhost:3000` · prod: `https://<dominio-oficial>` |
| | **Redirect URLs** | dev: `http://localhost:3000/**` y `https://*-<equipo-vercel>.vercel.app/**` · prod: `https://<dominio-oficial>/**` y `https://www.<dominio-oficial>/**` |
| Authentication → Emails → Templates | Confirm signup, Invite user, Magic link, Reset password | Textos en español con enlaces `token_hash` (ver 2.2.1) |
| Authentication → Emails → SMTP | SMTP propio | **Resend** (ver 2.2.2). El SMTP por defecto tiene un límite muy bajo y no sirve para invitar al staff |
| Authentication → Multi-Factor | TOTP | Activado (se exigirá a `admin` en `prod`; ver plan-cc) |
| Authentication → Attack Protection | CAPTCHA (Turnstile) | Activar en F4 al abrir el registro |

#### 2.2.1 Plantillas de correo (flujo SSR de `@supabase/ssr`)
Para que la sesión se establezca en el servidor de Next.js, los enlaces apuntan a la ruta `/auth/confirmar` (la crea la tarea T1.8 del PLAN) con `token_hash` y `type`. En cada plantilla, el botón/enlace principal debe ser:

| Plantilla | Enlace |
|---|---|
| Confirm signup | `{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=email` |
| Invite user | `{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=invite` |
| Magic link | `{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=email` |
| Reset password | `{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=recovery&next=/admin/cambiar-contrasena` |

La ruta debe llamar a `supabase.auth.verifyOtp({ type, token_hash })` con el `type` recibido. Asunto sugerido: "Invitación al panel de platziFC", "Restablece tu contraseña", etc. (la plantilla HTML la redacta la tarea T3.1).

#### 2.2.2 SMTP con Resend
| Campo | Valor |
|---|---|
| Host | `smtp.resend.com` |
| Puerto | `465` (SSL) |
| Usuario | `resend` |
| Contraseña | una **API key de Resend** con permiso de envío (distinta de la de la app) |
| Remitente | `no-reply@<dominio-verificado-en-Resend>` y nombre `platziFC` |

🧑 Antes de configurarlo: verificar el dominio en Resend (registros SPF y DKIM). En `dev` se puede dejar el SMTP por defecto si solo se invita a 1–2 personas (límite muy bajo).

### 2.3 Base de datos, API y almacenamiento
| Dónde (aprox.) | Ajuste | Valor |
|---|---|---|
| Database → Extensions | **`pg_cron`** | Habilitar (la migración 0002 también lo intenta) |
| | `citext` | La crea la migración 0001 (esquema `extensions`) |
| Project Settings → Data API (o API) | **Exposed schemas** | Solo **`public`** (y `graphql_public` si viene por defecto). **`private` NO debe estar expuesto** |
| | Max rows | 1000 (por defecto): paginar siempre con `range()` |
| Database → Settings | **Enforce SSL** | Activado |
| Storage | Límite global de archivo | Dejar el valor por defecto; los buckets fijan su propio límite (migración 0003) |
| Database → Backups | Backups diarios | `prod` con plan Pro; evaluar PITR |
| Advisors | Security y Performance Advisor | Revisar tras cada migración (§12.3) |

### 2.4 Cuenta personal de la CLI
🧑 Crea un **Access Token** personal (Account → Access Tokens) llamado `platzifc-cli`. Sirve para `supabase login`, para generar tipos y para los workflows de GitHub. Se guarda como secret (§3), nunca en el repo.

---

## 3. Llaves, URLs y variables de entorno

Supabase entrega dos tipos de credenciales de API (el dashboard las muestra en *Project Settings → API Keys*; las etiquetas pueden variar):

| Tipo | Formato | Equivale a (legado) | Rol de Postgres | ¿RLS aplica? | ¿Puede ir en el navegador? |
|---|---|---|---|---|---|
| **Publishable key** | `sb_publishable_…` | clave `anon` | `anon` (sin sesión) o `authenticated` (con sesión del usuario) | **Sí** | **Sí** (es pública) |
| **Secret key** | `sb_secret_…` | clave `service_role` | `service_role` | **No** (ignora RLS) | **NUNCA** |

> Recomendación: crea **una secret key por uso** (p. ej. `platzifc-vercel-prod`, `platzifc-local-dev`, `platzifc-ci-dev`) para poder revocar una sin afectar a las demás. No uses las claves JWT legadas si el proyecto permite deshabilitarlas.

### 3.1 Qué dato va dónde
| Dato | Dónde se obtiene | Variable | ¿Público? | Local (`.env.local`) | Vercel | GitHub Actions (secret) |
|---|---|---|---|---|---|---|
| URL del proyecto | Project Settings → API / botón *Connect* | `NEXT_PUBLIC_SUPABASE_URL` | Sí | dev | Preview=dev · Prod=prod | `DEV_SUPABASE_URL` |
| Project ref | La parte `<ref>` de la URL | `SUPABASE_PROJECT_REF` | No | dev | Preview=dev · Prod=prod | `DEV_SUPABASE_PROJECT_REF`, `PROD_SUPABASE_PROJECT_REF` |
| Publishable key | API Keys | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sí | dev | Preview=dev · Prod=prod | `DEV_SUPABASE_PUBLISHABLE_KEY` |
| Secret key | API Keys → crear | `SUPABASE_SECRET_KEY` | **NO** | dev | Preview=dev · Prod=prod | `DEV_SUPABASE_SECRET_KEY` |
| Cadena de conexión (**Session pooler**, puerto 5432) | Botón *Connect* → *Session pooler* | `SUPABASE_DB_URL` | **NO** | dev | (no se necesita en runtime) | `DEV_SUPABASE_DB_URL`, `PROD_SUPABASE_DB_URL` |
| Contraseña de la DB | La definida al crear el proyecto | (dentro de `SUPABASE_DB_URL`) | **NO** | — | — | — |
| Access Token personal | Account → Access Tokens | `SUPABASE_ACCESS_TOKEN` | **NO** | opcional | — | `SUPABASE_ACCESS_TOKEN` |

**Reglas**
1. **`prod` y `dev` nunca comparten llaves.** Vercel *Preview* usa las de `dev`; *Production* usa las de `prod`.
2. La cadena de conexión que se pega debe ser la del **Session pooler** (compatible con IPv4, que es lo que tienen los runners de GitHub). Formato de referencia: `postgresql://postgres.<ref>:<PASSWORD>@<host-del-pooler>:5432/postgres`. **Cópiala del botón *Connect*** del dashboard (el host cambia según la región); si la contraseña tuviera caracteres especiales, hay que codificarla en la URL.
3. Ningún valor con `SECRET`, `DB_URL`, `ACCESS_TOKEN` ni la contraseña se escribe en el repo, en logs ni en capturas.
4. `SUPABASE_SECRET_KEY` solo se importa desde `src/lib/supabase/admin.ts` (con `import 'server-only'`).

### 3.2 `.env.example` (se versiona) y `.env.local` (no se versiona)
```bash
# --- Supabase (proyecto platzifc-dev para desarrollo) ---
NEXT_PUBLIC_SUPABASE_URL=https://<ref-dev>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxxxxxxxxxx
SUPABASE_SECRET_KEY=sb_secret_xxxxxxxxxxxxxxxxxxxxxxxx        # SOLO servidor
SUPABASE_PROJECT_REF=<ref-dev>
SUPABASE_DB_URL=postgresql://postgres.<ref-dev>:<PASSWORD>@<host-pooler>:5432/postgres   # SOLO scripts y CI
NEXT_PUBLIC_SERVER_URL=http://localhost:3000
```
`.gitignore` debe incluir `.env*` (excepto `.env.example`) y `supabase/.temp`.

### 3.3 Rotación y fuga
| Situación | Acción |
|---|---|
| Se filtró una **secret key** | Crear una nueva, actualizar Vercel y GitHub, **revocar la anterior de inmediato**, revisar `audit_log` y los logs de la API |
| Se filtró la **contraseña de la DB** | *Database → Settings → Reset database password*; actualizar `SUPABASE_DB_URL` en todos los lugares |
| Se filtró la publishable key | No es un secreto; si se abusa, rotar y revisar el rate limiting |
| Se filtró el Access Token | Revocarlo en la cuenta y crear otro |

### 3.4 Comprobación rápida de llaves (🤖, después de aplicar 0001–0004)
```bash
# 1) La publishable key funciona y respeta RLS: debe devolver [] o solo filas públicas
curl -s "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/site_settings?select=club_name" -H "apikey: $NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
# 2) Una tabla protegida debe responder 401/403 con "permission denied" (no datos)
curl -s "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/profiles?select=*" -H "apikey: $NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
# 3) La API NO debe exponer el esquema private
curl -s "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/webhook_events?select=*" -H "apikey: $NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"   # 404/permission denied
# 4) La secret key NO debe usarse desde el navegador (prueba solo en terminal)
```

---

## 4. Preparar el repositorio (CLI y scripts)

### 4.1 Instalar y vincular (🤖 tras crear el proyecto dev)
```bash
pnpm add -D supabase tsx pg @types/pg
pnpm add @supabase/supabase-js @supabase/ssr server-only
pnpm supabase init            # crea supabase/config.toml (NO requiere Docker). Responde "n" a los ajustes de VS Code/Deno
pnpm supabase login           # abre el navegador, o define SUPABASE_ACCESS_TOKEN
pnpm supabase link --project-ref <ref-dev>   # pide la contraseña de la DB (o usa SUPABASE_DB_PASSWORD)
```
- Se deja `supabase/config.toml` en el repo; **no se usa** ningún servicio local.
- Estructura que se crea (ver REQ §13): `supabase/migrations/`, `supabase/seeds/dev_seed.sql`, `scripts/` y `scripts/sql/audit.sql`.
- **No** se nombra `supabase/seed.sql`: así `db push` nunca ejecuta datos de ejemplo por accidente.

### 4.2 Scripts de `package.json`
```json
{
  "scripts": {
    "db:new": "supabase migration new",
    "db:push": "supabase db push",
    "db:push:dry": "supabase db push --dry-run",
    "db:list": "supabase migration list",
    "db:types": "supabase gen types typescript --linked --schema public > src/lib/supabase/database.types.ts",
    "db:audit": "tsx scripts/db-audit.ts",
    "db:env": "tsx scripts/set-environment.ts",
    "db:grant-admin": "tsx scripts/grant-admin.ts",
    "db:run": "tsx scripts/run-sql.ts",
    "seed": "tsx scripts/run-sql.ts supabase/seeds/dev_seed.sql"
  }
}
```
> `db:types` redirige la salida al archivo: si falla, revisa `git diff` antes de commitear (un archivo vacío significa que el comando falló).

### 4.3 Scripts de apoyo (código completo)
Requieren Node ≥ 22 (`process.loadEnvFile`). Se conectan por la cadena del Session pooler.

**`scripts/lib/db.ts`**
```ts
import { Client } from 'pg'

export function loadEnv(): void {
  try {
    process.loadEnvFile('.env.local')
  } catch {
    /* en CI las variables vienen del entorno */
  }
}

export async function connect(): Promise<Client> {
  loadEnv()
  const url = process.env.SUPABASE_DB_URL
  if (!url) throw new Error('Falta SUPABASE_DB_URL (cadena del Session pooler)')
  // Cifrado TLS; para validar el certificado, descarga la CA de Supabase y pásala en `ca`.
  const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } })
  client.on('notice', (n) => console.log('NOTICE:', n.message))
  await client.connect()
  return client
}
```

**`scripts/run-sql.ts`** — ejecuta un archivo SQL (puede tener varias sentencias)
```ts
import { readFileSync } from 'node:fs'
import { connect } from './lib/db'

async function main() {
  const file = process.argv[2]
  if (!file) throw new Error('Uso: tsx scripts/run-sql.ts <archivo.sql>')
  const client = await connect()
  try {
    await client.query(readFileSync(file, 'utf8'))
    console.log('OK:', file)
  } finally {
    await client.end()
  }
}
main().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
```

**`scripts/db-audit.ts`** — falla si hay violaciones de seguridad (§12)
```ts
import { readFileSync } from 'node:fs'
import { connect } from './lib/db'

async function main() {
  const client = await connect()
  try {
    const { rows } = await client.query(readFileSync('scripts/sql/audit.sql', 'utf8'))
    if (rows.length > 0) {
      console.error(`✖ ${rows.length} violación(es) de seguridad:`)
      console.table(rows)
      process.exit(1)
    }
    console.log('✔ Auditoría OK (0 violaciones)')
  } finally {
    await client.end()
  }
}
main().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
```

**`scripts/set-environment.ts`** — marca el proyecto como `dev` o `prod` (una sola vez; habilita el *guard* de la semilla)
```ts
import { connect } from './lib/db'

async function main() {
  const env = process.argv[2]
  if (env !== 'dev' && env !== 'prod') throw new Error('Uso: tsx scripts/set-environment.ts <dev|prod>')
  const client = await connect()
  try {
    const cur = await client.query('select name from private.app_environment')
    if (cur.rows.length && cur.rows[0].name !== env) {
      throw new Error(`Este proyecto ya está marcado como "${cur.rows[0].name}". Verifica que SUPABASE_DB_URL apunte al proyecto correcto.`)
    }
    await client.query('insert into private.app_environment (name) values ($1) on conflict do nothing', [env])
    console.log(`Entorno del proyecto: ${env}`)
  } finally {
    await client.end()
  }
}
main().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
```

**`scripts/grant-admin.ts`** — asigna el rol `admin` al primer usuario (después de crearlo en el dashboard o por invitación)
```ts
import { connect } from './lib/db'

async function main() {
  const [email, flag] = process.argv.slice(2)
  if (!email) throw new Error('Uso: tsx scripts/grant-admin.ts <email> [--confirm-prod]')
  const client = await connect()
  try {
    const env = (await client.query('select name from private.app_environment')).rows[0]?.name
    if (env === 'prod' && flag !== '--confirm-prod') {
      throw new Error('Proyecto PROD: repite el comando con --confirm-prod si estás seguro.')
    }
    const u = await client.query('select id from auth.users where lower(email) = lower($1)', [email])
    if (u.rows.length === 0) throw new Error(`No existe un usuario con el email ${email}. Créalo o invítalo primero.`)
    await client.query(
      "insert into public.user_roles (user_id, role) values ($1, 'admin') on conflict do nothing",
      [u.rows[0].id],
    )
    console.log(`Rol admin asignado a ${email} (${env ?? 'entorno sin marcar'})`)
  } finally {
    await client.end()
  }
}
main().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
```
> Alternativa sin scripts (SQL Editor del dashboard): `insert into public.user_roles (user_id, role) select id, 'admin' from auth.users where email = 'tu@correo.com';`

### 4.4 Primer administrador
1. 🧑 Dashboard → Authentication → Users → **Add user → Send invitation** (o *Create new user* con contraseña y *Auto Confirm*). El trigger crea su fila en `profiles`.
2. 🤖 `pnpm db:grant-admin tu@correo.com` (en prod, con `--confirm-prod`).
3. A partir de ahí, el admin invita al resto del staff desde `/admin/usuarios` (T1.8 del PLAN).

> **Recuperación:** si el único admin pierde el acceso o se quita el rol por error, `grant-admin` (clave de DB) lo restablece. Por eso la contraseña de la DB es el activo más sensible.

---

## 5. Modelo de seguridad y política RLS

### 5.1 Roles de Postgres vs roles de aplicación
| Concepto | Qué es | Dónde se define |
|---|---|---|
| `anon` | Rol de Postgres de un visitante **sin sesión** (publishable key) | Supabase |
| `authenticated` | Rol de Postgres de cualquier **usuario con sesión** (hincha o staff) | Supabase |
| `service_role` | Rol de la **secret key**; **ignora RLS** | Supabase |
| Rol de aplicación (`admin`, `editor`, `commercial`, `operations`, `member_support`, `validator`) | Permiso del staff | Tabla `public.user_roles` (enum `app_role`) |

`admin` **hereda todos** los roles de aplicación (lo implementa `private.has_role`). Un hincha es un `authenticated` sin filas en `user_roles`.

### 5.2 Los tres clientes de Supabase en Next.js
| Cliente | Llave | Rol efectivo | Uso |
|---|---|---|---|
| `lib/supabase/public.ts` | publishable, sin cookies | `anon` | Páginas estáticas/ISR del sitio público |
| `lib/supabase/server.ts` (y `browser.ts`) | publishable + cookies de sesión | `authenticated` | Admin, "Mi cuenta", acciones del usuario (**RLS aplica**) |
| `lib/supabase/admin.ts` | **secret**, `import 'server-only'` | `service_role` | Webhooks, crons, RPC de pagos, formularios públicos validados, semilla |

### 5.3 Reglas (de REQ §12.4.1) y cómo las cumple el SQL
| # | Regla | Cumplimiento |
|---|---|---|
| 1 | RLS en el 100 % de las tablas de `public` (y `private`) | `enable row level security` en la **misma migración** que `create table`; la auditoría lo verifica |
| 2 | Denegar por defecto | `alter default privileges … revoke` + `revoke all … from anon, authenticated` en cada tabla |
| 3 | Una política por operación y por rol, nunca `for all` ni `to public` | Plantillas generadas por operación; la auditoría rechaza `ALL` y `public` |
| 4 | Privilegio mínimo con `grant` explícito (por columna cuando aplica) | `grant select …`, `grant update (col, …)` (p. ej. `profiles`, `orders`, `contact_messages`) |
| 5 | Roles en `user_roles`, helpers `security definer` con `search_path` vacío | `private.has_role` / `has_any_role` |
| 6 | `(select auth.uid())` y `(select private.has_role(…))` para cachear por consulta; índices en columnas de políticas | Todas las políticas; índices por `status/published_at`, `user_id`, etc. |
| 7 | `with check` en todo `insert` y `update` | La auditoría rechaza políticas `INSERT/UPDATE` sin `with check` |
| 8 | Escrituras sensibles solo con la clave secreta, tras validar | `orders`, `payments`, `tickets`, `memberships`, bandejas de formularios: **sin políticas de escritura** para clientes |
| 9 | Vistas con `security_invoker = true`; `security definer` solo con `search_path` fijo | `ticketing_sales_report`; la auditoría verifica ambas cosas |
| 10 | La clave secreta nunca llega al navegador | `server-only`, sin prefijo `NEXT_PUBLIC_`, regla ESLint (PLAN T1.5) |
| 11 | Chequeo automático en CI | `pnpm db:audit` (§12) |
| 12 | Pruebas de la matriz de acceso | `tests/rls/*` (§12.2) y matriz de §8 |

### 5.4 Cómo se comporta RLS (para escribir bien las pruebas)
- **Lectura denegada = 0 filas, no error.** Un `select` bloqueado por RLS devuelve `[]`.
- **Sin `grant` = error `42501` (`permission denied`).** Si el rol no tiene privilegio sobre la tabla/columna, falla con error.
- **`update`/`delete` bloqueado por RLS = 0 filas afectadas**, sin error. Una escritura que viola `with check` en `insert` sí lanza `42501`.
- `anon` y `authenticated` se combinan **con OR** entre políticas permisivas de una misma tabla.
- Nunca se usa `user_metadata` del JWT para autorizar (el usuario puede editarlo).

### 5.5 Plantillas de política (cuál se usa en cada tabla)
| Plantilla | Cuándo | Ejemplos (migración) |
|---|---|---|
| **A · Contenido publicable** | Lectura pública solo de lo publicado y con fecha cumplida; staff lee todo | `posts` (0005), `pages`, `galleries` |
| **B · Catálogo público** | Lectura pública; escribe un rol de dominio | `categories`, `teams`, `players`, `products`, `membership_plans` |
| **C · Datos del dueño, escritura del servidor** | El dueño y el staff leen; **nadie** del cliente escribe | `orders` (0014), `memberships` (0015), `tickets` (0016) |
| **D · Bandejas de formularios** | `anon` sin acceso; el servidor inserta; el staff lee y cambia `status` | `contact_messages`, `sponsor_leads`, `newsletter_subscribers` (0010, 0012) |
| **E · Storage** | Buckets con políticas por rol y carpeta del dueño | `storage.objects` (0003) |
| **Hereda** | Tablas puente/hijas: `exists (select 1 from <padre> …)` (la visibilidad del padre se hereda por RLS) | `post_tags`, `match_events`, `ticket_types` |
| **Dueño CRUD** | Solo el dueño | `carts`, `cart_items`, `customer_addresses` |

---

## 6. Inventario del esquema

### 6.1 Migraciones
| # | Archivo (`pnpm db:new …`) | Fase | Contenido | Tablas | Políticas |
|---|---|---|---|---|---|
| 0001 | `identity_roles_rls` | F1 | Identidad, roles de aplicación y helpers de RLS | `profiles`, `user_roles` | 7 |
| 0002 | `private_infra` | F1 | Entorno, rate limit, bitácora y cron | `app_environment`, `rate_limits`, `audit_log` | 1 |
| 0003 | `media_storage` | F1 | Medios: buckets, tabla `media` y políticas de Storage | `media` | 13 |
| 0004 | `site_config` | F1 | Configuración del sitio y navegación | `site_settings`, `navigation_items` | 7 |
| 0005 | `content` | F2 | Contenido: noticias, páginas, galerías y revisiones | `categories`, `tags`, `posts`, `post_tags`, `pages`, `galleries`, `gallery_items`, `content_revisions` | 33 |
| 0006 | `competition` | F2 | Competencia: temporadas, torneos, equipos y estadios | `seasons`, `competitions`, `teams`, `venues` | 16 |
| 0007 | `squad` | F2 | Plantel: jugadores, dorsales y cuerpo técnico | `players`, `player_seasons`, `staff_members`, `post_players` | 18 |
| 0008 | `matches` | F2 | Partidos: alineaciones y eventos | `matches`, `match_lineups`, `match_events`, `post_matches` | 17 |
| 0009 | `standings` | F2 | Tabla de posiciones | `standings`, `standing_rows` | 8 |
| 0010 | `sponsors_leads` | F2 | Patrocinadores y leads comerciales | `sponsors`, `sponsor_leads` | 8 |
| 0011 | `home` | F2 | Home por secciones y banner de alerta | `home_sections`, `alert_banners` | 10 |
| 0012 | `community` | F2 | Comunidad: contacto y newsletter | `contact_messages`, `newsletter_subscribers` | 5 |
| 0013 | `shop_catalog` | F4 | Tienda: catálogo, envíos, cupones y direcciones | `customer_addresses`, `product_categories`, `products`, `product_images`, `product_variants`, `shipping_zones`, `coupons` | 32 |
| 0014 | `orders_payments` | F4 | Pedidos y pagos: carritos, órdenes, pagos, facturas y RPC | `carts`, `cart_items`, `orders`, `order_items`, `payments`, `invoices`, `webhook_events` | 14 |
| 0015 | `membership` | F5 | Socios: planes y membresías | `membership_plans`, `memberships` | 7 |
| 0016 | `ticketing` | F6 | Boletería: eventos, localidades, boletas y validación en puerta | `ticketed_events`, `sections`, `ticket_types`, `tickets`, `scans` | 18 |

Total: **54 tablas en `public`** (+ 3 en `private`), **214 políticas** (incluidas las de `storage.objects`), 8 funciones RPC, 4 jobs de cron.

### 6.2 Tipos enumerados
| Tipo (`public.`) | Valores |
|---|---|
| `alert_level` | info, warning, critical |
| `app_role` | admin, editor, commercial, operations, member_support, validator |
| `competition_kind` | league, playoff, cup, friendly |
| `contact_category` | general, press, commercial, members |
| `coupon_kind` | percent, fixed |
| `document_type` | CC, CE, TI, RC, PA |
| `fulfillment_status` | not_applicable, pending, preparing, shipped, delivered, picked_up |
| `home_section_kind` | next_match, latest_result, news_grid, sponsor_strip, standings_mini, cta |
| `invoice_status` | pending, issued, failed |
| `lead_status` | new, contacted, qualified, won, lost |
| `match_event_kind` | goal, own_goal, penalty_goal, yellow, red, sub_in, sub_out |
| `match_status` | scheduled, live, finished, postponed, suspended |
| `membership_status` | pending, active, expired, cancelled |
| `message_status` | new, read, answered, archived |
| `nav_location` | header, footer, legal |
| `newsletter_status` | pending, confirmed, unsubscribed |
| `order_kind` | shop, membership, ticket |
| `order_status` | pending, paid, expired, cancelled, refunded |
| `payment_status` | pending, approved, declined, voided, error, refunded |
| `player_position` | GK, DF, MF, FW |
| `publish_status` | draft, published, archived |
| `sponsor_tier` | main, official, partner |
| `ticket_status` | pending, valid, used, cancelled, refunded, expired |

### 6.3 Funciones
**RPC en `public` (solo `service_role`)**

| Función | Parámetros |
|---|---|
| `apply_payment_event` | `p_provider text, p_event_id text, p_event_type text, p_reference text, p_provider_status text, p_provider_transaction_id text, p_amount_cents bigint, p_payment_method text, p_payload jsonb` |
| `create_membership_order` | `p_user_id uuid, p_plan_id uuid, p_holders jsonb, p_buyer jsonb` |
| `create_shop_order` | `p_user_id uuid, p_cart_id uuid, p_shipping_zone_id uuid, p_coupon_code text, p_buyer jsonb, p_shipping_address jsonb` |
| `create_ticket_order` | `p_user_id uuid, p_ticketed_event_id uuid, p_attendees jsonb, p_buyer jsonb` |
| `issue_complimentary_ticket` | `p_ticket_type_id uuid, p_full_name text, p_document_type document_type, p_document_number text` |
| `rate_limit_hit` | `p_key text, p_window_seconds integer, p_max integer` |
| `refund_ticket` | `p_ticket_id uuid` |
| `validate_ticket` | `p_ticket_id uuid, p_nonce uuid, p_ticketed_event_id uuid, p_gate text, p_scanned_by uuid` |

**Internas en `private` (cerradas a clientes; solo `has_role` y `has_any_role` las ejecuta `authenticated`)**

| Función | Tipo | Parámetros |
|---|---|---|
| `expire_memberships` | lógica interna / cron | `` |
| `expire_pending_orders` | lógica interna / cron | `` |
| `fulfill_membership` | lógica interna / cron | `p_order_id uuid` |
| `fulfill_order` | lógica interna / cron | `p_order_id uuid` |
| `fulfill_tickets` | lógica interna / cron | `p_order_id uuid` |
| `handle_new_user` | trigger | `` |
| `handle_user_email_change` | trigger | `` |
| `has_any_role` | helper de RLS | `required app_role[]` |
| `has_role` | helper de RLS | `required app_role` |
| `is_active_member` | lógica interna / cron | `p_user_id uuid` |
| `log_audit` | trigger | `` |
| `member_discount_percent` | lógica interna / cron | `p_user_id uuid` |
| `release_membership` | lógica interna / cron | `p_order_id uuid` |
| `release_order_resources` | lógica interna / cron | `p_order_id uuid` |
| `release_tickets` | lógica interna / cron | `p_order_id uuid` |
| `retake_shop_stock` | lógica interna / cron | `p_order_id uuid` |
| `set_updated_at` | trigger | `` |
| `validate_match_event` | trigger | `` |
| `validate_match_teams` | trigger | `` |
| `validate_membership_holder` | trigger | `` |


### 6.4 Tareas programadas (`pg_cron`, hora UTC)
| Job | Frecuencia (UTC) | Qué hace | Migración |
|---|---|---|---|
| `purge-rate-limits` | `17 3 * * *` | `delete from private.rate_limits where window_start < now() - interval '1 day'` | 0002 |
| `expire-pending-orders` | `* * * * *` | `select private.expire_pending_orders()` | 0014 |
| `purge-guest-carts` | `30 3 * * *` | `delete from public.carts where user_id is null and updated_at < now() - interval '30 days'` | 0014 |
| `expire-memberships` | `10 5 * * *` | `select private.expire_memberships()` | 0015 |

(`10 5 * * *` UTC = 00:10 hora de Bogotá; `* * * * *` = cada minuto.)

### 6.5 Buckets de Storage
| Bucket | Público | Límite | Tipos permitidos | Quién escribe | Quién lee |
|---|---|---|---|---|---|
| `media` | Sí (por URL, sin listado) | 8 MB | JPEG, PNG, WebP, AVIF | `editor`, `commercial` | Público por URL |
| `press-kit` | Sí | 50 MB | PDF, ZIP, JPEG, PNG, WebP | `editor` | Público por URL |
| `documents` | **No** | 10 MB | PDF | Solo el servidor (facturas, carnets, boletas) | El dueño (carpeta `{user_id}/…`) y staff (`commercial`, `member_support`, `operations`) |

URL pública de un archivo: `https://<ref>.supabase.co/storage/v1/object/public/<bucket>/<path>`.

---

## 7. Migraciones SQL (0001–0016)

> **Cómo crear cada archivo:** `pnpm db:new <nombre>` genera `supabase/migrations/<timestamp>_<nombre>.sql`; se pega el bloque completo. El número (0001…) es solo el **orden lógico** de este documento; el prefijo real lo pone la CLI. No se modifica el SQL: fue probado tal cual.

### Migración 0001 — `identity_roles_rls` · F1

**Identidad, roles de aplicación y helpers de RLS.** Base de seguridad: esquema `private`, privilegios por defecto cerrados, roles de aplicación, perfiles 1:1 con `auth.users`, helpers de RLS y alta automática del perfil.

- **Depende de:** Proyecto Supabase vacío (§2).
- **Crea:**
  - Tipos `app_role`, `document_type`, dominio `slug_text`.
  - Tablas `profiles`, `user_roles`.
  - Funciones `private.set_updated_at`, `has_role`, `has_any_role`, `handle_new_user`, `handle_user_email_change` y triggers sobre `auth.users`.
- **Verificación específica** (además de la estándar de §0.4):
  - `select count(*) from pg_policies where schemaname='public' and tablename in ('profiles','user_roles');` → **7**.
  - Dashboard → Authentication → crear un usuario de prueba: aparece su fila en `public.profiles` con el email.
  - `select has_table_privilege('anon','public.profiles','select');` → `false` y `select has_function_privilege('anon','private.has_role(public.app_role)','execute');` → `false`.
  - `curl "$URL/rest/v1/profiles?select=*" -H "apikey: $PUBLISHABLE"` → error `permission denied` (no devuelve datos).
  - Pruebas de RLS de `profiles` y `user_roles` (§12.2 · Identidad).

Archivo: `supabase/migrations/<timestamp>_identity_roles_rls.sql`

```sql
-- =====================================================================
-- 0001 · identidad, roles de aplicación y helpers de RLS
-- =====================================================================

-- citext vive en el esquema `extensions` (convención de Supabase)
create extension if not exists citext with schema extensions;

-- Esquema PRIVADO: no se expone por la Data API (solo se expone `public`).
-- Aquí viven helpers de RLS, triggers y tablas internas.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- Los objetos NUEVOS de `public` no reciben privilegios para anon/authenticated:
-- cada migración los otorga de forma explícita (mínimo privilegio).
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

-- ---------------------------------------------------------------------
-- Tipos base
-- ---------------------------------------------------------------------
create type public.app_role as enum (
  'admin', 'editor', 'commercial', 'operations', 'member_support', 'validator'
);

create type public.document_type as enum ('CC', 'CE', 'TI', 'RC', 'PA');

-- Slug en minúsculas, números y guiones (sin tildes, sin espacios)
create domain public.slug_text as text
  check (value ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

-- ---------------------------------------------------------------------
-- Triggers utilitarios (esquema private)
-- ---------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Perfiles (1:1 con auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  email                text,
  full_name            text,
  document_type        public.document_type,
  document_number      text,
  phone                text,
  birth_date           date,
  marketing_consent_at timestamptz,
  privacy_accepted_at  timestamptz,   -- solo lo escribe el servidor (evidencia Habeas Data)
  privacy_version      text,          -- solo lo escribe el servidor
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint profiles_document_pair check ((document_type is null) = (document_number is null))
);
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- Asignación de roles de aplicación (staff)
-- ---------------------------------------------------------------------
create table public.user_roles (
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       public.app_role not null,
  granted_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- ---------------------------------------------------------------------
-- Helpers para políticas (security definer, search_path vacío).
-- `admin` hereda TODOS los roles.
-- Se usan SOLO en políticas `to authenticated` y siempre envueltos en (select ...).
-- ---------------------------------------------------------------------
create or replace function private.has_role(required public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role in (required, 'admin')
  );
$$;

create or replace function private.has_any_role(required public.app_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and (ur.role = any (required) or ur.role = 'admin')
  );
$$;

revoke execute on function private.has_role(public.app_role) from public;
revoke execute on function private.has_any_role(public.app_role[]) from public;
grant execute on function private.has_role(public.app_role) to authenticated, service_role;
grant execute on function private.has_any_role(public.app_role[]) to authenticated, service_role;

-- ---------------------------------------------------------------------
-- Alta automática del perfil al crear un usuario en Supabase Auth
-- ---------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, nullif(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function private.handle_user_email_change();

-- ---------------------------------------------------------------------
-- RLS + grants + políticas: profiles
-- ---------------------------------------------------------------------

alter table public.profiles enable row level security;
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name, document_type, document_number, phone, birth_date, marketing_consent_at)
  on table public.profiles to authenticated;


create policy "profiles: el dueño lee su perfil"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles: atención al socio lee perfiles"
  on public.profiles for select to authenticated
  using ((select private.has_role('member_support')));

create policy "profiles: el dueño actualiza su perfil"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));


-- ---------------------------------------------------------------------
-- RLS + grants + políticas: user_roles
-- ---------------------------------------------------------------------

alter table public.user_roles enable row level security;
revoke all on table public.user_roles from anon, authenticated;
grant select, insert, delete on table public.user_roles to authenticated;


create policy "user_roles: cada usuario lee sus roles"
  on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

create policy "user_roles: admin lee todos"
  on public.user_roles for select to authenticated
  using ((select private.has_role('admin')));

create policy "user_roles: admin asigna roles"
  on public.user_roles for insert to authenticated
  with check ((select private.has_role('admin')));

create policy "user_roles: admin revoca roles"
  on public.user_roles for delete to authenticated
  using ((select private.has_role('admin')));


-- Funciones de private: nadie del cliente las ejecuta (solo los helpers de RLS)
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.has_role(public.app_role) to authenticated, service_role;
grant execute on function private.has_any_role(public.app_role[]) to authenticated, service_role;


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0002 — `private_infra` · F1

**Entorno, rate limit, bitácora y cron.** Infraestructura interna: marca de entorno (guard de la semilla), rate limiting en DB, bitácora de auditoría y primer job de cron.

- **Depende de:** 0001
- **Crea:**
  - Extensión `pg_cron`.
  - Tablas `private.app_environment`, `private.rate_limits`, `public.audit_log`.
  - Funciones `public.rate_limit_hit` (RPC), `private.log_audit` y trigger de auditoría de `user_roles`.
  - Cron `purge-rate-limits`.
- **Verificación específica** (además de la estándar de §0.4):
  - `select jobname, schedule, active from cron.job;` → incluye `purge-rate-limits`.
  - `pnpm db:env dev` (en prod: `prod`) → `select * from private.app_environment;` devuelve 1 fila.
  - Con la secret key: `rpc('rate_limit_hit', {p_key:'t', p_window_seconds:60, p_max:3})` → `true,true,true,false`; con la publishable key la misma llamada falla con `permission denied`.
  - Asignar un rol a un usuario y ver el registro en `audit_log` (solo lo lee `admin`).

Archivo: `supabase/migrations/<timestamp>_private_infra.sql`

```sql
-- =====================================================================
-- 0002 · infraestructura privada: entorno, rate limit, auditoría y cron
-- =====================================================================

-- pg_cron: si falla aquí, habilítalo en Dashboard → Database → Extensions y repite.
create extension if not exists pg_cron with schema pg_catalog;

-- ---------------------------------------------------------------------
-- Entorno del proyecto (lo fija una vez el script `set-environment`)
-- ---------------------------------------------------------------------
create table private.app_environment (
  name text primary key check (name in ('dev', 'prod'))
);
alter table private.app_environment enable row level security;
revoke all on table private.app_environment from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Rate limiting (ventana fija) — se invoca vía RPC solo con la clave secreta
-- ---------------------------------------------------------------------
create table private.rate_limits (
  key          text        not null,
  window_start timestamptz not null,
  hits         integer     not null default 0,
  primary key (key, window_start)
);
alter table private.rate_limits enable row level security;
revoke all on table private.rate_limits from public, anon, authenticated;

create or replace function public.rate_limit_hit(p_key text, p_window_seconds integer, p_max integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz;
  v_hits   integer;
begin
  if p_window_seconds <= 0 or p_max <= 0 then
    raise exception 'invalid_rate_limit_parameters';
  end if;
  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into private.rate_limits as r (key, window_start, hits)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;
  return v_hits <= p_max;
end;
$$;
revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;

select cron.schedule(
  'purge-rate-limits',
  '17 3 * * *',
  $cron$ delete from private.rate_limits where window_start < now() - interval '1 day' $cron$
);

-- ---------------------------------------------------------------------
-- Bitácora de auditoría (solo admin la lee; la escriben los triggers)
-- ---------------------------------------------------------------------
create table public.audit_log (
  id          bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id    uuid,
  table_name  text not null,
  action      text not null,
  record_id   text,
  old_data    jsonb,
  new_data    jsonb
);
create index audit_log_table_idx on public.audit_log (table_name, occurred_at desc);
create index audit_log_actor_idx on public.audit_log (actor_id);

alter table public.audit_log enable row level security;
revoke all on table public.audit_log from anon, authenticated;
grant select on table public.audit_log to authenticated;


create policy "audit_log: admin lee la bitácora"
  on public.audit_log for select to authenticated
  using ((select private.has_role('admin')));


-- Trigger genérico: en UPDATE registra solo las columnas que cambiaron (menos datos personales).
-- Uso: execute function private.log_audit('<columna_id>')
create or replace function private.log_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key text := coalesce(tg_argv[0], 'id');
  v_old jsonb;
  v_new jsonb;
begin
  if tg_op = 'DELETE' then
    v_old := to_jsonb(old);
  elsif tg_op = 'INSERT' then
    v_new := to_jsonb(new);
  else
    select coalesce(jsonb_object_agg(n.key, n.value), '{}'::jsonb),
           coalesce(jsonb_object_agg(o.key, o.value), '{}'::jsonb)
      into v_new, v_old
      from jsonb_each(to_jsonb(new)) n
      join jsonb_each(to_jsonb(old)) o using (key)
     where n.value is distinct from o.value
       and n.key <> 'updated_at';
    if v_new = '{}'::jsonb then
      return null;
    end if;
    v_new := v_new || jsonb_build_object(v_key, to_jsonb(new) -> v_key);
  end if;

  insert into public.audit_log (actor_id, table_name, action, record_id, old_data, new_data)
  values (
    (select auth.uid()),
    tg_table_name,
    tg_op,
    coalesce(v_new ->> v_key, v_old ->> v_key),
    v_old,
    v_new
  );
  return null;
end;
$$;

create trigger audit_user_roles
  after insert or delete on public.user_roles
  for each row execute function private.log_audit('user_id');


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0003 — `media_storage` · F1

**Medios: buckets, tabla `media` y políticas de Storage.** Buckets `media`, `press-kit` y `documents` con límites y tipos permitidos, la tabla `media` (con `alt` obligatorio) y las políticas sobre `storage.objects`.

- **Depende de:** 0001 (usa `private.has_any_role`).
- **Crea:**
  - 3 buckets (D13: sin SVG).
  - Tabla `media`.
  - 13 políticas (4 de la tabla + 9 sobre `storage.objects`).
- **Verificación específica** (además de la estándar de §0.4):
  - Dashboard → Storage: existen los 3 buckets; `media` y `press-kit` públicos, `documents` privado; límites de 8 MB / 50 MB / 10 MB.
  - `insert into public.media (path, alt) values ('x.jpg', '  ');` → error `23514` (alt vacío).
  - Un archivo subido por un `editor` es accesible en `…/storage/v1/object/public/media/<path>`; el listado anónimo del bucket no devuelve nada.
  - Pruebas de RLS de `media` y `storage.objects` (§12.2 · Storage). **Ver incertidumbre U3.**

Archivo: `supabase/migrations/<timestamp>_media_storage.sql`

```sql
-- =====================================================================
-- 0003 · medios: buckets de Storage, tabla media y políticas
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('media',     'media',     true,  8388608,
     array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('press-kit', 'press-kit', true,  52428800,
     array['application/pdf', 'application/zip', 'image/jpeg', 'image/png', 'image/webp']),
  ('documents', 'documents', false, 10485760,
     array['application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create table public.media (
  id         uuid primary key default gen_random_uuid(),
  bucket     text not null default 'media' check (bucket in ('media', 'press-kit')),
  path       text not null,
  alt        text not null check (length(btrim(alt)) > 0),   -- accesibilidad: alt obligatorio
  caption    text,
  credit     text,
  width      integer check (width > 0),
  height     integer check (height > 0),
  focal_x    numeric(4,3) not null default 0.5 check (focal_x between 0 and 1),
  focal_y    numeric(4,3) not null default 0.5 check (focal_y between 0 and 1),
  mime_type  text,
  size_bytes bigint check (size_bytes >= 0),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bucket, path)
);

create trigger media_set_updated_at before update on public.media
  for each row execute function private.set_updated_at();


alter table public.media enable row level security;
revoke all on table public.media from anon, authenticated;
grant select on table public.media to anon;
grant select, insert, update, delete on table public.media to authenticated;


create policy "media: lectura pública"
  on public.media for select to anon, authenticated
  using (true);

create policy "media: el staff crea"
  on public.media for insert to authenticated
  with check ((select private.has_any_role(array['editor', 'commercial']::public.app_role[])));
create policy "media: el staff actualiza"
  on public.media for update to authenticated
  using ((select private.has_any_role(array['editor', 'commercial']::public.app_role[])))
  with check ((select private.has_any_role(array['editor', 'commercial']::public.app_role[])));
create policy "media: el staff elimina"
  on public.media for delete to authenticated
  using ((select private.has_any_role(array['editor', 'commercial']::public.app_role[])));


-- ---------------------------------------------------------------------
-- Storage: políticas sobre storage.objects
--  · `media` y `press-kit` son públicos (se sirven por URL); NO hay política de
--    lectura para anon, así que no se puede listar el bucket.
--  · `documents` es privado: cada usuario lee solo su carpeta {user_id}/...
--  · Las escrituras de `documents` las hace solo el servidor (clave secreta).
-- ---------------------------------------------------------------------

create policy "media: staff lee"
  on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select private.has_any_role(array['editor', 'commercial']::public.app_role[])));

create policy "media: staff sube"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select private.has_any_role(array['editor', 'commercial']::public.app_role[])));

create policy "media: staff actualiza"
  on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select private.has_any_role(array['editor', 'commercial']::public.app_role[])))
  with check (bucket_id = 'media' and (select private.has_any_role(array['editor', 'commercial']::public.app_role[])));

create policy "media: staff elimina"
  on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select private.has_any_role(array['editor', 'commercial']::public.app_role[])));

create policy "press-kit: editores leen"
  on storage.objects for select to authenticated
  using (bucket_id = 'press-kit' and (select private.has_role('editor')));

create policy "press-kit: editores suben"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'press-kit' and (select private.has_role('editor')));

create policy "press-kit: editores actualizan"
  on storage.objects for update to authenticated
  using (bucket_id = 'press-kit' and (select private.has_role('editor')))
  with check (bucket_id = 'press-kit' and (select private.has_role('editor')));

create policy "press-kit: editores eliminan"
  on storage.objects for delete to authenticated
  using (bucket_id = 'press-kit' and (select private.has_role('editor')));

create policy "documents: dueño y staff leen"
  on storage.objects for select to authenticated
  using (bucket_id = 'documents' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.has_any_role(array['commercial', 'member_support', 'operations']::public.app_role[]))));


-- Funciones de private: nadie del cliente las ejecuta (solo los helpers de RLS)
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.has_role(public.app_role) to authenticated, service_role;
grant execute on function private.has_any_role(public.app_role[]) to authenticated, service_role;


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0004 — `site_config` · F1

**Configuración del sitio y navegación.** `site_settings` (fila única con los *feature flags* de tienda, socios y boletería) y `navigation_items`.

- **Depende de:** 0003 (referencia `media`).
- **Crea:**
  - Tipo `nav_location`.
  - Tablas `site_settings` (con la fila `id = 1` ya insertada), `navigation_items`.
- **Verificación específica** (además de la estándar de §0.4):
  - `select shop_enabled, membership_enabled, ticketing_enabled from site_settings;` → los tres `false`.
  - `anon` lee `site_settings`; un `editor` no puede actualizarla; un `admin` sí (§12.2 · Patrocinadores, home).

Archivo: `supabase/migrations/<timestamp>_site_config.sql`

```sql
-- =====================================================================
-- 0004 · configuración del sitio: site_settings y navegación
-- =====================================================================

create type public.nav_location as enum ('header', 'footer', 'legal');

-- Fila única (id = 1)
create table public.site_settings (
  id                  smallint primary key default 1 check (id = 1),
  club_name           text not null default 'platziFC',
  short_name          text not null default 'PFC',
  tagline             text,
  logo_light_media_id uuid references public.media (id) on delete set null,
  logo_dark_media_id  uuid references public.media (id) on delete set null,
  social              jsonb not null default '{}'::jsonb,    -- {instagram, x, tiktok, youtube, facebook}
  contact_email       text,
  contact_phone       text,
  address             text,
  default_seo         jsonb not null default '{}'::jsonb,    -- {title, description, og_media_id}
  shop_enabled        boolean not null default false,
  membership_enabled  boolean not null default false,
  ticketing_enabled   boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create trigger site_settings_set_updated_at before update on public.site_settings
  for each row execute function private.set_updated_at();

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

create table public.navigation_items (
  id            uuid primary key default gen_random_uuid(),
  location      public.nav_location not null,
  label         text not null check (length(btrim(label)) > 0),
  url           text not null check (length(btrim(url)) > 0),
  parent_id     uuid references public.navigation_items (id) on delete cascade,
  position      integer not null default 0,
  is_visible    boolean not null default true,
  opens_new_tab boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index navigation_items_location_idx on public.navigation_items (location, position);

create trigger navigation_items_set_updated_at before update on public.navigation_items
  for each row execute function private.set_updated_at();


-- site_settings: lectura pública; solo admin actualiza (no hay insert/delete)

alter table public.site_settings enable row level security;
revoke all on table public.site_settings from anon, authenticated;
grant select on table public.site_settings to anon;
grant select, update on table public.site_settings to authenticated;


create policy "site_settings: lectura pública"
  on public.site_settings for select to anon, authenticated
  using (true);

create policy "site_settings: admin actualiza"
  on public.site_settings for update to authenticated
  using ((select private.has_role('admin')))
  with check ((select private.has_role('admin')));


-- navigation_items: lectura pública de visibles; admin gestiona

alter table public.navigation_items enable row level security;
revoke all on table public.navigation_items from anon, authenticated;
grant select on table public.navigation_items to anon;
grant select, insert, update, delete on table public.navigation_items to authenticated;


create policy "navigation_items: público lee los visibles"
  on public.navigation_items for select to anon, authenticated
  using (is_visible);

create policy "navigation_items: admin lee todo"
  on public.navigation_items for select to authenticated
  using ((select private.has_role('admin')));

create policy "navigation_items: admin crea"
  on public.navigation_items for insert to authenticated
  with check ((select private.has_role('admin')));
create policy "navigation_items: admin actualiza"
  on public.navigation_items for update to authenticated
  using ((select private.has_role('admin')))
  with check ((select private.has_role('admin')));
create policy "navigation_items: admin elimina"
  on public.navigation_items for delete to authenticated
  using ((select private.has_role('admin')));


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0005 — `content` · F2

**Contenido: noticias, páginas, galerías y revisiones.** Categorías, etiquetas, noticias (con publicación programada por fecha), páginas editables (club y legales), galerías e historial de revisiones.

- **Depende de:** 0003 (`media`).
- **Crea:**
  - Tipo `publish_status`.
  - Tablas `categories`, `tags`, `posts`, `post_tags`, `pages`, `galleries`, `gallery_items`, `content_revisions`.
  - Plantilla A (publicable) en `posts`, `pages`, `galleries`.
- **Verificación específica** (además de la estándar de §0.4):
  - `anon` solo ve noticias con `status='published' and published_at <= now()`: una noticia con fecha futura **aparece sola** cuando llega su hora (no requiere cron).
  - Un `slug` con mayúsculas o espacios → `23514`; `published` sin `published_at` → `23514`.
  - Pruebas de RLS de contenido (§12.2 · Contenido).

Archivo: `supabase/migrations/<timestamp>_content.sql`

```sql
-- =====================================================================
-- 0005 · contenido: categorías, etiquetas, noticias, páginas, galerías y revisiones
-- =====================================================================

create type public.publish_status as enum ('draft', 'published', 'archived');

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        public.slug_text not null unique,
  description text,
  position    integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger categories_set_updated_at before update on public.categories
  for each row execute function private.set_updated_at();

create table public.tags (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       public.slug_text not null unique,
  created_at timestamptz not null default now()
);

create table public.posts (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  slug          public.slug_text not null unique,
  excerpt       text,
  content       jsonb not null default '{}'::jsonb,          -- documento Tiptap
  hero_image_id uuid references public.media (id) on delete set null,
  category_id   uuid references public.categories (id) on delete set null,
  author_id     uuid references auth.users (id) on delete set null default auth.uid(),
  author_name   text,
  status        public.publish_status not null default 'draft',
  published_at  timestamptz,
  is_featured   boolean not null default false,
  seo           jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint posts_published_needs_date check (status <> 'published' or published_at is not null)
);
create index posts_public_idx on public.posts (status, published_at desc);
create index posts_category_idx on public.posts (category_id);
create index posts_featured_idx on public.posts (is_featured) where is_featured;
create trigger posts_set_updated_at before update on public.posts
  for each row execute function private.set_updated_at();

create table public.post_tags (
  post_id uuid not null references public.posts (id) on delete cascade,
  tag_id  uuid not null references public.tags (id) on delete cascade,
  primary key (post_id, tag_id)
);
create index post_tags_tag_idx on public.post_tags (tag_id);

-- Páginas editables: club, legales y genéricas
create table public.pages (
  id           uuid primary key default gen_random_uuid(),
  section      text not null default 'generic' check (section in ('club', 'legal', 'generic')),
  slug         public.slug_text not null,
  title        text not null,
  content      jsonb not null default '{}'::jsonb,
  seo          jsonb not null default '{}'::jsonb,
  status       public.publish_status not null default 'draft',
  published_at timestamptz,
  position     integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (section, slug)
);
create trigger pages_set_updated_at before update on public.pages
  for each row execute function private.set_updated_at();

create table public.galleries (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  slug         public.slug_text not null unique,
  description  text,
  status       public.publish_status not null default 'draft',
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create trigger galleries_set_updated_at before update on public.galleries
  for each row execute function private.set_updated_at();

create table public.gallery_items (
  gallery_id uuid not null references public.galleries (id) on delete cascade,
  media_id   uuid not null references public.media (id) on delete restrict,
  position   integer not null default 0,
  caption    text,
  primary key (gallery_id, media_id)
);

-- Historial de versiones (snapshots que guarda el admin antes de cada cambio)
create table public.content_revisions (
  id          uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('post', 'page', 'match')),
  entity_id   uuid not null,
  snapshot    jsonb not null,
  created_by  uuid references auth.users (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);
create index content_revisions_entity_idx on public.content_revisions (entity_type, entity_id, created_at desc);

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
-- categories, tags: catálogo público; escribe editor

alter table public.categories enable row level security;
revoke all on table public.categories from anon, authenticated;
grant select on table public.categories to anon;
grant select, insert, update, delete on table public.categories to authenticated;
create policy "categories: lectura pública"
  on public.categories for select to anon, authenticated
  using (true);
create policy "categories: el staff crea"
  on public.categories for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "categories: el staff actualiza"
  on public.categories for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "categories: el staff elimina"
  on public.categories for delete to authenticated
  using ((select private.has_role('editor')));



alter table public.tags enable row level security;
revoke all on table public.tags from anon, authenticated;
grant select on table public.tags to anon;
grant select, insert, update, delete on table public.tags to authenticated;
create policy "tags: lectura pública"
  on public.tags for select to anon, authenticated
  using (true);
create policy "tags: el staff crea"
  on public.tags for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "tags: el staff actualiza"
  on public.tags for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "tags: el staff elimina"
  on public.tags for delete to authenticated
  using ((select private.has_role('editor')));


-- posts: público lee solo publicadas con fecha cumplida (resuelve la publicación programada)

alter table public.posts enable row level security;
revoke all on table public.posts from anon, authenticated;
grant select on table public.posts to anon;
grant select, insert, update, delete on table public.posts to authenticated;


create policy "posts: público lee publicadas"
  on public.posts for select to anon, authenticated
  using (status = 'published' and published_at <= now());

create policy "posts: editores leen todo"
  on public.posts for select to authenticated
  using ((select private.has_role('editor')));

create policy "posts: editores crea"
  on public.posts for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "posts: editores actualiza"
  on public.posts for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "posts: editores elimina"
  on public.posts for delete to authenticated
  using ((select private.has_role('editor')));


-- post_tags: hereda la visibilidad de posts

alter table public.post_tags enable row level security;
revoke all on table public.post_tags from anon, authenticated;
grant select on table public.post_tags to anon;
grant select, insert, update, delete on table public.post_tags to authenticated;


create policy "post_tags: hereda la visibilidad de la noticia"
  on public.post_tags for select to anon, authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));

create policy "post_tags: editores crea"
  on public.post_tags for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "post_tags: editores actualiza"
  on public.post_tags for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "post_tags: editores elimina"
  on public.post_tags for delete to authenticated
  using ((select private.has_role('editor')));


-- pages: público lee publicadas

alter table public.pages enable row level security;
revoke all on table public.pages from anon, authenticated;
grant select on table public.pages to anon;
grant select, insert, update, delete on table public.pages to authenticated;


create policy "pages: público lee publicadas"
  on public.pages for select to anon, authenticated
  using (status = 'published');

create policy "pages: editores leen todo"
  on public.pages for select to authenticated
  using ((select private.has_role('editor')));

create policy "pages: editores crea"
  on public.pages for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "pages: editores actualiza"
  on public.pages for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "pages: editores elimina"
  on public.pages for delete to authenticated
  using ((select private.has_role('editor')));


-- galleries / gallery_items

alter table public.galleries enable row level security;
revoke all on table public.galleries from anon, authenticated;
grant select on table public.galleries to anon;
grant select, insert, update, delete on table public.galleries to authenticated;


create policy "galleries: público lee publicadas"
  on public.galleries for select to anon, authenticated
  using (status = 'published');

create policy "galleries: editores leen todo"
  on public.galleries for select to authenticated
  using ((select private.has_role('editor')));

create policy "galleries: editores crea"
  on public.galleries for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "galleries: editores actualiza"
  on public.galleries for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "galleries: editores elimina"
  on public.galleries for delete to authenticated
  using ((select private.has_role('editor')));

alter table public.gallery_items enable row level security;
revoke all on table public.gallery_items from anon, authenticated;
grant select on table public.gallery_items to anon;
grant select, insert, update, delete on table public.gallery_items to authenticated;


create policy "gallery_items: hereda la visibilidad de la galería"
  on public.gallery_items for select to anon, authenticated
  using (exists (select 1 from public.galleries g where g.id = gallery_id));

create policy "gallery_items: editores crea"
  on public.gallery_items for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "gallery_items: editores actualiza"
  on public.gallery_items for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "gallery_items: editores elimina"
  on public.gallery_items for delete to authenticated
  using ((select private.has_role('editor')));


-- content_revisions: solo editores (lectura e inserción)

alter table public.content_revisions enable row level security;
revoke all on table public.content_revisions from anon, authenticated;
grant select, insert on table public.content_revisions to authenticated;


create policy "content_revisions: editores leen"
  on public.content_revisions for select to authenticated
  using ((select private.has_role('editor')));

create policy "content_revisions: editores crean"
  on public.content_revisions for insert to authenticated
  with check ((select private.has_role('editor')));


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0006 — `competition` · F2

**Competencia: temporadas, torneos, equipos y estadios.** Entidades base de la competencia, con una sola temporada actual y un único club propio.

- **Depende de:** 0003 (`media`).
- **Crea:**
  - Tipo `competition_kind`.
  - Tablas `seasons`, `competitions`, `teams`, `venues` (plantilla B).
- **Verificación específica** (además de la estándar de §0.4):
  - Una segunda temporada con `is_current=true` → `23505`; un segundo equipo con `is_own_club=true` → `23505`.

Archivo: `supabase/migrations/<timestamp>_competition.sql`

```sql
-- =====================================================================
-- 0006 · competencia: temporadas, competiciones, equipos y estadios
-- =====================================================================

create type public.competition_kind as enum ('league', 'playoff', 'cup', 'friendly');

create table public.seasons (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  year       smallint not null unique,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index seasons_one_current_idx on public.seasons (is_current) where is_current;
create trigger seasons_set_updated_at before update on public.seasons
  for each row execute function private.set_updated_at();

create table public.competitions (
  id         uuid primary key default gen_random_uuid(),
  season_id  uuid not null references public.seasons (id) on delete restrict,
  name       text not null,
  slug       public.slug_text not null unique,
  kind       public.competition_kind not null default 'league',
  stage      text,
  starts_on  date,
  ends_on    date,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint competitions_dates check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create index competitions_season_idx on public.competitions (season_id);
create trigger competitions_set_updated_at before update on public.competitions
  for each row execute function private.set_updated_at();

create table public.teams (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  short_name     text,
  slug           public.slug_text not null unique,
  crest_media_id uuid references public.media (id) on delete set null,
  city           text,
  is_own_club    boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create unique index teams_one_own_club_idx on public.teams (is_own_club) where is_own_club;
create trigger teams_set_updated_at before update on public.teams
  for each row execute function private.set_updated_at();

create table public.venues (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  slug             public.slug_text not null unique,
  address          text,
  city             text not null default 'Bogotá',
  lat              numeric(9,6) check (lat between -90 and 90),
  lng              numeric(9,6) check (lng between -180 and 180),
  capacity         integer check (capacity > 0),
  how_to_get_there jsonb not null default '{}'::jsonb,
  sections         text[] not null default '{}',     -- nombres de localidades (insumo de F6)
  photo_media_id   uuid references public.media (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger venues_set_updated_at before update on public.venues
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- RLS (plantilla B: lectura pública + escritura de editores)
-- ---------------------------------------------------------------------

-- seasons
alter table public.seasons enable row level security;
revoke all on table public.seasons from anon, authenticated;
grant select on table public.seasons to anon;
grant select, insert, update, delete on table public.seasons to authenticated;
create policy "seasons: lectura pública"
  on public.seasons for select to anon, authenticated
  using (true);
create policy "seasons: el staff crea"
  on public.seasons for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "seasons: el staff actualiza"
  on public.seasons for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "seasons: el staff elimina"
  on public.seasons for delete to authenticated
  using ((select private.has_role('editor')));


-- competitions
alter table public.competitions enable row level security;
revoke all on table public.competitions from anon, authenticated;
grant select on table public.competitions to anon;
grant select, insert, update, delete on table public.competitions to authenticated;
create policy "competitions: lectura pública"
  on public.competitions for select to anon, authenticated
  using (true);
create policy "competitions: el staff crea"
  on public.competitions for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "competitions: el staff actualiza"
  on public.competitions for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "competitions: el staff elimina"
  on public.competitions for delete to authenticated
  using ((select private.has_role('editor')));


-- teams
alter table public.teams enable row level security;
revoke all on table public.teams from anon, authenticated;
grant select on table public.teams to anon;
grant select, insert, update, delete on table public.teams to authenticated;
create policy "teams: lectura pública"
  on public.teams for select to anon, authenticated
  using (true);
create policy "teams: el staff crea"
  on public.teams for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "teams: el staff actualiza"
  on public.teams for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "teams: el staff elimina"
  on public.teams for delete to authenticated
  using ((select private.has_role('editor')));


-- venues
alter table public.venues enable row level security;
revoke all on table public.venues from anon, authenticated;
grant select on table public.venues to anon;
grant select, insert, update, delete on table public.venues to authenticated;
create policy "venues: lectura pública"
  on public.venues for select to anon, authenticated
  using (true);
create policy "venues: el staff crea"
  on public.venues for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "venues: el staff actualiza"
  on public.venues for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "venues: el staff elimina"
  on public.venues for delete to authenticated
  using ((select private.has_role('editor')));


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0007 — `squad` · F2

**Plantel: jugadores, dorsales y cuerpo técnico.** Jugadores (visibles solo los activos para el público), dorsal único por temporada, staff técnico y relación con noticias.

- **Depende de:** 0005, 0006.
- **Crea:**
  - Tipo `player_position`.
  - Tablas `players`, `player_seasons`, `staff_members`, `post_players`.
- **Verificación específica** (además de la estándar de §0.4):
  - Dorsal repetido en una temporada → `23505`.
  - `anon` no ve jugadores con `is_active=false`; un `editor` sí.

Archivo: `supabase/migrations/<timestamp>_squad.sql`

```sql
-- =====================================================================
-- 0007 · plantel: jugadores, dorsales por temporada, cuerpo técnico
-- =====================================================================

create type public.player_position as enum ('GK', 'DF', 'MF', 'FW');

create table public.players (
  id                uuid primary key default gen_random_uuid(),
  full_name         text not null,
  nickname          text,
  slug              public.slug_text not null unique,
  position          public.player_position not null,
  portrait_media_id uuid references public.media (id) on delete set null,
  action_media_id   uuid references public.media (id) on delete set null,
  birth_date        date,
  birth_place       text,
  nationality       text not null default 'Colombia',
  height_cm         smallint check (height_cm between 120 and 230),
  foot              text check (foot in ('right', 'left', 'both')),
  bio               jsonb not null default '{}'::jsonb,
  socials           jsonb not null default '{}'::jsonb,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index players_active_position_idx on public.players (is_active, position);
create trigger players_set_updated_at before update on public.players
  for each row execute function private.set_updated_at();

create table public.player_seasons (
  player_id    uuid not null references public.players (id) on delete cascade,
  season_id    uuid not null references public.seasons (id) on delete cascade,
  shirt_number smallint not null check (shirt_number between 1 and 99),
  primary key (player_id, season_id),
  unique (season_id, shirt_number)
);

create table public.staff_members (
  id             uuid primary key default gen_random_uuid(),
  full_name      text not null,
  role           text not null check (role in (
                   'head_coach', 'assistant_coach', 'fitness_coach', 'goalkeeper_coach',
                   'physio', 'doctor', 'team_manager', 'other')),
  photo_media_id uuid references public.media (id) on delete set null,
  bio            jsonb not null default '{}'::jsonb,
  position       integer not null default 0,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger staff_members_set_updated_at before update on public.staff_members
  for each row execute function private.set_updated_at();

create table public.post_players (
  post_id   uuid not null references public.posts (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  primary key (post_id, player_id)
);
create index post_players_player_idx on public.post_players (player_id);

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
-- players: público lee activos; editores leen todos y escriben

alter table public.players enable row level security;
revoke all on table public.players from anon, authenticated;
grant select on table public.players to anon;
grant select, insert, update, delete on table public.players to authenticated;


create policy "players: público lee activos"
  on public.players for select to anon, authenticated
  using (is_active);

create policy "players: editores leen todos"
  on public.players for select to authenticated
  using ((select private.has_role('editor')));

create policy "players: editores crea"
  on public.players for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "players: editores actualiza"
  on public.players for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "players: editores elimina"
  on public.players for delete to authenticated
  using ((select private.has_role('editor')));


-- player_seasons: hereda la visibilidad de players

alter table public.player_seasons enable row level security;
revoke all on table public.player_seasons from anon, authenticated;
grant select on table public.player_seasons to anon;
grant select, insert, update, delete on table public.player_seasons to authenticated;


create policy "player_seasons: hereda la visibilidad del jugador"
  on public.player_seasons for select to anon, authenticated
  using (exists (select 1 from public.players p where p.id = player_id));

create policy "player_seasons: editores crea"
  on public.player_seasons for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "player_seasons: editores actualiza"
  on public.player_seasons for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "player_seasons: editores elimina"
  on public.player_seasons for delete to authenticated
  using ((select private.has_role('editor')));


-- staff_members: público lee activos

alter table public.staff_members enable row level security;
revoke all on table public.staff_members from anon, authenticated;
grant select on table public.staff_members to anon;
grant select, insert, update, delete on table public.staff_members to authenticated;


create policy "staff_members: público lee activos"
  on public.staff_members for select to anon, authenticated
  using (is_active);

create policy "staff_members: editores leen todos"
  on public.staff_members for select to authenticated
  using ((select private.has_role('editor')));

create policy "staff_members: editores crea"
  on public.staff_members for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "staff_members: editores actualiza"
  on public.staff_members for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "staff_members: editores elimina"
  on public.staff_members for delete to authenticated
  using ((select private.has_role('editor')));


-- post_players: hereda de posts (y de players)

alter table public.post_players enable row level security;
revoke all on table public.post_players from anon, authenticated;
grant select on table public.post_players to anon;
grant select, insert, update, delete on table public.post_players to authenticated;


create policy "post_players: hereda la visibilidad de la noticia"
  on public.post_players for select to anon, authenticated
  using (exists (select 1 from public.posts p where p.id = post_id) and exists (select 1 from public.players pl where pl.id = player_id));

create policy "post_players: editores crea"
  on public.post_players for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "post_players: editores actualiza"
  on public.post_players for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "post_players: editores elimina"
  on public.post_players for delete to authenticated
  using ((select private.has_role('editor')));


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0008 — `matches` · F2

**Partidos: alineaciones y eventos.** Partidos con estado y marcador, alineaciones, eventos (goles, tarjetas, cambios) y validaciones por trigger.

- **Depende de:** 0005 (galerías), 0006, 0007.
- **Crea:**
  - Tipos `match_status`, `match_event_kind`.
  - Tablas `matches`, `match_lineups`, `match_events`, `post_matches`.
  - Triggers `validate_match_teams` (siempre juega platziFC) y `validate_match_event` (el jugador debe estar alineado).
- **Verificación específica** (además de la estándar de §0.4):
  - Un partido sin el club propio → `23514`; un partido `finished` sin marcador → `23514`.
  - Un evento de un jugador que no está en `match_lineups` → `23514`.
  - `anon` no ve partidos con `is_published=false`.

Archivo: `supabase/migrations/<timestamp>_matches.sql`

```sql
-- =====================================================================
-- 0008 · partidos: matches, alineaciones y eventos
-- =====================================================================

create type public.match_status as enum ('scheduled', 'live', 'finished', 'postponed', 'suspended');
create type public.match_event_kind as enum (
  'goal', 'own_goal', 'penalty_goal', 'yellow', 'red', 'sub_in', 'sub_out'
);

create table public.matches (
  id             uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete restrict,
  round          text,                                              -- p. ej. 'Fecha 5'
  home_team_id   uuid not null references public.teams (id) on delete restrict,
  away_team_id   uuid not null references public.teams (id) on delete restrict,
  venue_id       uuid references public.venues (id) on delete set null,
  kickoff_at     timestamptz not null,                              -- UTC; se muestra en America/Bogota
  status         public.match_status not null default 'scheduled',
  home_score     smallint check (home_score >= 0),
  away_score     smallint check (away_score >= 0),
  slug           public.slug_text not null unique,                  -- p. ej. platzifc-vs-sabana-fc-2027-02-14
  preview        jsonb not null default '{}'::jsonb,
  report         jsonb not null default '{}'::jsonb,
  gallery_id     uuid references public.galleries (id) on delete set null,
  video_url      text,
  ticket_url     text,                                              -- boletería externa (mientras no exista F6)
  is_published   boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint matches_teams_differ check (home_team_id <> away_team_id),
  constraint matches_scores_pair check ((home_score is null) = (away_score is null)),
  constraint matches_finished_has_score check (status <> 'finished' or home_score is not null)
);
create index matches_kickoff_idx on public.matches (kickoff_at);
create index matches_competition_idx on public.matches (competition_id, kickoff_at);
create index matches_public_idx on public.matches (is_published, kickoff_at);
create trigger matches_set_updated_at before update on public.matches
  for each row execute function private.set_updated_at();

-- Todo partido debe incluir al club propio (platziFC) exactamente una vez
create or replace function private.validate_match_teams()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_own integer;
begin
  select count(*) into v_own
  from public.teams t
  where t.id in (new.home_team_id, new.away_team_id) and t.is_own_club;
  if v_own <> 1 then
    raise exception 'El partido debe incluir al club propio (platziFC) exactamente una vez'
      using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger matches_validate_teams
  before insert or update of home_team_id, away_team_id on public.matches
  for each row execute function private.validate_match_teams();

create table public.match_lineups (
  id           uuid primary key default gen_random_uuid(),
  match_id     uuid not null references public.matches (id) on delete cascade,
  player_id    uuid not null references public.players (id) on delete restrict,
  is_starter   boolean not null default true,
  shirt_number smallint check (shirt_number between 1 and 99),
  unique (match_id, player_id)
);
create index match_lineups_player_idx on public.match_lineups (player_id);

create table public.match_events (
  id               uuid primary key default gen_random_uuid(),
  match_id         uuid not null references public.matches (id) on delete cascade,
  minute           smallint not null check (minute between 0 and 130),
  extra_minute     smallint not null default 0 check (extra_minute between 0 and 30),
  kind             public.match_event_kind not null,
  team_id          uuid not null references public.teams (id) on delete restrict,
  player_id        uuid references public.players (id) on delete restrict,   -- jugador de platziFC
  player_name      text,                                                      -- jugador rival (sin ficha)
  assist_player_id uuid references public.players (id) on delete restrict,
  created_at       timestamptz not null default now(),
  constraint match_events_has_player check (player_id is not null or player_name is not null)
);
create index match_events_match_idx on public.match_events (match_id, minute);
create index match_events_player_idx on public.match_events (player_id);

-- Los jugadores de platziFC de un evento deben estar en la alineación del partido
create or replace function private.validate_match_event()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.player_id is not null and not exists (
    select 1 from public.match_lineups l where l.match_id = new.match_id and l.player_id = new.player_id
  ) then
    raise exception 'El jugador del evento no está en la alineación del partido'
      using errcode = '23514';
  end if;
  if new.assist_player_id is not null and not exists (
    select 1 from public.match_lineups l where l.match_id = new.match_id and l.player_id = new.assist_player_id
  ) then
    raise exception 'El asistente no está en la alineación del partido'
      using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger match_events_validate
  before insert or update on public.match_events
  for each row execute function private.validate_match_event();

create table public.post_matches (
  post_id  uuid not null references public.posts (id) on delete cascade,
  match_id uuid not null references public.matches (id) on delete cascade,
  primary key (post_id, match_id)
);
create index post_matches_match_idx on public.post_matches (match_id);

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
-- matches: público lee los publicados; editores leen todos y escriben

alter table public.matches enable row level security;
revoke all on table public.matches from anon, authenticated;
grant select on table public.matches to anon;
grant select, insert, update, delete on table public.matches to authenticated;


create policy "matches: público lee publicados"
  on public.matches for select to anon, authenticated
  using (is_published);

create policy "matches: editores leen todos"
  on public.matches for select to authenticated
  using ((select private.has_role('editor')));

create policy "matches: editores crea"
  on public.matches for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "matches: editores actualiza"
  on public.matches for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "matches: editores elimina"
  on public.matches for delete to authenticated
  using ((select private.has_role('editor')));


-- match_lineups: hereda la visibilidad del partido

alter table public.match_lineups enable row level security;
revoke all on table public.match_lineups from anon, authenticated;
grant select on table public.match_lineups to anon;
grant select, insert, update, delete on table public.match_lineups to authenticated;


create policy "match_lineups: hereda la visibilidad del partido"
  on public.match_lineups for select to anon, authenticated
  using (exists (select 1 from public.matches m where m.id = match_id));

create policy "match_lineups: editores crea"
  on public.match_lineups for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "match_lineups: editores actualiza"
  on public.match_lineups for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "match_lineups: editores elimina"
  on public.match_lineups for delete to authenticated
  using ((select private.has_role('editor')));


-- match_events: hereda la visibilidad del partido

alter table public.match_events enable row level security;
revoke all on table public.match_events from anon, authenticated;
grant select on table public.match_events to anon;
grant select, insert, update, delete on table public.match_events to authenticated;


create policy "match_events: hereda la visibilidad del partido"
  on public.match_events for select to anon, authenticated
  using (exists (select 1 from public.matches m where m.id = match_id));

create policy "match_events: editores crea"
  on public.match_events for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "match_events: editores actualiza"
  on public.match_events for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "match_events: editores elimina"
  on public.match_events for delete to authenticated
  using ((select private.has_role('editor')));


-- post_matches: hereda de posts y matches

alter table public.post_matches enable row level security;
revoke all on table public.post_matches from anon, authenticated;
grant select on table public.post_matches to anon;
grant select, insert, update, delete on table public.post_matches to authenticated;


create policy "post_matches: hereda la visibilidad de noticia y partido"
  on public.post_matches for select to anon, authenticated
  using (exists (select 1 from public.posts p where p.id = post_id) and exists (select 1 from public.matches m where m.id = match_id));

create policy "post_matches: editores crea"
  on public.post_matches for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "post_matches: editores actualiza"
  on public.post_matches for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "post_matches: editores elimina"
  on public.post_matches for delete to authenticated
  using ((select private.has_role('editor')));


-- Funciones de private: nadie del cliente las ejecuta (solo los helpers de RLS)
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.has_role(public.app_role) to authenticated, service_role;
grant execute on function private.has_any_role(public.app_role[]) to authenticated, service_role;


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0009 — `standings` · F2

**Tabla de posiciones.** Tabla por competencia y fase, con `goal_diff` generado y la restricción `PJ = G + E + P`.

- **Depende de:** 0006.
- **Crea:**
  - Tablas `standings`, `standing_rows`.
- **Verificación específica** (además de la estándar de §0.4):
  - `goal_diff` se calcula solo.
  - Una fila con `played` ≠ `won+drawn+lost` → `23514`.

Archivo: `supabase/migrations/<timestamp>_standings.sql`

```sql
-- =====================================================================
-- 0009 · tabla de posiciones
-- =====================================================================

create table public.standings (
  id             uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete cascade,
  stage          text not null default 'general',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),    -- "Actualizado el …" en la web
  unique (competition_id, stage)
);
create trigger standings_set_updated_at before update on public.standings
  for each row execute function private.set_updated_at();

create table public.standing_rows (
  id            uuid primary key default gen_random_uuid(),
  standing_id   uuid not null references public.standings (id) on delete cascade,
  team_id       uuid not null references public.teams (id) on delete restrict,
  played        smallint not null default 0 check (played >= 0),
  won           smallint not null default 0 check (won >= 0),
  drawn         smallint not null default 0 check (drawn >= 0),
  lost          smallint not null default 0 check (lost >= 0),
  goals_for     smallint not null default 0 check (goals_for >= 0),
  goals_against smallint not null default 0 check (goals_against >= 0),
  goal_diff     integer generated always as (goals_for - goals_against) stored,
  points        smallint not null default 0 check (points >= 0),
  form          text[] not null default '{}',            -- últimos resultados: W / D / L
  unique (standing_id, team_id),
  constraint standing_rows_played check (played = won + drawn + lost)
);
create index standing_rows_standing_idx on public.standing_rows (standing_id);

-- ---------------------------------------------------------------------
-- RLS (plantilla B)
-- ---------------------------------------------------------------------

alter table public.standings enable row level security;
revoke all on table public.standings from anon, authenticated;
grant select on table public.standings to anon;
grant select, insert, update, delete on table public.standings to authenticated;
create policy "standings: lectura pública"
  on public.standings for select to anon, authenticated
  using (true);
create policy "standings: el staff crea"
  on public.standings for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "standings: el staff actualiza"
  on public.standings for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "standings: el staff elimina"
  on public.standings for delete to authenticated
  using ((select private.has_role('editor')));


alter table public.standing_rows enable row level security;
revoke all on table public.standing_rows from anon, authenticated;
grant select on table public.standing_rows to anon;
grant select, insert, update, delete on table public.standing_rows to authenticated;
create policy "standing_rows: lectura pública"
  on public.standing_rows for select to anon, authenticated
  using (true);
create policy "standing_rows: el staff crea"
  on public.standing_rows for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "standing_rows: el staff actualiza"
  on public.standing_rows for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "standing_rows: el staff elimina"
  on public.standing_rows for delete to authenticated
  using ((select private.has_role('editor')));


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0010 — `sponsors_leads` · F2

**Patrocinadores y leads comerciales.** Patrocinadores con vigencia (hora de Bogotá) y bandeja de leads del formulario "Sé patrocinador".

- **Depende de:** 0003 (`media`).
- **Crea:**
  - Tipos `sponsor_tier`, `lead_status`.
  - Tablas `sponsors`, `sponsor_leads` (plantilla D).
- **Verificación específica** (además de la estándar de §0.4):
  - `anon` ve solo patrocinadores activos con `starts_on <= hoy <= ends_on` (vencidos, futuros e inactivos ocultos).
  - `anon` no puede leer ni insertar en `sponsor_leads` (`42501`); lo inserta el servidor.

Archivo: `supabase/migrations/<timestamp>_sponsors_leads.sql`

```sql
-- =====================================================================
-- 0010 · patrocinadores y leads comerciales
-- =====================================================================

create type public.sponsor_tier as enum ('main', 'official', 'partner');
create type public.lead_status as enum ('new', 'contacted', 'qualified', 'won', 'lost');

create table public.sponsors (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null,
  slug                public.slug_text not null unique,
  tier                public.sponsor_tier not null default 'partner',
  logo_light_media_id uuid references public.media (id) on delete set null,
  logo_dark_media_id  uuid references public.media (id) on delete set null,
  url                 text,
  position            integer not null default 0,
  starts_on           date,
  ends_on             date,
  is_active           boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint sponsors_dates check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create trigger sponsors_set_updated_at before update on public.sponsors
  for each row execute function private.set_updated_at();

-- Leads del formulario "Sé patrocinador": los inserta SOLO el servidor (clave secreta)
create table public.sponsor_leads (
  id           uuid primary key default gen_random_uuid(),
  company      text not null,
  contact_name text not null,
  email        text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone        text,
  message      text,
  consent_at   timestamptz not null,
  status       public.lead_status not null default 'new',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index sponsor_leads_status_idx on public.sponsor_leads (status, created_at desc);
create trigger sponsor_leads_set_updated_at before update on public.sponsor_leads
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
-- sponsors: público lee activos y vigentes (fecha en America/Bogota); commercial gestiona

alter table public.sponsors enable row level security;
revoke all on table public.sponsors from anon, authenticated;
grant select on table public.sponsors to anon;
grant select, insert, update, delete on table public.sponsors to authenticated;


create policy "sponsors: público lee activos y vigentes"
  on public.sponsors for select to anon, authenticated
  using (is_active
    and (starts_on is null or starts_on <= (now() at time zone 'America/Bogota')::date)
    and (ends_on is null or ends_on >= (now() at time zone 'America/Bogota')::date));

create policy "sponsors: comercial lee todos"
  on public.sponsors for select to authenticated
  using ((select private.has_role('commercial')));

create policy "sponsors: comercial crea"
  on public.sponsors for insert to authenticated
  with check ((select private.has_role('commercial')));
create policy "sponsors: comercial actualiza"
  on public.sponsors for update to authenticated
  using ((select private.has_role('commercial')))
  with check ((select private.has_role('commercial')));
create policy "sponsors: comercial elimina"
  on public.sponsors for delete to authenticated
  using ((select private.has_role('commercial')));


-- sponsor_leads (plantilla D): sin acceso de anon; commercial lee, cambia el estado y elimina

alter table public.sponsor_leads enable row level security;
revoke all on table public.sponsor_leads from anon, authenticated;
grant select, delete on table public.sponsor_leads to authenticated;
grant update (status) on table public.sponsor_leads to authenticated;


create policy "sponsor_leads: comercial lee"
  on public.sponsor_leads for select to authenticated
  using ((select private.has_role('commercial')));

create policy "sponsor_leads: comercial actualiza el estado"
  on public.sponsor_leads for update to authenticated
  using ((select private.has_role('commercial')))
  with check ((select private.has_role('commercial')));

create policy "sponsor_leads: comercial elimina"
  on public.sponsor_leads for delete to authenticated
  using ((select private.has_role('commercial')));


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0011 — `home` · F2

**Home por secciones y banner de alerta.** Secciones configurables de la home y banners de alerta con ventana de vigencia.

- **Depende de:** 0001.
- **Crea:**
  - Tipos `home_section_kind`, `alert_level`.
  - Tablas `home_sections`, `alert_banners`.
- **Verificación específica** (además de la estándar de §0.4):
  - `anon` ve solo las secciones habilitadas y los banners activos dentro de su ventana.

Archivo: `supabase/migrations/<timestamp>_home.sql`

```sql
-- =====================================================================
-- 0011 · home por secciones y banner de alerta
-- =====================================================================

create type public.home_section_kind as enum (
  'next_match', 'latest_result', 'news_grid', 'sponsor_strip', 'standings_mini', 'cta'
);
create type public.alert_level as enum ('info', 'warning', 'critical');

create table public.home_sections (
  id         uuid primary key default gen_random_uuid(),
  kind       public.home_section_kind not null,
  title      text,
  position   integer not null default 0,
  is_enabled boolean not null default true,
  config     jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index home_sections_position_idx on public.home_sections (position);
create trigger home_sections_set_updated_at before update on public.home_sections
  for each row execute function private.set_updated_at();

create table public.alert_banners (
  id         uuid primary key default gen_random_uuid(),
  message    text not null,
  level      public.alert_level not null default 'info',
  url        text,
  starts_at  timestamptz,
  ends_at    timestamptz,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint alert_banners_dates check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create trigger alert_banners_set_updated_at before update on public.alert_banners
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
-- home_sections: público lee las habilitadas; editores gestionan

alter table public.home_sections enable row level security;
revoke all on table public.home_sections from anon, authenticated;
grant select on table public.home_sections to anon;
grant select, insert, update, delete on table public.home_sections to authenticated;


create policy "home_sections: público lee las habilitadas"
  on public.home_sections for select to anon, authenticated
  using (is_enabled);

create policy "home_sections: editores leen todas"
  on public.home_sections for select to authenticated
  using ((select private.has_role('editor')));

create policy "home_sections: editores crea"
  on public.home_sections for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "home_sections: editores actualiza"
  on public.home_sections for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "home_sections: editores elimina"
  on public.home_sections for delete to authenticated
  using ((select private.has_role('editor')));


-- alert_banners: público lee los activos y vigentes

alter table public.alert_banners enable row level security;
revoke all on table public.alert_banners from anon, authenticated;
grant select on table public.alert_banners to anon;
grant select, insert, update, delete on table public.alert_banners to authenticated;


create policy "alert_banners: público lee activos y vigentes"
  on public.alert_banners for select to anon, authenticated
  using (is_active
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at > now()));

create policy "alert_banners: editores leen todos"
  on public.alert_banners for select to authenticated
  using ((select private.has_role('editor')));

create policy "alert_banners: editores crea"
  on public.alert_banners for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "alert_banners: editores actualiza"
  on public.alert_banners for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));
create policy "alert_banners: editores elimina"
  on public.alert_banners for delete to authenticated
  using ((select private.has_role('editor')));


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0012 — `community` · F2

**Comunidad: contacto y newsletter.** Bandeja de mensajes de contacto y suscriptores del newsletter con doble opt‑in (token solo como hash).

- **Depende de:** 0001.
- **Crea:**
  - Tipos `contact_category`, `message_status`, `newsletter_status`.
  - Tablas `contact_messages`, `newsletter_subscribers` (plantilla D, `email` en `citext`).
- **Verificación específica** (además de la estándar de §0.4):
  - `anon` no puede insertar ni leer (`42501`).
  - Email inválido → `23514`; email repetido con otra capitalización → `23505`.
  - `editor` y `commercial` cambian solo la columna `status`.

Archivo: `supabase/migrations/<timestamp>_community.sql`

```sql
-- =====================================================================
-- 0012 · comunidad: mensajes de contacto y newsletter
-- =====================================================================

create type public.contact_category as enum ('general', 'press', 'commercial', 'members');
create type public.message_status as enum ('new', 'read', 'answered', 'archived');
create type public.newsletter_status as enum ('pending', 'confirmed', 'unsubscribed');

-- Los inserta SOLO el servidor (clave secreta) tras validar Turnstile + rate limit + Zod
create table public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  category   public.contact_category not null default 'general',
  name       text not null,
  email      text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone      text,
  message    text not null check (length(btrim(message)) > 0),
  consent_at timestamptz not null,
  ip_hash    text,                      -- hash de la IP (no se guarda la IP)
  status     public.message_status not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index contact_messages_status_idx on public.contact_messages (status, created_at desc);
create trigger contact_messages_set_updated_at before update on public.contact_messages
  for each row execute function private.set_updated_at();

-- Doble opt-in: el token se guarda solo como hash SHA-256
create table public.newsletter_subscribers (
  id                   uuid primary key default gen_random_uuid(),
  email                extensions.citext not null unique,
  status               public.newsletter_status not null default 'pending',
  confirm_token_hash   text,
  token_expires_at     timestamptz,
  consent_at           timestamptz not null,
  consent_text_version text not null,
  ip_hash              text,
  confirmed_at         timestamptz,
  unsubscribed_at      timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index newsletter_status_idx on public.newsletter_subscribers (status);
create trigger newsletter_subscribers_set_updated_at before update on public.newsletter_subscribers
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- RLS (plantilla D: bandejas de formularios públicos)
-- ---------------------------------------------------------------------
-- contact_messages: editor y commercial leen y cambian el estado; admin elimina

alter table public.contact_messages enable row level security;
revoke all on table public.contact_messages from anon, authenticated;
grant select, delete on table public.contact_messages to authenticated;
grant update (status) on table public.contact_messages to authenticated;


create policy "contact_messages: editor y comercial leen"
  on public.contact_messages for select to authenticated
  using ((select private.has_any_role(array['editor', 'commercial']::public.app_role[])));

create policy "contact_messages: editor y comercial actualizan el estado"
  on public.contact_messages for update to authenticated
  using ((select private.has_any_role(array['editor', 'commercial']::public.app_role[])))
  with check ((select private.has_any_role(array['editor', 'commercial']::public.app_role[])));

create policy "contact_messages: admin elimina"
  on public.contact_messages for delete to authenticated
  using ((select private.has_role('admin')));


-- newsletter_subscribers: editores leen (exportar CSV); admin elimina; el alta/baja es del servidor

alter table public.newsletter_subscribers enable row level security;
revoke all on table public.newsletter_subscribers from anon, authenticated;
grant select, delete on table public.newsletter_subscribers to authenticated;


create policy "newsletter_subscribers: editores leen"
  on public.newsletter_subscribers for select to authenticated
  using ((select private.has_role('editor')));

create policy "newsletter_subscribers: admin elimina"
  on public.newsletter_subscribers for delete to authenticated
  using ((select private.has_role('admin')));


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0013 — `shop_catalog` · F4

**Tienda: catálogo, envíos, cupones y direcciones.** Catálogo de productos con variantes e inventario, imágenes, zonas de envío, cupones y direcciones del hincha.

- **Depende de:** 0003 (`media`), 0001. Decisiones: moneda COP, IVA incluido (19 % por defecto).
- **Crea:**
  - Tipo `coupon_kind`.
  - Tablas `customer_addresses`, `product_categories`, `products`, `product_images`, `product_variants`, `shipping_zones`, `coupons`.
- **Verificación específica** (además de la estándar de §0.4):
  - `anon` ve productos y variantes **activos** y zonas de envío activas, pero **no** cupones (`42501`).
  - Cada hincha ve y edita solo sus direcciones.

Archivo: `supabase/migrations/<timestamp>_shop_catalog.sql`

```sql
-- =====================================================================
-- 0013 · tienda (F4): catálogo, variantes, envíos, cupones y direcciones
-- =====================================================================

create type public.coupon_kind as enum ('percent', 'fixed');

-- Direcciones de envío del hincha (propias)
create table public.customer_addresses (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade default auth.uid(),
  label          text,
  recipient_name text not null,
  phone          text,
  department     text not null,
  city           text not null,
  address_line   text not null,
  notes          text,
  is_default     boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index customer_addresses_user_idx on public.customer_addresses (user_id);
create unique index customer_addresses_one_default_idx on public.customer_addresses (user_id) where is_default;
create trigger customer_addresses_set_updated_at before update on public.customer_addresses
  for each row execute function private.set_updated_at();

create table public.product_categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       public.slug_text not null unique,
  position   integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger product_categories_set_updated_at before update on public.product_categories
  for each row execute function private.set_updated_at();

-- Precios en centavos de COP, IVA incluido
create table public.products (
  id                          uuid primary key default gen_random_uuid(),
  category_id                 uuid references public.product_categories (id) on delete set null,
  name                        text not null,
  slug                        public.slug_text not null unique,
  description                 jsonb not null default '{}'::jsonb,
  price_cents                 bigint not null check (price_cents >= 0),
  vat_rate                    numeric(4,2) not null default 19.00 check (vat_rate between 0 and 100),
  is_personalizable           boolean not null default false,
  personalization_price_cents bigint not null default 0 check (personalization_price_cents >= 0),
  member_discount_eligible    boolean not null default true,
  is_active                   boolean not null default true,
  position                    integer not null default 0,
  seo                         jsonb not null default '{}'::jsonb,
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now()
);
create index products_active_idx on public.products (is_active, position);
create index products_category_idx on public.products (category_id);
create trigger products_set_updated_at before update on public.products
  for each row execute function private.set_updated_at();

create table public.product_images (
  product_id uuid not null references public.products (id) on delete cascade,
  media_id   uuid not null references public.media (id) on delete restrict,
  position   integer not null default 0,
  primary key (product_id, media_id)
);

create table public.product_variants (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  sku         text not null unique,
  name        text not null,                                  -- p. ej. 'M · Hincha'
  attributes  jsonb not null default '{}'::jsonb,             -- {size, color, version}
  price_cents bigint check (price_cents >= 0),                -- null = usa el del producto
  stock       integer not null default 0 check (stock >= 0),
  is_active   boolean not null default true,
  position    integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index product_variants_product_idx on public.product_variants (product_id);
create trigger product_variants_set_updated_at before update on public.product_variants
  for each row execute function private.set_updated_at();

create table public.shipping_zones (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  departments     text[] not null default '{}',               -- vacío = resto del país
  price_cents     bigint not null default 0 check (price_cents >= 0),
  free_over_cents bigint check (free_over_cents >= 0),
  estimated_days  text,
  is_pickup       boolean not null default false,
  is_active       boolean not null default true,
  position        integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create trigger shipping_zones_set_updated_at before update on public.shipping_zones
  for each row execute function private.set_updated_at();

create table public.coupons (
  id              uuid primary key default gen_random_uuid(),
  code            extensions.citext not null unique,
  kind            public.coupon_kind not null,
  value           bigint not null check (value > 0),           -- % (1-100) o centavos
  min_order_cents bigint not null default 0 check (min_order_cents >= 0),
  max_uses        integer check (max_uses > 0),
  uses_count      integer not null default 0 check (uses_count >= 0),
  starts_at       timestamptz,
  ends_at         timestamptz,
  members_only    boolean not null default false,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint coupons_percent_range check (kind <> 'percent' or value <= 100)
);
create trigger coupons_set_updated_at before update on public.coupons
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
-- customer_addresses: solo el dueño

alter table public.customer_addresses enable row level security;
revoke all on table public.customer_addresses from anon, authenticated;
grant select, insert, update, delete on table public.customer_addresses to authenticated;


create policy "customer_addresses: el dueño lee"
  on public.customer_addresses for select to authenticated
  using (user_id = (select auth.uid()));
create policy "customer_addresses: el dueño crea"
  on public.customer_addresses for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "customer_addresses: el dueño actualiza"
  on public.customer_addresses for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "customer_addresses: el dueño elimina"
  on public.customer_addresses for delete to authenticated
  using (user_id = (select auth.uid()));


-- product_categories / products: público lee activos; comercial gestiona

alter table public.product_categories enable row level security;
revoke all on table public.product_categories from anon, authenticated;
grant select on table public.product_categories to anon;
grant select, insert, update, delete on table public.product_categories to authenticated;


create policy "product_categories: público lee activos"
  on public.product_categories for select to anon, authenticated
  using (is_active);

create policy "product_categories: comercial lee todo"
  on public.product_categories for select to authenticated
  using ((select private.has_role('commercial')));

create policy "product_categories: comercial crea"
  on public.product_categories for insert to authenticated
  with check ((select private.has_role('commercial')));
create policy "product_categories: comercial actualiza"
  on public.product_categories for update to authenticated
  using ((select private.has_role('commercial')))
  with check ((select private.has_role('commercial')));
create policy "product_categories: comercial elimina"
  on public.product_categories for delete to authenticated
  using ((select private.has_role('commercial')));



alter table public.products enable row level security;
revoke all on table public.products from anon, authenticated;
grant select on table public.products to anon;
grant select, insert, update, delete on table public.products to authenticated;


create policy "products: público lee activos"
  on public.products for select to anon, authenticated
  using (is_active);

create policy "products: comercial lee todo"
  on public.products for select to authenticated
  using ((select private.has_role('commercial')));

create policy "products: comercial crea"
  on public.products for insert to authenticated
  with check ((select private.has_role('commercial')));
create policy "products: comercial actualiza"
  on public.products for update to authenticated
  using ((select private.has_role('commercial')))
  with check ((select private.has_role('commercial')));
create policy "products: comercial elimina"
  on public.products for delete to authenticated
  using ((select private.has_role('commercial')));



-- product_images: hereda la visibilidad del producto

alter table public.product_images enable row level security;
revoke all on table public.product_images from anon, authenticated;
grant select on table public.product_images to anon;
grant select, insert, update, delete on table public.product_images to authenticated;


create policy "product_images: hereda la visibilidad del producto"
  on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));

create policy "product_images: comercial crea"
  on public.product_images for insert to authenticated
  with check ((select private.has_role('commercial')));
create policy "product_images: comercial actualiza"
  on public.product_images for update to authenticated
  using ((select private.has_role('commercial')))
  with check ((select private.has_role('commercial')));
create policy "product_images: comercial elimina"
  on public.product_images for delete to authenticated
  using ((select private.has_role('commercial')));


-- product_variants: público lee las activas de productos visibles

alter table public.product_variants enable row level security;
revoke all on table public.product_variants from anon, authenticated;
grant select on table public.product_variants to anon;
grant select, insert, update, delete on table public.product_variants to authenticated;


create policy "product_variants: público lee las activas"
  on public.product_variants for select to anon, authenticated
  using (is_active and exists (select 1 from public.products p where p.id = product_id));

create policy "product_variants: comercial lee todas"
  on public.product_variants for select to authenticated
  using ((select private.has_role('commercial')));

create policy "product_variants: comercial crea"
  on public.product_variants for insert to authenticated
  with check ((select private.has_role('commercial')));
create policy "product_variants: comercial actualiza"
  on public.product_variants for update to authenticated
  using ((select private.has_role('commercial')))
  with check ((select private.has_role('commercial')));
create policy "product_variants: comercial elimina"
  on public.product_variants for delete to authenticated
  using ((select private.has_role('commercial')));


-- shipping_zones: público lee activas

alter table public.shipping_zones enable row level security;
revoke all on table public.shipping_zones from anon, authenticated;
grant select on table public.shipping_zones to anon;
grant select, insert, update, delete on table public.shipping_zones to authenticated;


create policy "shipping_zones: público lee activas"
  on public.shipping_zones for select to anon, authenticated
  using (is_active);

create policy "shipping_zones: comercial lee todas"
  on public.shipping_zones for select to authenticated
  using ((select private.has_role('commercial')));

create policy "shipping_zones: comercial crea"
  on public.shipping_zones for insert to authenticated
  with check ((select private.has_role('commercial')));
create policy "shipping_zones: comercial actualiza"
  on public.shipping_zones for update to authenticated
  using ((select private.has_role('commercial')))
  with check ((select private.has_role('commercial')));
create policy "shipping_zones: comercial elimina"
  on public.shipping_zones for delete to authenticated
  using ((select private.has_role('commercial')));


-- coupons: solo comercial (la validación del cupón la hace el servidor)

alter table public.coupons enable row level security;
revoke all on table public.coupons from anon, authenticated;
grant select, insert, update, delete on table public.coupons to authenticated;


create policy "coupons: comercial lee"
  on public.coupons for select to authenticated
  using ((select private.has_role('commercial')));

create policy "coupons: comercial crea"
  on public.coupons for insert to authenticated
  with check ((select private.has_role('commercial')));
create policy "coupons: comercial actualiza"
  on public.coupons for update to authenticated
  using ((select private.has_role('commercial')))
  with check ((select private.has_role('commercial')));
create policy "coupons: comercial elimina"
  on public.coupons for delete to authenticated
  using ((select private.has_role('commercial')));


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0014 — `orders_payments` · F4

**Pedidos y pagos: carritos, órdenes, pagos, facturas y RPC.** Núcleo transaccional compartido por tienda, socios y boletas: carritos, `orders`, `order_items`, `payments`, `invoices`, idempotencia de webhooks y las RPC `create_shop_order` y `apply_payment_event`.

- **Depende de:** 0013.
- **Crea:**
  - Tipos `order_kind`, `order_status`, `fulfillment_status`, `payment_status`, `invoice_status`.
  - Tablas `carts`, `cart_items`, `orders`, `order_items`, `payments`, `invoices`, `private.webhook_events`.
  - Funciones `create_shop_order`, `apply_payment_event` (RPC) y `private.fulfill_order`, `release_order_resources`, `retake_shop_stock`, `expire_pending_orders` + ganchos que reemplazan 0015 y 0016.
  - Crons `expire-pending-orders` (cada minuto) y `purge-guest-carts`.
- **Verificación específica** (además de la estándar de §0.4):
  - Flujo completo con la secret key: carrito → `create_shop_order` → insertar `payments` → `apply_payment_event` (APPROVED) → orden `paid`; repetir el mismo evento → `duplicate`.
  - El dueño ve su pedido; otro hincha no; `commercial` solo actualiza `fulfillment_status`, `tracking_number` y `carrier`.
  - `select * from cron.job` incluye `expire-pending-orders`.
  - Pruebas §12.2 · Tienda y pagos.

Archivo: `supabase/migrations/<timestamp>_orders_payments.sql`

```sql
-- =====================================================================
-- 0014 · pedidos y pagos (F4): carritos, órdenes, pagos, facturas y funciones
-- =====================================================================

create type public.order_kind as enum ('shop', 'membership', 'ticket');
create type public.order_status as enum ('pending', 'paid', 'expired', 'cancelled', 'refunded');
create type public.fulfillment_status as enum (
  'not_applicable', 'pending', 'preparing', 'shipped', 'delivered', 'picked_up'
);
create type public.payment_status as enum ('pending', 'approved', 'declined', 'voided', 'error', 'refunded');
create type public.invoice_status as enum ('pending', 'issued', 'failed');

-- ---------------------------------------------------------------------
-- Carritos (de usuario o de invitado con token; los de invitado los maneja el servidor)
-- ---------------------------------------------------------------------
create table public.carts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid unique references auth.users (id) on delete cascade,
  guest_token_hash text unique,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint carts_owner check (user_id is not null or guest_token_hash is not null)
);
create trigger carts_set_updated_at before update on public.carts
  for each row execute function private.set_updated_at();

create table public.cart_items (
  id              uuid primary key default gen_random_uuid(),
  cart_id         uuid not null references public.carts (id) on delete cascade,
  variant_id      uuid not null references public.product_variants (id) on delete restrict,
  quantity        smallint not null check (quantity between 1 and 20),
  personalization jsonb,                                       -- {name, number}
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create unique index cart_items_line_idx
  on public.cart_items (cart_id, variant_id, md5(coalesce(personalization::text, '')));
create trigger cart_items_set_updated_at before update on public.cart_items
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- Órdenes (tienda, membresías y boletas comparten la misma tabla)
-- ---------------------------------------------------------------------
create table public.orders (
  id                    uuid primary key default gen_random_uuid(),
  order_number          bigint generated always as identity (start with 1001) unique,
  kind                  public.order_kind not null default 'shop',
  user_id               uuid references auth.users (id) on delete set null,   -- null = invitado
  public_token          uuid not null default gen_random_uuid(),              -- consulta de estado para invitados
  status                public.order_status not null default 'pending',
  fulfillment_status    public.fulfillment_status not null default 'pending',
  buyer_name            text not null,
  buyer_email           text not null,
  buyer_phone           text,
  buyer_document_type   public.document_type,
  buyer_document_number text,
  currency              char(3) not null default 'COP' check (currency = 'COP'),
  subtotal_cents        bigint not null default 0 check (subtotal_cents >= 0),
  discount_cents        bigint not null default 0 check (discount_cents >= 0),
  shipping_cents        bigint not null default 0 check (shipping_cents >= 0),
  tax_cents             bigint not null default 0 check (tax_cents >= 0),     -- IVA incluido en el total (informativo)
  total_cents           bigint not null default 0 check (total_cents >= 0),
  coupon_id             uuid references public.coupons (id) on delete set null,
  coupon_code           text,
  shipping_zone_id      uuid references public.shipping_zones (id) on delete set null,
  shipping_address      jsonb,
  tracking_number       text,
  carrier               text,
  customer_notes        text,
  expires_at            timestamptz,
  paid_at               timestamptz,
  needs_review          boolean not null default false,    -- pagos tardíos, duplicados o anulados: revisión manual
  review_reason         text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint orders_total_consistent check (total_cents = subtotal_cents - discount_cents + shipping_cents)
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_pending_expiry_idx on public.orders (expires_at) where status = 'pending';
create index orders_review_idx on public.orders (needs_review) where needs_review;
create trigger orders_set_updated_at before update on public.orders
  for each row execute function private.set_updated_at();

create table public.order_items (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid not null references public.orders (id) on delete cascade,
  item_kind          public.order_kind not null,
  variant_id         uuid references public.product_variants (id) on delete restrict,
  membership_plan_id uuid,    -- FK a membership_plans se agrega en 0015
  ticket_type_id     uuid,    -- FK a ticket_types se agrega en 0016
  description        text not null,
  quantity           integer not null check (quantity > 0),
  unit_price_cents   bigint not null check (unit_price_cents >= 0),
  total_cents        bigint not null check (total_cents >= 0),
  vat_rate           numeric(4,2) not null default 0 check (vat_rate between 0 and 100),
  personalization    jsonb,
  metadata           jsonb not null default '{}'::jsonb,
  constraint order_items_one_target check (num_nonnulls(variant_id, membership_plan_id, ticket_type_id) = 1)
);
create index order_items_order_idx on public.order_items (order_id);

-- Un intento de pago por fila (una orden puede tener varios intentos)
create table public.payments (
  id                      uuid primary key default gen_random_uuid(),
  order_id                uuid not null references public.orders (id) on delete restrict,
  provider                text not null default 'wompi',
  reference               text not null unique,
  provider_transaction_id text,
  status                  public.payment_status not null default 'pending',
  amount_cents            bigint not null check (amount_cents > 0),
  currency                char(3) not null default 'COP',
  payment_method          text,
  status_message          text,
  raw                     jsonb,
  approved_at             timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  unique (provider, provider_transaction_id)
);
create index payments_order_idx on public.payments (order_id);
create trigger payments_set_updated_at before update on public.payments
  for each row execute function private.set_updated_at();

create table public.invoices (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid not null unique references public.orders (id) on delete restrict,
  number              text,
  provider            text,
  provider_invoice_id text,
  cufe                text,
  status              public.invoice_status not null default 'pending',
  pdf_path            text,                     -- ruta en el bucket privado `documents`
  issued_at           timestamptz,
  error               text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create trigger invoices_set_updated_at before update on public.invoices
  for each row execute function private.set_updated_at();

-- Idempotencia de webhooks (solo accesible desde las funciones, no desde la API)
create table private.webhook_events (
  id           uuid primary key default gen_random_uuid(),
  provider     text not null,
  event_id     text not null,
  event_type   text,
  payload      jsonb,
  status       text not null default 'received' check (status in ('received', 'processed', 'ignored', 'failed')),
  error        text,
  received_at  timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, event_id)
);
alter table private.webhook_events enable row level security;
revoke all on table private.webhook_events from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
-- carts: el dueño gestiona su carrito (los de invitado, solo el servidor)

alter table public.carts enable row level security;
revoke all on table public.carts from anon, authenticated;
grant select, insert, update, delete on table public.carts to authenticated;


create policy "carts: el dueño lee"
  on public.carts for select to authenticated
  using (user_id = (select auth.uid()));
create policy "carts: el dueño crea"
  on public.carts for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "carts: el dueño actualiza"
  on public.carts for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "carts: el dueño elimina"
  on public.carts for delete to authenticated
  using (user_id = (select auth.uid()));


-- cart_items: el dueño del carrito

alter table public.cart_items enable row level security;
revoke all on table public.cart_items from anon, authenticated;
grant select, insert, update, delete on table public.cart_items to authenticated;


create policy "cart_items: el dueño lee"
  on public.cart_items for select to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())));

create policy "cart_items: el dueño crea"
  on public.cart_items for insert to authenticated
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())));

create policy "cart_items: el dueño actualiza"
  on public.cart_items for update to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())));

create policy "cart_items: el dueño elimina"
  on public.cart_items for delete to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())));


-- orders (plantilla C): dueño lee; comercial y atención al socio leen; comercial actualiza el despacho

alter table public.orders enable row level security;
revoke all on table public.orders from anon, authenticated;
grant select on table public.orders to authenticated;
grant update (fulfillment_status, tracking_number, carrier) on table public.orders to authenticated;


create policy "orders: el dueño lee sus pedidos"
  on public.orders for select to authenticated
  using (user_id = (select auth.uid()));

create policy "orders: el staff lee pedidos"
  on public.orders for select to authenticated
  using ((select private.has_any_role(array['commercial', 'member_support']::public.app_role[])));

create policy "orders: comercial actualiza el despacho"
  on public.orders for update to authenticated
  using ((select private.has_role('commercial')))
  with check ((select private.has_role('commercial')));


-- order_items / invoices: heredan la visibilidad de orders

alter table public.order_items enable row level security;
revoke all on table public.order_items from anon, authenticated;
grant select on table public.order_items to authenticated;


create policy "order_items: hereda la visibilidad del pedido"
  on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

alter table public.invoices enable row level security;
revoke all on table public.invoices from anon, authenticated;
grant select on table public.invoices to authenticated;


create policy "invoices: hereda la visibilidad del pedido"
  on public.invoices for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));


-- payments: solo admin y atención al socio leen

alter table public.payments enable row level security;
revoke all on table public.payments from anon, authenticated;
grant select on table public.payments to authenticated;


create policy "payments: atención al socio lee"
  on public.payments for select to authenticated
  using ((select private.has_role('member_support')));


-- Auditoría de cambios en pedidos y pagos (solo UPDATE; guarda únicamente las columnas modificadas)
create trigger audit_orders after update on public.orders
  for each row execute function private.log_audit('id');
create trigger audit_payments after update on public.payments
  for each row execute function private.log_audit('id');

-- ---------------------------------------------------------------------
-- Ganchos que se reemplazan en fases posteriores (F5 socios, F6 boletería)
-- ---------------------------------------------------------------------
create or replace function private.is_active_member(p_user_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select false $$;

create or replace function private.member_discount_percent(p_user_id uuid)
returns integer language sql stable security definer set search_path = ''
as $$ select 0 $$;

create or replace function private.fulfill_membership(p_order_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$ begin null; end $$;

create or replace function private.release_membership(p_order_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$ begin null; end $$;

create or replace function private.fulfill_tickets(p_order_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$ begin null; end $$;

create or replace function private.release_tickets(p_order_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$ begin null; end $$;

-- ---------------------------------------------------------------------
-- Cumplimiento y liberación de recursos de una orden
-- ---------------------------------------------------------------------
create or replace function private.fulfill_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind public.order_kind;
begin
  select kind into v_kind from public.orders where id = p_order_id;
  if v_kind = 'membership' then
    perform private.fulfill_membership(p_order_id);
  elsif v_kind = 'ticket' then
    perform private.fulfill_tickets(p_order_id);
  end if;
end;
$$;

create or replace function private.retake_shop_stock(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.product_variants v
     set stock = greatest(v.stock - x.qty, 0)
    from (select variant_id, sum(quantity)::integer as qty
            from public.order_items
           where order_id = p_order_id and variant_id is not null
           group by variant_id) x
   where v.id = x.variant_id;
end;
$$;

create or replace function private.release_order_resources(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id;
  if not found then
    return;
  end if;
  if v_order.kind = 'shop' then
    update public.product_variants v
       set stock = v.stock + x.qty
      from (select variant_id, sum(quantity)::integer as qty
              from public.order_items
             where order_id = p_order_id and variant_id is not null
             group by variant_id) x
     where v.id = x.variant_id;
    if v_order.coupon_id is not null then
      update public.coupons set uses_count = greatest(uses_count - 1, 0) where id = v_order.coupon_id;
    end if;
  elsif v_order.kind = 'membership' then
    perform private.release_membership(p_order_id);
  elsif v_order.kind = 'ticket' then
    perform private.release_tickets(p_order_id);
  end if;
end;
$$;

-- Expira órdenes pendientes vencidas (cron cada minuto) y libera inventario, cupos y boletas
create or replace function private.expire_pending_orders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id    uuid;
  v_count integer := 0;
begin
  for v_id in
    select id from public.orders
     where status = 'pending' and expires_at is not null and expires_at < now()
     order by expires_at
     limit 500
     for update skip locked
  loop
    perform private.release_order_resources(v_id);
    update public.orders set status = 'expired' where id = v_id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

select cron.schedule('expire-pending-orders', '* * * * *', $cron$ select private.expire_pending_orders() $cron$);
select cron.schedule(
  'purge-guest-carts',
  '30 3 * * *',
  $cron$ delete from public.carts where user_id is null and updated_at < now() - interval '30 days' $cron$
);

-- ---------------------------------------------------------------------
-- RPC (solo service_role): crear una orden de tienda a partir del carrito
-- Calcula TODO en el servidor de base de datos: nunca se confía en precios del cliente.
-- Errores (mensaje): cart_not_found, cart_forbidden, cart_empty, shipping_zone_invalid,
--   shipping_address_required, buyer_incomplete, item_unavailable, insufficient_stock,
--   personalization_not_allowed, coupon_invalid, coupon_members_only, coupon_min_not_met,
--   coupon_exhausted, order_total_invalid
-- ---------------------------------------------------------------------
create or replace function public.create_shop_order(
  p_user_id          uuid,
  p_cart_id          uuid,
  p_shipping_zone_id uuid,
  p_coupon_code      text,
  p_buyer            jsonb,
  p_shipping_address jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cart       public.carts%rowtype;
  v_zone       public.shipping_zones%rowtype;
  v_coupon     public.coupons%rowtype;
  v_line       record;
  v_order_id   uuid := gen_random_uuid();
  v_unit       bigint;
  v_line_total bigint;
  v_subtotal   bigint := 0;
  v_tax        numeric := 0;
  v_discount   bigint := 0;
  v_shipping   bigint := 0;
  v_member_pct integer := 0;
  v_is_member  boolean := false;
begin
  select * into v_cart from public.carts where id = p_cart_id for update;
  if not found then
    raise exception 'cart_not_found';
  end if;
  if v_cart.user_id is not null and v_cart.user_id is distinct from p_user_id then
    raise exception 'cart_forbidden';
  end if;
  if not exists (select 1 from public.cart_items where cart_id = p_cart_id) then
    raise exception 'cart_empty';
  end if;

  select * into v_zone from public.shipping_zones where id = p_shipping_zone_id and is_active;
  if not found then
    raise exception 'shipping_zone_invalid';
  end if;
  if not v_zone.is_pickup and coalesce(btrim(p_shipping_address ->> 'address_line'), '') = '' then
    raise exception 'shipping_address_required';
  end if;
  if coalesce(btrim(p_buyer ->> 'name'), '') = '' or coalesce(btrim(p_buyer ->> 'email'), '') = '' then
    raise exception 'buyer_incomplete';
  end if;

  if p_user_id is not null then
    v_is_member  := private.is_active_member(p_user_id);
    v_member_pct := private.member_discount_percent(p_user_id);
  end if;

  insert into public.orders (
    id, kind, user_id, status, fulfillment_status,
    buyer_name, buyer_email, buyer_phone, buyer_document_type, buyer_document_number,
    shipping_zone_id, shipping_address, expires_at
  ) values (
    v_order_id, 'shop', p_user_id, 'pending', 'pending',
    btrim(p_buyer ->> 'name'), btrim(p_buyer ->> 'email'), nullif(btrim(p_buyer ->> 'phone'), ''),
    nullif(p_buyer ->> 'document_type', '')::public.document_type, nullif(btrim(p_buyer ->> 'document_number'), ''),
    v_zone.id, p_shipping_address, now() + interval '30 minutes'
  );

  for v_line in
    select ci.variant_id, ci.quantity, ci.personalization,
           v.sku, v.name as variant_name, v.price_cents as variant_price, v.is_active as variant_active,
           p.name as product_name, p.price_cents as product_price, p.vat_rate, p.is_active as product_active,
           p.is_personalizable, p.personalization_price_cents, p.member_discount_eligible
      from public.cart_items ci
      join public.product_variants v on v.id = ci.variant_id
      join public.products p on p.id = v.product_id
     where ci.cart_id = p_cart_id
     order by ci.variant_id, ci.id
  loop
    if not v_line.variant_active or not v_line.product_active then
      raise exception 'item_unavailable' using detail = v_line.sku;
    end if;

    update public.product_variants
       set stock = stock - v_line.quantity
     where id = v_line.variant_id and stock >= v_line.quantity;
    if not found then
      raise exception 'insufficient_stock' using detail = v_line.sku;
    end if;

    v_unit := coalesce(v_line.variant_price, v_line.product_price);
    if v_line.personalization is not null and v_line.personalization <> '{}'::jsonb then
      if not v_line.is_personalizable then
        raise exception 'personalization_not_allowed' using detail = v_line.sku;
      end if;
      v_unit := v_unit + v_line.personalization_price_cents;
    end if;
    if v_member_pct > 0 and v_line.member_discount_eligible then
      v_unit := v_unit - ((v_unit * v_member_pct + 50) / 100);
    end if;

    v_line_total := v_unit * v_line.quantity;
    v_subtotal := v_subtotal + v_line_total;
    v_tax := v_tax + (v_line_total * v_line.vat_rate / (100 + v_line.vat_rate));

    insert into public.order_items (
      order_id, item_kind, variant_id, description, quantity, unit_price_cents, total_cents, vat_rate, personalization
    ) values (
      v_order_id, 'shop', v_line.variant_id, v_line.product_name || ' — ' || v_line.variant_name,
      v_line.quantity, v_unit, v_line_total, v_line.vat_rate, v_line.personalization
    );
  end loop;

  if coalesce(btrim(p_coupon_code), '') <> '' then
    select * into v_coupon
      from public.coupons
     where code = btrim(p_coupon_code)
       and is_active
       and (starts_at is null or starts_at <= now())
       and (ends_at is null or ends_at > now())
     for update;
    if not found then
      raise exception 'coupon_invalid';
    end if;
    if v_coupon.members_only and not v_is_member then
      raise exception 'coupon_members_only';
    end if;
    if v_subtotal < v_coupon.min_order_cents then
      raise exception 'coupon_min_not_met';
    end if;
    if v_coupon.max_uses is not null and v_coupon.uses_count >= v_coupon.max_uses then
      raise exception 'coupon_exhausted';
    end if;
    v_discount := case v_coupon.kind
      when 'percent' then (v_subtotal * v_coupon.value + 50) / 100
      else least(v_coupon.value, v_subtotal)
    end;
    update public.coupons set uses_count = uses_count + 1 where id = v_coupon.id;
  end if;

  if v_zone.is_pickup then
    v_shipping := 0;
  elsif v_zone.free_over_cents is not null and (v_subtotal - v_discount) >= v_zone.free_over_cents then
    v_shipping := 0;
  else
    v_shipping := v_zone.price_cents;
  end if;

  if v_discount > 0 and v_subtotal > 0 then
    v_tax := v_tax * (v_subtotal - v_discount) / v_subtotal;
  end if;

  if (v_subtotal - v_discount + v_shipping) <= 0 then
    raise exception 'order_total_invalid';
  end if;

  update public.orders
     set subtotal_cents = v_subtotal,
         discount_cents = v_discount,
         shipping_cents = v_shipping,
         tax_cents      = round(v_tax)::bigint,
         total_cents    = v_subtotal - v_discount + v_shipping,
         coupon_id      = v_coupon.id,
         coupon_code    = v_coupon.code::text
   where id = v_order_id;

  delete from public.cart_items where cart_id = p_cart_id;
  return v_order_id;
end;
$$;

revoke all on function public.create_shop_order(uuid, uuid, uuid, text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_shop_order(uuid, uuid, uuid, text, jsonb, jsonb) to service_role;


-- ---------------------------------------------------------------------
-- RPC (solo service_role): procesar un evento de la pasarela (webhook) de forma IDEMPOTENTE
-- Devuelve jsonb: {result: duplicate | ignored | amount_mismatch | already_approved |
--                  voided_after_approval | processed, order_id, payment_status, order_kind}
-- ---------------------------------------------------------------------
create or replace function public.apply_payment_event(
  p_provider                text,
  p_event_id                text,
  p_event_type              text,
  p_reference               text,
  p_provider_status         text,
  p_provider_transaction_id text,
  p_amount_cents            bigint,
  p_payment_method          text,
  p_payload                 jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event_id uuid;
  v_payment  public.payments%rowtype;
  v_order    public.orders%rowtype;
  v_status   public.payment_status;
begin
  insert into private.webhook_events (provider, event_id, event_type, payload)
  values (p_provider, p_event_id, p_event_type, p_payload)
  on conflict (provider, event_id) do nothing
  returning id into v_event_id;

  if v_event_id is null then
    return jsonb_build_object('result', 'duplicate');
  end if;

  v_status := case upper(coalesce(p_provider_status, ''))
    when 'APPROVED' then 'approved'::public.payment_status
    when 'DECLINED' then 'declined'
    when 'VOIDED'   then 'voided'
    when 'ERROR'    then 'error'
    when 'PENDING'  then 'pending'
    else null
  end;
  if v_status is null then
    update private.webhook_events set status = 'ignored', error = 'unknown_status', processed_at = now()
     where id = v_event_id;
    return jsonb_build_object('result', 'ignored', 'reason', 'unknown_status');
  end if;

  select * into v_payment from public.payments where reference = p_reference for update;
  if not found then
    update private.webhook_events set status = 'ignored', error = 'payment_not_found', processed_at = now()
     where id = v_event_id;
    return jsonb_build_object('result', 'ignored', 'reason', 'payment_not_found');
  end if;

  select * into v_order from public.orders where id = v_payment.order_id for update;

  -- Seguridad: el monto del evento debe coincidir con el monto registrado del intento de pago
  if p_amount_cents is distinct from v_payment.amount_cents then
    if v_payment.status <> 'approved' then
      update public.payments set status = 'error', status_message = 'amount_mismatch', raw = p_payload
       where id = v_payment.id;
    end if;
    update private.webhook_events set status = 'failed', error = 'amount_mismatch', processed_at = now()
     where id = v_event_id;
    return jsonb_build_object('result', 'amount_mismatch', 'order_id', v_order.id);
  end if;

  if v_payment.status = 'approved' then
    if v_status = 'voided' then
      update public.payments set status = 'voided', raw = p_payload where id = v_payment.id;
      update public.orders
         set status = 'refunded', needs_review = true, review_reason = 'voided_by_provider'
       where id = v_order.id;
      update private.webhook_events set status = 'processed', processed_at = now() where id = v_event_id;
      return jsonb_build_object('result', 'voided_after_approval', 'order_id', v_order.id);
    end if;
    update private.webhook_events set status = 'ignored', error = 'already_approved', processed_at = now()
     where id = v_event_id;
    return jsonb_build_object('result', 'already_approved', 'order_id', v_order.id);
  end if;

  update public.payments
     set status                  = v_status,
         provider_transaction_id = coalesce(p_provider_transaction_id, provider_transaction_id),
         payment_method          = coalesce(p_payment_method, payment_method),
         raw                     = p_payload,
         approved_at             = case when v_status = 'approved' then now() else approved_at end
   where id = v_payment.id;

  if v_status = 'approved' then
    if v_order.status = 'paid' then
      update public.orders set needs_review = true, review_reason = 'duplicate_payment' where id = v_order.id;
    else
      if v_order.status in ('expired', 'cancelled') and v_order.kind = 'shop' then
        perform private.retake_shop_stock(v_order.id);
      end if;
      update public.orders
         set status             = 'paid',
             paid_at            = now(),
             needs_review       = (v_order.status <> 'pending'),
             review_reason      = case when v_order.status <> 'pending' then 'paid_after_' || v_order.status::text end,
             fulfillment_status = case when v_order.kind = 'shop' then 'pending'::public.fulfillment_status
                                       else 'not_applicable'::public.fulfillment_status end
       where id = v_order.id;
      perform private.fulfill_order(v_order.id);
    end if;
  end if;

  update private.webhook_events set status = 'processed', processed_at = now() where id = v_event_id;
  return jsonb_build_object(
    'result', 'processed',
    'order_id', v_order.id,
    'order_kind', v_order.kind,
    'payment_status', v_status
  );
end;
$$;

revoke all on function public.apply_payment_event(text, text, text, text, text, text, bigint, text, jsonb) from public, anon, authenticated;
grant execute on function public.apply_payment_event(text, text, text, text, text, text, bigint, text, jsonb) to service_role;


-- Funciones de private: nadie del cliente las ejecuta (solo los helpers de RLS)
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.has_role(public.app_role) to authenticated, service_role;
grant execute on function private.has_any_role(public.app_role[]) to authenticated, service_role;


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0015 — `membership` · F5

**Socios: planes y membresías.** Planes con cupo, membresías por titular (con acudiente para menores), activación y renovación, vencimiento diario y la RPC `create_membership_order`. Reemplaza los ganchos `is_active_member`, `member_discount_percent`, `fulfill_membership` y `release_membership` de 0014.

- **Depende de:** 0014.
- **Crea:**
  - Tipo `membership_status`.
  - Tablas `membership_plans`, `memberships` + FK desde `order_items`.
  - Funciones `create_membership_order` (RPC), `private.expire_memberships` y el cron `expire-memberships`.
- **Verificación específica** (además de la estándar de §0.4):
  - Menor de 18 sin acudiente → `guardian_required`; plan con cupo lleno → `plan_sold_out`.
  - Tras un pago aprobado la membresía queda `active` con 12 meses de vigencia; una renovación empieza el día siguiente.
  - El descuento de socio aparece en `create_shop_order`.

Archivo: `supabase/migrations/<timestamp>_membership.sql`

```sql
-- =====================================================================
-- 0015 · socios (F5): planes, membresías y funciones
-- =====================================================================

create type public.membership_status as enum ('pending', 'active', 'expired', 'cancelled');

create table public.membership_plans (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null,
  slug                  public.slug_text not null unique,
  kind                  text not null default 'adult' check (kind in ('adult', 'child', 'family', 'founder')),
  description           jsonb not null default '{}'::jsonb,
  benefits              jsonb not null default '[]'::jsonb,
  price_cents           bigint not null check (price_cents > 0),
  vat_rate              numeric(4,2) not null default 0 check (vat_rate between 0 and 100),  -- confirmar con contabilidad
  duration_months       smallint not null check (duration_months between 1 and 24),
  max_holders           smallint not null default 1 check (max_holders between 1 and 8),     -- plan familiar > 1
  max_slots             integer check (max_slots > 0),                                        -- cupo (Socio Fundador)
  shop_discount_percent smallint not null default 0 check (shop_discount_percent between 0 and 100),
  ticket_presale        boolean not null default false,
  sales_start           timestamptz,
  sales_end             timestamptz,
  is_active             boolean not null default true,
  position              integer not null default 0,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create trigger membership_plans_set_updated_at before update on public.membership_plans
  for each row execute function private.set_updated_at();

alter table public.order_items
  add constraint order_items_membership_plan_fk
  foreign key (membership_plan_id) references public.membership_plans (id) on delete restrict;

create table public.memberships (
  id                      uuid primary key default gen_random_uuid(),
  member_number           bigint generated always as identity (start with 1000) unique,
  plan_id                 uuid not null references public.membership_plans (id) on delete restrict,
  user_id                 uuid references auth.users (id) on delete set null,        -- comprador (cuenta)
  order_id                uuid not null references public.orders (id) on delete restrict,
  status                  public.membership_status not null default 'pending',
  starts_on               date,
  ends_on                 date,
  holder_full_name        text not null,
  holder_document_type    public.document_type not null,
  holder_document_number  text not null,
  holder_birth_date       date not null,
  guardian_full_name      text,
  guardian_document_type  public.document_type,
  guardian_document_number text,
  guardian_consent_at     timestamptz,
  reminder_30_sent_at     timestamptz,
  reminder_7_sent_at      timestamptz,
  reminder_1_sent_at      timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  constraint memberships_dates check (
    (starts_on is null) = (ends_on is null) and (ends_on is null or ends_on >= starts_on)
  )
);
create index memberships_user_idx on public.memberships (user_id);
create index memberships_order_idx on public.memberships (order_id);
create index memberships_plan_status_idx on public.memberships (plan_id, status);
create index memberships_holder_idx on public.memberships (holder_document_type, holder_document_number);
create index memberships_expiry_idx on public.memberships (ends_on) where status = 'active';
create trigger memberships_set_updated_at before update on public.memberships
  for each row execute function private.set_updated_at();

-- Menores de 18 años: exige acudiente y consentimiento (Ley 1098 / Ley 1581)
create or replace function private.validate_membership_holder()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.holder_birth_date > ((now() at time zone 'America/Bogota')::date - interval '18 years')::date
     and (new.guardian_full_name is null
          or new.guardian_document_type is null
          or new.guardian_document_number is null
          or new.guardian_consent_at is null) then
    raise exception 'guardian_required' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger memberships_validate_holder
  before insert on public.memberships
  for each row execute function private.validate_membership_holder();

create trigger audit_memberships after update on public.memberships
  for each row execute function private.log_audit('id');

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
-- membership_plans: público lee activos; comercial gestiona

alter table public.membership_plans enable row level security;
revoke all on table public.membership_plans from anon, authenticated;
grant select on table public.membership_plans to anon;
grant select, insert, update, delete on table public.membership_plans to authenticated;


create policy "membership_plans: público lee activos"
  on public.membership_plans for select to anon, authenticated
  using (is_active);

create policy "membership_plans: comercial lee todos"
  on public.membership_plans for select to authenticated
  using ((select private.has_role('commercial')));

create policy "membership_plans: comercial crea"
  on public.membership_plans for insert to authenticated
  with check ((select private.has_role('commercial')));
create policy "membership_plans: comercial actualiza"
  on public.membership_plans for update to authenticated
  using ((select private.has_role('commercial')))
  with check ((select private.has_role('commercial')));
create policy "membership_plans: comercial elimina"
  on public.membership_plans for delete to authenticated
  using ((select private.has_role('commercial')));


-- memberships (plantilla C): dueño y staff leen; las escrituras son del servidor

alter table public.memberships enable row level security;
revoke all on table public.memberships from anon, authenticated;
grant select on table public.memberships to authenticated;


create policy "memberships: el dueño lee sus membresías"
  on public.memberships for select to authenticated
  using (user_id = (select auth.uid()));

create policy "memberships: el staff lee"
  on public.memberships for select to authenticated
  using ((select private.has_any_role(array['commercial', 'member_support']::public.app_role[])));


-- ---------------------------------------------------------------------
-- Reemplazo de los ganchos de 0014
-- ---------------------------------------------------------------------
create or replace function private.is_active_member(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
     where m.user_id = p_user_id
       and m.status = 'active'
       and (now() at time zone 'America/Bogota')::date between m.starts_on and m.ends_on
  );
$$;

create or replace function private.member_discount_percent(p_user_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(max(mp.shop_discount_percent), 0)::integer
    from public.memberships m
    join public.membership_plans mp on mp.id = m.plan_id
   where m.user_id = p_user_id
     and m.status = 'active'
     and (now() at time zone 'America/Bogota')::date between m.starts_on and m.ends_on;
$$;

-- Activa (o reactiva, si el pago llegó tarde) las membresías de una orden pagada.
-- Si el titular ya tiene una membresía vigente, la nueva empieza el día siguiente a su fin (renovación).
create or replace function private.fulfill_membership(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m       public.memberships%rowtype;
  v_plan  public.membership_plans%rowtype;
  v_today date := (now() at time zone 'America/Bogota')::date;
  v_prev  date;
  v_start date;
begin
  for m in
    select * from public.memberships
     where order_id = p_order_id and status in ('pending', 'cancelled')
     order by member_number
  loop
    select * into v_plan from public.membership_plans where id = m.plan_id;
    select max(x.ends_on) + 1 into v_prev
      from public.memberships x
     where x.status = 'active'
       and x.id <> m.id
       and x.holder_document_type = m.holder_document_type
       and x.holder_document_number = m.holder_document_number
       and x.ends_on >= v_today;
    v_start := greatest(v_today, coalesce(v_prev, v_today));
    update public.memberships
       set status    = 'active',
           starts_on = v_start,
           ends_on   = (v_start + make_interval(months => v_plan.duration_months))::date - 1
     where id = m.id;
  end loop;
end;
$$;

create or replace function private.release_membership(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.memberships set status = 'cancelled' where order_id = p_order_id and status = 'pending';
end;
$$;

-- Vence las membresías cuyo periodo terminó (cron diario, hora de Bogotá)
create or replace function private.expire_memberships()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.memberships
     set status = 'expired'
   where status = 'active' and ends_on < (now() at time zone 'America/Bogota')::date;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

select cron.schedule('expire-memberships', '10 5 * * *', $cron$ select private.expire_memberships() $cron$);

-- ---------------------------------------------------------------------
-- RPC (solo service_role): crear una orden de membresía
-- p_holders: [{full_name, document_type, document_number, birth_date,
--              guardian_full_name?, guardian_document_type?, guardian_document_number?, guardian_consent?}]
-- Errores: plan_unavailable, invalid_holders_count, plan_sold_out, buyer_incomplete, guardian_required
-- ---------------------------------------------------------------------
create or replace function public.create_membership_order(
  p_user_id uuid,
  p_plan_id uuid,
  p_holders jsonb,
  p_buyer   jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan     public.membership_plans%rowtype;
  v_holder   record;
  v_count    integer;
  v_taken    integer;
  v_total    bigint;
  v_order_id uuid := gen_random_uuid();
begin
  select * into v_plan
    from public.membership_plans
   where id = p_plan_id
     and is_active
     and (sales_start is null or sales_start <= now())
     and (sales_end is null or sales_end > now())
   for update;                                   -- serializa la venta de cupos del plan
  if not found then
    raise exception 'plan_unavailable';
  end if;
  if coalesce(btrim(p_buyer ->> 'name'), '') = '' or coalesce(btrim(p_buyer ->> 'email'), '') = '' then
    raise exception 'buyer_incomplete';
  end if;

  v_count := coalesce(jsonb_array_length(p_holders), 0);
  if v_count < 1 or v_count > v_plan.max_holders then
    raise exception 'invalid_holders_count';
  end if;

  if v_plan.max_slots is not null then
    select count(*) into v_taken
      from public.memberships
     where plan_id = v_plan.id and status in ('pending', 'active');
    if v_taken + v_count > v_plan.max_slots then
      raise exception 'plan_sold_out';
    end if;
  end if;

  v_total := v_plan.price_cents * v_count;

  insert into public.orders (
    id, kind, user_id, status, fulfillment_status,
    buyer_name, buyer_email, buyer_phone, buyer_document_type, buyer_document_number,
    subtotal_cents, tax_cents, total_cents, expires_at
  ) values (
    v_order_id, 'membership', p_user_id, 'pending', 'not_applicable',
    btrim(p_buyer ->> 'name'), btrim(p_buyer ->> 'email'), nullif(btrim(p_buyer ->> 'phone'), ''),
    nullif(p_buyer ->> 'document_type', '')::public.document_type, nullif(btrim(p_buyer ->> 'document_number'), ''),
    v_total, round(v_total * v_plan.vat_rate / (100 + v_plan.vat_rate))::bigint, v_total,
    now() + interval '30 minutes'
  );

  insert into public.order_items (
    order_id, item_kind, membership_plan_id, description, quantity, unit_price_cents, total_cents, vat_rate, metadata
  ) values (
    v_order_id, 'membership', v_plan.id, 'Membresía ' || v_plan.name, v_count,
    v_plan.price_cents, v_total, v_plan.vat_rate, jsonb_build_object('holders', p_holders)
  );

  for v_holder in select h.value as h from jsonb_array_elements(p_holders) as h loop
    insert into public.memberships (
      plan_id, user_id, order_id, status,
      holder_full_name, holder_document_type, holder_document_number, holder_birth_date,
      guardian_full_name, guardian_document_type, guardian_document_number, guardian_consent_at
    ) values (
      v_plan.id, p_user_id, v_order_id, 'pending',
      btrim(v_holder.h ->> 'full_name'),
      (v_holder.h ->> 'document_type')::public.document_type,
      btrim(v_holder.h ->> 'document_number'),
      (v_holder.h ->> 'birth_date')::date,
      nullif(btrim(v_holder.h ->> 'guardian_full_name'), ''),
      nullif(v_holder.h ->> 'guardian_document_type', '')::public.document_type,
      nullif(btrim(v_holder.h ->> 'guardian_document_number'), ''),
      case when coalesce((v_holder.h ->> 'guardian_consent')::boolean, false) then now() end
    );
  end loop;

  return v_order_id;
end;
$$;

revoke all on function public.create_membership_order(uuid, uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_membership_order(uuid, uuid, jsonb, jsonb) to service_role;


-- Funciones de private: nadie del cliente las ejecuta (solo los helpers de RLS)
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.has_role(public.app_role) to authenticated, service_role;
grant execute on function private.has_any_role(public.app_role[]) to authenticated, service_role;


grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```

### Migración 0016 — `ticketing` · F6

**Boletería: eventos, localidades, boletas y validación en puerta.** Eventos con venta, localidades y tipos de boleta con inventario, boletas nominativas (la reserva es la boleta `pending`), escaneos y las RPC de creación, validación, cortesía y reembolso. Reemplaza los ganchos `fulfill_tickets` y `release_tickets`.

- **Depende de:** 0008, 0014, 0015.
- **Crea:**
  - Tipo `ticket_status`.
  - Tablas `ticketed_events`, `sections`, `ticket_types`, `tickets`, `scans` + FK desde `order_items`.
  - Funciones `create_ticket_order`, `validate_ticket`, `issue_complimentary_ticket`, `refund_ticket` (RPC) y la vista `ticketing_sales_report`.
- **Verificación específica** (además de la estándar de §0.4):
  - Sin sobreventa: con cupo 2, el tercer intento → `sold_out`; el límite por documento (por defecto 1) rechaza al segundo intento.
  - Escanear dos veces la misma boleta: 1.º `ok`, 2.º `already_used`.
  - Las reservas vencidas se liberan solas (cron cada minuto).

Archivo: `supabase/migrations/<timestamp>_ticketing.sql`

```sql
-- =====================================================================
-- 0016 · boletería (F6): eventos, localidades, tipos de boleta, boletas y validación
-- =====================================================================

create type public.ticket_status as enum ('pending', 'valid', 'used', 'cancelled', 'refunded', 'expired');

create table public.ticketed_events (
  id                        uuid primary key default gen_random_uuid(),
  match_id                  uuid not null unique references public.matches (id) on delete restrict,
  name                      text not null,
  status                    public.publish_status not null default 'draft',
  sales_open_at             timestamptz not null,
  sales_close_at            timestamptz,
  member_presale_opens_at   timestamptz,
  max_tickets_per_order     smallint not null default 6 check (max_tickets_per_order between 1 and 20),
  max_tickets_per_document  smallint not null default 1 check (max_tickets_per_document >= 1),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),
  constraint ticketed_events_window check (sales_close_at is null or sales_close_at > sales_open_at)
);
create trigger ticketed_events_set_updated_at before update on public.ticketed_events
  for each row execute function private.set_updated_at();

create table public.sections (
  id                uuid primary key default gen_random_uuid(),
  ticketed_event_id uuid not null references public.ticketed_events (id) on delete cascade,
  code              text not null,
  name              text not null,
  kind              text not null default 'general' check (kind in ('general', 'vip', 'visitor', 'accessible')),
  capacity          integer not null check (capacity > 0),
  position          integer not null default 0,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (ticketed_event_id, code)
);
create trigger sections_set_updated_at before update on public.sections
  for each row execute function private.set_updated_at();

create table public.ticket_types (
  id                 uuid primary key default gen_random_uuid(),
  section_id         uuid not null references public.sections (id) on delete cascade,
  name               text not null,
  price_cents        bigint not null check (price_cents >= 0),
  member_price_cents bigint check (member_price_cents >= 0),
  members_only       boolean not null default false,
  quantity_total     integer not null check (quantity_total >= 0),
  quantity_sold      integer not null default 0 check (quantity_sold >= 0),
  quantity_reserved  integer not null default 0 check (quantity_reserved >= 0),
  is_active          boolean not null default true,
  position           integer not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index ticket_types_section_idx on public.ticket_types (section_id);
create trigger ticket_types_set_updated_at before update on public.ticket_types
  for each row execute function private.set_updated_at();

alter table public.order_items
  add constraint order_items_ticket_type_fk
  foreign key (ticket_type_id) references public.ticket_types (id) on delete restrict;

-- Una boleta nominativa. En estado `pending` actúa como RESERVA (cuenta contra el inventario)
create table public.tickets (
  id                       uuid primary key default gen_random_uuid(),
  ticketed_event_id        uuid not null references public.ticketed_events (id) on delete restrict,
  ticket_type_id           uuid not null references public.ticket_types (id) on delete restrict,
  order_id                 uuid references public.orders (id) on delete restrict,
  user_id                  uuid references auth.users (id) on delete set null,        -- comprador (cuenta)
  attendee_name            text not null,
  attendee_document_type   public.document_type not null,
  attendee_document_number text not null,
  status                   public.ticket_status not null default 'pending',
  price_cents              bigint not null check (price_cents >= 0),
  is_complimentary         boolean not null default false,
  qr_nonce                 uuid not null default gen_random_uuid(),   -- el QR firmado lo emite el servidor
  expires_at               timestamptz,                                -- vencimiento de la reserva (pending)
  issued_at                timestamptz,
  used_at                  timestamptz,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  constraint tickets_order_or_courtesy check (order_id is not null or is_complimentary)
);
create index tickets_order_idx on public.tickets (order_id);
create index tickets_user_idx on public.tickets (user_id);
create index tickets_type_status_idx on public.tickets (ticket_type_id, status);
create index tickets_attendee_idx
  on public.tickets (ticketed_event_id, attendee_document_type, attendee_document_number)
  where status in ('pending', 'valid', 'used');
create trigger tickets_set_updated_at before update on public.tickets
  for each row execute function private.set_updated_at();
create trigger audit_tickets after update on public.tickets
  for each row execute function private.log_audit('id');

create table public.scans (
  id                uuid primary key default gen_random_uuid(),
  ticket_id         uuid references public.tickets (id) on delete restrict,
  ticketed_event_id uuid not null references public.ticketed_events (id) on delete restrict,
  gate              text,
  result            text not null check (result in ('ok', 'already_used', 'invalid', 'wrong_event', 'not_valid')),
  scanned_by        uuid references auth.users (id) on delete set null,
  scanned_at        timestamptz not null default now()
);
create index scans_event_idx on public.scans (ticketed_event_id, scanned_at desc);
create index scans_ticket_idx on public.scans (ticket_id);

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
-- ticketed_events: público lee publicados; operaciones gestiona

alter table public.ticketed_events enable row level security;
revoke all on table public.ticketed_events from anon, authenticated;
grant select on table public.ticketed_events to anon;
grant select, insert, update, delete on table public.ticketed_events to authenticated;


create policy "ticketed_events: público lee publicados"
  on public.ticketed_events for select to anon, authenticated
  using (status = 'published');

create policy "ticketed_events: operaciones lee todos"
  on public.ticketed_events for select to authenticated
  using ((select private.has_role('operations')));

create policy "ticketed_events: operaciones crea"
  on public.ticketed_events for insert to authenticated
  with check ((select private.has_role('operations')));
create policy "ticketed_events: operaciones actualiza"
  on public.ticketed_events for update to authenticated
  using ((select private.has_role('operations')))
  with check ((select private.has_role('operations')));
create policy "ticketed_events: operaciones elimina"
  on public.ticketed_events for delete to authenticated
  using ((select private.has_role('operations')));


-- sections: hereda la visibilidad del evento

alter table public.sections enable row level security;
revoke all on table public.sections from anon, authenticated;
grant select on table public.sections to anon;
grant select, insert, update, delete on table public.sections to authenticated;


create policy "sections: público lee las activas de eventos visibles"
  on public.sections for select to anon, authenticated
  using (is_active and exists (select 1 from public.ticketed_events e where e.id = ticketed_event_id));

create policy "sections: operaciones lee todas"
  on public.sections for select to authenticated
  using ((select private.has_role('operations')));

create policy "sections: operaciones crea"
  on public.sections for insert to authenticated
  with check ((select private.has_role('operations')));
create policy "sections: operaciones actualiza"
  on public.sections for update to authenticated
  using ((select private.has_role('operations')))
  with check ((select private.has_role('operations')));
create policy "sections: operaciones elimina"
  on public.sections for delete to authenticated
  using ((select private.has_role('operations')));


-- ticket_types: hereda la visibilidad de la localidad

alter table public.ticket_types enable row level security;
revoke all on table public.ticket_types from anon, authenticated;
grant select on table public.ticket_types to anon;
grant select, insert, update, delete on table public.ticket_types to authenticated;


create policy "ticket_types: público lee los activos de localidades visibles"
  on public.ticket_types for select to anon, authenticated
  using (is_active and exists (select 1 from public.sections s where s.id = section_id));

create policy "ticket_types: operaciones lee todos"
  on public.ticket_types for select to authenticated
  using ((select private.has_role('operations')));

create policy "ticket_types: operaciones crea"
  on public.ticket_types for insert to authenticated
  with check ((select private.has_role('operations')));
create policy "ticket_types: operaciones actualiza"
  on public.ticket_types for update to authenticated
  using ((select private.has_role('operations')))
  with check ((select private.has_role('operations')));
create policy "ticket_types: operaciones elimina"
  on public.ticket_types for delete to authenticated
  using ((select private.has_role('operations')));


-- tickets (plantilla C): dueño y operaciones leen; las escrituras son del servidor

alter table public.tickets enable row level security;
revoke all on table public.tickets from anon, authenticated;
grant select on table public.tickets to authenticated;


create policy "tickets: el dueño lee sus boletas"
  on public.tickets for select to authenticated
  using (user_id = (select auth.uid()));

create policy "tickets: operaciones lee"
  on public.tickets for select to authenticated
  using ((select private.has_role('operations')));


-- scans: operaciones y validadores leen

alter table public.scans enable row level security;
revoke all on table public.scans from anon, authenticated;
grant select on table public.scans to authenticated;


create policy "scans: operaciones y validadores leen"
  on public.scans for select to authenticated
  using ((select private.has_any_role(array['operations', 'validator']::public.app_role[])));


-- ---------------------------------------------------------------------
-- Reemplazo de los ganchos de 0014 para boletas
-- ---------------------------------------------------------------------
-- Confirma las boletas de una orden pagada (también las que ya habían expirado: pago tardío)
create or replace function private.fulfill_tickets(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.ticket_types tt
     set quantity_reserved = greatest(tt.quantity_reserved - x.pending_count, 0),
         quantity_sold     = tt.quantity_sold + x.total_count
    from (select ticket_type_id,
                 count(*) filter (where status = 'pending') as pending_count,
                 count(*) as total_count
            from public.tickets
           where order_id = p_order_id and status in ('pending', 'expired')
           group by ticket_type_id) x
   where tt.id = x.ticket_type_id;

  update public.tickets
     set status = 'valid', issued_at = now(), expires_at = null
   where order_id = p_order_id and status in ('pending', 'expired');
end;
$$;

-- Libera las reservas de una orden vencida
create or replace function private.release_tickets(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.ticket_types tt
     set quantity_reserved = greatest(tt.quantity_reserved - x.c, 0)
    from (select ticket_type_id, count(*) as c
            from public.tickets
           where order_id = p_order_id and status = 'pending'
           group by ticket_type_id) x
   where tt.id = x.ticket_type_id;

  update public.tickets set status = 'expired' where order_id = p_order_id and status = 'pending';
end;
$$;

-- ---------------------------------------------------------------------
-- RPC (solo service_role): crear una orden de boletas (reserva 10 min)
-- p_attendees: [{ticket_type_id, full_name, document_type, document_number}]  (una fila = una boleta)
-- Errores: event_unavailable, invalid_ticket_count, buyer_incomplete, sales_closed,
--   attendee_document_required, ticket_type_invalid, members_only, sold_out,
--   document_limit_exceeded, order_total_invalid
-- ---------------------------------------------------------------------
create or replace function public.create_ticket_order(
  p_user_id           uuid,
  p_ticketed_event_id uuid,
  p_attendees         jsonb,
  p_buyer             jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event     public.ticketed_events%rowtype;
  v_match     public.matches%rowtype;
  v_type      public.ticket_types%rowtype;
  v_att       record;
  v_doc       record;
  v_order_id  uuid := gen_random_uuid();
  v_count     integer;
  v_is_member boolean := false;
  v_opens     timestamptz;
  v_price     bigint;
  v_total     bigint := 0;
  v_existing  integer;
  v_expires   timestamptz := now() + interval '10 minutes';
begin
  select * into v_event from public.ticketed_events where id = p_ticketed_event_id and status = 'published';
  if not found then
    raise exception 'event_unavailable';
  end if;
  select * into v_match from public.matches where id = v_event.match_id;
  if v_match.status <> 'scheduled' or v_match.kickoff_at <= now() then
    raise exception 'event_unavailable';
  end if;

  v_count := coalesce(jsonb_array_length(p_attendees), 0);
  if v_count < 1 or v_count > v_event.max_tickets_per_order then
    raise exception 'invalid_ticket_count';
  end if;
  if coalesce(btrim(p_buyer ->> 'name'), '') = '' or coalesce(btrim(p_buyer ->> 'email'), '') = '' then
    raise exception 'buyer_incomplete';
  end if;

  if p_user_id is not null then
    v_is_member := private.is_active_member(p_user_id);
  end if;
  v_opens := case
    when v_is_member and v_event.member_presale_opens_at is not null
      then least(v_event.member_presale_opens_at, v_event.sales_open_at)
    else v_event.sales_open_at
  end;
  if now() < v_opens or (v_event.sales_close_at is not null and now() >= v_event.sales_close_at) then
    raise exception 'sales_closed';
  end if;

  insert into public.orders (
    id, kind, user_id, status, fulfillment_status,
    buyer_name, buyer_email, buyer_phone, buyer_document_type, buyer_document_number, expires_at
  ) values (
    v_order_id, 'ticket', p_user_id, 'pending', 'not_applicable',
    btrim(p_buyer ->> 'name'), btrim(p_buyer ->> 'email'), nullif(btrim(p_buyer ->> 'phone'), ''),
    nullif(p_buyer ->> 'document_type', '')::public.document_type, nullif(btrim(p_buyer ->> 'document_number'), ''),
    v_expires
  );

  -- Serializa por documento (orden determinista) para que el límite por documento sea exacto
  for v_doc in
    select distinct t.a ->> 'document_type' as dt, btrim(t.a ->> 'document_number') as dn
      from jsonb_array_elements(p_attendees) as t(a)
     order by 1, 2
  loop
    if v_doc.dt is null or coalesce(v_doc.dn, '') = '' then
      raise exception 'attendee_document_required';
    end if;
    perform pg_advisory_xact_lock(hashtextextended(p_ticketed_event_id::text || ':' || v_doc.dt || ':' || v_doc.dn, 0));
  end loop;

  for v_att in
    select t.a as a from jsonb_array_elements(p_attendees) as t(a) order by t.a ->> 'ticket_type_id'
  loop
    select tt.* into v_type
      from public.ticket_types tt
      join public.sections s on s.id = tt.section_id
     where tt.id = (v_att.a ->> 'ticket_type_id')::uuid
       and s.ticketed_event_id = p_ticketed_event_id
       and tt.is_active and s.is_active;
    if not found then
      raise exception 'ticket_type_invalid';
    end if;
    if v_type.members_only and not v_is_member then
      raise exception 'members_only';
    end if;

    update public.ticket_types
       set quantity_reserved = quantity_reserved + 1
     where id = v_type.id and quantity_sold + quantity_reserved < quantity_total;
    if not found then
      raise exception 'sold_out' using detail = v_type.name;
    end if;

    select count(*) into v_existing
      from public.tickets
     where ticketed_event_id = p_ticketed_event_id
       and attendee_document_type = (v_att.a ->> 'document_type')::public.document_type
       and attendee_document_number = btrim(v_att.a ->> 'document_number')
       and status in ('pending', 'valid', 'used');
    if v_existing >= v_event.max_tickets_per_document then
      raise exception 'document_limit_exceeded' using detail = btrim(v_att.a ->> 'document_number');
    end if;

    v_price := case when v_is_member and v_type.member_price_cents is not null
                    then v_type.member_price_cents else v_type.price_cents end;

    insert into public.tickets (
      ticketed_event_id, ticket_type_id, order_id, user_id,
      attendee_name, attendee_document_type, attendee_document_number,
      status, price_cents, expires_at
    ) values (
      p_ticketed_event_id, v_type.id, v_order_id, p_user_id,
      btrim(v_att.a ->> 'full_name'),
      (v_att.a ->> 'document_type')::public.document_type,
      btrim(v_att.a ->> 'document_number'),
      'pending', v_price, v_expires
    );
    v_total := v_total + v_price;
  end loop;

  if v_total <= 0 then
    raise exception 'order_total_invalid';
  end if;

  insert into public.order_items (
    order_id, item_kind, ticket_type_id, description, quantity, unit_price_cents, total_cents
  )
  select v_order_id, 'ticket', t.ticket_type_id, 'Boleta ' || tt.name, count(*)::integer, t.price_cents, sum(t.price_cents)
    from public.tickets t
    join public.ticket_types tt on tt.id = t.ticket_type_id
   where t.order_id = v_order_id
   group by t.ticket_type_id, tt.name, t.price_cents;

  update public.orders
     set subtotal_cents = v_total, total_cents = v_total
   where id = v_order_id;

  return v_order_id;
end;
$$;

revoke all on function public.create_ticket_order(uuid, uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_ticket_order(uuid, uuid, jsonb, jsonb) to service_role;


-- ---------------------------------------------------------------------
-- RPC (solo service_role): validar una boleta en puerta (atómico: evita el doble ingreso)
-- El servidor verifica ANTES la firma HMAC del QR y extrae ticket_id + nonce.
-- Devuelve jsonb: {result: ok | already_used | invalid | wrong_event | not_valid, ...}
-- ---------------------------------------------------------------------
create or replace function public.validate_ticket(
  p_ticket_id         uuid,
  p_nonce             uuid,
  p_ticketed_event_id uuid,
  p_gate              text,
  p_scanned_by        uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ticket  public.tickets%rowtype;
  v_result  text;
  v_section text;
begin
  update public.tickets
     set status = 'used', used_at = now()
   where id = p_ticket_id
     and qr_nonce = p_nonce
     and ticketed_event_id = p_ticketed_event_id
     and status = 'valid'
  returning * into v_ticket;

  if found then
    select s.name into v_section
      from public.ticket_types tt join public.sections s on s.id = tt.section_id
     where tt.id = v_ticket.ticket_type_id;
    insert into public.scans (ticket_id, ticketed_event_id, gate, result, scanned_by)
    values (v_ticket.id, p_ticketed_event_id, p_gate, 'ok', p_scanned_by);
    return jsonb_build_object(
      'result', 'ok',
      'attendee_name', v_ticket.attendee_name,
      'section', v_section
    );
  end if;

  select * into v_ticket from public.tickets where id = p_ticket_id;
  if not found or v_ticket.qr_nonce <> p_nonce then
    v_result := 'invalid';
  elsif v_ticket.ticketed_event_id <> p_ticketed_event_id then
    v_result := 'wrong_event';
  elsif v_ticket.status = 'used' then
    v_result := 'already_used';
  else
    v_result := 'not_valid';
  end if;

  insert into public.scans (ticket_id, ticketed_event_id, gate, result, scanned_by)
  values (
    case when v_result = 'invalid' then null else v_ticket.id end,
    p_ticketed_event_id, p_gate, v_result, p_scanned_by
  );
  return jsonb_build_object(
    'result', v_result,
    'used_at', case when v_result = 'already_used' then v_ticket.used_at end
  );
end;
$$;

revoke all on function public.validate_ticket(uuid, uuid, uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.validate_ticket(uuid, uuid, uuid, text, uuid) to service_role;


-- ---------------------------------------------------------------------
-- RPC (solo service_role): cortesía (boleta sin orden) y reembolso de boleta
-- ---------------------------------------------------------------------
create or replace function public.issue_complimentary_ticket(
  p_ticket_type_id uuid,
  p_full_name      text,
  p_document_type  public.document_type,
  p_document_number text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_type  public.ticket_types%rowtype;
  v_event uuid;
  v_id    uuid;
begin
  select tt.* into v_type from public.ticket_types tt where tt.id = p_ticket_type_id;
  if not found then
    raise exception 'ticket_type_invalid';
  end if;
  select s.ticketed_event_id into v_event from public.sections s where s.id = v_type.section_id;

  update public.ticket_types
     set quantity_sold = quantity_sold + 1
   where id = v_type.id and quantity_sold + quantity_reserved < quantity_total;
  if not found then
    raise exception 'sold_out' using detail = v_type.name;
  end if;

  insert into public.tickets (
    ticketed_event_id, ticket_type_id, attendee_name, attendee_document_type, attendee_document_number,
    status, price_cents, is_complimentary, issued_at
  ) values (
    v_event, v_type.id, btrim(p_full_name), p_document_type, btrim(p_document_number),
    'valid', 0, true, now()
  ) returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.issue_complimentary_ticket(uuid, text, public.document_type, text) from public, anon, authenticated;
grant execute on function public.issue_complimentary_ticket(uuid, text, public.document_type, text) to service_role;


create or replace function public.refund_ticket(p_ticket_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ticket public.tickets%rowtype;
begin
  update public.tickets
     set status = 'refunded'
   where id = p_ticket_id and status = 'valid'
  returning * into v_ticket;
  if not found then
    raise exception 'ticket_not_refundable';
  end if;
  update public.ticket_types set quantity_sold = greatest(quantity_sold - 1, 0) where id = v_ticket.ticket_type_id;
end;
$$;

revoke all on function public.refund_ticket(uuid) from public, anon, authenticated;
grant execute on function public.refund_ticket(uuid) to service_role;


-- ---------------------------------------------------------------------
-- Reporte de ventas por localidad (la vista respeta el RLS de quien consulta: operaciones)
-- ---------------------------------------------------------------------
create view public.ticketing_sales_report
with (security_invoker = true) as
select
  s.ticketed_event_id,
  s.id   as section_id,
  s.name as section_name,
  tt.id  as ticket_type_id,
  tt.name as ticket_type_name,
  tt.price_cents,
  tt.quantity_total,
  tt.quantity_sold,
  tt.quantity_reserved,
  tt.quantity_total - tt.quantity_sold - tt.quantity_reserved as quantity_available,
  (select count(*) from public.tickets t where t.ticket_type_id = tt.id and t.status = 'used') as entered
from public.ticket_types tt
join public.sections s on s.id = tt.section_id;

revoke all on table public.ticketing_sales_report from anon, authenticated;
grant select on table public.ticketing_sales_report to authenticated;



-- Funciones de private: nadie del cliente las ejecuta (solo los helpers de RLS)
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.has_role(public.app_role) to authenticated, service_role;
grant execute on function private.has_any_role(public.app_role[]) to authenticated, service_role;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
```


---

## 8. Matriz de acceso (generada del esquema real)

Generada consultando `pg_policies` y los privilegios por columna del esquema ya migrado. Leyenda: **R** leer · **C** crear · **U** actualizar · **D** eliminar · `*` filtrado por condición (publicado, activo, vigente, habilitado…) · **propio** = solo las filas del usuario · `admin` hereda **todo** y no se repite en las columnas de staff. "Servidor" = `service_role` (clave secreta), que puede todo y no se lista.

| Tabla | `anon` | Hincha (`authenticated` sin rol) | Staff con lectura adicional | Staff con escritura |
|---|---|---|---|---|
| `alert_banners` | R* | R* | editor | editor |
| `audit_log` | — | — | solo admin | — |
| `cart_items` | — | RCUD propio | — | — |
| `carts` | — | RCUD propio | — | — |
| `categories` | R | R | — | editor |
| `competitions` | R | R | — | editor |
| `contact_messages` | — | — | editor, commercial | editor (U), commercial (U) · UPDATE solo en: status |
| `content_revisions` | — | — | editor | editor (C) |
| `coupons` | — | — | commercial | commercial |
| `customer_addresses` | — | RCUD propio | — | — |
| `galleries` | R* | R* | editor | editor |
| `gallery_items` | R* | R* | — | editor |
| `home_sections` | R* | R* | editor | editor |
| `invoices` | — | R propio (vía su pedido) | commercial, member_support | — |
| `match_events` | R* | R* | — | editor |
| `match_lineups` | R* | R* | — | editor |
| `matches` | R* | R* | editor | editor |
| `media` | R | R | — | editor, commercial |
| `membership_plans` | R* | R* | commercial | commercial |
| `memberships` | — | R propio | commercial, member_support | — |
| `navigation_items` | R* | R* | solo admin | solo admin |
| `newsletter_subscribers` | — | — | editor | solo admin |
| `order_items` | — | R propio (vía su pedido) | commercial, member_support | — |
| `orders` | — | R propio | commercial, member_support | commercial (U) · UPDATE solo en: carrier, fulfillment_status, tracking_number |
| `pages` | R* | R* | editor | editor |
| `payments` | — | — | member_support | — |
| `player_seasons` | R* | R* | — | editor |
| `players` | R* | R* | editor | editor |
| `post_matches` | R* | R* | — | editor |
| `post_players` | R* | R* | — | editor |
| `post_tags` | R* | R* | — | editor |
| `posts` | R* | R* | editor | editor |
| `product_categories` | R* | R* | commercial | commercial |
| `product_images` | R* | R* | — | commercial |
| `product_variants` | R* | R* | commercial | commercial |
| `products` | R* | R* | commercial | commercial |
| `profiles` | — | RU propio | member_support | — · UPDATE solo en: birth_date, document_number, document_type, full_name, marketing_consent_at, phone |
| `scans` | — | — | operations, validator | — |
| `seasons` | R | R | — | editor |
| `sections` | R* | R* | operations | operations |
| `shipping_zones` | R* | R* | commercial | commercial |
| `site_settings` | R | R | — | solo admin |
| `sponsor_leads` | — | — | commercial | commercial (UD) · UPDATE solo en: status |
| `sponsors` | R* | R* | commercial | commercial |
| `staff_members` | R* | R* | editor | editor |
| `standing_rows` | R | R | — | editor |
| `standings` | R | R | — | editor |
| `tags` | R | R | — | editor |
| `teams` | R | R | — | editor |
| `ticket_types` | R* | R* | operations | operations |
| `ticketed_events` | R* | R* | operations | operations |
| `tickets` | — | R propio | operations | — |
| `user_roles` | — | R propio | solo admin | solo admin |
| `venues` | R | R | — | editor |

Vistas: `ticketing_sales_report`

**Notas**
- `order_items` e `invoices` heredan de `orders`: los lee el **dueño del pedido**, `commercial` y `member_support`.
- `tickets`: el dueño lee sus boletas; `operations` lee todas; **ningún** cliente escribe (emisión y validación por RPC).
- `scans`: lo leen `operations` y `validator`; lo escribe `validate_ticket`.
- `profiles`: el dueño actualiza solo sus datos personales (no `privacy_accepted_at` ni `privacy_version`, que escribe el servidor como evidencia de Habeas Data).
- `audit_log`: solo `admin` lee; los triggers escriben.
- Tablas de `private` (`app_environment`, `rate_limits`, `webhook_events`): sin acceso para ningún rol de cliente; las usan las funciones.

---

## 9. Funciones RPC, flujos y cron

### 9.1 Contratos de las RPC (todas `security definer`, **solo `service_role`**)
Se llaman desde el servidor con el cliente admin: `const { data, error } = await admin.rpc('<nombre>', { …parámetros })`. En caso de error, `error.message` trae el **código** (`insufficient_stock`…) y `error.details` el dato asociado (p. ej. el SKU).

| RPC | Parámetros | Retorna | Códigos de error (`error.message`) |
|---|---|---|---|
| `rate_limit_hit(p_key text, p_window_seconds int, p_max int)` | clave (`contact:<ip_hash>`), ventana en segundos, máximo | `boolean` (`true` = permitido) | `invalid_rate_limit_parameters` |
| `create_shop_order(p_user_id uuid\|null, p_cart_id uuid, p_shipping_zone_id uuid, p_coupon_code text\|null, p_buyer jsonb, p_shipping_address jsonb\|null)` | `p_buyer`: `{name, email, phone?, document_type?, document_number?}` · `p_shipping_address`: `{recipient_name?, phone?, department, city, address_line, notes?}` (null si la zona es de recogida) | `uuid` (id de la orden) | `cart_not_found`, `cart_forbidden`, `cart_empty`, `shipping_zone_invalid`, `shipping_address_required`, `buyer_incomplete`, `item_unavailable`, `insufficient_stock`, `personalization_not_allowed`, `coupon_invalid`, `coupon_members_only`, `coupon_min_not_met`, `coupon_exhausted`, `order_total_invalid` |
| `apply_payment_event(p_provider, p_event_id, p_event_type, p_reference, p_provider_status, p_provider_transaction_id, p_amount_cents bigint, p_payment_method, p_payload jsonb)` | Ver 9.2 | `jsonb` `{result, order_id?, order_kind?, payment_status?}`; `result` ∈ `processed`, `duplicate`, `ignored`, `amount_mismatch`, `already_approved`, `voided_after_approval` | (no lanza por eventos inválidos: los clasifica en `result`) |
| `create_membership_order(p_user_id uuid, p_plan_id uuid, p_holders jsonb, p_buyer jsonb)` | `p_holders`: `[{full_name, document_type, document_number, birth_date, guardian_full_name?, guardian_document_type?, guardian_document_number?, guardian_consent?}]` | `uuid` | `plan_unavailable`, `invalid_holders_count`, `plan_sold_out`, `buyer_incomplete`, `guardian_required` |
| `create_ticket_order(p_user_id uuid\|null, p_ticketed_event_id uuid, p_attendees jsonb, p_buyer jsonb)` | `p_attendees`: `[{ticket_type_id, full_name, document_type, document_number}]` (una fila = una boleta) | `uuid` | `event_unavailable`, `invalid_ticket_count`, `buyer_incomplete`, `sales_closed`, `attendee_document_required`, `ticket_type_invalid`, `members_only`, `sold_out`, `document_limit_exceeded`, `order_total_invalid` |
| `validate_ticket(p_ticket_id uuid, p_nonce uuid, p_ticketed_event_id uuid, p_gate text, p_scanned_by uuid)` | `p_nonce` = `qr_nonce` de la boleta (viene dentro del QR firmado) | `jsonb` `{result, attendee_name?, section?, used_at?}`; `result` ∈ `ok`, `already_used`, `invalid`, `wrong_event`, `not_valid` | — |
| `issue_complimentary_ticket(p_ticket_type_id uuid, p_full_name text, p_document_type document_type, p_document_number text)` | | `uuid` (boleta válida sin orden) | `ticket_type_invalid`, `sold_out` |
| `refund_ticket(p_ticket_id uuid)` | | `void` | `ticket_not_refundable` |

### 9.2 Flujo de pago (tienda, socios y boletas)
```text
Servidor (Server Action, cliente admin)                         Pasarela (Wompi)              Webhook (Route Handler)
1. create_shop_order | create_membership_order | create_ticket_order → order_id (pending, con vencimiento)
2. insert into payments (order_id, reference, amount_cents = orders.total_cents)    ← reference ÚNICO por intento (p. ej. PFC-<order_number>-<n>)
3. Calcular la firma de integridad y redirigir al checkout ────────────────────────▶ el hincha paga
4.                                                                                  ──── POST evento ───▶ 5. VERIFICAR la firma/checksum (si falla: 401, sin tocar la DB)
                                                                                                          6. rpc('apply_payment_event', {…})
                                                                                                          7. Si result = 'processed' y payment_status = 'approved':
                                                                                                             factura electrónica, email, QR/carnet (según order_kind)
```
**Mapeo sugerido para Wompi** (confirmar con la documentación vigente en F4):

| Parámetro | Valor |
|---|---|
| `p_provider` | `'wompi'` |
| `p_event_id` | `` `${transaction.id}:${transaction.status}` `` (idempotente por transición de estado) |
| `p_event_type` | `event.event` (p. ej. `transaction.updated`) |
| `p_reference` | `transaction.reference` |
| `p_provider_status` | `transaction.status` (`APPROVED`, `DECLINED`, `VOIDED`, `ERROR`, `PENDING`) |
| `p_provider_transaction_id` | `transaction.id` |
| `p_amount_cents` | `transaction.amount_in_cents` |
| `p_payment_method` | `transaction.payment_method_type` |
| `p_payload` | El evento, **sin** datos sensibles de la tarjeta |

Garantías de `apply_payment_event` (probadas): idempotente por `(provider, event_id)`; compara el **monto del evento con el del intento de pago**; no regresa un pago aprobado; marca `needs_review` si el pago llega tarde, está duplicado o fue anulado; al aprobar llama a `private.fulfill_order` (activa membresías o confirma boletas).

### 9.3 QR de boletas y carnets (contrato con la DB)
```ts
// Emitir (servidor): el token NO lleva datos personales
const payload = base64url(JSON.stringify({ t: ticket.id, n: ticket.qr_nonce, e: ticket.ticketed_event_id }))
const token = `${payload}.${hmacSha256(process.env.QR_SIGNING_SECRET!, payload)}`

// Validar en puerta (Route Handler con rol `validator`): 1) verificar HMAC; 2) llamar a la RPC
const { data } = await admin.rpc('validate_ticket', {
  p_ticket_id: t, p_nonce: n, p_ticketed_event_id: e, p_gate: 'Puerta 1', p_scanned_by: user.id,
})
// data.result: 'ok' | 'already_used' | 'invalid' | 'wrong_event' | 'not_valid'
```
El estado `used` se marca con un `UPDATE … WHERE status = 'valid'` atómico: dos escaneos simultáneos no pueden entrar los dos.

### 9.4 Reglas que aplica la base de datos (no se repiten en el código)
| Regla | Dónde |
|---|---|
| Precios, descuentos, envío e IVA incluido se calculan en SQL; el cliente nunca envía montos | `create_*_order` |
| Stock: `UPDATE … WHERE stock >= qty` (sin sobreventa); cupón con tope de usos | `create_shop_order` |
| Cupos de membresía (`max_slots`) con bloqueo del plan | `create_membership_order` |
| Menores de 18 años exigen acudiente y consentimiento | trigger `validate_membership_holder` |
| Inventario de boletas, límite por orden y **por documento** (con `pg_advisory_xact_lock`) | `create_ticket_order` |
| Todo partido incluye al club propio; los eventos solo de jugadores alineados | triggers de `matches` y `match_events` |
| Una sola temporada actual y un solo club propio | índices únicos parciales |
| Dorsal único por temporada; `PJ = G + E + P`; marcador consistente | restricciones |

### 9.5 Tareas programadas
Se crean en las migraciones. Ver la tabla de §6.4. En Supabase se pueden consultar con `select jobid, jobname, schedule, active from cron.job;` y su historial en `cron.job_run_details`.

---

## 10. Consultas típicas del sitio (`supabase-js`)

Todas usan el **cliente público** (rol `anon`) salvo que se indique. Los **nombres de las llaves foráneas** usados en los *embeds* se verificaron en el esquema migrado; las consultas en sí **no se ejecutaron contra PostgREST real** (se validan al construir cada pantalla; ver U15 en §14). Recuerda paginar con `.range(from, to)`.

```ts
const now = new Date().toISOString()

// Próximo partido (home)
const { data: next } = await supabase
  .from('matches')
  .select(`id, slug, round, kickoff_at, status, ticket_url,
    home_team:teams!matches_home_team_id_fkey(name, short_name, slug, crest:media!teams_crest_media_id_fkey(bucket, path, alt)),
    away_team:teams!matches_away_team_id_fkey(name, short_name, slug, crest:media!teams_crest_media_id_fkey(bucket, path, alt)),
    venue:venues(name, slug, address),
    competition:competitions(name, slug)`)
  .gte('kickoff_at', now).in('status', ['scheduled', 'live', 'postponed'])
  .order('kickoff_at').limit(1).maybeSingle()

// Resultados recientes
const { data: results } = await supabase
  .from('matches')
  .select('slug, round, kickoff_at, home_score, away_score, home_team:teams!matches_home_team_id_fkey(name, short_name), away_team:teams!matches_away_team_id_fkey(name, short_name)')
  .eq('status', 'finished').order('kickoff_at', { ascending: false }).limit(5)

// Noticias (listado paginado, solo publicadas: RLS lo garantiza)
const { data: posts, count } = await supabase
  .from('posts')
  .select('title, slug, excerpt, published_at, hero:media!posts_hero_image_id_fkey(bucket, path, alt), category:categories!posts_category_id_fkey(name, slug)', { count: 'exact' })
  .order('published_at', { ascending: false }).range(0, 11)

// Plantel de la temporada actual con dorsal
const { data: squad } = await supabase
  .from('player_seasons')
  .select('shirt_number, player:players(full_name, nickname, slug, position, portrait:media!players_portrait_media_id_fkey(bucket, path, alt)), season:seasons!inner(is_current)')
  .eq('season.is_current', true).order('shirt_number')

// Tabla de posiciones
const { data: table } = await supabase
  .from('standing_rows')
  .select('played, won, drawn, lost, goals_for, goals_against, goal_diff, points, form, team:teams!standing_rows_team_id_fkey(name, short_name, slug, is_own_club), standing:standings!inner(updated_at, competition:competitions!inner(slug))')
  .eq('standing.competition.slug', 'torneo-ascenso-2027-i')
  .order('points', { ascending: false }).order('goal_diff', { ascending: false }).order('goals_for', { ascending: false })

// Ficha de partido: alineaciones y eventos
const { data: match } = await supabase
  .from('matches')
  .select(`*, lineups:match_lineups(is_starter, shirt_number, player:players(full_name, slug)),
    events:match_events(minute, extra_minute, kind, player_name, team_id, player:players!match_events_player_id_fkey(full_name, slug))`)
  .eq('slug', slug).single()

// Tienda: productos con variantes
const { data: products } = await supabase
  .from('products')
  .select('name, slug, price_cents, is_personalizable, variants:product_variants(id, sku, name, stock, price_cents)')
  .order('position')

// Boletería: evento con localidades y tipos (disponibilidad = total - vendidas - reservadas)
const { data: ticketing } = await supabase
  .from('ticketed_events')
  .select('id, name, sales_open_at, sales_close_at, sections(id, name, kind, ticket_types(id, name, price_cents, member_price_cents, members_only, quantity_total, quantity_sold, quantity_reserved))')
  .eq('match_id', matchId).maybeSingle()
```
**Con sesión** (cliente de servidor/navegador): `orders`, `memberships` y `tickets` devuelven solo las filas del usuario gracias a RLS; no hace falta filtrar por `user_id` (se recomienda igualmente para claridad).

---

## 11. Datos semilla de desarrollo

Archivo: **`supabase/seeds/dev_seed.sql`**. Se ejecuta con `pnpm seed`.

| Propiedad | Detalle |
|---|---|
| Entorno | Solo corre si `private.app_environment = 'dev'` (si es `prod` o está vacío, **aborta** con `SEED BLOQUEADO`) |
| Idempotencia | Si ya existe el club `platzifc`, no hace nada (probado: segunda ejecución sin cambios) |
| Contenido | Config del sitio y navegación; temporada 2027 y torneo; platziFC + 7 rivales **ficticios**; estadio; 22 jugadores con dorsal y 4 del cuerpo técnico; 12 partidos (6 jugados con alineaciones y eventos coherentes con el marcador, 6 por jugar); tabla de 8 equipos; 3 categorías, 3 etiquetas y 9 noticias (incluye 1 programada y 1 borrador); páginas del club y legales (placeholder "Pendiente de revisión legal"); 3 patrocinadores; secciones de la home; tienda (3 productos, 9 variantes, 3 zonas de envío, cupón `DEMO10`); 4 planes de socio; evento de boletería para la Fecha 7 con 5 localidades y 7 tipos |
| Qué NO incluye | Imágenes (no hay archivos en Storage: las FK de imágenes quedan en `null` y el sitio usa *placeholders*), usuarios ni roles |
| Datos | **Todos ficticios**: cualquier parecido con personas o clubes reales es casual |

**Orden de ejecución (🤖):**
```bash
pnpm db:env dev      # una sola vez por proyecto
pnpm seed
```

### Archivo `supabase/seeds/dev_seed.sql`

```sql
-- =====================================================================
-- Datos semilla de DESARROLLO (platziFC) — todos los datos son FICTICIOS
--  · Solo corre si private.app_environment = 'dev'
--  · Idempotente: si ya existe el club 'platzifc', no hace nada
--  · Se ejecuta como `postgres` (ignora RLS) con scripts/run-sql.ts
-- =====================================================================
do $seed$
declare
  v_env     text;
  v_season  uuid;
  v_comp    uuid;
  v_own     uuid;
  v_venue   uuid;
  v_event   uuid;
  v_next    uuid;
  v_sec     uuid;
  v_standing uuid;
begin
  select name into v_env from private.app_environment limit 1;
  if v_env is distinct from 'dev' then
    raise exception 'SEED BLOQUEADO: private.app_environment = % (se requiere dev)', coalesce(v_env, 'NULL');
  end if;
  if exists (select 1 from public.teams where slug = 'platzifc') then
    raise notice 'Seed ya aplicado: no se hace nada.';
    return;
  end if;

  -- ------------------------------------------------------------------
  -- Configuración del sitio y navegación
  -- ------------------------------------------------------------------
  update public.site_settings set
    tagline       = 'Bogotá, nuestra casa. Nuestro fútbol.',
    contact_email = 'contacto@platzifc.example',
    contact_phone = '+57 601 000 0000',
    address       = 'Bogotá D.C., Colombia',
    social        = '{"instagram":"https://instagram.com/platzifc","x":"https://x.com/platzifc","youtube":"https://youtube.com/@platzifc","tiktok":"https://tiktok.com/@platzifc"}',
    default_seo   = '{"title":"platziFC | Sitio oficial","description":"Noticias, plantel, partidos y tabla del club de fútbol platziFC de Bogotá."}'
  where id = 1;

  insert into public.navigation_items (location, label, url, position) values
    ('header', 'Noticias', '/noticias', 1),
    ('header', 'Plantel', '/plantel', 2),
    ('header', 'Partidos', '/partidos', 3),
    ('header', 'Tabla', '/tabla-de-posiciones', 4),
    ('header', 'El club', '/club/historia', 5),
    ('header', 'Patrocinadores', '/patrocinadores', 6),
    ('header', 'Contacto', '/contacto', 7),
    ('legal', 'Términos y condiciones', '/legal/terminos', 1),
    ('legal', 'Tratamiento de datos', '/legal/tratamiento-de-datos', 2),
    ('legal', 'Aviso de privacidad', '/legal/aviso-de-privacidad', 3),
    ('legal', 'Política de cookies', '/legal/cookies', 4);

  -- ------------------------------------------------------------------
  -- Competencia
  -- ------------------------------------------------------------------
  insert into public.seasons (name, year, is_current) values ('Temporada 2027', 2027, true) returning id into v_season;
  insert into public.competitions (season_id, name, slug, kind, stage, starts_on)
    values (v_season, 'Torneo de Ascenso 2027-I', 'torneo-ascenso-2027-i', 'league', 'Todos contra todos', current_date - 60)
    returning id into v_comp;

  insert into public.teams (name, short_name, slug, city, is_own_club) values ('platziFC', 'PFC', 'platzifc', 'Bogotá', true)
    returning id into v_own;
  insert into public.teams (name, short_name, slug, city) values
    ('Sabana FC', 'SAB', 'sabana-fc', 'Chía'),
    ('Andino SC', 'AND', 'andino-sc', 'Tunja'),
    ('Llanos United', 'LLA', 'llanos-united', 'Villavicencio'),
    ('Cafetero FC', 'CAF', 'cafetero-fc', 'Manizales'),
    ('Pacífico Atlético', 'PAC', 'pacifico-atletico', 'Buenaventura'),
    ('Altiplano FC', 'ALT', 'altiplano-fc', 'Duitama'),
    ('Valle Dorado', 'VAL', 'valle-dorado', 'Palmira');

  insert into public.venues (name, slug, address, capacity, sections, lat, lng, how_to_get_there)
    values ('Estadio Demo del Norte', 'estadio-demo-del-norte', 'Calle 100 # 10-00, Bogotá', 8000,
            '{Occidental,Oriental,Norte,Sur,Palcos}', 4.686000, -74.050000,
            '{"transmilenio":"Estación Calle 100 (troncal Norte)","parqueaderos":"Parqueadero público a 300 m"}')
    returning id into v_venue;

  -- ------------------------------------------------------------------
  -- Plantel (22 jugadores ficticios) y cuerpo técnico
  -- ------------------------------------------------------------------
  insert into public.players (full_name, nickname, slug, position, birth_date, birth_place, height_cm, foot, bio) values
    ('Anselmo Quiroga',    null,         'anselmo-quiroga',    'GK', '1994-03-12', 'Bogotá',        188, 'right', '{}'),
    ('Teodoro Bejarano',   null,         'teodoro-bejarano',   'GK', '1999-07-21', 'Zipaquirá',     185, 'right', '{}'),
    ('Ciro Almanza',       null,         'ciro-almanza',       'GK', '2003-01-30', 'Bogotá',        183, 'left',  '{}'),
    ('Rodrigo Ocampo',     'Rodri',      'rodrigo-ocampo',     'DF', '1996-05-04', 'Cali',          181, 'right', '{}'),
    ('Fabián Sarmiento',   null,         'fabian-sarmiento',   'DF', '1997-11-18', 'Bucaramanga',   184, 'left',  '{}'),
    ('Néstor Valbuena',    null,         'nestor-valbuena',    'DF', '1993-09-09', 'Ibagué',        186, 'right', '{}'),
    ('Julián Pedraza',     null,         'julian-pedraza',     'DF', '2000-02-14', 'Bogotá',        178, 'right', '{}'),
    ('Mauricio Cardozo',   null,         'mauricio-cardozo',   'DF', '1998-06-25', 'Soacha',        180, 'left',  '{}'),
    ('Esteban Lozada',     null,         'esteban-lozada',     'DF', '2002-12-02', 'Bogotá',        177, 'right', '{}'),
    ('Hernán Arbeláez',    null,         'hernan-arbelaez',    'DF', '1995-04-17', 'Pereira',       182, 'right', '{}'),
    ('Gustavo Pinzón',     'Tavo',       'gustavo-pinzon',     'MF', '1995-08-08', 'Bogotá',        176, 'right', '{}'),
    ('Iván Cifuentes',     null,         'ivan-cifuentes',     'MF', '1998-10-03', 'Facatativá',    174, 'both',  '{}'),
    ('Santiago Mojica',    'Santi',      'santiago-mojica',    'MF', '1997-01-26', 'Bogotá',        175, 'left',  '{}'),
    ('Leonel Tamayo',      null,         'leonel-tamayo',      'MF', '1999-03-31', 'Medellín',      178, 'right', '{}'),
    ('Alexis Guerrero',    null,         'alexis-guerrero',    'MF', '2001-05-19', 'Bogotá',        172, 'right', '{}'),
    ('Brayan Mendivelso',  null,         'brayan-mendivelso',  'MF', '2004-09-11', 'Chía',          173, 'left',  '{}'),
    ('Darío Escandón',     null,         'dario-escandon',     'MF', '1996-07-07', 'Bogotá',        177, 'right', '{}'),
    ('Wilmar Ledesma',     'Wil',        'wilmar-ledesma',     'FW', '1996-02-22', 'Quibdó',        180, 'right', '{}'),
    ('Camilo Barragán',    null,         'camilo-barragan',    'FW', '1999-12-12', 'Bogotá',        179, 'right', '{}'),
    ('Yeison Cuéllar',     null,         'yeison-cuellar',     'FW', '1997-06-06', 'Neiva',         176, 'left',  '{}'),
    ('Óscar Rangel',       null,         'oscar-rangel',       'FW', '2002-08-29', 'Bogotá',        181, 'right', '{}'),
    ('Mateo Villamil',     null,         'mateo-villamil',     'FW', '2003-04-04', 'Bogotá',        175, 'both',  '{}');

  insert into public.player_seasons (player_id, season_id, shirt_number)
  select p.id, v_season, s.shirt
  from (values
    ('anselmo-quiroga', 1), ('teodoro-bejarano', 12), ('ciro-almanza', 22),
    ('rodrigo-ocampo', 2), ('fabian-sarmiento', 3), ('nestor-valbuena', 4), ('julian-pedraza', 5),
    ('mauricio-cardozo', 13), ('esteban-lozada', 15), ('hernan-arbelaez', 23),
    ('gustavo-pinzon', 6), ('ivan-cifuentes', 8), ('santiago-mojica', 10), ('leonel-tamayo', 14),
    ('alexis-guerrero', 16), ('brayan-mendivelso', 18), ('dario-escandon', 21),
    ('wilmar-ledesma', 9), ('camilo-barragan', 11), ('yeison-cuellar', 7), ('oscar-rangel', 17), ('mateo-villamil', 19)
  ) as s(slug, shirt)
  join public.players p on p.slug = s.slug;

  insert into public.staff_members (full_name, role, position) values
    ('Hernando Beltrán', 'head_coach', 1),
    ('Marcela Rivas', 'assistant_coach', 2),
    ('Pablo Echeverri', 'goalkeeper_coach', 3),
    ('Dra. Natalia Cortés', 'doctor', 4);

  -- ------------------------------------------------------------------
  -- Partidos: 6 jugados (Fechas 1-6) y 6 por jugar (Fechas 7-12), 20:00 hora de Bogotá
  -- ------------------------------------------------------------------
  insert into public.matches (competition_id, round, home_team_id, away_team_id, venue_id, kickoff_at, status, home_score, away_score, slug, preview, report)
  select v_comp, 'Fecha ' || m.fecha,
         case when m.home then v_own else r.id end,
         case when m.home then r.id else v_own end,
         case when m.home then v_venue else null end,
         ((date_trunc('day', now() at time zone 'America/Bogota') + interval '20 hours' + (m.days || ' days')::interval) at time zone 'America/Bogota'),
         case when m.days < 0 then 'finished'::public.match_status else 'scheduled'::public.match_status end,
         case when m.days < 0 then (case when m.home then m.pf else m.rv end) end,
         case when m.days < 0 then (case when m.home then m.rv else m.pf end) end,
         'platzifc-vs-' || r.slug || '-' || to_char(date_trunc('day', now() at time zone 'America/Bogota') + (m.days || ' days')::interval, 'YYYY-MM-DD'),
         '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Previa del partido (texto de ejemplo)."}]}]}',
         case when m.days < 0 then '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Crónica del partido (texto de ejemplo)."}]}]}' else '{}' end::jsonb
  from (values
    (1, 'sabana-fc',         true,  -42, 2, 0),
    (2, 'andino-sc',         false, -35, 1, 1),
    (3, 'llanos-united',     true,  -28, 3, 1),
    (4, 'cafetero-fc',       false, -21, 0, 2),
    (5, 'pacifico-atletico', true,  -14, 1, 0),
    (6, 'altiplano-fc',      false,  -7, 2, 2),
    (7, 'valle-dorado',      true,    7, 0, 0),
    (8, 'sabana-fc',         false,  14, 0, 0),
    (9, 'andino-sc',         true,   21, 0, 0),
    (10,'llanos-united',     false,  28, 0, 0),
    (11,'cafetero-fc',       true,   35, 0, 0),
    (12,'pacifico-atletico', false,  42, 0, 0)
  ) as m(fecha, rival, home, days, pf, rv)
  join public.teams r on r.slug = m.rival;

  -- Alineaciones de los partidos jugados: 11 titulares + 3 suplentes
  insert into public.match_lineups (match_id, player_id, is_starter, shirt_number)
  select mt.id, ps.player_id, ps.rn <= 11, ps.shirt_number
  from public.matches mt
  cross join lateral (
    select ps2.player_id, ps2.shirt_number, row_number() over (order by ps2.shirt_number) as rn
    from public.player_seasons ps2
    where ps2.season_id = v_season and ps2.shirt_number in (1, 2, 3, 4, 5, 6, 8, 10, 7, 9, 11, 12, 14, 17)
  ) ps
  where mt.status = 'finished';

  -- Eventos: goles de platziFC (por dorsal) y de rivales (por nombre) + algunas tarjetas
  insert into public.match_events (match_id, minute, kind, team_id, player_id)
  select mt.id, e.minute, e.kind::public.match_event_kind, v_own, ps.player_id
  from (values
    (1, 23, 'goal', 9), (1, 67, 'goal', 11),
    (2, 55, 'goal', 9),
    (3, 12, 'goal', 11), (3, 34, 'penalty_goal', 10), (3, 78, 'goal', 7),
    (5, 88, 'goal', 9),
    (6, 30, 'goal', 7), (6, 74, 'goal', 10),
    (2, 40, 'yellow', 6), (4, 62, 'yellow', 4), (4, 85, 'red', 5), (6, 51, 'yellow', 8)
  ) as e(fecha, minute, kind, shirt)
  join public.matches mt on mt.round = 'Fecha ' || e.fecha
  join public.player_seasons ps on ps.season_id = v_season and ps.shirt_number = e.shirt;

  insert into public.match_events (match_id, minute, kind, team_id, player_name)
  select mt.id, e.minute, 'goal', t.id, e.scorer
  from (values
    (2, 80, 'andino-sc', 'Delantero de Andino'),
    (3, 90, 'llanos-united', 'Extremo de Llanos'),
    (4, 18, 'cafetero-fc', 'Volante de Cafetero'), (4, 71, 'cafetero-fc', 'Delantero de Cafetero'),
    (6, 20, 'altiplano-fc', 'Capitán de Altiplano'), (6, 83, 'altiplano-fc', 'Delantero de Altiplano')
  ) as e(fecha, minute, team, scorer)
  join public.matches mt on mt.round = 'Fecha ' || e.fecha
  join public.teams t on t.slug = e.team;

  -- ------------------------------------------------------------------
  -- Tabla de posiciones (8 equipos, 6 fechas)
  -- ------------------------------------------------------------------
  insert into public.standings (competition_id, stage) values (v_comp, 'general') returning id into v_standing;
  insert into public.standing_rows (standing_id, team_id, played, won, drawn, lost, goals_for, goals_against, points, form)
  select v_standing, t.id, r.played, r.won, r.drawn, r.lost, r.gf, r.ga, r.won * 3 + r.drawn, r.form::text[]
  from (values
    ('cafetero-fc',       6, 4, 1, 1, 10, 5, '{W,W,D,W,L}'),
    ('platzifc',          6, 3, 2, 1,  9, 6, '{D,L,W,W,D}'),
    ('sabana-fc',         6, 3, 1, 2,  8, 7, '{W,L,W,D,L}'),
    ('andino-sc',         6, 2, 3, 1,  7, 6, '{D,D,W,L,D}'),
    ('altiplano-fc',      6, 2, 2, 2,  9, 9, '{D,W,L,L,D}'),
    ('llanos-united',     6, 2, 1, 3,  7, 9, '{L,W,L,D,L}'),
    ('valle-dorado',      6, 1, 2, 3,  5, 8, '{L,D,L,W,D}'),
    ('pacifico-atletico', 6, 0, 2, 4,  4, 12, '{L,L,D,L,D}')
  ) as r(slug, played, won, drawn, lost, gf, ga, form)
  join public.teams t on t.slug = r.slug;

  -- ------------------------------------------------------------------
  -- Contenido: categorías, etiquetas, noticias, páginas
  -- ------------------------------------------------------------------
  insert into public.categories (name, slug, position) values ('Club', 'club', 1), ('Partidos', 'partidos', 2), ('Comunidad', 'comunidad', 3);
  insert into public.tags (name, slug) values ('Debut', 'debut'), ('Cantera', 'cantera'), ('Estadio', 'estadio');

  insert into public.posts (title, slug, excerpt, content, category_id, author_name, status, published_at, is_featured)
  select n.title, n.slug, n.excerpt,
         jsonb_build_object('type', 'doc', 'content', jsonb_build_array(
           jsonb_build_object('type', 'paragraph', 'content', jsonb_build_array(jsonb_build_object('type', 'text', 'text', n.excerpt))),
           jsonb_build_object('type', 'paragraph', 'content', jsonb_build_array(jsonb_build_object('type', 'text', 'text', 'Contenido de ejemplo para probar el diseño del sitio.'))))),
         c.id, 'Prensa platziFC', n.status::public.publish_status,
         case when n.status = 'draft' then null else now() + (n.days || ' days')::interval end,
         n.featured
  from (values
    ('platziFC presenta su plantel para el torneo', 'presenta-plantel-torneo', 'El club presentó a los 22 jugadores que afrontarán la temporada.', 'club', 'published', -50, true),
    ('Así será la nueva casa del club en Bogotá', 'nueva-casa-del-club', 'Estadio, accesos y servicios para los hinchas.', 'club', 'published', -45, false),
    ('Crónica: platziFC 2-0 Sabana FC', 'cronica-platzifc-sabana-fc', 'Debut ganador en casa con goles de Ledesma y Barragán.', 'partidos', 'published', -41, false),
    ('Crónica: platziFC 3-1 Llanos United', 'cronica-platzifc-llanos-united', 'Triplete de ideas ofensivas en la tercera fecha.', 'partidos', 'published', -27, false),
    ('Abiertas las inscripciones a la escuela de fútbol', 'inscripciones-escuela-futbol', 'Niños y niñas de 6 a 14 años podrán inscribirse.', 'comunidad', 'published', -20, false),
    ('Crónica: Altiplano FC 2-2 platziFC', 'cronica-altiplano-platzifc', 'Empate agónico en Duitama.', 'partidos', 'published', -6, false),
    ('Previa: platziFC vs Valle Dorado', 'previa-platzifc-valle-dorado', 'Todo lo que debes saber del partido de la fecha 7.', 'partidos', 'published', -1, false),
    ('Anuncio programado: nueva camiseta alterna', 'nueva-camiseta-alterna', 'Se publicará automáticamente en unos días.', 'club', 'published', 5, false),
    ('Borrador: entrevista al técnico', 'borrador-entrevista-tecnico', 'Texto en preparación.', 'club', 'draft', 0, false)
  ) as n(title, slug, excerpt, cat, status, days, featured)
  join public.categories c on c.slug = n.cat;

  insert into public.post_tags (post_id, tag_id)
  select p.id, t.id from public.posts p join public.tags t on t.slug = 'debut' where p.slug in ('presenta-plantel-torneo', 'cronica-platzifc-sabana-fc');
  insert into public.post_matches (post_id, match_id)
  select p.id, m.id from public.posts p join public.matches m on m.round = 'Fecha 1' where p.slug = 'cronica-platzifc-sabana-fc';
  insert into public.post_matches (post_id, match_id)
  select p.id, m.id from public.posts p join public.matches m on m.round = 'Fecha 7' where p.slug = 'previa-platzifc-valle-dorado';

  insert into public.pages (section, slug, title, content, status, published_at, position)
  select p.section, p.slug, p.title,
         jsonb_build_object('type', 'doc', 'content', jsonb_build_array(
           jsonb_build_object('type', 'paragraph', 'content', jsonb_build_array(jsonb_build_object('type', 'text', 'text', p.body))))),
         'published', now(), p.pos
  from (values
    ('club',  'historia',  'Nuestra historia',  'platziFC nace en Bogotá con la ilusión de competir en el fútbol profesional colombiano. (Texto de ejemplo)', 1),
    ('club',  'directiva', 'Directiva',         'Conoce a quienes dirigen el club. (Texto de ejemplo)', 2),
    ('club',  'estadio',   'El estadio',        'Cómo llegar, localidades y normas de ingreso. (Texto de ejemplo)', 3),
    ('legal', 'terminos',  'Términos y condiciones', 'PENDIENTE DE REVISIÓN LEGAL. Texto provisional.', 1),
    ('legal', 'tratamiento-de-datos', 'Política de tratamiento de datos personales', 'PENDIENTE DE REVISIÓN LEGAL. Texto provisional (Ley 1581 de 2012).', 2),
    ('legal', 'aviso-de-privacidad', 'Aviso de privacidad', 'PENDIENTE DE REVISIÓN LEGAL. Texto provisional.', 3),
    ('legal', 'cookies',   'Política de cookies', 'PENDIENTE DE REVISIÓN LEGAL. Texto provisional.', 4)
  ) as p(section, slug, title, body, pos);

  -- ------------------------------------------------------------------
  -- Patrocinadores, home y banner
  -- ------------------------------------------------------------------
  insert into public.sponsors (name, slug, tier, url, position, starts_on, ends_on) values
    ('Aliado Principal S.A.', 'aliado-principal', 'main', 'https://example.com', 1, current_date - 90, current_date + 300),
    ('Marca Oficial Ltda.', 'marca-oficial', 'official', 'https://example.com', 2, current_date - 90, current_date + 300),
    ('Cafetería del Barrio', 'cafeteria-del-barrio', 'partner', 'https://example.com', 3, current_date - 30, null);

  insert into public.home_sections (kind, title, position, is_enabled, config) values
    ('next_match',     'Próximo partido', 1, true, '{}'),
    ('latest_result',  'Último resultado', 2, true, '{}'),
    ('news_grid',      'Últimas noticias', 3, true, '{"limit":6}'),
    ('standings_mini', 'Tabla de posiciones', 4, true, '{"rows":8}'),
    ('sponsor_strip',  'Nuestros aliados', 5, true, '{}'),
    ('cta',            'Suscríbete al newsletter', 6, true, '{"target":"newsletter"}');

  insert into public.alert_banners (message, level, is_active) values ('Banner de ejemplo (desactivado)', 'info', false);

  -- ------------------------------------------------------------------
  -- Tienda (F4)
  -- ------------------------------------------------------------------
  insert into public.product_categories (name, slug, position) values ('Camisetas', 'camisetas', 1), ('Accesorios', 'accesorios', 2);

  insert into public.products (category_id, name, slug, price_cents, is_personalizable, personalization_price_cents, position)
  select c.id, p.name, p.slug, p.price, p.pers, p.pers_price, p.pos
  from (values
    ('camisetas',  'Camiseta Local 2027',  'camiseta-local-2027',  18000000, true,  2000000, 1),
    ('camisetas',  'Camiseta Visitante 2027', 'camiseta-visitante-2027', 18000000, true, 2000000, 2),
    ('accesorios', 'Bufanda platziFC',     'bufanda-platzifc',      6500000, false, 0, 3)
  ) as p(cat, name, slug, price, pers, pers_price, pos)
  join public.product_categories c on c.slug = p.cat;

  insert into public.product_variants (product_id, sku, name, stock, position)
  select pr.id, 'CAM-' || upper(split_part(pr.slug, '-', 2)) || '-' || v.size, v.size, 20, v.pos
  from public.products pr
  cross join (values ('S', 1), ('M', 2), ('L', 3), ('XL', 4)) as v(size, pos)
  where pr.slug in ('camiseta-local-2027', 'camiseta-visitante-2027');
  insert into public.product_variants (product_id, sku, name, stock)
  select id, 'BUFANDA-UNICA', 'Única', 50 from public.products where slug = 'bufanda-platzifc';

  insert into public.shipping_zones (name, departments, price_cents, free_over_cents, estimated_days, is_pickup, position) values
    ('Bogotá D.C.', '{Bogotá D.C.}', 900000, 30000000, '1-2 días hábiles', false, 1),
    ('Resto del país', '{}', 1800000, 40000000, '3-6 días hábiles', false, 2),
    ('Recoger en sede', '{}', 0, null, 'Coordinamos por correo', true, 3);

  insert into public.coupons (code, kind, value, max_uses) values ('DEMO10', 'percent', 10, 100);

  -- ------------------------------------------------------------------
  -- Socios (F5)
  -- ------------------------------------------------------------------
  insert into public.membership_plans (name, slug, kind, price_cents, duration_months, max_holders, max_slots, shop_discount_percent, ticket_presale, position, benefits) values
    ('Socio Adulto',   'socio-adulto',   'adult',   45000000, 12, 1, null, 10, true, 1, '["Descuento del 10 % en la tienda","Preventa de boletas","Carnet digital"]'),
    ('Socio Infantil', 'socio-infantil', 'child',   25000000, 12, 1, null, 5,  true, 2, '["Carnet digital","Preventa de boletas"]'),
    ('Socio Familiar', 'socio-familiar', 'family',  120000000, 12, 4, null, 10, true, 3, '["Hasta 4 titulares","Descuento del 10 % en la tienda"]'),
    ('Socio Fundador', 'socio-fundador', 'founder', 80000000, 12, 1, 300, 15, true, 4, '["Cupo limitado de 300","Placa de fundador","Descuento del 15 % en la tienda"]');

  -- ------------------------------------------------------------------
  -- Boletería (F6) para el próximo partido de local (Fecha 7)
  -- ------------------------------------------------------------------
  select id into v_next from public.matches where round = 'Fecha 7';
  insert into public.ticketed_events (match_id, name, status, sales_open_at, member_presale_opens_at, max_tickets_per_order, max_tickets_per_document)
    values (v_next, 'platziFC vs Valle Dorado', 'published', now() - interval '1 day', now() - interval '2 days', 4, 1)
    returning id into v_event;

  insert into public.sections (ticketed_event_id, code, name, kind, capacity, position) values
    (v_event, 'OCC', 'Occidental', 'general', 3000, 1),
    (v_event, 'ORI', 'Oriental',   'general', 3000, 2),
    (v_event, 'NOR', 'Norte',      'general', 1500, 3),
    (v_event, 'SUR', 'Sur (visitantes)', 'visitor', 400, 4),
    (v_event, 'PAL', 'Palcos',     'vip',     100, 5);

  insert into public.ticket_types (section_id, name, price_cents, member_price_cents, members_only, quantity_total, position)
  select s.id, t.name, t.price, t.member_price, t.members_only, least(t.qty, s.capacity), t.pos
  from public.sections s
  join (values
    ('OCC', 'Adulto', 6000000, 4500000, false, 2200, 1),
    ('OCC', 'Niño',   3000000, 2500000, false,  500, 2),
    ('ORI', 'Adulto', 4500000, 3500000, false, 3000, 1),
    ('NOR', 'Popular', 3000000, 2500000, false, 1500, 1),
    ('SUR', 'Visitante', 4000000, null, false, 400, 1),
    ('PAL', 'Palco',  15000000, 12000000, false, 100, 1),
    ('OCC', 'Socio Preferencial', 6000000, 3500000, true, 300, 3)
  ) as t(code, name, price, member_price, members_only, qty, pos) on t.code = s.code
  where s.ticketed_event_id = v_event;

  raise notice 'Seed aplicado correctamente.';
end;
$seed$;
```

---

## 12. Auditoría de seguridad y pruebas

### 12.1 Auditoría SQL (`scripts/sql/audit.sql`) — **debe devolver 0 filas**
`pnpm db:audit` la ejecuta (en CI contra dev y, en el workflow de producción, contra prod). Detecta: tablas sin RLS, políticas `to public` / `for all` / sin `with check`, privilegios de escritura para `anon`, funciones de `public` o `private` ejecutables por clientes, `security definer` sin `search_path`, vistas sin `security_invoker`, `private` utilizable por `anon`, buckets públicos inesperados, etc. **Se probó con objetos malos a propósito** (detecta cada tipo de violación) y devuelve 0 filas sobre el esquema real.

### Archivo `scripts/sql/audit.sql`

```sql
-- Auditoría de seguridad del esquema. DEBE devolver 0 filas.
-- Columnas: check_name (qué regla se rompe) · detail (qué objeto).

-- 1. Tablas sin RLS (public y private)
select 'table_without_rls' as check_name, n.nspname || '.' || c.relname as detail
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where c.relkind in ('r', 'p')
  and n.nspname in ('public', 'private')
  and not c.relrowsecurity

union all
-- 2. Políticas dirigidas a PUBLIC (deben nombrar anon / authenticated explícitamente)
select 'policy_to_public', schemaname || '.' || tablename || ' · ' || policyname
from pg_policies
where schemaname in ('public', 'storage') and 'public' = any (roles)

union all
-- 3. Políticas FOR ALL (debe haber una por operación)
select 'policy_for_all', schemaname || '.' || tablename || ' · ' || policyname
from pg_policies
where schemaname in ('public', 'storage') and cmd = 'ALL'

union all
-- 4. INSERT / UPDATE sin WITH CHECK explícito
select 'policy_missing_with_check', schemaname || '.' || tablename || ' · ' || policyname
from pg_policies
where schemaname in ('public', 'storage')
  and cmd in ('INSERT', 'UPDATE')
  and with_check is null

union all
-- 5. anon con privilegios distintos de SELECT en tablas o vistas de public
select 'anon_non_select_privilege', c.relname || ' · ' || p.priv
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join lateral unnest(array['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']) as p(priv)
where n.nspname = 'public'
  and c.relkind in ('r', 'p', 'v')
  and has_table_privilege('anon', c.oid, p.priv)

union all
-- 6. authenticated con privilegios peligrosos (TRUNCATE / REFERENCES / TRIGGER)
select 'authenticated_dangerous_privilege', c.relname || ' · ' || p.priv
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join lateral unnest(array['TRUNCATE', 'REFERENCES', 'TRIGGER']) as p(priv)
where n.nspname = 'public'
  and c.relkind in ('r', 'p', 'v')
  and has_table_privilege('authenticated', c.oid, p.priv)

union all
-- 7. Funciones de public ejecutables por anon o authenticated (las RPC son solo service_role)
select 'public_function_executable_by_client', p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))

union all
-- 8. SECURITY DEFINER sin search_path fijo
select 'security_definer_without_search_path', n.nspname || '.' || p.proname
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname in ('public', 'private')
  and p.prosecdef
  and not exists (select 1 from unnest(coalesce(p.proconfig, '{}'::text[])) cfg where cfg like 'search_path=%')

union all
-- 9. Vistas de public sin security_invoker
select 'view_without_security_invoker', c.relname
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'v'
  and not (coalesce(c.reloptions, '{}'::text[]) && array['security_invoker=true', 'security_invoker=on'])

union all
-- 10. El esquema private no debe ser utilizable por anon
select 'private_schema_usable_by_anon', 'private'
where has_schema_privilege('anon', 'private', 'usage')

union all
-- 11. Tablas de private con privilegios para anon / authenticated
select 'private_table_exposed', c.relname || ' · ' || r.role_name
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join (values ('anon'), ('authenticated')) as r(role_name)
where n.nspname = 'private'
  and c.relkind in ('r', 'p')
  and (has_table_privilege(r.role_name, c.oid, 'select') or has_table_privilege(r.role_name, c.oid, 'insert'))

union all
-- 12. Tablas con privilegios para clientes pero sin ninguna política (privilegio inútil o error)
select 'granted_without_policy', c.relname
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind in ('r', 'p')
  and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('authenticated', c.oid, 'select'))
  and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)

union all
-- 13. Buckets públicos inesperados
select 'unexpected_public_bucket', id
from storage.buckets
where public and id not in ('media', 'press-kit')

union all
-- 14. Funciones de private ejecutables por clientes (salvo los dos helpers de RLS)
select 'private_function_executable_by_client', p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'private'
  and p.proname not in ('has_role', 'has_any_role')
  and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))

order by 1, 2;
```

### 12.2 Pruebas de comportamiento (verificadas en PGlite)
216 comprobaciones pasaron sobre el esquema completo. Es la especificación mínima que deben cubrir las pruebas `tests/rls/*` y `tests/integration/*` del repositorio contra `platzifc-dev`:

| Área | Comportamientos verificados |
|---|---|
| Identidad | El trigger crea `profiles` y sincroniza el email · el hincha lee y edita **solo** su perfil · **no** puede escribir `privacy_accepted_at` ni autoasignarse roles · `member_support` lee perfiles · `admin` asigna/revoca roles y la bitácora lo registra · `editor` no lee la bitácora |
| Seguridad | `anon` no ejecuta helpers de `private` · `service_role` no ejecuta funciones de `private` · un hincha no ejecuta RPC de `public` · rate limit: 3 permitidos y el 4.º rechazado · la auditoría detecta 7 tipos de violación |
| Contenido | `alt` obligatorio en `media` · slug inválido y `published` sin fecha rechazados · `anon` solo ve noticias **publicadas con fecha cumplida** (no borrador ni programada) · `comercial` y hincha no crean noticias · `post_tags` hereda la visibilidad |
| Storage | `editor` sube a `media` y no a `documents` · `anon` no lista ni sube · cada hincha lee **solo su carpeta** en `documents` · `member_support` lee `documents` · 3 buckets con límites |
| Bandejas | `anon` no lee ni inserta en `contact_messages`, `newsletter_subscribers`, `sponsor_leads` · el servidor inserta · email inválido y duplicado (citext) rechazados · `editor` actualiza solo `status` · `commercial` lee leads |
| Competencia | Una sola temporada actual y un solo club propio · dorsal único por temporada · partido sin club propio rechazado · partido finalizado exige marcador · evento de jugador fuera de la alineación rechazado · `PJ = G+E+P` · `goal_diff` generado · `anon` ve solo jugadores activos y partidos publicados |
| Patrocinadores, home | Vigencia en `America/Bogota` (vencido, futuro e inactivo ocultos) · banners vigentes · secciones habilitadas · solo `admin` edita `site_settings` · navegación visible |
| Tienda y pagos | Totales, descuento por cupón, envío gratis sobre umbral, personalización, cupón fijo y recogida en sede · stock descontado y **rollback completo** ante `insufficient_stock` · cupón agotado/inexistente/solo socios · carrito ajeno · el dueño ve su pedido y no lo modifica · `commercial` solo actualiza despacho · `apply_payment_event`: aprobado, rechazado (orden sigue pendiente), **duplicado**, monto distinto, estado desconocido, referencia inexistente, anulación tras aprobar · **pago tardío** (orden vencida) con stock retomado y `needs_review` · expiración libera stock y cupón · la auditoría guarda solo columnas cambiadas |
| Socios | Menor sin acudiente rechazado (y sin orden huérfana) · titulares máximos · cupo agotado · activación con vigencia de 12 meses · **renovación** empieza al día siguiente · descuento de socio en la tienda y cupón solo-socios · vencimiento diario |
| Boletería | Tipo solo-socios · máximo por orden · **límite por documento** (también entre órdenes pendientes) · localidad agotada · reservas y su liberación al vencer · pago confirma boletas (reservado → vendido) · `validate_ticket`: `ok`, **segundo escaneo `already_used`**, nonce inválido, boleta inexistente, evento equivocado, boleta pendiente · cortesía y reembolso · preventa y precio de socio · ventas cerradas · `operations` lee boletas y el reporte, el hincha ve solo las suyas |
| Semilla | Idempotente · aborta en `prod` y sin entorno · goles = marcadores · `anon` ve el próximo partido, 7 noticias, 3 patrocinadores y ningún banner inactivo |

### 12.3 Advisors de Supabase (🧑 tras cada migración)
Dashboard → **Advisors → Security Advisor** y **Performance Advisor**. Debe quedar sin alertas de seguridad. Alertas de rendimiento típicas a vigilar: *auth_rls_initplan* (ya se usa `(select auth.uid())`), índices faltantes en llaves foráneas (los de uso real están creados) y *multiple permissive policies* (esperadas: se combinan por rol).

### 12.4 Ejemplo de prueba de RLS con `supabase-js` (para `tests/rls/`)
```ts
import { createClient } from '@supabase/supabase-js'
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const pub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } })

export const anonClient = () => createClient(url, pub, { auth: { persistSession: false } })

export async function userClient(roles: string[] = []) {
  const email = `rls+${crypto.randomUUID()}@platzifc.test`
  const password = `Pw-${crypto.randomUUID()}`
  const { data } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  const id = data.user!.id
  if (roles.length) await admin.from('user_roles').insert(roles.map((role) => ({ user_id: id, role })))
  const client = createClient(url, pub, { auth: { persistSession: false } })
  await client.auth.signInWithPassword({ email, password })
  return { client, id, cleanup: () => admin.auth.admin.deleteUser(id) }
}

// Uso: un hincha no ve borradores; un editor sí.
// const fan = await userClient(); const { data } = await fan.client.from('posts').select('slug')
// expect(data!.every(p => p.slug !== 'borrador')).toBe(true)
```
Notas: la prueba usa usuarios temporales con dominio `@platzifc.test` y los elimina en `afterAll`. El registro público debe seguir **cerrado**: `admin.auth.admin.createUser` funciona igual.

---

## 13. Runbook de despliegue (dev → prod)

### 13.1 Fase de preparación (una sola vez)
| Paso | Quién | Acción | Resultado esperado |
|---|---|---|---|
| 1 | 🧑 | Crear `platzifc-dev` y `platzifc-prod` (§2.1) y configurar Auth/API (§2.2–2.3) | Dos proyectos con sus claves |
| 2 | 🧑 | Guardar claves y cadena del Session pooler (§3) | `.env.local` de dev completo |
| 3 | 🤖 | Instalar CLI, `supabase init`, `login` y `link` a **dev** (§4.1) | `supabase/config.toml` y proyecto vinculado |
| 4 | 🤖 | Crear scripts y `package.json` (§4.2–4.3) y `scripts/sql/audit.sql` (§12.1) | `pnpm db:audit` disponible |

### 13.2 Aplicar migraciones a **dev** (por fases, en orden)
Para cada migración de la fase vigente (§15):
```bash
pnpm db:new <nombre>          # pegar el SQL de §7
pnpm db:push:dry              # revisar qué se aplicará
pnpm db:push
pnpm db:list                  # local = remoto
pnpm db:types                 # tipos TS
pnpm db:audit                 # 0 violaciones
# + pruebas de RLS de las tablas nuevas
```
Tras la **0002**: `pnpm db:env dev`. Tras crear el primer usuario: `pnpm db:grant-admin <email>`. Tras la **0012**: `pnpm seed` (opcional pero recomendado).

### 13.3 CI (GitHub Actions)
Secrets necesarios: ver §3.1. Fragmentos (completan T1.10 y T3.1 del PLAN):
```yaml
# .github/workflows/ci.yml — job `database` (después de `quality`)
database:
  needs: quality
  runs-on: ubuntu-latest
  concurrency: supabase-dev          # no dos jobs a la vez sobre el mismo proyecto
  env:
    SUPABASE_DB_URL: ${{ secrets.DEV_SUPABASE_DB_URL }}
    SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}
    SUPABASE_PROJECT_REF: ${{ secrets.DEV_SUPABASE_PROJECT_REF }}
  steps:
    - uses: actions/checkout@v4
    - uses: pnpm/action-setup@v4
    - uses: actions/setup-node@v4
      with: { node-version-file: .nvmrc, cache: pnpm }
    - uses: supabase/setup-cli@v1
      with: { version: latest }          # fijar una versión concreta cuando se estabilice
    - run: pnpm install --frozen-lockfile
    - run: supabase db push --db-url "$SUPABASE_DB_URL"
    - run: pnpm db:audit
    - run: supabase gen types typescript --project-id "$SUPABASE_PROJECT_REF" --schema public > /tmp/types.ts
    - run: diff -u src/lib/supabase/database.types.ts /tmp/types.ts   # falla si los tipos commiteados están desactualizados
```
```yaml
# .github/workflows/migrate-prod.yml
name: migrate-prod
on:
  push:
    branches: [main]
    paths: ['supabase/migrations/**']
jobs:
  migrate:
    runs-on: ubuntu-latest
    environment: production            # exige aprobación manual (GitHub Environments)
    concurrency: supabase-prod
    env:
      SUPABASE_DB_URL: ${{ secrets.PROD_SUPABASE_DB_URL }}
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version-file: .nvmrc, cache: pnpm }
      - uses: supabase/setup-cli@v1
        with: { version: latest }
      - run: pnpm install --frozen-lockfile
      - run: supabase db push --db-url "$SUPABASE_DB_URL"
      - run: pnpm db:audit
```

### 13.4 Despliegue a **prod** (tarea T3.1 del PLAN)
| Paso | Quién | Acción |
|---|---|---|
| 1 | 🧑 | Pasar `platzifc-prod` a **Pro** (backups diarios, sin pausas) |
| 2 | 🧑 | Configurar Auth de prod (§2.2): Site URL del dominio, SMTP con Resend, plantillas, **registro público cerrado**, *leaked password protection* |
| 3 | 🤖 | `pnpm supabase db push --db-url "$PROD_SUPABASE_DB_URL" --dry-run` y **mostrar el resultado al usuario** |
| 4 | 🧑 | Aprobar |
| 5 | 🤖 | Aplicar sin `--dry-run`; luego `SUPABASE_DB_URL=<prod> pnpm db:env prod` y `pnpm db:audit` |
| 6 | 🤖 | `pnpm db:grant-admin <email> --confirm-prod` (con la `SUPABASE_DB_URL` de prod) |
| 7 | 🧑 | Advisors (§12.3) sin alertas; revisar *Database → Backups* |
| 8 | 🤖 | **No** ejecutar la semilla en prod (el guard la bloquea) |
| 9 | 🤖 | Probar con `curl` (§3.4) contra la URL de prod que `anon` no lee tablas protegidas |

### 13.5 Cambios futuros del esquema (patrón *expand / contract*)
- **Siempre** una migración nueva (`pnpm db:new <descripcion>`); nunca editar una ya aplicada en prod.
- Cambios **compatibles hacia atrás** en dos despliegues: (1) *expand*: agregar columna/tabla nueva (nullable o con default) y desplegar el código que la use; (2) *contract*: en otra migración, eliminar lo viejo cuando ya no se usa.
- Cada tabla nueva sigue la checklist del PLAN §5.2 (RLS + grants + políticas + índices + prueba de RLS) y se agrega a `tests/rls`.
- Si una migración falla a medias en `dev`: corregir con una migración nueva o, si el proyecto dev está sucio, **crear otro proyecto dev** (es gratis) en lugar de usar `db reset`. En prod, una migración fallida en una transacción no deja cambios parciales (cada archivo se aplica de forma atómica); revisar `supabase migration list` y reparar el historial con `supabase migration repair` solo si es necesario.

### 13.6 Checklist final de aceptación (esquema completo)
- [ ] 16 migraciones aplicadas en dev; `supabase migration list` sincronizado.
- [ ] `pnpm db:audit` = 0 violaciones en dev y prod.
- [ ] Security Advisor sin alertas en ambos proyectos.
- [ ] `anon` no puede leer `profiles`, `contact_messages`, `newsletter_subscribers`, `sponsor_leads`, `orders`, `payments`, `tickets` (prueba con `curl`).
- [ ] La clave secreta no aparece en el bundle del navegador (`grep -r sb_secret .next/static` sin resultados).
- [ ] Cron jobs activos (`select jobname, active from cron.job`).
- [ ] Backups diarios activos en prod; prueba de restauración documentada (T3.4).
- [ ] Registro público de Auth cerrado (hasta F4).

---

## 14. Registro de incertidumbres

El SQL se probó en un motor PostgreSQL con una **simulación** de Supabase. Lo siguiente **no pudo verificarse sin un proyecto real**; cada punto indica cómo confirmarlo y qué hacer si falla.

| # | Qué | Riesgo | Cómo confirmar (🤖/🧑) | Plan B |
|---|---|---|---|---|
| U1 | `create extension pg_cron with schema pg_catalog` desde una migración | Medio | `db push` de la 0002; luego `select * from cron.job;` | Habilitar `pg_cron` en Database → Extensions y repetir; si el esquema es otro, ajustar |
| U2 | `cron.schedule(nombre, cron, sql)` con el mismo nombre al repetir | Bajo | `select jobname from cron.job` | Anteponer `select cron.unschedule('<nombre>')` si el job ya existe |
| U3 | Crear **políticas sobre `storage.objects`** desde migraciones (el dueño de la tabla es un rol de Supabase) | Medio | `db push` de la 0003; ver Storage → Policies | Crear esas políticas desde el SQL Editor y dejarlas copiadas en la migración |
| U4 | Trigger sobre **`auth.users`** desde migraciones | Bajo (patrón documentado) | Crear un usuario de prueba y ver su fila en `profiles` | Crear el trigger desde el SQL Editor |
| U5 | `alter default privileges … revoke` (D9) frente a los privilegios por defecto reales de Supabase | Bajo | Tras la 0001: `select has_table_privilege('anon','public.site_settings','insert')` debe ser `false`; crear una tabla de prueba y verificar que no queda con grants | Mantener solo los `revoke all` por tabla (ya existen) |
| U6 | Nombres/rutas del dashboard y comportamiento de **llaves `sb_publishable` / `sb_secret`** (cabecera `apikey`) | Bajo | Pruebas de §3.4 | Usar las claves legadas `anon` / `service_role` (equivalentes) |
| U7 | Diferencias de **versión de PostgreSQL** (pruebas en PGlite 0.6; Supabase usa 15–17) | Bajo | Las migraciones solo usan sintaxis estable (identidades, dominios, índices parciales, `jsonb`, `plpgsql`) | Ajustar el archivo que falle (el error de `db push` indica la línea) |
| U8 | **IVA** de membresías y boletas y retención fiscal (D14) | Medio (negocio) | Contabilidad | Cambiar `vat_rate` por plan (columna editable) |
| U9 | Contrato de **Wompi** (`event`, firma, `amount_in_cents`, estados) | Medio (F4) | Documentación vigente de Wompi y pruebas en *sandbox* | La RPC es genérica: solo cambia el mapeo (§9.2) |
| U10 | **Límites de planes** (Free: pausa por inactividad, correos de Auth, almacenamiento) | Medio | Páginas de precios y límites de Supabase | Pro en prod; SMTP propio |
| U11 | **Rendimiento** de políticas con `exists(...)` (herencia) con volumen real | Bajo | Performance Advisor y `explain` en listados públicos | Denormalizar `is_published` en tablas hijas o usar vistas |
| U12 | **Realtime** para reportes de boletería en vivo | Bajo (F6) | — | No configurado; el reporte se consulta por polling a `ticketing_sales_report` |
| U13 | Primera ejecución de `supabase db push` / `link` (avisos interactivos, contraseña) | Bajo | Primera vez con `--dry-run` | `SUPABASE_DB_PASSWORD` en el entorno |
| U15 | Sintaxis exacta de los *embeds* de PostgREST en §10 (alias, `!inner`, filtros sobre recursos incrustados) | Bajo | Ejecutar cada consulta al construir su pantalla; los nombres de FK ya están verificados | Ajustar el `select` o usar una vista/consulta en dos pasos |
| U14 | **Aspectos legales** (Habeas Data, retención de facturas vs. eliminación de cuenta) | Medio | Abogado (REQ §9) | `orders.user_id` es `on delete set null` y el pedido conserva los datos del comprador (obligación fiscal) |

---

## 15. Mapeo con las tareas de `plan-cc.md`

| Migración | Contenido | Tarea del PLAN que la aplica | Fase |
|---|---|---|---|
| 0001 · identity_roles_rls | Roles, perfiles, helpers RLS | **T1.4** (junto con los scripts de §4.3 y las pruebas de RLS) | F1 |
| 0002 · private_infra | Entorno, rate limit, bitácora, cron | **T1.4** | F1 |
| 0003 · media_storage | Buckets y `media` | **T1.9** (la 0004 depende de `media`) | F1 |
| 0004 · site_config | `site_settings`, navegación | **T1.9** | F1 |
| 0005 · content | Noticias, páginas, galerías | **T2.3** | F2 |
| 0006 · competition | Temporadas, torneos, equipos, estadios | **T2.6** | F2 |
| 0007 · squad | Jugadores, dorsales, staff | **T2.7** | F2 |
| 0008 · matches | Partidos, alineaciones, eventos | **T2.8** | F2 |
| 0009 · standings | Tabla de posiciones | **T2.10** | F2 |
| 0010 · sponsors_leads | Patrocinadores y leads | **T2.11** | F2 |
| 0011 · home | Home por secciones y banner | **T2.12** | F2 |
| 0012 · community | Contacto y newsletter | **T2.13** (la UI del newsletter llega en T2.14) | F2 |
| *(prod)* 0001–0012 | | **T3.1** | F3 |
| 0013 · shop_catalog | Catálogo, envíos, cupones, direcciones | E‑F4 (primera tarea) | F4 |
| 0014 · orders_payments | Carritos, órdenes, pagos, facturas, RPC de pago | E‑F4 | F4 |
| 0015 · membership | Planes y membresías | E‑F5 | F5 |
| 0016 · ticketing | Boletería y validación | E‑F6 | F6 |

---

## 16. Apéndice: convenciones y tipos

- **Nombres:** tablas en plural y `snake_case`; PK `id uuid default gen_random_uuid()`; FK `<entidad>_id`; booleanos `is_*`; fechas `*_at` (`timestamptz`) o `*_on` (`date`); dinero `*_cents` (`bigint`, **centavos de COP**, igual que espera Wompi).
- **Zona horaria:** todo `timestamptz` en UTC; las comparaciones "por día" usan `now() at time zone 'America/Bogota'`; en la UI, `src/lib/format.ts`.
- **Políticas:** nombre en español con el patrón `"<tabla>: <quién> <acción>"`.
- **Orden de las columnas de auditoría:** `created_at`, `updated_at` (trigger `private.set_updated_at`).
- **Tipos TypeScript (`supabase gen types`):** `bigint` llega como `number` (seguro hasta 9×10¹⁵ centavos); `numeric` como `number`; `jsonb` como `Json`; enums como uniones de strings; fechas como `string` ISO.
- **Slugs:** dominio `slug_text`; el servidor los genera con `slugify` (T2.1 del PLAN) y la DB los valida.
- **Contenido enriquecido:** documento **Tiptap** en `jsonb` (`posts.content`, `pages.content`, `matches.preview/report`, `players.bio`).
- **Imágenes:** columnas `*_media_id` → `media(id)`; la URL se arma con `bucket` + `path` (§6.5).
- **IDs legibles:** `orders.order_number` (desde 1001) y `memberships.member_number` (desde 1000).
