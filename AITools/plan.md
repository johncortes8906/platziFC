# platziFC — Plan de Ejecución y Stack Técnico (para Claude Code)

| Campo | Valor |
|---|---|
| Documentos fuente | [`platziFC-requerimientos.md`](./platziFC-requerimientos.md) v1.1 (**REQ**) y [`plan-supabase.md`](./plan-supabase.md) v1.0 (**SUPA**: SQL, RLS, llaves y despliegue de la base de datos) |
| Versión | 2.0 — 2026-11-26 |
| Cambios v2.0 | Stack migrado a **Next.js + Supabase** (sin Payload CMS ni Docker). Las tareas de base de datos ya no incluyen SQL: apuntan a la **migración probada** de SUPA. Panel `/admin` propio protegido por roles + RLS |
| Ejecutor | Claude Code, guiado por 1 desarrollador |
| Alcance detallado | F1 Fundaciones · F2 MVP de contenidos + admin · F3 Lanzamiento |
| Alcance de alto nivel | F4 Tienda · F5 Socios · F6 Boletería (épicas; su SQL ya está en SUPA, falta detallar las tareas de la app) |
| Entornos | Proyectos Supabase en la nube: **`platzifc-dev`** (desarrollo, previews y pruebas) y **`platzifc-prod`** (producción) |

---

## Índice
0. [Cómo usar este plan con Claude Code](#0-cómo-usar-este-plan-con-claude-code)
1. [Stack técnico](#1-stack-técnico)
2. [Variables de entorno](#2-variables-de-entorno)
3. [Comandos estándar](#3-comandos-estándar)
4. [Contenido de `CLAUDE.md`](#4-contenido-de-claudemd)
5. [Protocolo de migraciones y RLS](#5-protocolo-de-migraciones-y-rls)
6. [F1 — Fundaciones](#6-f1--fundaciones)
7. [F2 — MVP de contenidos + admin](#7-f2--mvp-de-contenidos--admin)
8. [F3 — Lanzamiento](#8-f3--lanzamiento)
9. [F4–F6 — Épicas de monetización](#9-f4f6--épicas-de-monetización)
10. [Grafo de dependencias](#10-grafo-de-dependencias)
11. [Definition of Done y verificación global](#11-definition-of-done-y-verificación-global)
12. [Tablero de progreso](#12-tablero-de-progreso)

---

## 0. Cómo usar este plan con Claude Code

### 0.1 Reglas de trabajo
1. **Una tarea = una sesión = un commit o PR.** Usa `/clear` entre tareas para que el contexto quede limpio.
2. Antes de empezar, Claude Code **lee `CLAUDE.md`**, la tarea en este archivo y la sección de REQ o de SUPA que cita.
3. Las tareas marcadas con 🧠 se empiezan en **plan mode** (Shift+Tab): implican decisiones de diseño o tocan varias partes.
4. **No saltes dependencias** (campo *Depende de*). Si una tarea está bloqueada, anota el motivo en el tablero (§12).
5. Ninguna tarea se cierra sin pasar la **verificación** de su ficha y la verificación global (§11).
6. **El SQL no se inventa ni se reescribe:** toda tabla, política, función o bucket sale de la migración correspondiente de **SUPA §7**, pegada tal cual (fue probada). Si una decisión de negocio obliga a cambiarla, se cambia **antes** de aplicarla y se deja un ADR.
7. Al cerrar, marca `[x]` en el tablero (§12) dentro del mismo commit.
8. Si aparece una decisión técnica relevante, crea un ADR en `docs/adr/` y menciónalo en el commit.
9. **No adivinar APIs ni versiones:** ante la duda, consultar la documentación oficial (Next.js, Supabase, `@supabase/ssr`) o el código ya instalado.
10. Las acciones con efecto externo (crear proyectos en Supabase o Vercel, `db push` a **producción**, publicar en GitHub) **requieren confirmación del usuario**. Las marcadas 🧑 las hace el usuario.
11. **Sin Docker:** nunca `supabase start`, `db reset` ni `db diff` (SUPA §0.2).

### 0.2 Prompt plantilla
```text
Ejecuta la tarea <ID> de AITools/plan-cc.md.
1. Lee CLAUDE.md y la sección de AITools/platziFC-requerimientos.md (y de AITools/plan-supabase.md si toca la base de datos) que cita la tarea.
2. Implementa solo el alcance de la tarea; no adelantes otras.
3. Si la tarea aplica una migración, pega el SQL de SUPA §7 sin cambios y sigue el protocolo de §5.
4. Corre la verificación de la ficha y la verificación global (§11).
5. Marca la tarea en el tablero (§12) y prepara el commit con el mensaje indicado.
Si algo del plan no aplica o está desactualizado, detente y explícame antes de improvisar.
```

### 0.3 Formato de cada tarea
> **ID · Objetivo** — **Depende de** — **Ref.** (REQ / SUPA) — **Archivos** — **Pasos** — **Comandos** — **Criterios de aceptación** — **Verificación** — **Commit**

---

## 1. Stack técnico

### 1.1 Stack fijado

| Capa | Herramienta | Versión esperada* | Motivo |
|---|---|---|---|
| Runtime | Node.js LTS | 22.x (`.nvmrc`) | LTS soportado por Next.js; trae `process.loadEnvFile` |
| Gestor de paquetes | pnpm | 9.x o 10.x (`packageManager` en `package.json`) | Rápido y estricto con las dependencias |
| Lenguaje | TypeScript | 5.x (`strict: true`) | Tipado de punta a punta, incluidos los tipos generados de la DB |
| Framework | Next.js (App Router) | Última estable al crear el proyecto | SSG/ISR, Server Components, Server Actions |
| Backend | **Supabase** (Postgres, Auth, Storage, Cron) | Plataforma gestionada | Backend completo sin servidores propios (REQ §11.1, SUPA §1) |
| CLI de base de datos | `supabase` (devDependency, vía `pnpm supabase`) | Última estable | Migraciones (`migration new`, `db push`) y tipos (`gen types`), **sin Docker** |
| Cliente de datos | `@supabase/supabase-js` + `@supabase/ssr` | Últimas estables | Sesión en cookies para RSC, Server Actions y Route Handlers |
| Scripts de DB | `pg` + `tsx` | Últimas estables | `db-audit`, `grant-admin`, `set-environment`, semilla (SUPA §4.3) |
| Estilos | Tailwind CSS | La que instale `create-next-app` | Design tokens y velocidad |
| Componentes | shadcn/ui (Radix) | CLI actual | Accesibles y personalizables |
| Admin: tablas | TanStack Table | Última estable | Listados con orden, filtro y paginación |
| Formularios | React Hook Form + Zod | Últimas estables | Validación compartida cliente/servidor |
| Editor enriquecido | Tiptap (JSON en `jsonb`) | Última estable | Noticias y páginas con embebidos |
| Email | Resend + React Email | Últimas estables | Transaccionales y SMTP de Supabase Auth |
| Anti‑bots | Cloudflare Turnstile | — | Claves de prueba en dev |
| Unit / integración | Vitest + Testing Library | Últimas estables | Rápidos y compatibles con TS y ESM |
| Pruebas de RLS | Vitest + `supabase-js` (clientes anónimo, hincha y staff) | — | Matriz de SUPA §8 y comportamientos de SUPA §12.2 |
| E2E / a11y | Playwright + `@axe-core/playwright` | Últimas estables | Flujos críticos y WCAG AA |
| Rendimiento | Lighthouse CI (`@lhci/cli`) | Última estable | Presupuesto ≥ 90 (REQ RNF‑01) |
| Calidad | ESLint (flat config), Prettier, Husky, lint-staged, commitlint | Últimas estables | Convenciones automáticas |
| CI | GitHub Actions | — | Calidad, migraciones a dev, `db-audit`, pruebas de RLS |
| Errores y analítica | Sentry, Vercel Analytics | — | Llegan en T3.3 |
| Hosting | Vercel (región `iad1`) | — | Misma región que Supabase (`us-east-1`) |

\* **Regla de versiones:** el plan **no fija números de versión a mano**. T1.1 instala las estables del momento y **congela las críticas** (sin `^`: `next`, `react`, `react-dom`, `@supabase/supabase-js`, `@supabase/ssr`, `supabase`). Una actualización mayor exige su propia tarea y un ADR.

### 1.2 Lo que **no** se usa
| Excluido | Motivo |
|---|---|
| Docker, `supabase start`, `db reset`, `db diff` | Decisión del proyecto: solo proyectos Supabase en la nube (SUPA §0.2) |
| Payload u otro CMS | Lo reemplaza el panel `/admin` propio |
| ORM (Prisma / Drizzle) | La fuente de verdad son las migraciones SQL; las consultas usan `supabase-js` tipado |
| Redis | El rate limiting vive en la DB (`public.rate_limit_hit`, SUPA D8) |

### 1.3 Decisiones pendientes
| Decisión | Se toma en | Opciones |
|---|---|---|
| Pasarela de pagos | F4 | Wompi (recomendada) · PayU · Mercado Pago |
| Proveedor de factura electrónica | F4 | Alegra · Siigo · otro con API |
| IVA de membresías y boletas | Antes de F5/F6 | Contabilidad (SUPA U8) |
| Proyecto de pruebas separado (`platzifc-test`) | Si los datos de dev se ensucian | Otro proyecto Supabase |

---

## 2. Variables de entorno

Se documentan en `.env.example` y se validan al arrancar en `src/lib/env.ts` con Zod (T1.6). En local van en `.env.local`; nunca se commitean. **Qué llave es cada cosa y dónde se obtiene: SUPA §3.**

| Variable | Aparece en | Uso | ¿Navegador? |
|---|---|---|---|
| `NEXT_PUBLIC_SERVER_URL` | T1.1 | URLs absolutas, OG, sitemap, redirects de Auth | Sí |
| `NEXT_PUBLIC_SUPABASE_URL` | T1.3 | URL del proyecto | Sí |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | T1.3 | Clientes público y de sesión (sujeto a RLS) | Sí |
| `SUPABASE_SECRET_KEY` | T1.3 | Cliente administrativo (ignora RLS) · **solo servidor** | **No** |
| `SUPABASE_PROJECT_REF` | T1.3 | Referencia del proyecto (tipos, guardas) | No |
| `SUPABASE_DB_URL` | T1.4 | Cadena del **Session pooler** (scripts y CI) | **No** |
| `SUPABASE_ACCESS_TOKEN` | T1.10 (CI) | Token de la CLI en CI | **No** |
| `REVALIDATE_SECRET` | T2.5 | Protege `/api/revalidate` | No |
| `CRON_SECRET` | T2.5 | Protege `/api/cron/*` (Vercel Cron) | No |
| `EMAIL_PROVIDER` / `RESEND_API_KEY` / `EMAIL_FROM` | T2.13–T2.14 | Envío de emails | No |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | T2.13 | Anti‑bots (claves de prueba en dev) | Solo la de sitio |
| `NEXT_PUBLIC_GA_ID` | T2.15 | Analítica con consentimiento | Sí |
| `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` | T3.3 | Errores | DSN público |
| `QR_SIGNING_SECRET` | F5 | Firma de carnets y boletas | No |

**Secrets de GitHub Actions:** `DEV_SUPABASE_DB_URL`, `DEV_SUPABASE_PROJECT_REF`, `DEV_SUPABASE_URL`, `DEV_SUPABASE_PUBLISHABLE_KEY`, `DEV_SUPABASE_SECRET_KEY`, `PROD_SUPABASE_DB_URL`, `PROD_SUPABASE_PROJECT_REF`, `SUPABASE_ACCESS_TOKEN`.

---

## 3. Comandos estándar

Scripts que deben existir en `package.json` al cerrar F1 (los `db:*` son los de SUPA §4.2):

| Script | Comando (referencia) | Uso |
|---|---|---|
| `dev` · `build` · `start` | `next dev` · `next build` · `next start` | Desarrollo y producción |
| `lint` · `format` · `typecheck` | `eslint .` · `prettier --write .` · `tsc --noEmit` | Calidad |
| `test` | `vitest run --project unit` | Unitarias (sin red) |
| `test:int` · `test:rls` | `vitest run --project integration` · `… --project rls` | Contra el proyecto **dev** |
| `test:e2e` | `playwright test` | E2E y a11y |
| `db:new` | `supabase migration new` | Crear una migración (`pnpm db:new <nombre>`) |
| `db:push` · `db:push:dry` | `supabase db push` · `… --dry-run` | Aplicar al proyecto vinculado (dev) |
| `db:list` | `supabase migration list` | Local vs remoto |
| `db:types` | `supabase gen types typescript --linked --schema public > src/lib/supabase/database.types.ts` | Regenerar tipos |
| `db:audit` | `tsx scripts/db-audit.ts` | Auditoría de seguridad (0 violaciones) |
| `db:env` · `db:grant-admin` · `db:run` | `tsx scripts/set-environment.ts` · `grant-admin.ts` · `run-sql.ts` | Utilidades (SUPA §4.3) |
| `seed` | `tsx scripts/run-sql.ts supabase/seeds/dev_seed.sql` | Datos de ejemplo (solo dev) |
| `lhci` | `lhci autorun` | Lighthouse CI |

---

## 4. Contenido de `CLAUDE.md`

La tarea **T1.2** crea `CLAUDE.md` en la raíz con este contenido base (y se mantiene vivo):

```markdown
# platziFC — Contexto para Claude Code

## Qué es
Sitio oficial de platziFC (club profesional, Bogotá, Primera B DIMAYOR).
Documentos: AITools/platziFC-requerimientos.md · AITools/plan-cc.md · AITools/plan-supabase.md (SQL, RLS, llaves)

## Stack
Next.js (App Router) + Supabase (Postgres + Auth + Storage) + Tailwind + shadcn/ui. TypeScript strict. pnpm.
SIN Docker: se trabaja contra el proyecto Supabase `platzifc-dev` (nube). Producción = `platzifc-prod`.

## Estructura
- supabase/migrations/   → SQL versionado (fuente de verdad del esquema); viene de plan-supabase.md §7
- supabase/seeds/        → dev_seed.sql (solo dev)
- scripts/               → db-audit, run-sql, set-environment, grant-admin
- src/app/(frontend)     → sitio público (rutas en español)
- src/app/admin          → panel propio (requireStaff + RLS)
- src/modules/<dominio>/ → consultas a Supabase + lógica pura testeable
- src/lib/supabase/      → public.ts (anon, ISR) · server.ts (sesión) · browser.ts · admin.ts (clave secreta, server-only) · database.types.ts (generado)
- src/lib/auth.ts        → getUser, getRoles, requireRole, requireStaff
- src/i18n/es.ts         → textos de UI

## Reglas de base de datos (OBLIGATORIAS) — plan-supabase.md §5
- El SQL se pega TAL CUAL desde plan-supabase.md §7; no se inventa ni se edita una migración ya aplicada.
- Tabla nueva = en la MISMA migración: enable row level security + revoke all from anon, authenticated + grants mínimos
  + una política por operación y rol (nunca `for all`, nunca `to public`) + with check en insert/update + índices.
- Roles con (select private.has_role('…')); auth.uid() envuelto en (select …).
- Funciones security definer: set search_path = ''; las RPC en public solo para service_role.
- Escrituras sensibles (pedidos, pagos, boletas, membresías, formularios públicos) SOLO con src/lib/supabase/admin.ts en servidor, tras validar.
- Tras cada migración: pnpm db:push && pnpm db:types && pnpm db:audit && pnpm test:rls
- No usar supabase start / db reset / db diff (requieren Docker).
- RLS: una lectura denegada devuelve 0 filas (no error); sin grant = error 42501.

## Convenciones
- Rutas y slugs en español; código, tablas y columnas (snake_case) en inglés; commits en inglés.
- Conventional Commits: feat(scope): …, fix(scope): …, chore: …
- Server Components por defecto; "use client" solo cuando haga falta.
- Server Actions del admin: requireRole → Zod → cliente de sesión (RLS) → revalidateTag.
- Nunca importar lib/supabase/admin.ts desde código de cliente.

## Reglas de dominio
- Fechas en timestamptz (UTC); se muestran en America/Bogota (src/lib/format.ts).
- Dinero en centavos COP (bigint); formatear con formatCOP().
- El precio se calcula SIEMPRE en la DB (RPC create_*_order). Solo apply_payment_event (webhook verificado) marca un pago como aprobado.
- Toda imagen requiere alt. Todo formulario valida con Zod en el servidor.

## Verificación antes de cerrar una tarea
pnpm lint && pnpm typecheck && pnpm test && pnpm build
Si hubo migración: pnpm db:audit && pnpm test:rls && pnpm test:int · Desde T2.18: pnpm test:e2e
```

---

## 5. Protocolo de migraciones y RLS

Aplica a **toda** tarea que cree o cambie tablas, funciones o buckets. El SQL y las razones están en **SUPA**.

### 5.1 Flujo (sin Docker)
```bash
pnpm db:new <nombre>        # crea supabase/migrations/<timestamp>_<nombre>.sql → pegar el bloque de SUPA §7
pnpm db:push:dry            # revisar qué se aplicará
pnpm db:push                # aplica al proyecto vinculado (dev)
pnpm db:list                # local = remoto
pnpm db:types               # regenera src/lib/supabase/database.types.ts (commitearlo)
pnpm db:audit               # 0 violaciones
pnpm test:rls               # matriz de las tablas tocadas
```
En CI se repite contra dev en cada PR (T1.10). Al hacer merge a `main`, `migrate-prod.yml` (SUPA §13.3) aplica a producción, con aprobación manual.

### 5.2 Cuando el esquema necesita un cambio nuevo (no está en SUPA)
Se crea una migración **nueva** siguiendo la checklist: `create table` con PK uuid, `created_at`/`updated_at` y trigger `private.set_updated_at` · `enable row level security` · `revoke all … from anon, authenticated` + grants mínimos · una política por operación y rol con nombre `"<tabla>: <quién> <acción>"` · `with check` en insert/update · índices en columnas de políticas · funciones `security definer` con `search_path` fijo y `execute` solo a `service_role` si son RPC · vistas con `security_invoker = true` · prueba en `tests/rls/<tabla>.test.ts` (anónimo, hincha, rol autorizado, rol no autorizado) · compatible hacia atrás (*expand / contract*). Detalle en SUPA §13.5.

### 5.3 Utilidades de prueba de RLS (se crean en T1.4)
`tests/rls/helpers.ts` (código de ejemplo en SUPA §12.4): `anonClient()`, `userClient(roles?)` (crea un usuario `@platzifc.test`, le asigna roles, inicia sesión y lo limpia al final) y `adminClient()`. Recordar: **denegado = 0 filas** en lecturas y `42501` cuando falta el privilegio.

---

## 6. F1 — Fundaciones

**Objetivo de fase:** proyecto Next.js conectado a Supabase dev, migraciones base con RLS, calidad automatizada, acceso del staff y `/admin` protegido, con CI en verde.
**Ref.:** REQ §11, §12.4, §13, §14 (F1), §16, §17 · SUPA §2–§5, §7 (0001–0004), §13.

---

### T1.1 · Scaffold de Next.js en el repositorio existente
- **Depende de:** —
- **Ref.:** REQ §11.1, §13
- **Archivos:** `package.json`, `next.config.ts`, `tsconfig.json`, `src/app/**`, `.nvmrc`, `.gitignore`, `.env.example`
- **Pasos:**
  1. Verificar herramientas: `node -v` (22.x), `pnpm -v`, `git status` (el repo ya existe y contiene `AITools/`).
  2. `create-next-app` no acepta un directorio con contenido: crear el proyecto en un directorio temporal **fuera** del repo (TypeScript, ESLint, Tailwind, App Router, `src/`, alias `@/*`) y moverlo sin tocar `AITools/` ni `.git/`.
  3. Crear `.nvmrc` y `packageManager`; congelar `next`, `react` y `react-dom` a la versión exacta instalada.
  4. `.gitignore`: `.env*` (excepto `.env.example`), `.next`, `node_modules`, `playwright-report`, `test-results`, `supabase/.temp`, `.vercel`.
  5. `.env.example` inicial con `NEXT_PUBLIC_SERVER_URL`.
  6. Mover la página de inicio a `src/app/(frontend)/page.tsx` y su layout.
- **Comandos:**
  ```bash
  pnpm create next-app@latest ../platzifc-scaffold --ts --eslint --tailwind --app --src-dir --import-alias "@/*" --use-pnpm
  rsync -a --exclude node_modules --exclude .git ../platzifc-scaffold/ ./ && rm -rf ../platzifc-scaffold
  pnpm install && pnpm build
  ```
- **Criterios de aceptación:** `AITools/` intacto · `pnpm build` en verde · versiones críticas congeladas.
- **Verificación:** `pnpm dev` muestra la página en `localhost:3000`; `git status` no muestra `.env` ni `node_modules`.
- **Commit:** `chore: scaffold Next.js app`

---

### T1.2 · Documentación base: `CLAUDE.md`, `README.md` y ADRs
- **Depende de:** T1.1
- **Ref.:** REQ §11.1, §12.4, §13.1, §17 · SUPA §1
- **Archivos:** `CLAUDE.md`, `README.md`, `docs/adr/ADR-000-template.md`, `docs/adr/ADR-001-supabase-backend.md`, `docs/adr/ADR-002-cloud-envs-no-docker.md`, `docs/adr/ADR-003-rls-policy.md`, `docs/{brand,legal,runbooks}/.gitkeep`
- **Pasos:**
  1. `CLAUDE.md` con el contenido de §4.
  2. `README.md`: qué es, requisitos (Node, pnpm, cuenta de Supabase), quickstart (`.env.local` → `pnpm dev`), tabla de scripts (§3) y enlaces a `AITools/`.
  3. ADR‑001 (Supabase sin Payload, REQ §11.1), ADR‑002 (dos proyectos cloud, sin Docker; comandos de CLI permitidos y prohibidos de SUPA §0.2) y ADR‑003 (política RLS: resumen de SUPA §5.3 y enlace a la matriz).
- **Comandos:** —
- **Criterios de aceptación:** los archivos existen y el README permite levantar el proyecto en una máquina limpia (con las claves de dev).
- **Verificación:** lectura cruzada con SUPA §1, §5 y §13.
- **Commit:** `docs: add CLAUDE.md, README and ADRs for Supabase and RLS`

---

### T1.3 · Proyectos Supabase, CLI y clientes
- **Depende de:** T1.1
- **Ref.:** SUPA §2, §3, §4.1 · REQ §11.3 (principio 3)
- **Archivos:** `supabase/config.toml`, `src/lib/supabase/{public,server,browser,admin,middleware}.ts`, `src/middleware.ts` (o `src/proxy.ts`, según la convención de la versión de Next.js instalada), `.env.example`, `package.json`
- **Pasos:**
  1. 🧑 Crear los proyectos **`platzifc-dev`** y **`platzifc-prod`** y configurar Auth, Data API y extensiones según **SUPA §2** (región `us-east-1`; **registro público desactivado**). Guardar las llaves según **SUPA §3** y llenar `.env.local` con las de **dev**.
  2. `pnpm add -D supabase tsx pg @types/pg` · `pnpm add @supabase/supabase-js @supabase/ssr server-only` y congelar las versiones críticas.
  3. `pnpm supabase init` (responder "n" a los ajustes de editor), `pnpm supabase login` y `pnpm supabase link --project-ref <ref-dev>`. **No** ejecutar `supabase start`.
  4. Crear los clientes (SUPA §5.2):
     - `public.ts`: `createClient(url, publishableKey, { auth: { persistSession: false } })` para SSG/ISR, sin cookies.
     - `server.ts`: `createServerClient` de `@supabase/ssr` con las cookies de `next/headers`, para RSC, Server Actions y Route Handlers.
     - `browser.ts`: `createBrowserClient`.
     - `admin.ts`: `import 'server-only'` y `createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } })`.
     - `middleware.ts`: refresco de sesión según la guía oficial de `@supabase/ssr` para Next.js.
  5. Middleware de Next.js que refresca la sesión (por ahora sin guardias; llegan en T1.8).
  6. Agregar a `.env.example` las variables Supabase (SUPA §3.2).
- **Comandos:** `pnpm supabase init && pnpm supabase login && pnpm supabase link --project-ref <ref-dev> && pnpm build`
- **Criterios de aceptación:** `supabase/config.toml` versionado · `supabase/.temp` ignorado · build en verde · `admin.ts` no se puede importar desde un Client Component (`server-only` rompe el build).
- **Verificación:** un Route Handler temporal `/api/health` que llame a `supabase.auth.getSession()` con el cliente de servidor responde 200 (se elimina antes del commit).
- **Commit:** `chore(supabase): link dev project and add typed clients`

---

### T1.4 · Migraciones 0001 y 0002: identidad, roles, RLS y utilidades 🧠
- **Depende de:** T1.3, T1.5 (ESLint/TS para los scripts)
- **Ref.:** **SUPA §7 (migraciones 0001 y 0002), §4.3, §12** · REQ §12.4, RNF‑18
- **Archivos:** `supabase/migrations/<ts>_identity_roles_rls.sql`, `supabase/migrations/<ts>_private_infra.sql`, `scripts/lib/db.ts`, `scripts/{run-sql,db-audit,set-environment,grant-admin}.ts`, `scripts/sql/audit.sql`, `src/lib/supabase/database.types.ts`, `tests/rls/{helpers,profiles,user_roles,rate_limit}.test.ts`, `vitest.config.ts` (proyectos `unit`, `integration`, `rls`)
- **Pasos:**
  1. Crear los scripts y `audit.sql` con el código **exacto** de SUPA §4.3 y §12.1; agregar los scripts de `package.json` de SUPA §4.2.
  2. `pnpm db:new identity_roles_rls` → pegar la **migración 0001**; `pnpm db:new private_infra` → pegar la **0002**. Seguir el flujo de §5.1.
  3. `pnpm db:env dev` (marca el proyecto como dev).
  4. 🧑 Crear el primer usuario (SUPA §4.4) y `pnpm db:grant-admin <email>`.
  5. Configurar Vitest con los proyectos `unit` (sin red), `integration` y `rls` (cargan `.env.local` y usan dev). Crear `tests/rls/helpers.ts` (SUPA §12.4).
  6. Pruebas (SUPA §12.2 · Identidad y Seguridad): `profiles` (el dueño lee/edita lo suyo, no lee ajenos, no escribe `privacy_accepted_at`, `member_support` lee), `user_roles` (no se autoasigna; `admin` asigna y revoca; queda en `audit_log`) y `rate_limit_hit` (3 permitidos y el 4.º rechazado con la secret key; con la publishable key falla).
  7. 🧑 Revisar *Advisors → Security* en el dashboard (SUPA §12.3).
- **Comandos:**
  ```bash
  pnpm db:new identity_roles_rls && pnpm db:new private_infra
  pnpm db:push:dry && pnpm db:push && pnpm db:types && pnpm db:audit && pnpm test:rls
  ```
- **Criterios de aceptación:** ambas migraciones aplicadas · `db:audit` = 0 violaciones · todas las pruebas de RLS pasan · el trigger crea el `profile` al crear un usuario · `select * from cron.job` incluye `purge-rate-limits` (SUPA U1/U2).
- **Verificación:** `pnpm db:list` sincronizado; `curl` de SUPA §3.4 (la publishable key no lee `profiles`).
- **Commit:** `feat(db): add identity, roles, RLS helpers and private infra (migrations 0001-0002)`

---

### T1.5 · Calidad de código automatizada
- **Depende de:** T1.1
- **Ref.:** REQ RNF‑13, §13.1
- **Archivos:** `eslint.config.mjs`, `.prettierrc`, `.prettierignore`, `.husky/pre-commit`, `.husky/commit-msg`, `commitlint.config.*`, `.lintstagedrc*`, `tsconfig.json`
- **Pasos:**
  1. `tsconfig`: `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`.
  2. ESLint (flat config de Next.js) + `eslint-config-prettier`, con reglas que prohíban `console.log` (salvo `warn` y `error`; los scripts de `scripts/` quedan exentos) e importar `@/lib/supabase/admin` desde archivos con `"use client"` (`no-restricted-imports` por patrón, más `server-only` como segunda barrera).
  3. Prettier con `prettier-plugin-tailwindcss`; ignorar `database.types.ts`.
  4. Husky: `pre-commit` → lint-staged; `commit-msg` → commitlint (Conventional Commits).
- **Comandos:** `pnpm lint && pnpm typecheck && pnpm format`
- **Criterios de aceptación:** lint y typecheck en verde · un commit con mensaje inválido es rechazado.
- **Verificación:** `git commit --allow-empty -m "bad message"` falla y `git commit --allow-empty -m "chore: test hooks"` pasa (luego `git reset HEAD~1`).
- **Commit:** `chore: add strict TS, eslint, prettier, husky and commitlint`

---

### T1.6 · Utilidades base: `env` y `format`
- **Depende de:** T1.3, T1.5
- **Ref.:** REQ RNF‑10, RNF‑12, §16
- **Archivos:** `src/lib/env.ts`, `src/lib/format.ts`, `tests/unit/lib/{env,format}.test.ts`
- **Pasos:**
  1. `env.ts`: esquemas Zod `serverEnv` (incluida `SUPABASE_SECRET_KEY`, solo importable en servidor) y `clientEnv` (`NEXT_PUBLIC_*`). Si falta una variable, falla con un mensaje claro. Reemplazar los `process.env.X` sueltos (también en `src/lib/supabase/*`). Los scripts de `scripts/` usan su propio `loadEnv` (SUPA §4.3).
  2. `format.ts`:
     - `formatCOP(cents)` → `$ 120.000`, con `Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })` sobre el valor en pesos (centavos ÷ 100).
     - `formatDate` y `formatDateTime` en `America/Bogota`.
     - `formatMatchKickoff`, que da por ejemplo "Sáb 14 feb · 3:30 p. m.".
     - `toBogotaParts`, para el countdown.
  3. Tests: redondeo de COP, cambio de día por zona horaria (un partido a las 20:00 en Bogotá son las 01:00 UTC del día siguiente) y variable faltante.
- **Comandos:** `pnpm test`
- **Criterios de aceptación:** los tests pasan · no queda `process.env` directo fuera de `env.ts` (salvo archivos de configuración y `scripts/`).
- **Verificación:** `grep -rn "process.env" src --include=*.ts* | grep -v lib/env.ts` no devuelve código de aplicación.
- **Commit:** `feat(lib): add typed env validation and es-CO formatters`

---

### T1.7 · Design tokens provisionales y shadcn/ui
- **Depende de:** T1.5
- **Ref.:** REQ §10.2, RNF‑05, RNF‑06
- **Archivos:** `src/styles/globals.css` (o `src/app/globals.css`), `components.json`, `src/components/ui/*`
- **Pasos:**
  1. Tokens como variables CSS (`--color-primary`, `--color-secondary`, `--color-accent`, neutros, `--radius`, escala tipográfica). **Valores provisionales** hasta tener la marca (F0), centralizados para cambiarlos en un solo lugar.
  2. Fuentes con `next/font` (display condensada + texto), provisionales.
  3. `pnpm dlx shadcn@latest init` y agregar `button`, `card`, `badge`, `input`, `textarea`, `select`, `checkbox`, `dialog`, `sheet`, `tabs`, `table`, `skeleton`, `sonner`, `form`, `dropdown-menu`, `label` y `separator`.
  4. Verificar el contraste AA de los pares texto/fondo principales.
- **Comandos:** `pnpm dlx shadcn@latest add …`
- **Criterios de aceptación:** los componentes renderizan con los tokens, y cambiar `--color-primary` cambia todo el sitio.
- **Verificación:** página temporal `/_kitchen-sink` (solo en dev; se elimina en T1.9).
- **Commit:** `feat(ui): add provisional design tokens and shadcn components`

---

### T1.8 · Acceso del staff y protección de `/admin` 🧠
- **Depende de:** T1.4, T1.6, T1.7
- **Ref.:** REQ §4.2, RF‑ADM‑01, RF‑ADM‑06, §11.3 (principio 2) · SUPA §2.2.1, §5
- **Archivos:** `src/lib/auth.ts`, `src/app/(auth)/ingresar/{page.tsx,actions.ts}`, `src/app/(auth)/recuperar/page.tsx`, `src/app/(auth)/auth/callback/route.ts`, `src/app/(auth)/auth/confirmar/route.ts`, `src/middleware.ts`, `src/app/admin/{layout.tsx,page.tsx}`, `src/app/admin/usuarios/{page.tsx,actions.ts}`, `src/components/admin/{AdminSidebar,AdminHeader}.tsx`, `tests/unit/lib/auth.test.ts`
- **Pasos:**
  1. `auth.ts`:
     - `getUser()`: usa `supabase.auth.getUser()` (valida contra Auth, no solo la cookie).
     - `getRoles()`: lee `user_roles` con el cliente de sesión; RLS solo devuelve los propios.
     - `requireStaff()` y `requireRole(role | role[])`: redirigen a `/ingresar` o responden 403. `admin` cuenta como cualquier rol.
  2. `/ingresar`: email y contraseña (Server Action) con mensajes en español. `/recuperar`: reset por email.
  3. Callbacks: `auth/callback` (intercambio de código) y `auth/confirmar` (`verifyOtp({ type, token_hash })` para invitaciones y recuperación; los enlaces de las plantillas de correo son los de SUPA §2.2.1).
  4. Middleware: `/admin/**` sin sesión redirige a `/ingresar?next=…`. La verificación de rol ocurre en `admin/layout.tsx` con `requireStaff()`.
  5. Layout del admin: sidebar con módulos filtrados por rol (Contenido, Club, Partidos, Comercial, Mensajes, Usuarios, Configuración) y dashboard vacío.
  6. `/admin/usuarios` (solo `admin`):
     - Listar el staff (perfiles y roles, leídos con el cliente de sesión gracias a RLS de admin).
     - **Invitar por email** con `auth.admin.inviteUserByEmail` mediante el cliente admin en una Server Action protegida por `requireRole('admin')`.
     - Asignar y revocar roles con el cliente de **sesión**, para que RLS sea quien lo permita.
- **Comandos:** `pnpm dev`
- **Criterios de aceptación:**
  - Un usuario sin roles que inicia sesión no puede entrar a `/admin` (403).
  - Un `editor` no ve "Usuarios", y si fuerza la Server Action de roles, RLS la rechaza (`42501`).
  - Admin invita, asigna y revoca roles.
- **Verificación:** tests unitarios de `requireRole` (herencia de `admin`); prueba manual con 3 usuarios (admin, editor, sin rol).
- **Commit:** `feat(auth): add staff login, invitations and role-guarded /admin`

---

### T1.9 · Migraciones 0003 y 0004: medios y configuración del sitio; layout público
- **Depende de:** T1.8
- **Ref.:** **SUPA §7 (0003 y 0004)** · REQ RF‑HOM‑07, RF‑ADM‑02, RF‑ADM‑04, §6
- **Archivos:** `supabase/migrations/<ts>_media_storage.sql`, `supabase/migrations/<ts>_site_config.sql`, `src/modules/club/settings.ts`, `src/app/admin/configuracion/{page.tsx,actions.ts}`, `src/components/layout/{Header,Footer,MobileNav,SkipLink}.tsx`, `src/app/(frontend)/layout.tsx`, `src/app/not-found.tsx`, `src/i18n/es.ts`, `tests/rls/{media,storage,site_settings}.test.ts`
- **Pasos:**
  1. Aplicar las migraciones **0003** (buckets, `media`, políticas de Storage) y **0004** (`site_settings`, `navigation_items`) con el flujo de §5.1. Ver incertidumbre U3 de SUPA (políticas sobre `storage.objects`).
  2. `settings.ts`: `getSiteSettings()` y `getNavigation()` con el **cliente público** y caché con tag (`site-settings`).
  3. Admin `/admin/configuracion`: formulario (RHF + Zod) que guarda con el cliente de sesión y llama a `revalidateTag('site-settings')`. Incluye los *feature flags* `shop_enabled`, `membership_enabled` y `ticketing_enabled` (todos en `false`).
  4. Header responsive con menú móvil (`sheet`), skip link y foco visible. Footer con redes y enlaces legales.
  5. `layout.tsx` con `lang="es-CO"`, metadata base desde `site_settings` y fuentes. 404 en español. Eliminar `/_kitchen-sink`.
  6. Pruebas de RLS: `media` (`alt` obligatorio, hincha no sube), `storage.objects` (SUPA §12.2 · Storage) y `site_settings` / `navigation_items` (solo `admin` escribe).
- **Comandos:** `pnpm db:new media_storage && pnpm db:new site_config && pnpm db:push && pnpm db:types && pnpm db:audit && pnpm test:rls`
- **Criterios de aceptación:** el menú se edita desde `/admin` · un `editor` no puede modificar `site_settings` (RLS) · `anon` lee la configuración · no hay textos hardcodeados fuera de `es.ts` o la DB.
- **Verificación:** pruebas de RLS; revisión manual en 360 px y desktop.
- **Commit:** `feat(layout): add media, site settings, navigation and public layout (migrations 0003-0004)`

---

### T1.10 · CI en GitHub Actions
- **Depende de:** T1.4, T1.9
- **Ref.:** REQ §16, §17 · SUPA §13.3
- **Archivos:** `.github/workflows/ci.yml`, `.github/pull_request_template.md`
- **Pasos:**
  1. Job `quality` (en `pull_request` y en `push` a `main`): checkout → pnpm (con caché) → Node de `.nvmrc` → `pnpm install --frozen-lockfile` → lint → typecheck → `test` (unit) → build (con variables de dev).
  2. Job `database` (necesita `quality`; `concurrency: supabase-dev`): el del **SUPA §13.3** (`supabase db push --db-url`, `pnpm db:audit`, tipos sin desactualizar, `pnpm test:rls` y `pnpm test:int`).
  3. 🧑 Cargar los secrets de §2 en GitHub (Settings → Secrets).
  4. Plantilla de PR: qué cambia, tarea (ID), ¿incluye migración? (checklist de §5.2), DoD (§11) y capturas.
  5. Publicar en el repositorio remoto y hacer push (ya existe `johncortes8906/platziFC`).
- **Comandos:** `git push` · `gh run list` · `gh run view`
- **Criterios de aceptación:** los dos jobs en verde en un PR de prueba, y un PR con una tabla sin RLS (rama descartable) hace fallar `database`.
- **Verificación:** `gh run view` en verde, más la prueba negativa documentada en el PR.
- **Commit:** `ci: add quality and database pipelines with RLS audit`

**✅ Salida de F1:** CI en verde · migraciones 0001–0004 aplicadas y probadas en dev · staff entra a `/admin` según su rol · layout configurable.

---

## 7. F2 — MVP de contenidos + admin

**Objetivo de fase:** todos los **Must** del MVP (REQ §5), administrables desde `/admin`, con RLS en cada tabla, Lighthouse ≥ 90 y E2E en verde.
**Método:** rebanadas verticales. Cada tarea entrega **migración (de SUPA) → admin → página pública → pruebas**.
**Ref.:** REQ §5, §6, §7.1–§7.7, §7.13, §8, §9 · SUPA §7 (0005–0012), §8, §10.

---

### T2.1 · Kit del panel de administración 🧠
- **Depende de:** T1.10
- **Ref.:** REQ RF‑ADM‑01, RNF‑17
- **Archivos:** `src/components/admin/{DataTable,FormKit,SlugField,SeoFields,ConfirmDialog,StatusBadge,PageHeader}.tsx`, `src/lib/admin/action.ts`, `src/lib/slugify.ts`, `tests/unit/lib/{slugify,admin-action}.test.ts`
- **Pasos:**
  1. `DataTable` (TanStack Table + shadcn): búsqueda, orden, paginación del lado del servidor (`range()` de Supabase) y acciones por fila.
  2. `FormKit`: wrappers de RHF + Zod para texto, textarea, select, fecha y hora (en `America/Bogota`, convertida a UTC al guardar), switch y relaciones (combobox con búsqueda).
  3. `SlugField` (autogenerado desde el título y editable) con `slugify` (`"Ñuñoa Pérez"` → `nunoa-perez`; debe cumplir el dominio `slug_text` de la DB). `SeoFields`: title, description e imagen, que se guardan en `seo jsonb`.
  4. `createAdminAction({ roles, schema, handler, revalidate })`: `requireRole` → `schema.parse` → handler con el cliente de **sesión** → mapear los errores de Postgres a mensajes en español (`23505` → "Ya existe…", `23514` → "Dato inválido…", `42501` → "No tienes permiso…") → `revalidateTag`.
  5. Toasts (`sonner`) y confirmación de borrado.
- **Comandos:** `pnpm test`
- **Criterios de aceptación:** el kit queda listo para usarse en T2.3+ y la acción rechaza a usuarios sin rol, incluso antes de que actúe RLS.
- **Verificación:** tests unitarios de `slugify` y de `createAdminAction` (Supabase mockeado).
- **Commit:** `feat(admin): add reusable admin kit (table, forms, actions)`

---

### T2.2 · Medios: uploader y selector
- **Depende de:** T2.1 (la tabla y los buckets ya existen por T1.9)
- **Ref.:** REQ RF‑ADM‑02, RNF‑06 · SUPA §6.5, §7 (0003)
- **Archivos:** `src/modules/content/media.ts`, `src/components/admin/{MediaUploader,MediaPicker}.tsx`, `src/app/admin/medios/page.tsx`, `src/components/common/Image.tsx`, `next.config.ts`
- **Pasos:**
  1. Uploader desde el navegador con el cliente de sesión, para que lo autoricen las políticas de Storage: ruta `{yyyy}/{mm}/{uuid}.{ext}` en el bucket `media`, validación de tipo (jpg, png, webp, avif) y tamaño (≤ 8 MB), y el formulario exige `alt` antes de registrar la fila en `media`.
  2. `MediaPicker` reutilizable en los formularios del admin.
  3. `next.config.ts`: `images.remotePatterns` para `<ref>.supabase.co/storage/v1/object/public/**`. Wrapper `Image` que construye la URL pública (`bucket` + `path`) y usa `next/image`.
- **Comandos:** `pnpm test:rls && pnpm build`
- **Criterios de aceptación:** un hincha o anónimo no puede subir archivos · no se puede registrar media sin `alt` · el bucket público no permite listar archivos.
- **Verificación:** subir una imagen desde `/admin/medios` y verla en una página pública.
- **Commit:** `feat(media): add media library UI on Supabase Storage`

---

### T2.3 · Noticias (migración 0005) 🧠
- **Depende de:** T2.2
- **Ref.:** **SUPA §7 (0005)**, §10 · REQ RF‑NEW‑01, 02, 04 · §6 (`/noticias`)
- **Archivos:** `supabase/migrations/<ts>_content.sql`, `src/modules/content/posts.ts`, `src/components/admin/RichTextEditor.tsx`, `src/app/admin/noticias/{page.tsx,nueva/page.tsx,[id]/page.tsx,[id]/vista-previa/page.tsx,actions.ts}`, `src/app/(frontend)/noticias/{page.tsx,[slug]/page.tsx,categoria/[slug]/page.tsx}`, `src/components/common/{PostCard,Pagination}.tsx`, `tests/rls/posts.test.ts`, `tests/integration/posts.test.ts`
- **Pasos:**
  1. Aplicar la **migración 0005** (categorías, etiquetas, noticias, páginas, galerías y revisiones).
  2. **Publicación programada sin cron:** basta `status = 'published'` con `published_at` futuro; RLS oculta la noticia hasta esa fecha. Las páginas usan `revalidate` corto; el cron de T2.5 refresca la caché al cruzar la hora.
  3. Editor Tiptap: StarterKit, enlaces, imágenes desde `MediaPicker` y encabezados H2/H3; guarda el JSON en `content`. Antes de cada actualización, guardar un snapshot en `content_revisions`.
  4. Admin: listado con filtros por estado y categoría, crear y editar (título, slug, extracto, imagen, categoría, tags, contenido, estado, fecha de publicación, SEO) y borrar.
  5. **Vista previa:** `/admin/noticias/[id]/vista-previa` es dinámica, usa el cliente de sesión (RLS deja ver borradores al editor) y renderiza con el mismo componente que la página pública.
  6. Públicas: listado paginado (12 por página, con `range()`), filtro por categoría y detalle con `generateStaticParams` y `generateMetadata`, todo con el **cliente público** (consultas de SUPA §10).
- **Comandos:** `pnpm db:new content && pnpm db:push && pnpm db:types && pnpm db:audit && pnpm test:rls && pnpm build`
- **Criterios de aceptación:** borrador → vista previa → publicado funciona · una noticia con fecha futura no es visible para `anon` · `/noticias/[slug]` da 404 si no existe o no está publicada.
- **Verificación:** `tests/rls/posts.test.ts` (SUPA §12.2 · Contenido: anon no ve borradores ni programadas; hincha y comercial no escriben; editor sí) y prueba de integración de `getPosts`.
- **Commit:** `feat(news): add content schema (migration 0005), Tiptap editor, preview and /noticias`

---

### T2.4 · Render de contenido enriquecido, compartir y Open Graph
- **Depende de:** T2.3
- **Ref.:** REQ RF‑NEW‑05, 06
- **Archivos:** `src/components/common/{RichTextRenderer,ShareButtons}.tsx`, `src/components/admin/editor-extensions/{YouTube,SocialEmbed,Quote}.ts`, `src/app/(frontend)/noticias/[slug]/opengraph-image.tsx` (opcional)
- **Pasos:**
  1. Extensiones de Tiptap: YouTube (guarda solo el ID; se renderiza con `youtube-nocookie`), embebido de X o Instagram (URL validada contra una lista blanca de dominios) y cita.
  2. `RichTextRenderer` en el servidor: convierte el JSON de Tiptap en componentes React (renderer propio o `@tiptap/static-renderer`), **sin `dangerouslySetInnerHTML` de HTML no saneado**. Los iframes se cargan en diferido.
  3. Botones de compartir: WhatsApp (`wa.me/?text=`), X, Facebook y copiar enlace.
  4. Open Graph y Twitter Card con la imagen de la noticia (1200×630).
- **Comandos:** `pnpm test && pnpm build`
- **Criterios de aceptación:** el embebido de YouTube no carga cookies antes de la interacción · los nodos desconocidos se ignoran sin romper la página · el preview en WhatsApp muestra la imagen y el título.
- **Verificación:** tests del renderer (incluido un nodo `<script>` malicioso que no se renderiza) y de `ShareButtons`.
- **Commit:** `feat(news): add safe rich text renderer, embeds and share/OG`

---

### T2.5 · Revalidación ISR y cron de revalidación
- **Depende de:** T2.3
- **Ref.:** REQ RNF‑02, RNF‑17 (home actualizada en menos de 60 s)
- **Archivos:** `src/lib/cache-tags.ts`, `src/app/api/revalidate/route.ts`, `src/app/api/cron/revalidate-scheduled/route.ts`, `vercel.json`
- **Pasos:**
  1. `cache-tags.ts`: un mapa único entidad → tags (`posts` → `posts`, `post:<slug>`, `home`). Todas las consultas públicas se envuelven con la caché de Next.js usando estos tags.
  2. `createAdminAction` (T2.1) llama a `revalidateTag` según el mapa.
  3. `/api/revalidate` (POST con `REVALIDATE_SECRET`) para revalidaciones manuales.
  4. `/api/cron/revalidate-scheduled` (con `CRON_SECRET`): revalida `posts` y `home` si alguna noticia cruzó su `published_at` desde la última ejecución. En `vercel.json`, cada 10 min.
- **Comandos:** `pnpm build && pnpm start`
- **Criterios de aceptación:** al editar una noticia en el admin, con el build de producción local, la home y el listado se actualizan sin redeploy.
- **Verificación:** prueba manual con `pnpm start` y test unitario del mapa de tags.
- **Commit:** `feat(cache): centralize ISR tags and scheduled revalidation`

---

### T2.6 · Competencia (migración 0006)
- **Depende de:** T2.2
- **Ref.:** **SUPA §7 (0006)** · REQ RF‑MAT‑01, 02
- **Archivos:** `supabase/migrations/<ts>_competition.sql`, `src/modules/matches/competition.ts`, `src/app/admin/partidos/{temporadas,competencias,equipos,estadios}/**`, `tests/rls/competition.test.ts`
- **Pasos:**
  1. Aplicar la **migración 0006** (`seasons`, `competitions`, `teams`, `venues`).
  2. CRUDs del admin con el kit (T2.1). Mostrar los errores de unicidad (`23505`) en español: una sola temporada actual, un solo club propio.
- **Comandos:** `pnpm db:new competition && pnpm db:push && pnpm db:types && pnpm db:audit && pnpm test:rls`
- **Criterios de aceptación:** las unicidades se cumplen en la DB · los errores se muestran en español.
- **Verificación:** pruebas de RLS y de restricciones (SUPA §12.2 · Competencia).
- **Commit:** `feat(matches): add seasons, competitions, teams and venues (migration 0006)`

---

### T2.7 · Plantel (migración 0007)
- **Depende de:** T2.6
- **Ref.:** **SUPA §7 (0007)**, §10 · REQ RF‑SQD‑01, 03, 04 · §6
- **Archivos:** `supabase/migrations/<ts>_squad.sql`, `src/modules/club/squad.ts`, `src/app/admin/plantel/**`, `src/app/(frontend)/plantel/{page.tsx,[slug]/page.tsx}`, `src/components/player/{PlayerCard,PlayerProfile}.tsx`, `tests/rls/squad.test.ts`, `tests/unit/modules/squad.test.ts`
- **Pasos:**
  1. Aplicar la **migración 0007** (`players`, `player_seasons`, `staff_members`, `post_players`).
  2. Admin de jugadores (con dorsal por temporada) y del cuerpo técnico.
  3. `/plantel` agrupado por posición con etiquetas en español (Porteros, Defensas, Mediocampistas, Delanteros), más el cuerpo técnico. La ficha muestra sus noticias relacionadas (`post_players`).
- **Comandos:** `pnpm db:new squad && pnpm db:push && pnpm db:types && pnpm db:audit && pnpm test:rls`
- **Criterios de aceptación:** el dorsal es único por temporada (DB) · los jugadores inactivos no aparecen en `/plantel` ni son legibles para `anon`.
- **Verificación:** test unitario de `groupByPosition`, pruebas de RLS y revisión visual en móvil.
- **Commit:** `feat(squad): add players and staff with /plantel pages (migration 0007)`

---

### T2.8 · Partidos (migración 0008) 🧠
- **Depende de:** T2.7
- **Ref.:** **SUPA §7 (0008)**, §10 · REQ RF‑MAT‑03, 04, 05 · RNF‑12 · §6
- **Archivos:** `supabase/migrations/<ts>_matches.sql`, `src/modules/matches/{fixtures,match}.ts`, `src/app/admin/partidos/**`, `src/app/(frontend)/partidos/{page.tsx,[slug]/page.tsx}`, `src/components/match/{MatchCard,Scoreboard,LineUp,EventsTimeline}.tsx`, `tests/rls/matches.test.ts`, `tests/unit/modules/fixtures.test.ts`
- **Pasos:**
  1. Aplicar la **migración 0008** (`matches`, `match_lineups`, `match_events`, `post_matches` y sus triggers de validación).
  2. Slug generado en el servidor: `platzifc-vs-<rival>-<yyyy-mm-dd>` (fecha en `America/Bogota`).
  3. Admin: crear partido, cargar alineación (jugadores de la temporada), registrar eventos en una lista rápida (minuto, tipo, jugador; rivales por nombre) y cerrar el partido. Al marcar `finished`, mostrar un **warning** si el marcador no coincide con los goles registrados. Mapear `23514` a mensajes ("El jugador no está en la alineación").
  4. Públicas: `/partidos` con tabs de Próximos y Resultados y filtro por competencia; ficha con marcador, alineaciones, timeline, crónica y galería.
- **Comandos:** `pnpm db:new matches && pnpm db:push && pnpm db:types && pnpm db:audit && pnpm test:rls && pnpm test && pnpm build`
- **Criterios de aceptación:** horas en `America/Bogota` · los partidos aplazados se ven marcados · no se puede registrar un evento de un jugador fuera de la alineación (DB).
- **Verificación:** tests de `getUpcoming` / `getResults` (orden, filtros y zona horaria), del trigger de validación y pruebas de RLS.
- **Commit:** `feat(matches): add matches, lineups and events with admin and /partidos (migration 0008)`

---

### T2.9 · Estadísticas de jugador derivadas
- **Depende de:** T2.8
- **Ref.:** REQ RF‑SQD‑02
- **Archivos:** `src/modules/matches/stats.ts`, `tests/unit/modules/stats.test.ts`, `src/components/player/PlayerStats.tsx`
- **Pasos:**
  1. Función pura `computePlayerStats(events, lineups, playerId)` → `{ appearances, starts, minutes, goals, assists, yellows, reds }`. Minutos: un titular sin cambio suma 90; los cambios usan el minuto del evento; los autogoles (`own_goal`) no suman al jugador; `penalty_goal` sí.
  2. Consulta que trae eventos y alineaciones de la temporada con el cliente público. Caché con el tag `player:<id>`, que se invalida al guardar eventos.
  3. Mostrarlas en la ficha de jugador por temporada.
- **Comandos:** `pnpm test`
- **Criterios de aceptación:** casos de prueba con cambios, expulsiones, autogoles y penales.
- **Verificación:** cobertura ≥ 90 % en `stats.ts`.
- **Commit:** `feat(squad): derive player season stats from match events`

---

### T2.10 · Tabla de posiciones (migración 0009)
- **Depende de:** T2.6
- **Ref.:** **SUPA §7 (0009)**, §10 · REQ RF‑MAT‑06, RF‑HOM‑05
- **Archivos:** `supabase/migrations/<ts>_standings.sql`, `src/modules/matches/standings.ts`, `src/app/admin/tabla/**`, `src/app/(frontend)/tabla-de-posiciones/page.tsx`, `src/components/match/StandingsTable.tsx`, `tests/rls/standings.test.ts`, `tests/unit/modules/standings.test.ts`
- **Pasos:**
  1. Aplicar la **migración 0009** (`standings`, `standing_rows`; `goal_diff` es una columna generada).
  2. Admin: grilla editable con una fila por equipo y guardado por lotes (actualiza `standings.updated_at`).
  3. `sortStandings` (Pts → DG → GF) y tabla accesible (`<caption>`, `scope`) con platziFC resaltado (`teams.is_own_club`) y scroll horizontal solo dentro de la tabla. Variante `compact` para la home.
- **Comandos:** `pnpm db:new standings && pnpm db:push && pnpm db:types && pnpm db:audit && pnpm test:rls`
- **Criterios de aceptación:** orden y DG correctos · la página dice "Actualizado el …".
- **Verificación:** tests de `sortStandings` y pruebas de RLS.
- **Commit:** `feat(matches): add standings table with admin grid (migration 0009)`

---

### T2.11 · Patrocinadores y lead B2B (migración 0010)
- **Depende de:** T2.2
- **Ref.:** **SUPA §7 (0010)** · REQ RF‑SPN‑01, 02, 03
- **Archivos:** `supabase/migrations/<ts>_sponsors_leads.sql`, `src/modules/club/sponsors.ts`, `src/app/admin/patrocinadores/**`, `src/app/(frontend)/patrocinadores/{page.tsx,actions.ts}`, `src/components/common/SponsorLogo.tsx`, `tests/rls/sponsors.test.ts`
- **Pasos:**
  1. Aplicar la **migración 0010** (`sponsors`, `sponsor_leads`).
  2. Página agrupada por nivel con el formulario "Sé patrocinador". La Server Action valida (Turnstile, rate limit y Zod; estos dos primeros llegan completos en T2.13, mientras tanto Zod y un TODO) e inserta con el **cliente admin** (el `anon` no tiene acceso a `sponsor_leads`).
  3. Enlaces salientes con `rel="sponsored noopener"` y `?utm_source=platzifc`, más el evento de analítica `sponsor_click`.
  4. Bandeja de leads en `/admin/patrocinadores/leads` (`commercial`).
- **Comandos:** `pnpm db:new sponsors_leads && pnpm db:push && pnpm db:types && pnpm db:audit && pnpm test:rls`
- **Criterios de aceptación:** los patrocinadores vencidos, futuros e inactivos se ocultan para `anon` (RLS) · `anon` no puede leer ni insertar leads directamente.
- **Verificación:** pruebas de RLS (insert directo de `anon` en `sponsor_leads` denegado) y del filtro de vigencia.
- **Commit:** `feat(sponsors): add sponsors and B2B leads (migration 0010)`

---

### T2.12 · Home por secciones y banner de alerta (migración 0011) 🧠
- **Depende de:** T2.4, T2.8, T2.10, T2.11
- **Ref.:** **SUPA §7 (0011)**, §10 · REQ RF‑HOM‑01 a 08
- **Archivos:** `supabase/migrations/<ts>_home.sql`, `src/modules/content/home.ts`, `src/app/admin/home/**`, `src/components/sections/{NextMatchHero,LatestResult,NewsGrid,SponsorStrip,StandingsMini,CallToAction}.tsx`, `src/components/match/Countdown.tsx`, `src/components/layout/AlertBanner.tsx`, `src/app/(frontend)/page.tsx`, `tests/rls/home.test.ts`, `tests/unit/modules/home.test.ts`
- **Pasos:**
  1. Aplicar la **migración 0011** (`home_sections`, `alert_banners`).
  2. Admin: reordenar (subir y bajar), activar y configurar cada sección; CRUD de banners.
  3. `getNextMatch()` ignora los partidos finalizados y respeta la zona horaria. El botón de boleta solo aparece si `ticketing_enabled` o si el partido tiene `ticket_url` (boletería externa).
  4. `Countdown` como Client Component mínimo, sin CLS (reserva el espacio).
- **Comandos:** `pnpm db:new home && pnpm db:push && pnpm db:types && pnpm db:audit && pnpm test:rls`
- **Criterios de aceptación:** el editor reordena y activa secciones · con un partido aplazado, el hero muestra el estado · LCP < 2,5 s en móvil.
- **Verificación:** test de `getNextMatch`, pruebas de RLS y Lighthouse móvil en `/`.
- **Commit:** `feat(home): add configurable home sections and alert banner (migration 0011)`

---

### T2.13 · Contacto, club, Turnstile y rate limiting (migración 0012)
- **Depende de:** T2.3
- **Ref.:** **SUPA §7 (0012), §9.1 (`rate_limit_hit`)** · REQ RF‑CLB‑01, 02 · RNF‑08
- **Archivos:** `supabase/migrations/<ts>_community.sql`, `src/app/(frontend)/club/[slug]/page.tsx`, `src/app/(frontend)/contacto/{page.tsx,actions.ts}`, `src/app/admin/{paginas,mensajes}/**`, `src/lib/{turnstile,rate-limit}.ts`, `src/components/common/ContactForm.tsx`, `tests/rls/community.test.ts`, `tests/integration/contact-action.test.ts`
- **Pasos:**
  1. Aplicar la **migración 0012** (`contact_messages`, `newsletter_subscribers`). Las `pages` ya existen (0005).
  2. `rate-limit.ts`: llama a `admin.rpc('rate_limit_hit', { p_key: 'contact:<hash de la IP>', p_window_seconds: 60, p_max: 5 })` (ya creada en 0002). **No** guardar la IP, solo su hash.
  3. `turnstile.ts`: verificación en el servidor (claves de prueba en dev).
  4. Server Action de contacto: Turnstile → rate limit → Zod → insert con el **cliente admin** (con `consent_at`) → email al equipo (proveedor de consola hasta T2.14).
  5. Páginas del club (`/club/[slug]`, contenido en `pages` con `section = 'club'`; mapa y datos del estadio desde `venues`) y admin de páginas (editor Tiptap) y bandeja de mensajes (filtro por categoría y estado; solo cambia `status`).
  6. Completar Turnstile y rate limit en el formulario de leads (T2.11).
- **Comandos:** `pnpm db:new community && pnpm db:push && pnpm db:types && pnpm db:audit && pnpm test:rls && pnpm test:int`
- **Criterios de aceptación:** sin token de Turnstile se rechaza · más de 5 envíos por minuto desde la misma IP se rechazan · `anon` no puede insertar en `contact_messages` vía la Data API · los errores están en español y son accesibles.
- **Verificación:** pruebas de integración de la Server Action (válido, inválido, sin captcha, con rate limit) y de RLS (SUPA §12.2 · Bandejas).
- **Commit:** `feat(club): add contact form, club pages and DB rate limiting (migration 0012)`

---

### T2.14 · Email y newsletter con doble opt‑in
- **Depende de:** T2.13
- **Ref.:** REQ RF‑COM‑01, 02 · REQ §9 (Ley 1581) · SUPA §7 (0012)
- **Archivos:** `src/modules/notifications/{email-provider,console-provider,resend-provider,index}.ts`, `src/modules/notifications/templates/{ConfirmSubscription,ContactReceived}.tsx`, `src/modules/community/newsletter.ts`, `src/app/(frontend)/newsletter/{actions.ts,confirmar/page.tsx,baja/page.tsx}`, `src/components/common/NewsletterForm.tsx`, `src/app/admin/newsletter/page.tsx`, `tests/integration/newsletter.test.ts`
- **Pasos:**
  1. Interfaz `EmailProvider { send({ to, subject, react }) }` con las implementaciones `console` (dev) y `resend`, elegidas por `EMAIL_PROVIDER`. Plantillas con React Email.
  2. La tabla `newsletter_subscribers` ya existe (0012). Flujo: suscribir (insert con cliente admin; guardar **solo el hash SHA‑256** del token y su vencimiento de 48 h) → email con token → `/newsletter/confirmar?token=` → `status = 'confirmed'`, un solo uso. Baja con token firmado en cada email.
  3. Checkbox de consentimiento **no premarcado**, con enlace a la política de datos; guardar `consent_at` y `consent_text_version`.
  4. Admin: listado y exportación CSV de los confirmados (rol `editor`).
- **Comandos:** `pnpm test:int`
- **Criterios de aceptación:** sin consentimiento no se suscribe · el token expira (48 h) y es de un solo uso · el proveedor de consola imprime el email en dev.
- **Verificación:** pruebas de integración del flujo completo.
- **Commit:** `feat(community): add email provider and double opt-in newsletter`

---

### T2.15 · Cookies, consentimiento y páginas legales
- **Depende de:** T2.13
- **Ref.:** REQ RNF‑11 · REQ §9
- **Archivos:** `src/components/common/{CookieConsent,Analytics}.tsx`, `src/lib/consent.ts`, `src/app/(frontend)/legal/[slug]/page.tsx`
- **Pasos:**
  1. Banner con las categorías `necessary` (siempre activas), `analytics` y `marketing`: aceptar todo, rechazar todo o configurar. Preferencia en una cookie de primera parte (6 meses), reabrible desde el footer.
  2. `Analytics` solo carga GA4 o los scripts de marketing si hay consentimiento.
  3. Páginas legales en `pages` (`section = 'legal'`): `terminos`, `tratamiento-de-datos`, `aviso-de-privacidad`, `cookies`, con contenido **placeholder** marcado "Pendiente de revisión legal" (REQ §9).
- **Comandos:** `pnpm build`
- **Criterios de aceptación:** sin consentimiento no hay requests a dominios de analítica · los enlaces legales funcionan desde el footer y los formularios.
- **Verificación:** E2E (en T2.18) que verifica la ausencia de requests de analítica antes de aceptar.
- **Commit:** `feat(legal): add cookie consent and legal pages`

---

### T2.16 · SEO técnico y datos estructurados
- **Depende de:** T2.3, T2.7, T2.8
- **Ref.:** REQ RNF‑07, RF‑MAT‑08
- **Archivos:** `src/app/sitemap.ts`, `src/app/robots.ts`, `src/lib/seo.ts`, `src/components/common/JsonLd.tsx`, `tests/unit/lib/seo.test.ts`
- **Pasos:**
  1. `sitemap.ts` dinámico con el cliente público, que por RLS solo ve lo publicado: páginas, noticias, jugadores activos y partidos, con `lastModified`.
  2. `robots.ts`: bloquear `/admin`, `/api`, `/ingresar`, `/auth` y las vistas previas.
  3. `seo.ts`: `buildMetadata()` (title template "… | platziFC", canonical, OG) y generadores de JSON‑LD: `SportsTeam`, `NewsArticle`, `Person`, `SportsEvent` (con `startDate` y offset `-05:00`, y `eventStatus`) y `BreadcrumbList`.
- **Comandos:** `pnpm test && pnpm build`
- **Criterios de aceptación:** el JSON‑LD tiene una estructura válida según schema.org · el sitemap no incluye borradores (lo garantiza RLS).
- **Verificación:** tests de snapshot de los generadores; Rich Results Test en F3.
- **Commit:** `feat(seo): add sitemap, robots and structured data`

---

### T2.17 · Semilla de datos de ejemplo (proyecto dev)
- **Depende de:** T2.12, T2.13
- **Ref.:** **SUPA §11** · REQ §14 (F3: carga de contenido)
- **Archivos:** `supabase/seeds/dev_seed.sql`
- **Pasos:**
  1. Crear `supabase/seeds/dev_seed.sql` con el SQL **exacto** de SUPA §11 (ya probado: idempotente, aborta en `prod`, datos ficticios).
  2. `pnpm db:env dev` (si no se hizo en T1.4) y `pnpm seed`.
  3. Si hay imágenes, subirlas desde `/admin/medios` y asociarlas (la semilla no crea imágenes: las FK quedan en `null`).
- **Comandos:** `pnpm seed && pnpm dev`
- **Criterios de aceptación:** correr el seed dos veces no duplica datos · todas las páginas del MVP tienen contenido · el script se niega a correr si `private.app_environment` no es `dev`.
- **Verificación:** recorrer el sitemap en local sin páginas vacías ni 500; con `SUPABASE_DB_URL` de prod simulado (o entorno sin marcar) el seed aborta con `SEED BLOQUEADO`.
- **Commit:** `chore(seed): add idempotent dev-only seed`

---

### T2.18 · E2E, accesibilidad, Lighthouse CI y auditoría de RLS
- **Depende de:** T2.14, T2.15, T2.16, T2.17
- **Ref.:** REQ §16, RNF‑01, RNF‑06, RNF‑18 · SUPA §8, §12
- **Archivos:** `playwright.config.ts`, `tests/e2e/{navigation,news,squad,matches,contact,newsletter,consent,admin-auth,a11y}.spec.ts`, `lighthouserc.json`, `tests/rls/matrix.test.ts`, `.github/workflows/ci.yml`
- **Pasos:**
  1. Playwright con proyectos `Mobile Chrome` (Pixel) y `Desktop Chrome`, y `webServer` → `pnpm build && pnpm start` contra el proyecto dev sembrado.
  2. Specs:
     - Navegación por todas las rutas del MVP, sin 404 ni 500.
     - Noticia → compartir y plantel → ficha de jugador.
     - Partidos (tabs y filtros).
     - Contacto y newsletter con Turnstile de prueba.
     - Consentimiento de cookies.
     - **`admin-auth`:** un usuario sin rol recibe 403 en `/admin`, y un editor crea y publica una noticia que aparece en `/noticias`.
  3. `a11y.spec.ts` con `@axe-core/playwright`, sin violaciones `serious` ni `critical`.
  4. Lighthouse CI con aserciones ≥ 0.9 en `/`, `/noticias`, `/plantel` y `/partidos`.
  5. **Auditoría de RLS:** `tests/rls/matrix.test.ts` recorre la matriz de **SUPA §8** para todas las tablas del MVP (lectura y escritura por `anon`, hincha y cada rol). Revisar el **Security Advisor** y el **Performance Advisor** de dev y corregir las alertas.
  6. Job `e2e` en CI (después de `database`).
- **Comandos:** `pnpm test:rls && pnpm test:e2e && pnpm lhci`
- **Criterios de aceptación:** suites en verde en local y en CI · advisors sin alertas de seguridad · reportes como artefactos del workflow.
- **Verificación:** `gh run view` con `quality`, `database` y `e2e` en verde.
- **Commit:** `test: add e2e, a11y, lighthouse CI and full RLS matrix audit`

**✅ Salida de F2:** todos los Must de REQ §5 (columna MVP) administrables desde `/admin` · 100 % de las tablas con RLS y la matriz probada · Lighthouse ≥ 90 · E2E y axe en verde.

---

## 8. F3 — Lanzamiento

**Objetivo de fase:** sitio en producción sobre `platzifc-prod`, indexado y monitoreado, con contenido real.
**Ref.:** REQ §14 (F3), §17, §18, RNF‑04, 08, 14, 15, 18 · SUPA §13.

---

### T3.1 · Producción de Supabase 🧠
- **Depende de:** T2.18
- **Ref.:** **SUPA §13.4, §2, §3, §13.3** · REQ §17, §18, RNF‑15, RNF‑18
- **Archivos:** `.github/workflows/migrate-prod.yml`, `docs/runbooks/supabase-prod.md`
- **Pasos:**
  1. 🧑 Pasar `platzifc-prod` a **plan Pro** (backups diarios, sin pausas).
  2. 🧑 Configurar Auth de prod (SUPA §2.2): Site URL y Redirect URLs del dominio, **SMTP propio con Resend**, plantillas de correo en español (con los enlaces `token_hash` de §2.2.1), registro público **cerrado**, *leaked password protection*.
  3. 🤖 `supabase db push --db-url "$PROD_SUPABASE_DB_URL" --dry-run` y **mostrar el resultado al usuario**; con su aprobación, aplicar. Luego `pnpm db:env prod` y `pnpm db:audit` contra prod (con `SUPABASE_DB_URL` de prod).
  4. 🤖 `pnpm db:grant-admin <email> --confirm-prod` e invitar al staff desde `/admin/usuarios`.
  5. 🤖 Workflow `migrate-prod.yml` (SUPA §13.3) con `environment: production` (aprobación manual) → `db push` → `db:audit`.
  6. 🧑 Security Advisor y Performance Advisor de prod sin alertas.
  7. **No** ejecutar la semilla en prod (el guard la bloquea).
- **Comandos:** `pnpm supabase db push --db-url "$PROD_SUPABASE_DB_URL"` (con confirmación)
- **Criterios de aceptación:** el esquema de prod es idéntico al de dev (mismas migraciones) · `db:audit` = 0 en prod · los emails de Auth salen por Resend · `curl` de SUPA §3.4 contra prod confirma que `anon` no lee tablas protegidas.
- **Verificación:** `pnpm supabase migration list --db-url …` sincronizado; invitación de prueba recibida.
- **Commit:** `chore(supabase): prepare production project and migration workflow`

---

### T3.2 · Proyecto en Vercel, entornos y dominio
- **Depende de:** T3.1
- **Ref.:** REQ §17 · SUPA §3.1
- **Archivos:** `vercel.json` (crons y región), `README.md` (sección de despliegue)
- **Pasos:**
  1. 🧑 Crear el proyecto en Vercel conectado a GitHub, con la región de funciones `iad1`.
  2. Variables por entorno según SUPA §3.1: **Preview → llaves de `platzifc-dev`** y **Production → llaves de `platzifc-prod`**. Nunca mezclar.
  3. Agregar en Supabase Auth de dev la Redirect URL de los previews (`https://*-<equipo>.vercel.app/**`).
  4. Configurar el cron de revalidación (T2.5) con `CRON_SECRET`.
  5. Pasar a **Vercel Pro** antes de cualquier uso comercial (REQ §18).
  6. Conectar el dominio, con HTTPS y redirect `www` → apex.
- **Comandos:** `vercel link` (opcional)
- **Criterios de aceptación:** cada PR genera un preview funcional contra dev · `main` se despliega a producción contra prod · el dominio responde con HTTPS.
- **Verificación:** login del staff en el preview y en producción; `/admin` funciona en ambos.
- **Commit:** `chore(deploy): configure Vercel environments and domain`

---

### T3.3 · Observabilidad y cabeceras de seguridad
- **Depende de:** T3.2
- **Ref.:** REQ RNF‑08, RNF‑14
- **Archivos:** `next.config.ts`, `instrumentation.ts` / `sentry.*.config.ts`, `src/app/(frontend)/layout.tsx`
- **Pasos:**
  1. Sentry (cliente y servidor) con source maps y `environment`. `beforeSend` elimina emails, documentos y tokens.
  2. Vercel Analytics y Speed Insights, respetando el consentimiento (T2.15).
  3. Cabeceras:
     - `Content-Security-Policy`: permitir `<ref>.supabase.co` (REST, Auth y Storage) para `connect-src` e `img-src`, YouTube‑nocookie, Turnstile y Sentry.
     - `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy`.
     - Empezar la CSP en `report-only` si hace falta.
- **Comandos:** `pnpm build`; `curl -I https://<dominio>`
- **Criterios de aceptación:** un error forzado llega a Sentry sin datos personales · no hay violaciones de CSP en las páginas del MVP ni en el admin.
- **Verificación:** `curl -I` muestra las cabeceras; la consola del navegador está limpia.
- **Commit:** `feat(security): add Sentry, analytics and security headers`

---

### T3.4 · Backups y runbooks
- **Depende de:** T3.1
- **Ref.:** REQ RNF‑15, §17 · SUPA §13.5
- **Archivos:** `docs/runbooks/{backup-restore,incident-response,content-publishing,rls-change}.md`, `.github/workflows/backup.yml`
- **Pasos:**
  1. Confirmar los backups diarios de Supabase Pro (y evaluar PITR).
  2. `backup.yml` semanal: `pg_dump` del proyecto prod (Session pooler) → archivo cifrado (`age` o `gpg`) → artefacto o storage externo con retención de 30 días.
  3. Runbooks:
     - Restaurar un backup.
     - Rollback en Vercel.
     - Revertir una migración: crear una migración inversa, nunca editar la original.
     - **Cambiar una política RLS de forma segura**: migración nueva, `db:audit`, prueba de la matriz y advisors (SUPA §13.5).
  4. **Prueba de restauración:** restaurar el dump en `platzifc-dev` (se acepta sobrescribir dev) y documentar el resultado.
- **Comandos:** `pg_dump` / `pg_restore` según el runbook
- **Criterios de aceptación:** la restauración se probó y quedó documentada.
- **Verificación:** conteos de filas de las tablas principales iguales entre prod y la DB restaurada.
- **Commit:** `docs(runbooks): add backup, restore, incident and RLS change runbooks`

---

### T3.5 · QA de lanzamiento
- **Depende de:** T3.3
- **Ref.:** REQ §14 (F3), RNF‑01, 05, 06, 18 · SUPA §13.6
- **Archivos:** `docs/runbooks/launch-checklist.md`
- **Pasos:** checklist ejecutable y marcada:
  - Dispositivos reales: Android de gama media e iPhone, en Chrome y Safari.
  - Navegación solo con teclado y lector de pantalla en Home, Noticia y Partido.
  - Lighthouse móvil sobre producción en las 4 rutas clave.
  - Formularios reales: contacto y newsletter con Turnstile de producción y emails recibidos.
  - Login del staff, invitación, recuperación de contraseña y permisos por rol en prod.
  - **Prueba manual de RLS en prod** (SUPA §3.4 y §13.6): con la publishable key y `curl`, confirmar que `anon` no lee `contact_messages`, `newsletter_subscribers`, `profiles` ni borradores.
  - 404, redirects, OG en WhatsApp, sitemap y robots.
  - Contenido real cargado: plantel, calendario del torneo y 5 o más noticias.
  - Semilla **no** ejecutada en prod; `sb_secret` ausente del bundle del navegador.
- **Comandos:** `pnpm lhci` contra la URL de producción
- **Criterios de aceptación:** checklist 100 % marcada, o con sus excepciones documentadas.
- **Verificación:** la checklist commiteada con fecha.
- **Commit:** `docs: add executed launch checklist`

---

### T3.6 · Indexación y entrega al editor
- **Depende de:** T3.5
- **Ref.:** REQ RNF‑07, RNF‑17, §3 (KPIs)
- **Archivos:** `docs/runbooks/editor-guide.md`
- **Pasos:**
  1. 🧑 Verificar el dominio en Google Search Console, enviar el sitemap y crear el Google Business Profile.
  2. Validar los rich results (`SportsEvent`, `NewsArticle`).
  3. Guía del editor con capturas de `/admin`:
     - Ingresar y recuperar la contraseña.
     - Crear, programar y previsualizar una noticia.
     - Subir medios con `alt`.
     - Cargar un partido, la alineación y los eventos.
     - Actualizar la tabla, el banner de alerta y la home.
  4. Medir que un editor nuevo publique una noticia en ≤ 10 min (RNF‑17).
- **Comandos:** —
- **Criterios de aceptación:** sitemap enviado sin errores · guía entregada · prueba de los 10 minutos superada.
- **Verificación:** Search Console sin errores de cobertura en 48–72 h.
- **Commit:** `docs: add editor guide`

**✅ Salida de F3 (MVP en producción):** sitio en el dominio oficial sobre `platzifc-prod` (Pro), monitoreado, con backups probados, RLS verificado en prod, indexado y con contenido real.

---

## 9. F4–F6 — Épicas de monetización

> El **SQL de estas fases ya está escrito y probado** en SUPA §7 (0013–0016). Lo que falta detallar al llegar a ellas son las tareas de la **aplicación** (pantallas, Server Actions, integraciones). Antes de empezar cada fase, ejecuta en plan mode: *"Detalla la épica E‑F4 de AITools/plan-cc.md en tareas T4.x con el formato de §0.3, usando las RPC y la matriz RLS de AITools/plan-supabase.md"*. Las decisiones de negocio pendientes (§1.3) pueden **ajustar el SQL antes de aplicarlo**.

### E‑F4 · Tienda, cuentas de hinchas y pagos
- **Objetivo:** vender merchandising de punta a punta, con factura electrónica. REQ §7.8, §7.9, §7.10.
- **Migraciones (SUPA §7):** **0013** (catálogo, envíos, cupones, direcciones) y **0014** (carritos, órdenes, pagos, facturas, `create_shop_order`, `apply_payment_event`, cron de expiración).
- **Prerrequisitos de negocio:** NIT, RUT y cámara de comercio · cuenta comercial en la pasarela aprobada · proveedor de factura electrónica contratado · Vercel Pro · política de cambios revisada por un abogado.
- **Supabase Auth para hinchas:**
  - 🧑 **Activar el registro público** con verificación de email, más Google OAuth (configurado en Supabase y en Google Cloud) y CAPTCHA (SUPA §2.2).
  - "Mi cuenta" sobre `profiles` (RLS propio: R + U de datos personales) y `customer_addresses`.
  - Exportar datos y eliminar la cuenta con `auth.admin.deleteUser` desde el servidor (los pedidos conservan los datos del comprador: `orders.user_id` es `on delete set null`).
- **Módulos:** `shop` (carrito, cupones, envío), `payments` (interfaz `PaymentProvider`, `wompi/` con verificación de firma y mapeo de SUPA §9.2), `invoicing` (interfaz `InvoiceProvider`).
- **Decisiones (ADR):** ADR‑004 pasarela (Wompi recomendada) · ADR‑005 proveedor DIAN · ADR‑006 carritos de invitado (cookie firmada + cliente admin: `carts.guest_token_hash`).
- **Puntos críticos:**
  - **Pagos:** el webhook es la única fuente de verdad; **verificar la firma antes** de llamar a `apply_payment_event`; montos en centavos; el precio nunca viene del cliente (lo calcula `create_shop_order`).
  - **Inventario:** descuento atómico y liberación por expiración ya resueltos en SQL; la app debe mostrar el vencimiento de la orden (30 min) y permitir reintentar el pago.
  - **Revisión manual:** listar en el admin las órdenes con `needs_review` (pagos tardíos, duplicados o anulados).
- **Tareas a detallar:** aplicar 0013 y 0014 (con sus pruebas de RLS y de RPC) · auth de hinchas y "Mi cuenta" · catálogo y variantes con admin · carrito · checkout y envíos · pasarela en sandbox · webhook · emails transaccionales · factura electrónica · admin de pedidos · matriz RLS de comercio · flag `shop_enabled` y salida a producción.
- **Salida:** compra real en producción con factura emitida (REQ §14 F4).

### E‑F5 · Socios
- **Objetivo:** vender membresías con carnet digital y beneficios. REQ §7.11.
- **Migración (SUPA §7):** **0015** (planes, membresías, `create_membership_order`, vencimiento diario). Reemplaza los ganchos de descuento de socio de 0014.
- **Dependencias técnicas:** E‑F4 (checkout, pagos y cuentas).
- **Módulos:** `membership` (compra, carnet, renovación) y `src/lib/qr.ts` (token HMAC con `QR_SIGNING_SECRET`, sin datos personales; contrato en SUPA §9.3). Carnet en "Mi cuenta" y PDF en el bucket `documents/{user_id}/…` (política de carpeta propia ya creada).
- **Cron:** recordatorios de renovación a 30, 7 y 1 día (columnas `reminder_*_sent_at`), con Vercel Cron enviando los emails.
- **Puntos críticos:**
  - Socio infantil con consentimiento del representante (Ley 1098 / 1581): el trigger de la DB lo exige.
  - Pago único por periodo en la v1.
  - **Decidir el IVA** del plan (`vat_rate`, SUPA U8) antes de aplicar 0015.
- **Tareas a detallar:** aplicar 0015 · planes en el admin · compra y renovación · carnet y QR · descuento de socio en la tienda (ya soportado por la DB) · bandera de preventa para F6 · recordatorios · flujo de menores · flag `membership_enabled`.
- **Salida:** un socio compra, recibe su carnet y obtiene su descuento en la tienda.

### E‑F6 · Boletería
- **Objetivo:** venta de boletas nominativas con QR y validación en puerta. REQ §7.12, §11.5.
- **Decisión previa:** REQ D5. Durante la primera temporada, `matches.ticket_url` enlaza a un operador externo (ya soportado en T2.12) mientras se construye la F6.
- **Migración (SUPA §7):** **0016** (eventos, localidades, tipos, boletas, escaneos, `create_ticket_order`, `validate_ticket`, `issue_complimentary_ticket`, `refund_ticket`, vista `ticketing_sales_report`).
- **Dependencias técnicas:** E‑F4 (pagos) · E‑F5 (preventa de socios, QR) · `venues.sections`.
- **Validador:** ruta `(validador)/validar` como PWA. Endpoint del servidor que exige el rol `validator`, verifica el HMAC del QR y llama a `validate_ticket` (SUPA §9.3). Caché local de hashes para el modo sin conexión.
- **Reportes:** consultar `ticketing_sales_report` (rol `operations`); Supabase Realtime queda como mejora (SUPA U12).
- **Puntos críticos:**
  - Sin sobreventa ni doble ingreso: ya garantizado en SQL (y probado); la app solo debe usar las RPC.
  - **Prueba de carga con k6** (p95 < 1 s, 0 sobreventas) y ensayo en un partido amistoso.
  - Revisión legal (Ley 1270 / 1445 y Alcaldía de Bogotá).
- **Tareas a detallar:** aplicar 0016 · modelo de evento y localidades en el admin · checkout de boletas (reserva de 10 min) · emisión de QR, PDF y email · preventa y abonos · PWA validadora · modo sin conexión · reportes · cortesías y reembolsos · aplazamientos · pruebas de carga · ensayo · flag `ticketing_enabled`.
- **Salida:** partido oficial con ingreso validado 100 % por QR y sin incidentes críticos.

---

## 10. Grafo de dependencias

```mermaid
flowchart TD
    subgraph F1[F1 · Fundaciones]
        T1_1["T1.1"] --> T1_2["T1.2"]
        T1_1["T1.1"] --> T1_3["T1.3"]
        T1_1["T1.1"] --> T1_5["T1.5"]
        T1_3["T1.3"] --> T1_4["T1.4 migraciones 0001-0002"]
        T1_5["T1.5"] --> T1_4["T1.4 migraciones 0001-0002"]
        T1_3["T1.3"] --> T1_6["T1.6"]
        T1_5["T1.5"] --> T1_6["T1.6"]
        T1_5["T1.5"] --> T1_7["T1.7"]
        T1_4["T1.4 migraciones 0001-0002"] --> T1_8["T1.8"]
        T1_6["T1.6"] --> T1_8["T1.8"]
        T1_7["T1.7"] --> T1_8["T1.8"]
        T1_8["T1.8"] --> T1_9["T1.9 migraciones 0003-0004"]
        T1_4["T1.4 migraciones 0001-0002"] --> T1_10["T1.10"]
        T1_9["T1.9 migraciones 0003-0004"] --> T1_10["T1.10"]
    end

    subgraph F2[F2 · MVP de contenidos + admin]
        T2_1["T2.1"] --> T2_2["T2.2"]
        T2_2["T2.2"] --> T2_3["T2.3 · 0005"]
        T2_3["T2.3 · 0005"] --> T2_4["T2.4"]
        T2_3["T2.3 · 0005"] --> T2_5["T2.5"]
        T2_2["T2.2"] --> T2_6["T2.6 · 0006"]
        T2_6["T2.6 · 0006"] --> T2_7["T2.7 · 0007"]
        T2_7["T2.7 · 0007"] --> T2_8["T2.8 · 0008"]
        T2_8["T2.8 · 0008"] --> T2_9["T2.9"]
        T2_6["T2.6 · 0006"] --> T2_10["T2.10 · 0009"]
        T2_2["T2.2"] --> T2_11["T2.11 · 0010"]
        T2_4["T2.4"] --> T2_12["T2.12 · 0011"]
        T2_8["T2.8 · 0008"] --> T2_12["T2.12 · 0011"]
        T2_10["T2.10 · 0009"] --> T2_12["T2.12 · 0011"]
        T2_11["T2.11 · 0010"] --> T2_12["T2.12 · 0011"]
        T2_3["T2.3 · 0005"] --> T2_13["T2.13 · 0012"]
        T2_13["T2.13 · 0012"] --> T2_14["T2.14"]
        T2_13["T2.13 · 0012"] --> T2_15["T2.15"]
        T2_3["T2.3 · 0005"] --> T2_16["T2.16"]
        T2_7["T2.7 · 0007"] --> T2_16["T2.16"]
        T2_8["T2.8 · 0008"] --> T2_16["T2.16"]
        T2_12["T2.12 · 0011"] --> T2_17["T2.17"]
        T2_13["T2.13 · 0012"] --> T2_17["T2.17"]
        T2_14["T2.14"] --> T2_18["T2.18"]
        T2_15["T2.15"] --> T2_18["T2.18"]
        T2_16["T2.16"] --> T2_18["T2.18"]
        T2_17["T2.17"] --> T2_18["T2.18"]
    end

    subgraph F3[F3 · Lanzamiento]
        T3_1["T3.1 Supabase prod"] --> T3_2["T3.2"] --> T3_3["T3.3"] --> T3_5["T3.5"] --> T3_6["T3.6"]
        T3_1["T3.1 Supabase prod"] --> T3_4["T3.4"]
    end

    T1_10["T1.10"] --> T2_1["T2.1"]
    T2_18["T2.18"] --> T3_1["T3.1 Supabase prod"]
    T3_6["T3.6"] --> EF4["E-F4 Tienda + Pagos · 0013-0014"]
    EF4 --> EF5["E-F5 Socios · 0015"]
    EF5 --> EF6["E-F6 Boletería · 0016"]
```

**Camino crítico al MVP:** T1.1 → T1.3 → T1.4 → T1.8 → T1.9 → T1.10 → T2.1 → T2.2 → T2.6 → T2.7 → T2.8 → T2.12 → T2.17 → T2.18 → T3.1 → T3.2 → T3.3 → T3.5 → T3.6.

**Paralelizables** (útil si alguna tarea queda bloqueada): T1.2, T1.5 y T1.7 respecto a T1.3 y T1.4 · T2.3–T2.5 respecto a T2.6–T2.10 · T2.11, T2.13 y T2.15 respecto a la línea de partidos · T3.4 respecto a T3.2 y T3.3.

---

## 11. Definition of Done y verificación global

### 11.1 DoD por tarea
- [ ] Alcance de la ficha implementado, sin adelantar otras tareas.
- [ ] Criterios de aceptación y verificación de la ficha cumplidos.
- [ ] Lógica de negocio en `src/modules/*` con tests unitarios.
- [ ] **Si hubo migración:** SQL pegado **sin cambios** desde SUPA §7 · `db:push` y `db:types` hechos (tipos commiteados) · `db:audit` = 0 · prueba de RLS de cada tabla nueva o cambiada · `db:list` sincronizado.
- [ ] Ninguna importación de `lib/supabase/admin.ts` fuera de código de servidor de confianza.
- [ ] Textos de UI en `src/i18n/es.ts` o en la DB; imágenes con `alt`; navegable por teclado.
- [ ] Probado en un viewport de 360 px.
- [ ] Variables nuevas en `.env.example` y `src/lib/env.ts`.
- [ ] `CLAUDE.md`, ADRs o `README` actualizados si cambió algo estructural.
- [ ] Tarea marcada en §12 y commit con el mensaje de la ficha.

### 11.2 Verificación global (antes de cada commit o PR)
```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
# si la tarea tocó la base de datos:
pnpm db:audit && pnpm test:rls && pnpm test:int
# desde T2.18:
pnpm test:e2e
```

### 11.3 Salidas de fase
| Fase | Gate |
|---|---|
| F1 | CI (`quality` + `database`) en verde · migraciones 0001–0004 con RLS probado · `/admin` protegido por rol · layout configurable |
| F2 | Must del MVP · 100 % de las tablas con RLS y la matriz de SUPA §8 probada · advisors sin alertas · Lighthouse ≥ 90 · E2E y axe en verde |
| F3 | Producción en `platzifc-prod` (Pro) · migraciones sincronizadas · RLS verificado en prod · monitoreo · backup probado · indexado · editor autónomo |

---

## 12. Tablero de progreso

### F1 — Fundaciones
- [ ] T1.1 Scaffold de Next.js
- [ ] T1.2 `CLAUDE.md`, `README` y ADRs
- [ ] T1.3 Proyectos Supabase, CLI y clientes
- [ ] T1.4 Migraciones 0001–0002 + scripts + RLS base 🧠
- [ ] T1.5 Calidad de código
- [ ] T1.6 `env` y `format`
- [ ] T1.7 Design tokens + shadcn/ui
- [ ] T1.8 Acceso del staff y `/admin` protegido 🧠
- [ ] T1.9 Migraciones 0003–0004 + layout y configuración
- [ ] T1.10 CI (quality + database)

### F2 — MVP de contenidos + admin
- [ ] T2.1 Kit del admin 🧠
- [ ] T2.2 Medios (uploader y selector)
- [ ] T2.3 Noticias · 0005 🧠
- [ ] T2.4 Render enriquecido, compartir y OG
- [ ] T2.5 ISR y cron de revalidación
- [ ] T2.6 Competencia · 0006
- [ ] T2.7 Plantel · 0007
- [ ] T2.8 Partidos · 0008 🧠
- [ ] T2.9 Estadísticas de jugador
- [ ] T2.10 Tabla de posiciones · 0009
- [ ] T2.11 Patrocinadores y leads · 0010
- [ ] T2.12 Home por secciones · 0011 🧠
- [ ] T2.13 Contacto, club y rate limit · 0012
- [ ] T2.14 Email y newsletter
- [ ] T2.15 Cookies y legales
- [ ] T2.16 SEO y datos estructurados
- [ ] T2.17 Semilla (dev)
- [ ] T2.18 E2E, a11y, Lighthouse y auditoría de RLS

### F3 — Lanzamiento
- [ ] T3.1 Producción de Supabase 🧠
- [ ] T3.2 Vercel y dominio
- [ ] T3.3 Observabilidad y seguridad
- [ ] T3.4 Backups y runbooks
- [ ] T3.5 QA de lanzamiento
- [ ] T3.6 Indexación y guía del editor

### F4–F6 — Épicas (SQL ya listo en SUPA; detallar tareas de la app al iniciar)
- [ ] E‑F4 Tienda, cuentas y pagos · 0013–0014
- [ ] E‑F5 Socios · 0015
- [ ] E‑F6 Boletería · 0016

---

**Siguiente paso:** ejecutar la **T1.1** con el prompt plantilla de §0.2.
