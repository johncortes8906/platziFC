# platziFC — Plan de Ejecución y Stack Técnico (para Claude Code)

| Campo | Valor |
|---|---|
| Documento fuente | [`AITools/platziFC-requerimientos.md`](./platziFC-requerimientos.md) (citado como **REQ**) |
| Versión | 1.0 — 2026-11-26 |
| Ejecutor | Claude Code, guiado por 1 desarrollador |
| Alcance detallado | F1 Fundaciones · F2 MVP de contenidos · F3 Lanzamiento |
| Alcance de alto nivel | F4 Tienda · F5 Socios · F6 Boletería (épicas que se detallan al llegar a ellas) |
| Infraestructura | PostgreSQL en **Docker local** durante F1–F2. La nube se decide en **T3.1** |

---

## Índice
0. [Cómo usar este plan con Claude Code](#0-cómo-usar-este-plan-con-claude-code)
1. [Stack técnico](#1-stack-técnico)
2. [Variables de entorno](#2-variables-de-entorno)
3. [Comandos estándar](#3-comandos-estándar)
4. [Contenido de `CLAUDE.md`](#4-contenido-de-claudemd)
5. [F1 — Fundaciones](#5-f1--fundaciones)
6. [F2 — MVP de contenidos](#6-f2--mvp-de-contenidos)
7. [F3 — Lanzamiento](#7-f3--lanzamiento)
8. [F4–F6 — Épicas de monetización](#8-f4f6--épicas-de-monetización)
9. [Grafo de dependencias](#9-grafo-de-dependencias)
10. [Definition of Done y verificación global](#10-definition-of-done-y-verificación-global)
11. [Tablero de progreso](#11-tablero-de-progreso)

---

## 0. Cómo usar este plan con Claude Code

### 0.1 Reglas de trabajo
1. **Una tarea = una sesión = un commit o PR.** Usa `/clear` entre tareas para que el contexto quede limpio.
2. Antes de empezar una tarea, Claude Code **lee `CLAUDE.md`**, la tarea en este archivo y la sección de REQ que cita.
3. Las tareas marcadas con 🧠 se empiezan en **plan mode** (Shift+Tab): implican decisiones de diseño o tocan varias partes.
4. **No saltes dependencias** (campo *Depende de*). Si una tarea está bloqueada, anota el motivo en el tablero (§11).
5. Ninguna tarea se cierra sin pasar la **verificación** de su ficha y la verificación global (§10).
6. Al cerrar, marca `[x]` en el tablero (§11) dentro del mismo commit.
7. Si durante una tarea aparece una decisión técnica relevante, Claude Code crea un ADR en `docs/adr/` y lo menciona en el commit.
8. **No adivinar APIs ni versiones:** ante la duda, consultar la documentación oficial (Payload, Next.js) o el código del template ya instalado.

### 0.2 Prompt plantilla
```text
Ejecuta la tarea <ID> de AITools/plan-cc.md.
1. Lee CLAUDE.md y la sección de AITools/platziFC-requerimientos.md que cita la tarea.
2. Implementa solo el alcance de la tarea; no adelantes otras.
3. Corre la verificación de la ficha y la verificación global (§10).
4. Marca la tarea en el tablero (§11) y prepara el commit con el mensaje indicado.
Si algo del plan no aplica o está desactualizado, detente y explícame antes de improvisar.
```

### 0.3 Formato de cada tarea
Cada ficha tiene estos campos:

> **ID · Objetivo** — **Depende de** — **Ref. REQ** — **Archivos** — **Pasos** — **Comandos** — **Criterios de aceptación** — **Verificación** — **Commit**

---

## 1. Stack técnico

### 1.1 Stack fijado

| Capa | Herramienta | Versión esperada* | Motivo |
|---|---|---|---|
| Runtime | Node.js LTS | 22.x (`.nvmrc`) | LTS soportado por Next.js y Payload |
| Gestor de paquetes | pnpm | 9.x o 10.x (`packageManager` en `package.json`) | Rápido; es el que recomienda el template de Payload |
| Lenguaje | TypeScript | 5.x (`strict: true`) | Tipado de punta a punta (Payload genera tipos) |
| Framework | Next.js (App Router) | La que traiga el template de Payload | SSG/ISR, Server Components, Server Actions |
| CMS | Payload CMS | 3.x | Vive dentro de Next.js: un solo repo y un solo despliegue (REQ §11.1, ADR‑001) |
| Adaptador DB | `@payloadcms/db-postgres` | 3.x (igual que `payload`) | Postgres con migraciones (Drizzle por debajo) |
| Base de datos | PostgreSQL en Docker Compose | 17 | Igual en dev, tests y CI |
| Medios (dev) | Disco local (`/media`, en `.gitignore`) | — | Cero configuración; el storage cloud se define en T3.1 |
| Estilos | Tailwind CSS | La del template | Design tokens y velocidad de desarrollo |
| Componentes | shadcn/ui (Radix) | CLI actual | Accesibles y personalizables |
| Formularios | React Hook Form + Zod | Últimas estables | Validación compartida entre cliente y servidor |
| Editor | Lexical (`@payloadcms/richtext-lexical`) | 3.x | Editor por defecto de Payload 3 |
| Plugins Payload | `plugin-seo`, `plugin-form-builder`, `plugin-redirects`, `plugin-search` | 3.x | Vienen con el template `website` |
| Email | Resend + React Email | Últimas estables | Llegan en T2.13; en dev se usa un proveedor de consola |
| Anti‑bots | Cloudflare Turnstile | — | Claves de prueba en dev |
| Unit / integración | Vitest + Testing Library | Últimas estables | Rápidos y compatibles con TS y ESM |
| E2E / a11y | Playwright + `@axe-core/playwright` | Últimas estables | Flujos críticos y WCAG AA |
| Rendimiento | Lighthouse CI (`@lhci/cli`) | Última estable | Presupuesto ≥ 90 (REQ RNF‑01) |
| Calidad | ESLint (flat config), Prettier, Husky, lint-staged, commitlint | Últimas estables | Convenciones automáticas |
| CI | GitHub Actions + service container `postgres:17` | — | Mismo motor de DB que en local |
| Errores y analítica | Sentry, Vercel Analytics | — | Llegan en T3.4 |
| Hosting | Vercel | — | Llega en T3.3, después de la decisión de T3.1 |

\* **Regla de versiones:** el plan **no fija números de versión a mano**. La tarea T1.1 instala el template oficial de Payload y **congela las versiones exactas** que resulten (sin `^` en las dependencias críticas: `next`, `payload`, `@payloadcms/*`, `react`). Cualquier actualización mayor posterior exige su propia tarea y un ADR.

### 1.2 Decisiones diferidas
| Decisión | Se toma en | Opciones |
|---|---|---|
| Postgres en la nube | T3.1 | Neon · Supabase · Railway / otro |
| Storage de medios en la nube | T3.1 | Vercel Blob · S3 (o compatible: R2) · Cloudinary |
| Rate limiting distribuido | T3.1 | Upstash Redis · tabla en Postgres |
| Pasarela de pagos | F4 | Wompi (recomendada) · PayU · Mercado Pago |
| Proveedor de factura electrónica | F4 | Alegra · Siigo · otro con API |

> ⚠️ Vercel tiene un **filesystem efímero**: los medios en disco local **no sirven en producción**. Por eso T3.1 y T3.2 son bloqueantes para el despliegue.

---

## 2. Variables de entorno

Se documentan en `.env.example` y se validan al arrancar en `src/lib/env.ts` con Zod (T1.6). Ningún secreto se commitea.

| Variable | Ejemplo (dev) | Aparece en | Uso |
|---|---|---|---|
| `DATABASE_URL` | `postgres://platzifc:platzifc@localhost:5432/platzifc` | T1.3 | Conexión de Payload |
| `DATABASE_URL_TEST` | `postgres://platzifc:platzifc@localhost:5433/platzifc_test` | T1.3 | Tests de integración y E2E |
| `PAYLOAD_SECRET` | 32+ caracteres aleatorios | T1.1 | Firma de sesiones de Payload |
| `NEXT_PUBLIC_SERVER_URL` | `http://localhost:3000` | T1.1 | URLs absolutas, OG, sitemap |
| `PREVIEW_SECRET` | aleatorio | T2.2 | Vista previa de borradores |
| `REVALIDATE_SECRET` | aleatorio | T2.4 | Protege `/api/revalidate` |
| `CRON_SECRET` | aleatorio | T2.2 | Protege el endpoint de jobs (publicación programada) |
| `EMAIL_PROVIDER` | `console` \| `resend` | T2.13 | Proveedor de email por entorno |
| `RESEND_API_KEY` | `re_…` | T2.13 | Envío de emails |
| `EMAIL_FROM` | `platziFC <no-reply@…>` | T2.13 | Remitente |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | clave de prueba de Cloudflare | T2.12 | Widget anti‑bots |
| `TURNSTILE_SECRET_KEY` | clave de prueba de Cloudflare | T2.12 | Validación en el servidor |
| `NEXT_PUBLIC_GA_ID` | `G-…` (opcional) | T2.14 | Analítica con consentimiento |
| `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` | `https://…` | T3.4 | Errores |
| `BLOB_READ_WRITE_TOKEN` u otras de storage | — | T3.2 | Según la decisión de T3.1 |

---

## 3. Comandos estándar

Scripts que deben existir en `package.json` al cerrar F1. Los nombres pueden ajustarse a lo que traiga el template, siempre que se actualicen aquí y en `CLAUDE.md`.

| Script | Comando (referencia) | Uso |
|---|---|---|
| `dev` | `next dev` | Servidor de desarrollo |
| `build` | `next build` | Build de producción |
| `start` | `next start` | Servir el build |
| `lint` | `eslint .` | Lint |
| `format` | `prettier --write .` | Formato |
| `typecheck` | `tsc --noEmit` | Tipos |
| `test` | `vitest run` | Unit e integración |
| `test:watch` | `vitest` | TDD |
| `test:e2e` | `playwright test` | E2E y a11y |
| `db:up` | `docker compose up -d` | Levantar Postgres (dev y test) |
| `db:down` | `docker compose down` | Apagar Postgres |
| `db:reset` | `docker compose down -v && docker compose up -d` | Borrar y recrear las DB locales |
| `payload` | `payload` | CLI de Payload |
| `generate:types` | `payload generate:types` | Regenera `src/payload-types.ts` |
| `generate:importmap` | `payload generate:importmap` | Import map del admin |
| `migrate:create` | `payload migrate:create` | Nueva migración |
| `migrate` | `payload migrate` | Aplicar migraciones |
| `seed` | `tsx src/scripts/seed.ts` (o el seed del template) | Datos de ejemplo |
| `lhci` | `lhci autorun` | Lighthouse CI |

---

## 4. Contenido de `CLAUDE.md`

La tarea **T1.2** crea `CLAUDE.md` en la raíz con este contenido base (y se mantiene vivo):

```markdown
# platziFC — Contexto para Claude Code

## Qué es
Sitio oficial de platziFC (club profesional, Bogotá, Primera B DIMAYOR).
Requerimientos: AITools/platziFC-requerimientos.md · Plan: AITools/plan-cc.md

## Stack
Next.js (App Router) + Payload CMS 3 (en la misma app) + PostgreSQL 17 (Docker local) + Tailwind + shadcn/ui. TypeScript strict. pnpm.

## Estructura
- src/app/(frontend)   → sitio público (rutas en español)
- src/app/(payload)    → admin y API de Payload (no editar a mano salvo layout)
- src/payload/         → collections, globals, blocks, access, hooks, fields
- src/modules/<dominio>/ → lógica de negocio pura y testeable (content, matches, shop, membership, ticketing, payments, invoicing, notifications)
- src/components/      → ui (shadcn), layout, blocks, match, player, common
- src/lib/             → env, format, seo, auth, rate-limit, qr
- src/i18n/es.ts       → textos de UI (nada de strings sueltos en componentes)

## Convenciones
- Rutas y slugs en español; código, nombres de archivo técnicos y commits en inglés.
- Conventional Commits: feat(scope): …, fix(scope): …, chore: …
- Los componentes son Server Components por defecto; "use client" solo cuando haga falta.
- Lógica de negocio en src/modules (funciones puras con tests); las colecciones de Payload solo declaran el esquema y llaman a módulos desde los hooks.
- Tras cambiar colecciones: pnpm generate:types y pnpm migrate:create <nombre>.

## Reglas duras
- Fechas guardadas en UTC; se muestran en America/Bogota (usar src/lib/format.ts).
- Dinero como entero en centavos de COP; formatear con formatCOP().
- El precio se calcula SIEMPRE en el servidor. Solo el webhook de la pasarela marca un pago como aprobado.
- Toda imagen requiere alt. Todo formulario valida con Zod en el servidor.
- Nunca commitear .env ni secretos. Nuevas variables → .env.example + src/lib/env.ts.

## Verificación antes de cerrar una tarea
pnpm lint && pnpm typecheck && pnpm test && pnpm build   (desde F2, también: pnpm test:e2e)
```

---

## 5. F1 — Fundaciones

**Objetivo de fase:** repositorio con estructura definitiva, Postgres en Docker, calidad automatizada, roles y layout base. `/admin` operativo y CI en verde.
**Ref. REQ:** §11, §13, §14 (F1), §16, §17.

---

### T1.1 · Scaffold del proyecto con el template oficial de Payload
- **Depende de:** —
- **Ref. REQ:** §11.1, ADR‑001
- **Archivos:** raíz del proyecto (`package.json`, `next.config.*`, `tsconfig.json`, `src/**`), `.nvmrc`, `.gitignore`
- **Pasos:**
  1. Verificar las herramientas: `node -v` (22.x), `pnpm -v`, `docker -v`, `git --version`.
  2. Como la raíz ya tiene `AITools/`, hacer el scaffold en un directorio temporal **fuera** del proyecto y luego mover el contenido, sin tocar `AITools/`.
  3. Elegir el template **`website`** y la base de datos **PostgreSQL** (revisar las opciones con `pnpm dlx create-payload-app@latest --help`).
  4. Mover los archivos generados a la raíz y borrar el directorio temporal.
  5. Crear `.nvmrc` con la versión de Node, y `packageManager` en `package.json`.
  6. Congelar versiones exactas de `next`, `react`, `react-dom`, `payload` y `@payloadcms/*` (quitar `^`/`~`).
  7. `git init`, rama `main`, `.gitignore` que incluya `.env*` (excepto `.env.example`), `/media`, `.next`, `node_modules`, `playwright-report`, `test-results`.
  8. Primer commit con el scaffold intacto, **antes de personalizar** (sirve de punto de retorno).
- **Comandos:**
  ```bash
  pnpm dlx create-payload-app@latest --help
  # scaffold en ../platzifc-scaffold con template website + postgres (modo interactivo si hace falta)
  rsync -a --exclude node_modules ../platzifc-scaffold/ ./ && rm -rf ../platzifc-scaffold
  pnpm install
  git init -b main && git add -A && git commit -m "chore: scaffold Payload website template"
  ```
- **Criterios de aceptación:** `AITools/` intacto · `pnpm install` sin errores · versiones críticas congeladas · repo git con un commit inicial.
- **Verificación:** `git log --oneline` muestra el commit; `ls AITools` lista los dos documentos.
- **Commit:** `chore: scaffold Payload website template`

---

### T1.2 · Documentación base: `CLAUDE.md`, `README.md` y ADRs
- **Depende de:** T1.1
- **Ref. REQ:** §11.1, §13.1
- **Archivos:** `CLAUDE.md`, `README.md`, `docs/adr/ADR-000-template.md`, `docs/adr/ADR-001-cms-payload.md`, `docs/adr/ADR-002-db-docker-local.md`, `docs/brand/.gitkeep`, `docs/legal/.gitkeep`, `docs/runbooks/.gitkeep`
- **Pasos:**
  1. Crear `CLAUDE.md` con el contenido de §4.
  2. `README.md`: qué es, requisitos (Node, pnpm, Docker), quickstart (`db:up` → `dev`), tabla de scripts (§3) y enlaces a `AITools/`.
  3. Plantilla de ADR (Contexto · Decisión · Alternativas · Consecuencias · Estado).
  4. ADR‑001 (Payload vs Sanity/Strapi, según REQ §11.1) y ADR‑002 (Postgres en Docker local, cloud diferida a T3.1).
- **Comandos:** —
- **Criterios de aceptación:** los archivos existen, y el `README` permite levantar el proyecto en una máquina limpia.
- **Verificación:** seguir el quickstart del README en una terminal nueva.
- **Commit:** `docs: add CLAUDE.md, README and initial ADRs`

---

### T1.3 · Postgres en Docker Compose (dev y test)
- **Depende de:** T1.1
- **Ref. REQ:** §17, ADR‑002
- **Archivos:** `docker-compose.yml`, `.env.example`, `.env` (local, no versionado), `package.json` (scripts `db:*`), `src/payload.config.ts`
- **Pasos:**
  1. `docker-compose.yml` con dos servicios `postgres:17`: `db` (puerto 5432, volumen `pgdata`) y `db_test` (puerto 5433, `tmpfs` para que sea rápido y desechable). Ambos con `healthcheck` (`pg_isready`).
  2. Scripts `db:up`, `db:down` y `db:reset`.
  3. `.env.example` con las variables de §2 que ya aplican (`DATABASE_URL`, `DATABASE_URL_TEST`, `PAYLOAD_SECRET`, `NEXT_PUBLIC_SERVER_URL`).
  4. Confirmar que `payload.config.ts` usa `postgresAdapter({ pool: { connectionString: process.env.DATABASE_URL } })`.
  5. Crear el primer usuario admin desde `/admin`.
- **Comandos:**
  ```bash
  pnpm db:up && docker compose ps
  pnpm dev   # abrir http://localhost:3000/admin
  ```
- **Criterios de aceptación:** las dos DB están *healthy* · `/admin` carga y permite crear el primer usuario · `pnpm db:reset` deja todo limpio.
- **Verificación:** `docker compose ps` muestra *healthy*; el login en `/admin` funciona.
- **Commit:** `chore(db): add docker compose postgres for dev and test`

---

### T1.4 · Reestructurar a la arquitectura objetivo 🧠
- **Depende de:** T1.2, T1.3
- **Ref. REQ:** §11.3, §13
- **Archivos:** `src/payload/{collections,globals,blocks,access,hooks,fields}/`, `src/modules/{content,matches,notifications}/`, `src/lib/`, `src/i18n/es.ts`, `src/payload.config.ts`, alias en `tsconfig.json`
- **Pasos:**
  1. Inventariar lo que trae el template (colecciones `Pages`, `Posts`, `Media`, `Categories`, `Users`; globals `Header`, `Footer`; bloques; hooks de revalidación; seed). **Se reutiliza, no se reescribe.**
  2. Mover colecciones, globals, bloques, access y hooks a `src/payload/*` y actualizar los imports en `payload.config.ts`.
  3. Crear `src/modules/*` y `src/i18n/es.ts` (export de un objeto `t` tipado) con carpetas vacías más un `README` corto por módulo.
  4. Alias de TS: `@/payload/*`, `@/modules/*`, `@/lib/*`, `@/components/*`.
  5. Quitar contenido demo que no aplica (textos en inglés del seed, bloques sin uso), dejando documentado en el commit qué se quitó.
  6. Regenerar tipos y el import map.
- **Comandos:**
  ```bash
  pnpm generate:types && pnpm generate:importmap
  pnpm typecheck && pnpm build
  ```
- **Criterios de aceptación:** la estructura coincide con REQ §13 · el build y el admin funcionan como antes.
- **Verificación:** `pnpm build` en verde; `/admin` lista las colecciones.
- **Commit:** `refactor: restructure project into payload/modules/lib layout`

---

### T1.5 · Calidad de código automatizada
- **Depende de:** T1.4
- **Ref. REQ:** RNF‑13, §13.1
- **Archivos:** `eslint.config.mjs`, `.prettierrc`, `.prettierignore`, `.husky/pre-commit`, `.husky/commit-msg`, `commitlint.config.*`, `.lintstagedrc*`, `tsconfig.json`
- **Pasos:**
  1. `tsconfig`: `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`.
  2. ESLint (flat config) sobre la base del template + `eslint-config-prettier`; regla que prohíba `console.log` (salvo `warn` y `error`).
  3. Prettier con `prettier-plugin-tailwindcss`.
  4. Husky: `pre-commit` → lint-staged (eslint `--fix` y prettier en los archivos staged); `commit-msg` → commitlint (Conventional Commits).
  5. Corregir los errores que aparezcan en el código existente.
- **Comandos:** `pnpm lint && pnpm typecheck && pnpm format`
- **Criterios de aceptación:** lint y typecheck en verde · un commit con mensaje inválido es rechazado.
- **Verificación:** `git commit --allow-empty -m "bad message"` falla; `git commit --allow-empty -m "chore: test hooks"` pasa (luego hacer `reset` de ese commit).
- **Commit:** `chore: add strict TS, eslint, prettier, husky and commitlint`

---

### T1.6 · Utilidades base: `env` y `format`, más Vitest
- **Depende de:** T1.5
- **Ref. REQ:** RNF‑10, RNF‑12, §16
- **Archivos:** `src/lib/env.ts`, `src/lib/format.ts`, `tests/unit/lib/format.test.ts`, `tests/unit/lib/env.test.ts`, `vitest.config.ts`
- **Pasos:**
  1. `env.ts`: esquema Zod separado en `server` y `client` (`NEXT_PUBLIC_*`). Si falta una variable, falla al arrancar con un mensaje claro. Reemplazar los `process.env.X` sueltos por `env.X`.
  2. `format.ts`:
     - `formatCOP(cents)` → `$ 120.000`, con `Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })`.
     - `formatDate` y `formatDateTime` en `America/Bogota`.
     - `formatMatchKickoff`, que da por ejemplo "Sáb 14 feb · 3:30 p. m.".
     - `toBogotaParts`, para el countdown.
  3. Configurar Vitest con alias de TS, entorno `node` por defecto y `jsdom` para los tests de componentes.
  4. Tests: redondeo de COP, cambio de día por zona horaria (un partido a las 20:00 en Bogotá son las 01:00 UTC del día siguiente) y variable faltante.
- **Comandos:** `pnpm test`
- **Criterios de aceptación:** los tests pasan · no queda `process.env` directo fuera de `env.ts` (salvo en archivos de configuración).
- **Verificación:** `grep -rn "process.env" src --include=*.ts* | grep -v lib/env.ts` no devuelve código de aplicación.
- **Commit:** `feat(lib): add typed env validation and es-CO formatters`

---

### T1.7 · Design tokens provisionales y shadcn/ui
- **Depende de:** T1.5
- **Ref. REQ:** §10.2, RNF‑05, RNF‑06
- **Archivos:** `src/styles/globals.css` (o el CSS del template), config de Tailwind, `components.json`, `src/components/ui/*`
- **Pasos:**
  1. Definir los tokens como variables CSS: `--color-primary`, `--color-secondary`, `--color-accent`, neutros, `--radius` y la escala tipográfica. **Valores provisionales** hasta tener la marca (F0), centralizados para cambiarlos en un solo lugar.
  2. Fuentes con `next/font` (display condensada + texto), provisionales.
  3. Inicializar shadcn/ui (o alinear con lo que trae el template) y agregar `button`, `card`, `badge`, `input`, `textarea`, `select`, `checkbox`, `dialog`, `sheet`, `tabs`, `table`, `skeleton` y `sonner`.
  4. Verificar el contraste AA de los pares texto/fondo principales.
- **Comandos:** `pnpm dlx shadcn@latest add button card …`
- **Criterios de aceptación:** los componentes renderizan con los tokens, y cambiar `--color-primary` cambia todo el sitio.
- **Verificación:** página temporal `/_kitchen-sink` (solo en dev, se elimina en T1.9) con todos los componentes.
- **Commit:** `feat(ui): add provisional design tokens and shadcn components`

---

### T1.8 · Roles y control de acceso 🧠
- **Depende de:** T1.4
- **Ref. REQ:** §4.2, RF‑ADM‑01
- **Archivos:** `src/payload/collections/Users.ts`, `src/payload/access/{isAdmin,isEditor,isCommercial,isOperations,isAdminOrSelf,publishedOrLoggedIn}.ts`, `tests/unit/payload/access.test.ts`
- **Pasos:**
  1. Campo `roles` (multi‑select) en `users`: `admin`, `editor`, `commercial`, `operations`, `member-support`, `validator`. Guardarlo en el JWT (`saveToJWT: true`).
  2. Helpers de acceso como funciones puras sobre `req.user`.
  3. Solo `admin` puede crear o editar usuarios y roles; cada usuario puede editar su propio perfil, salvo los roles.
  4. Aplicar `publishedOrLoggedIn` a la lectura pública del contenido existente.
  5. Tests unitarios de cada helper.
- **Comandos:** `pnpm generate:types && pnpm migrate:create add-user-roles && pnpm test`
- **Criterios de aceptación:** un editor no ve ni edita usuarios · un anónimo solo lee contenido publicado.
- **Verificación:** crear un usuario `editor` y probar en `/admin`; los tests pasan.
- **Commit:** `feat(auth): add role-based access control for admin users`

---

### T1.9 · Layout base y globals del sitio
- **Depende de:** T1.7, T1.8
- **Ref. REQ:** RF‑HOM‑07, RF‑ADM‑04, §6
- **Archivos:** `src/payload/globals/{SiteSettings,Header,Footer}.ts`, `src/components/layout/{Header,Footer,MobileNav,SkipLink}.tsx`, `src/app/(frontend)/layout.tsx`, `src/app/(frontend)/not-found.tsx`, `src/i18n/es.ts`
- **Pasos:**
  1. Global `site-settings`: nombre del club, logo (claro y oscuro), redes (Instagram, X, TikTok, YouTube, Facebook), email y teléfono, dirección, SEO por defecto y **feature flags** (`shopEnabled`, `membershipEnabled`, `ticketingEnabled`, todos en `false`).
  2. Adaptar los globals `header` (menú con enlaces a páginas internas o URL) y `footer` (columnas, legales, redes).
  3. Header responsive con menú móvil (`sheet`), skip link y foco visible. Footer con redes y enlaces legales.
  4. `layout.tsx` con `lang="es-CO"`, metadata base desde `site-settings` y fuentes.
  5. 404 en español con enlaces útiles. Eliminar `/_kitchen-sink`.
- **Comandos:** `pnpm generate:types && pnpm migrate:create site-globals && pnpm dev`
- **Criterios de aceptación:** el menú se edita desde el CMS · la navegación por teclado funciona · no hay textos hardcodeados fuera de `es.ts` o el CMS.
- **Verificación:** revisión manual en 360 px y en desktop; Lighthouse a11y ≥ 90 en `/`.
- **Commit:** `feat(layout): add site settings, header, footer and 404`

---

### T1.10 · CI en GitHub Actions
- **Depende de:** T1.6, T1.9
- **Ref. REQ:** §16, §17
- **Archivos:** `.github/workflows/ci.yml`, `.github/pull_request_template.md`
- **Pasos:**
  1. Workflow en `pull_request` y en `push` a `main`: checkout → pnpm (con caché) → Node de `.nvmrc` → `pnpm install --frozen-lockfile` → lint → typecheck → test → `migrate` → build.
  2. `services.postgres` con `postgres:17` y healthcheck. `DATABASE_URL` apuntando al service; `PAYLOAD_SECRET` dummy en el workflow.
  3. Plantilla de PR: qué cambia, tarea (ID), checklist de DoD (§10) y capturas.
  4. Crear el repo remoto en GitHub (pedir confirmación al usuario antes de publicar) y hacer push.
- **Comandos:** `gh repo create` (con confirmación) · `git push -u origin main`
- **Criterios de aceptación:** el pipeline queda en verde en `main` y un PR de prueba ejecuta el CI.
- **Verificación:** `gh run list` y `gh run view` en verde.
- **Commit:** `ci: add GitHub Actions pipeline with postgres service`

**✅ Salida de F1:** `pnpm lint && pnpm typecheck && pnpm test && pnpm build` en verde en local y en CI · `/admin` con roles · layout base editable.

---

## 6. F2 — MVP de contenidos

**Objetivo de fase:** todos los **Must** del MVP (REQ §5), con Lighthouse ≥ 90 y E2E en verde.
**Método:** rebanadas verticales. Cada tarea entrega **colección → página → test**.
**Ref. REQ:** §5, §6, §7.1–§7.7, §8, §9, §12.

---

### T2.1 · Campos reutilizables y medios accesibles
- **Depende de:** T1.10
- **Ref. REQ:** RF‑ADM‑02, RNF‑06, RNF‑07
- **Archivos:** `src/payload/fields/{slug,seo,publishedAt}.ts`, `src/payload/collections/Media.ts`, `src/lib/slugify.ts`, `tests/unit/lib/slugify.test.ts`
- **Pasos:**
  1. Campo `slug` reutilizable: se genera del título, es único y editable, y normaliza tildes y eñes (`"Ñuñoa Pérez"` → `nunoa-perez`).
  2. Integrar el `plugin-seo` del template en las colecciones públicas (title, description, image).
  3. `media`: `alt` **obligatorio**, `caption` y `credit` (fotógrafo), tamaños (`thumbnail`, `card`, `hero`, `og` 1200×630) con `focalPoint`.
- **Comandos:** `pnpm generate:types && pnpm migrate:create fields-media && pnpm test`
- **Criterios de aceptación:** no se puede subir una imagen sin `alt` · los slugs en español salen bien.
- **Verificación:** test de `slugify`; prueba manual en `/admin`.
- **Commit:** `feat(cms): add reusable slug/seo fields and accessible media`

---

### T2.2 · Noticias: `categories` y `posts`, con listado y detalle 🧠
- **Depende de:** T2.1
- **Ref. REQ:** RF‑NEW‑01, 02, 04 · §6 (`/noticias`)
- **Archivos:** `src/payload/collections/{Posts,Categories,Tags}.ts`, `src/modules/content/posts.ts`, `src/app/(frontend)/noticias/page.tsx`, `src/app/(frontend)/noticias/[slug]/page.tsx`, `src/app/(frontend)/noticias/categoria/[slug]/page.tsx`, `src/components/common/{PostCard,Pagination}.tsx`
- **Pasos:**
  1. Adaptar la colección `Posts` del template: `title`, `slug`, `excerpt`, `heroImage`, `content` (Lexical), `authors`, `category`, `tags`, `publishedAt` y las relaciones `relatedPlayers` y `relatedMatches` (se llenan cuando existan T2.6 y T2.7; dejar un TODO).
  2. Versiones y borradores (`versions.drafts`) con **publicación programada** (`schedulePublish`), y el runner de jobs de Payload protegido con `CRON_SECRET`.
  3. Live preview / preview protegido con `PREVIEW_SECRET`.
  4. Renombrar las rutas del template (`/posts`) → **`/noticias`**, con redirect 301 de las viejas si aplica.
  5. Queries en `src/modules/content/posts.ts` (`getPosts({ page, category })`, `getPostBySlug`) usando la Local API de Payload.
  6. Listado paginado (12 por página) con filtro por categoría; detalle con `generateStaticParams` y `generateMetadata`.
- **Comandos:** `pnpm generate:types && pnpm migrate:create posts && pnpm build`
- **Criterios de aceptación:** borrador → preview → publicado funciona · una noticia programada se publica sola · `/noticias/[slug]` da 404 si no existe o no está publicada.
- **Verificación:** test de integración de `getPosts` contra `db_test` (solo publicados y bien ordenados); revisión manual del flujo editorial.
- **Commit:** `feat(news): add posts with drafts, scheduling and /noticias routes`

---

### T2.3 · Contenido enriquecido: embebidos, compartir y Open Graph
- **Depende de:** T2.2
- **Ref. REQ:** RF‑NEW‑05, 06
- **Archivos:** `src/payload/blocks/{YouTubeEmbed,SocialEmbed,Quote,Gallery}.ts`, `src/components/common/{RichText,ShareButtons}.tsx`, `src/app/(frontend)/noticias/[slug]/opengraph-image.tsx` (opcional)
- **Pasos:**
  1. Bloques de Lexical: YouTube (solo ID, con `youtube-nocookie`), embebido de X o Instagram (URL validada) y cita.
  2. `RichText` que renderiza los bloques, con lazy load de los iframes.
  3. Botones de compartir: WhatsApp (`wa.me/?text=`), X, Facebook y copiar enlace.
  4. Open Graph y Twitter Card con la imagen `og` de `media`.
- **Comandos:** `pnpm build`
- **Criterios de aceptación:** el embebido de YouTube no carga cookies antes de la interacción · el preview en WhatsApp muestra la imagen y el título.
- **Verificación:** test de componente de `ShareButtons` (URLs correctas); validar el OG con una herramienta de preview.
- **Commit:** `feat(news): add rich embeds, share buttons and OG metadata`

---

### T2.4 · Revalidación ISR desde el CMS
- **Depende de:** T2.2
- **Ref. REQ:** RNF‑02, RF‑ADM (home actualizada en menos de 60 s)
- **Archivos:** `src/payload/hooks/revalidate.ts`, `src/app/api/revalidate/route.ts`, colecciones afectadas
- **Pasos:**
  1. Unificar los hooks `afterChange` y `afterDelete` del template en un helper `revalidateDoc({ collection, doc, previousDoc })` que llame a `revalidatePath` o `revalidateTag` según un **mapa colección → rutas** (p. ej. `posts` → `/`, `/noticias`, `/noticias/[slug]`).
  2. Endpoint `/api/revalidate` (POST con `REVALIDATE_SECRET`) para revalidaciones manuales.
  3. Las páginas de contenido usan `revalidate` estático con tags.
- **Comandos:** `pnpm build && pnpm start`
- **Criterios de aceptación:** al publicar o editar una noticia en el build de producción local, la home y el listado se actualizan sin redeploy.
- **Verificación:** prueba manual con `pnpm start` y test unitario del mapa de rutas.
- **Commit:** `feat(cms): centralize ISR revalidation hooks`

---

### T2.5 · Competencia: `seasons`, `competitions`, `teams` y `venues`
- **Depende de:** T2.1
- **Ref. REQ:** RF‑MAT‑01, 02 · §12
- **Archivos:** `src/payload/collections/{Seasons,Competitions,Teams,Venues}.ts`
- **Pasos:**
  1. `seasons`: nombre (`2027`), año, `isCurrent` (validar que solo haya una actual).
  2. `competitions`: nombre (p. ej. "Torneo de Ascenso 2027‑I"), temporada, tipo (`league`, `playoff`, `cup`, `friendly`) y fases.
  3. `teams`: nombre, nombre corto, escudo, ciudad e `isOwnClub` (validar que solo haya uno, platziFC).
  4. `venues`: nombre, dirección, coordenadas, aforo, cómo llegar (rich text) y localidades (array de nombres, para F6).
- **Comandos:** `pnpm generate:types && pnpm migrate:create competition`
- **Criterios de aceptación:** las validaciones de unicidad funcionan · las relaciones aparecen en el admin.
- **Verificación:** test de los hooks de validación (`isCurrent`, `isOwnClub`).
- **Commit:** `feat(matches): add seasons, competitions, teams and venues`

---

### T2.6 · Plantel: `players` y `staff`, con `/plantel`
- **Depende de:** T2.5
- **Ref. REQ:** RF‑SQD‑01, 03, 04 · §6
- **Archivos:** `src/payload/collections/{Players,Staff}.ts`, `src/modules/matches/squad.ts`, `src/app/(frontend)/plantel/page.tsx`, `src/app/(frontend)/plantel/[slug]/page.tsx`, `src/components/player/{PlayerCard,PlayerProfile}.tsx`
- **Pasos:**
  1. `players`: nombre, apodo, slug, dorsal, posición (`GK`, `DF`, `MF`, `FW`), fotos (retrato y acción), nacimiento (fecha y lugar), nacionalidad, estatura, pie hábil, bio, redes, `seasons` (relación) y `isActive`.
  2. `staff`: nombre, rol (DT, AT, PF, preparador de arqueros, médico…), foto y bio.
  3. `/plantel` agrupado por posición, con etiquetas en español (Porteros, Defensas, Mediocampistas, Delanteros), más el cuerpo técnico.
  4. Ficha con JSON‑LD `Person` (se completa en T2.15) y noticias relacionadas.
  5. Completar `relatedPlayers` en `posts`.
- **Comandos:** `pnpm generate:types && pnpm migrate:create squad && pnpm build`
- **Criterios de aceptación:** el dorsal es único por temporada (validación) · los jugadores inactivos no salen en `/plantel`.
- **Verificación:** test unitario de `groupByPosition`; revisión visual en móvil.
- **Commit:** `feat(squad): add players and staff with /plantel pages`

---

### T2.7 · Partidos: `matches` y `match-events`, con `/partidos` 🧠
- **Depende de:** T2.6
- **Ref. REQ:** RF‑MAT‑03, 04, 05 · RNF‑12 · §6
- **Archivos:** `src/payload/collections/{Matches,MatchEvents}.ts`, `src/modules/matches/{fixtures,match}.ts`, `src/app/(frontend)/partidos/page.tsx`, `src/app/(frontend)/partidos/[slug]/page.tsx`, `src/components/match/{MatchCard,Scoreboard,LineUp,EventsTimeline}.tsx`
- **Pasos:**
  1. `matches`:
     - Datos del partido: competencia, jornada, `homeTeam` y `awayTeam`, estadio, `kickoffAt` (UTC) y `status` (`scheduled`, `live`, `finished`, `postponed`, `suspended`).
     - Resultado y alineaciones: marcador (`homeScore` / `awayScore`) y alineaciones (titulares y suplentes como relaciones con `players`).
     - Contenido: `preview`, `report` (rich text), galería y video.
     - Slug autogenerado: `platzifc-vs-rival-2027-02-14`.
  2. `match-events`: partido, minuto, tipo (`goal`, `own_goal`, `penalty_goal`, `yellow`, `red`, `sub_in`, `sub_out`), jugador y asistencia. Validar que el jugador esté en la alineación.
  3. Hook: al marcar `finished`, validar que el marcador coincida con los goles registrados (warning, no bloqueo).
  4. `/partidos` con tabs de Próximos y Resultados y filtro por competencia. Ficha con marcador, alineaciones, timeline, crónica y galería.
  5. Completar `relatedMatches` en `posts`.
- **Comandos:** `pnpm generate:types && pnpm migrate:create matches && pnpm test && pnpm build`
- **Criterios de aceptación:** horas mostradas en `America/Bogota` · los partidos aplazados se ven marcados · la ficha funciona tanto antes como después del partido.
- **Verificación:** tests de `getUpcoming` / `getResults` (orden y filtros) y de la generación del slug.
- **Commit:** `feat(matches): add matches, events and /partidos pages`

---

### T2.8 · Estadísticas de jugador derivadas
- **Depende de:** T2.7
- **Ref. REQ:** RF‑SQD‑02
- **Archivos:** `src/modules/matches/stats.ts`, `tests/unit/modules/matches/stats.test.ts`, `src/components/player/PlayerStats.tsx`
- **Pasos:**
  1. Función pura `computePlayerStats(events, lineups, playerId, seasonId)` → `{ appearances, starts, minutes, goals, assists, yellows, reds }`. Minutos: un titular sin cambio suma 90; los cambios usan el minuto del evento.
  2. Mostrarlas en la ficha de jugador por temporada. Cachear con un tag que se revalida al cambiar los eventos.
- **Comandos:** `pnpm test`
- **Criterios de aceptación:** casos de prueba con cambios, expulsiones, autogoles (no suman al jugador) y penales.
- **Verificación:** cobertura ≥ 90 % en `stats.ts`.
- **Commit:** `feat(squad): derive player season stats from match events`

---

### T2.9 · Tabla de posiciones
- **Depende de:** T2.5
- **Ref. REQ:** RF‑MAT‑06, RF‑HOM‑05
- **Archivos:** `src/payload/collections/Standings.ts`, `src/modules/matches/standings.ts`, `src/app/(frontend)/tabla-de-posiciones/page.tsx`, `src/components/match/StandingsTable.tsx`
- **Pasos:**
  1. `standings`: competencia, fase, `rows[]` (equipo, PJ, PG, PE, PP, GF, GC, DG, Pts, forma de los últimos 5) y `updatedAt` visible. Carga manual (REQ S3).
  2. Función `sortStandings` (Pts → DG → GF) y cálculo de DG en el servidor.
  3. Tabla accesible (`<table>` con `<caption>` y `scope`), con platziFC resaltado y scroll horizontal en móvil solo dentro de la tabla.
  4. Variante `compact` para la home.
- **Comandos:** `pnpm generate:types && pnpm migrate:create standings && pnpm test`
- **Criterios de aceptación:** orden y DG correctos · la página dice "Actualizado el …".
- **Verificación:** tests de `sortStandings`.
- **Commit:** `feat(matches): add standings table`

---

### T2.10 · Home por bloques y banner de alerta 🧠
- **Depende de:** T2.3, T2.7, T2.9, T2.11
- **Ref. REQ:** RF‑HOM‑01 a 08
- **Archivos:** `src/payload/blocks/{NextMatchHero,LatestResult,NewsGrid,SponsorStrip,StandingsMini,CallToAction}.ts`, `src/components/blocks/*`, `src/components/match/Countdown.tsx`, `src/payload/globals/AlertBanner.ts`, `src/components/layout/AlertBanner.tsx`, `src/app/(frontend)/page.tsx`
- **Pasos:**
  1. Bloques de la página `home` (colección `pages` del template):
     - `NextMatchHero`: calcula el próximo partido automáticamente; el botón de boleta solo aparece si `ticketingEnabled` o si hay una URL externa de boletería.
     - `LatestResult`, `NewsGrid` (con destacada), `SponsorStrip`, `StandingsMini` y `CallToAction` (p. ej. newsletter).
  2. `Countdown` como Client Component mínimo, con hidratación sin saltos (sin CLS).
  3. Global `alert-banner`: texto, nivel (info, warning), enlace, vigencia y activo.
- **Comandos:** `pnpm generate:types && pnpm migrate:create home-blocks && pnpm build`
- **Criterios de aceptación:** el editor reordena y activa bloques · con un partido aplazado, el hero muestra el estado · LCP < 2,5 s en móvil (Lighthouse).
- **Verificación:** test de `getNextMatch` (ignora finalizados y aplazados, con zona horaria); Lighthouse móvil en `/`.
- **Commit:** `feat(home): add block-based home with next match hero and alert banner`

---

### T2.11 · Patrocinadores y lead B2B
- **Depende de:** T2.1
- **Ref. REQ:** RF‑SPN‑01, 02, 03
- **Archivos:** `src/payload/collections/{Sponsors,SponsorLeads}.ts`, `src/app/(frontend)/patrocinadores/page.tsx`, `src/components/common/SponsorLogo.tsx`, `src/app/(frontend)/patrocinadores/actions.ts`
- **Pasos:**
  1. `sponsors`: nombre, logos (claro y oscuro), nivel (`main`, `official`, `partner`), URL, orden y vigencia (desde / hasta). Solo se muestran los vigentes.
  2. Página agrupada por nivel con el formulario "Sé patrocinador" (empresa, contacto, email, teléfono, mensaje y consentimiento), que guarda en `sponsor-leads` (solo lectura para `commercial` y `admin`).
  3. Enlaces salientes con `rel="sponsored noopener"` y `?utm_source=platzifc`; evento de analítica `sponsor_click`.
- **Comandos:** `pnpm generate:types && pnpm migrate:create sponsors && pnpm test`
- **Criterios de aceptación:** los patrocinadores vencidos se ocultan solos · el lead queda guardado y validado.
- **Verificación:** test del filtro de vigencia y del esquema Zod del lead.
- **Commit:** `feat(sponsors): add sponsors page and B2B lead form`

---

### T2.12 · Club, contacto, anti‑bots y rate limiting
- **Depende de:** T2.1, T2.5
- **Ref. REQ:** RF‑CLB‑01, 02 · RNF‑08
- **Archivos:** `src/app/(frontend)/club/[slug]/page.tsx`, `src/app/(frontend)/contacto/{page.tsx,actions.ts}`, `src/payload/collections/ContactMessages.ts`, `src/lib/{turnstile,rate-limit}.ts`, `src/components/common/ContactForm.tsx`
- **Pasos:**
  1. Páginas del club con la colección `pages` (historia, directiva, estadio con mapa embebido y datos de `venues`, trabaja con nosotros).
  2. Formulario de contacto: categoría (general, prensa, comercial, socios), nombre, email, mensaje y consentimiento. Server Action con Zod.
  3. `turnstile.ts`: verificación en el servidor (claves de prueba en dev).
  4. `rate-limit.ts`: interfaz `RateLimiter` con una implementación en memoria para dev. En producción será distribuida (decisión de T3.1); dejar un TODO explícito.
  5. Guardar en `contact-messages` y notificar por email (cuando exista T2.13; mientras tanto, proveedor de consola).
- **Comandos:** `pnpm generate:types && pnpm migrate:create contact && pnpm test`
- **Criterios de aceptación:** sin token de Turnstile se rechaza · más de 5 envíos por minuto desde la misma IP se rechazan · los mensajes de error están en español y son accesibles.
- **Verificación:** tests de la Server Action (válido, inválido, sin captcha, con rate limit).
- **Commit:** `feat(club): add club pages and protected contact form`

---

### T2.13 · Email y newsletter con doble opt‑in
- **Depende de:** T2.12
- **Ref. REQ:** RF‑COM‑01, 02 · REQ §9 (Ley 1581)
- **Archivos:** `src/modules/notifications/{email-provider.ts,console-provider.ts,resend-provider.ts,index.ts}`, `src/modules/notifications/templates/{ConfirmSubscription,ContactReceived}.tsx`, `src/payload/collections/NewsletterSubscribers.ts`, `src/app/(frontend)/newsletter/{actions.ts,confirmar/page.tsx}`, `src/components/common/NewsletterForm.tsx`
- **Pasos:**
  1. Interfaz `EmailProvider { send({ to, subject, react }) }` con implementaciones `console` (dev) y `resend`, elegidas por `EMAIL_PROVIDER`.
  2. Plantillas con React Email.
  3. `newsletter-subscribers`:
     - Campos: email (único), estado (`pending`, `confirmed`, `unsubscribed`), `confirmToken` (con hash), `consentAt` y `consentText` (versión de la política aceptada) e IP.
     - Flujo: suscribir → email de confirmación → `/newsletter/confirmar?token=` → `confirmed`. Enlace de baja en cada email.
  4. Checkbox de consentimiento **no premarcado**, con enlace a la política de datos.
- **Comandos:** `pnpm generate:types && pnpm migrate:create newsletter && pnpm test`
- **Criterios de aceptación:** sin consentimiento no se suscribe · el token expira (48 h) y es de un solo uso · el proveedor de consola imprime el email en dev.
- **Verificación:** tests del flujo completo con el proveedor de consola mockeado.
- **Commit:** `feat(community): add email provider and double opt-in newsletter`

---

### T2.14 · Cookies, consentimiento y páginas legales
- **Depende de:** T1.9
- **Ref. REQ:** RNF‑11 · REQ §9
- **Archivos:** `src/components/common/CookieConsent.tsx`, `src/lib/consent.ts`, `src/components/common/Analytics.tsx`, `src/app/(frontend)/legal/[slug]/page.tsx`
- **Pasos:**
  1. Banner con las categorías `necessary` (siempre activas), `analytics` y `marketing`: aceptar todo, rechazar todo o configurar. Preferencia guardada en una cookie de primera parte (6 meses) y reabrible desde el footer.
  2. `Analytics` solo carga GA4 o los scripts de marketing si hay consentimiento.
  3. Páginas legales como `pages` con slug en `/legal/*`: `terminos`, `tratamiento-de-datos`, `aviso-de-privacidad`, `cookies`. Contenido **placeholder** marcado "Pendiente de revisión legal" (REQ §9).
- **Comandos:** `pnpm build`
- **Criterios de aceptación:** sin consentimiento no hay requests a dominios de analítica · los enlaces legales funcionan desde el footer y los formularios.
- **Verificación:** E2E (en T2.17) que verifica la ausencia de requests a `google-analytics.com` antes de aceptar.
- **Commit:** `feat(legal): add cookie consent and legal pages`

---

### T2.15 · SEO técnico y datos estructurados
- **Depende de:** T2.2, T2.6, T2.7
- **Ref. REQ:** RNF‑07, RF‑MAT‑08
- **Archivos:** `src/app/sitemap.ts`, `src/app/robots.ts`, `src/lib/seo.ts`, `src/components/common/JsonLd.tsx`, `tests/unit/lib/seo.test.ts`
- **Pasos:**
  1. `sitemap.ts` dinámico: páginas, noticias, jugadores activos y partidos, con `lastModified`.
  2. `robots.ts`: bloquear `/admin`, `/api` y previews.
  3. `seo.ts`: `buildMetadata()` (title template "… | platziFC", canonical, OG) y generadores de JSON‑LD: `SportsTeam` (home), `NewsArticle`, `Person` (jugador), `SportsEvent` (partido, con `homeTeam`, `awayTeam`, `location`, `startDate` con offset `-05:00` y `eventStatus`) y `BreadcrumbList`.
  4. Insertar los JSON‑LD en las páginas correspondientes.
- **Comandos:** `pnpm test && pnpm build`
- **Criterios de aceptación:** el JSON‑LD es válido (estructura según schema.org) · el sitemap no incluye borradores.
- **Verificación:** tests de snapshot de los generadores; revisión manual con Rich Results Test en F3.
- **Commit:** `feat(seo): add sitemap, robots and structured data`

---

### T2.16 · Seed de datos de ejemplo
- **Depende de:** T2.10, T2.11, T2.12
- **Ref. REQ:** §14 (F3: carga de contenido)
- **Archivos:** `src/scripts/seed.ts` (o adaptar el seed del template), `src/scripts/seed-data/*`
- **Pasos:**
  1. Seed idempotente:
     - Club y temporada: platziFC (`isOwnClub`), temporada 2027 y competencia de ejemplo.
     - Plantel: 6–8 rivales ficticios, 22 jugadores, 4 de staff y 1 estadio.
     - Partidos: 6 jugados con eventos y 6 próximos.
     - Contenido: tabla de posiciones, 8 noticias en 3 categorías, 3 patrocinadores, páginas del club y legales, y la home con todos los bloques.
  2. Usar **solo datos ficticios** (nada de jugadores ni clubes reales) e imágenes placeholder locales.
  3. Proteger el seed para que no corra en producción (verificar `NODE_ENV` o un flag).
- **Comandos:** `pnpm db:reset && pnpm migrate && pnpm seed && pnpm dev`
- **Criterios de aceptación:** correr el seed dos veces no duplica datos · todas las páginas del MVP tienen contenido.
- **Verificación:** recorrer el sitemap en local sin páginas vacías ni 500.
- **Commit:** `chore(seed): add idempotent demo seed for MVP`

---

### T2.17 · E2E, accesibilidad y Lighthouse CI
- **Depende de:** T2.13, T2.14, T2.15, T2.16
- **Ref. REQ:** §16, RNF‑01, RNF‑06
- **Archivos:** `playwright.config.ts`, `tests/e2e/{navigation,news,squad,matches,contact,newsletter,consent,a11y}.spec.ts`, `lighthouserc.json`, `.github/workflows/ci.yml`
- **Pasos:**
  1. Playwright con proyectos para `Mobile Chrome` (Pixel) y `Desktop Chrome`, y `webServer` → `pnpm build && pnpm start` contra `db_test` sembrada.
  2. Specs:
     - Navegación por todas las rutas del MVP, sin 404 ni 500.
     - Noticia → compartir y plantel → ficha de jugador.
     - Partidos (tabs y filtros).
     - Contacto y newsletter con Turnstile de prueba.
     - Consentimiento de cookies.
  3. `a11y.spec.ts`: `@axe-core/playwright` en cada ruta, sin violaciones `serious` ni `critical`.
  4. Lighthouse CI con aserciones ≥ 0.9 en performance, a11y, best‑practices y SEO para `/`, `/noticias`, `/plantel` y `/partidos`.
  5. Agregar al CI un job `e2e` (con un service de Postgres, migraciones y seed).
- **Comandos:** `pnpm test:e2e && pnpm lhci`
- **Criterios de aceptación:** suites en verde en local y en CI; los reportes quedan como artefactos del workflow.
- **Verificación:** `gh run view` con los jobs `ci` y `e2e` en verde.
- **Commit:** `test: add e2e, axe accessibility and lighthouse CI`

**✅ Salida de F2:** todos los Must de REQ §5 (columna MVP) · Lighthouse ≥ 90 · E2E y axe en verde · el seed deja el sitio navegable.

---

## 7. F3 — Lanzamiento

**Objetivo de fase:** sitio en producción, indexado y monitoreado, con contenido real.
**Ref. REQ:** §14 (F3), §17, §18, RNF‑04, 08, 14, 15.

---

### T3.1 · Decisión de infraestructura cloud 🧠
- **Depende de:** T2.17
- **Ref. REQ:** §17, §18, ADR‑002
- **Archivos:** `docs/adr/ADR-003-cloud-infrastructure.md`
- **Pasos:**
  1. Matriz comparativa con criterios: costo en el plan gratuito y al escalar, ramas por PR (previews), backups y PITR, región y latencia a Colombia, adaptador oficial de Payload, límites de conexiones serverless (pooling) y facilidad de operación para una sola persona.
     - **DB:** Neon vs Supabase vs otro.
     - **Medios:** Vercel Blob vs S3/R2 vs Cloudinary (adaptadores `@payloadcms/storage-*`).
     - **Rate limiting:** Upstash Redis vs tabla en Postgres.
  2. Presentar la matriz y una recomendación al usuario, y **esperar su decisión**.
  3. Registrar la decisión en el ADR‑003.
- **Comandos:** —
- **Criterios de aceptación:** ADR‑003 aprobado por el usuario.
- **Verificación:** el ADR existe con estado "Aceptado".
- **Commit:** `docs(adr): decide cloud database, media storage and rate limiting`

---

### T3.2 · Storage cloud, rate limit distribuido y migraciones en el pipeline
- **Depende de:** T3.1
- **Ref. REQ:** RNF‑08, RNF‑15
- **Archivos:** `src/payload.config.ts`, `src/lib/rate-limit.ts`, `.env.example`, `src/lib/env.ts`, `package.json`
- **Pasos:**
  1. Instalar el adaptador `@payloadcms/storage-*` elegido, activo solo si existen sus variables (dev sigue en disco local).
  2. Implementar `RateLimiter` distribuido según el ADR‑003.
  3. Script `ci:migrate` que corre `payload migrate` antes del build en el despliegue. Confirmar que **no** se usa push mode en producción.
  4. Agregar las variables nuevas a `env.ts` y `.env.example`.
- **Comandos:** `pnpm build && pnpm test`
- **Criterios de aceptación:** en local sin variables cloud todo sigue funcionando; con las variables, las subidas van al storage cloud.
- **Verificación:** subir una imagen en un preview y confirmar la URL del CDN.
- **Commit:** `feat(infra): add cloud storage adapter and distributed rate limiter`

---

### T3.3 · Proyecto en Vercel, entornos y dominio
- **Depende de:** T3.2
- **Ref. REQ:** §17
- **Archivos:** `vercel.json` (si hace falta: crons y región), `README.md` (sección de despliegue)
- **Pasos:**
  1. (Con confirmación del usuario) crear el proyecto en Vercel conectado a GitHub. Elegir la región de funciones más cercana a la DB.
  2. Configurar las variables por entorno (Preview / Production). DB de preview: rama o base separada, **nunca la de producción**.
  3. Configurar el cron de jobs de Payload (publicación programada) con `CRON_SECRET`.
  4. Pasar a **Vercel Pro** antes de cualquier uso comercial (REQ §18).
  5. Conectar el dominio y verificar HTTPS. Redirect `www` → apex (o al revés).
  6. Cargar el admin inicial y los usuarios del club con sus roles.
- **Comandos:** `vercel link`, `vercel env pull` (opcional)
- **Criterios de aceptación:** cada PR genera un preview funcional · `main` se despliega a producción · el dominio responde con HTTPS.
- **Verificación:** abrir el preview de un PR y la URL de producción; `/admin` funciona en producción.
- **Commit:** `chore(deploy): configure Vercel environments and domain`

---

### T3.4 · Observabilidad y cabeceras de seguridad
- **Depende de:** T3.3
- **Ref. REQ:** RNF‑08, RNF‑14
- **Archivos:** `next.config.*`, `sentry.*.config.ts` / `instrumentation.ts`, `src/app/(frontend)/layout.tsx`
- **Pasos:**
  1. Sentry (cliente y servidor) con source maps y `environment` por entorno. Filtrar datos personales (`beforeSend`).
  2. Vercel Analytics y Speed Insights, respetando el consentimiento (T2.14).
  3. Cabeceras: `Content-Security-Policy` (permitir YouTube‑nocookie, Turnstile, el storage elegido y Sentry), `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy`. Empezar con CSP en `report-only` si hace falta.
- **Comandos:** `pnpm build`; revisar las cabeceras con `curl -I https://<dominio>`
- **Criterios de aceptación:** un error forzado llega a Sentry · no hay violaciones de CSP en las páginas del MVP.
- **Verificación:** `curl -I` muestra las cabeceras; la consola del navegador está limpia.
- **Commit:** `feat(security): add Sentry, analytics and security headers`

---

### T3.5 · Backups y runbooks
- **Depende de:** T3.3
- **Ref. REQ:** RNF‑15, §17
- **Archivos:** `docs/runbooks/{backup-restore,incident-response,content-publishing}.md`, `.github/workflows/backup.yml` (opcional)
- **Pasos:**
  1. Confirmar la política de backups o PITR del proveedor elegido.
  2. Workflow semanal opcional: `pg_dump` cifrado hacia un storage externo.
  3. Runbooks: restaurar un backup (paso a paso), qué hacer si el sitio cae o falla un deploy (rollback en Vercel) y cómo publicar contenido.
  4. **Prueba de restauración** en una DB temporal y documentar el resultado.
- **Comandos:** `pg_dump` / `pg_restore` según el runbook
- **Criterios de aceptación:** la restauración se probó y quedó documentada.
- **Verificación:** la DB temporal restaurada tiene los mismos conteos que producción.
- **Commit:** `docs(runbooks): add backup, restore and incident runbooks`

---

### T3.6 · QA de lanzamiento
- **Depende de:** T3.4
- **Ref. REQ:** §14 (F3), RNF‑01, 05, 06
- **Archivos:** `docs/runbooks/launch-checklist.md`
- **Pasos:** checklist ejecutable y marcada:
  - Dispositivos reales: Android de gama media e iPhone, en Chrome y Safari.
  - Navegación solo con teclado y lector de pantalla (VoiceOver o TalkBack) en Home, Noticia y Partido.
  - Lighthouse móvil sobre producción en las 4 rutas clave.
  - Formularios reales: contacto y newsletter con Turnstile de producción y emails recibidos.
  - 404, redirects, OG en WhatsApp, sitemap accesible y robots correcto.
  - Contenido real cargado: plantel, calendario del torneo y 5 o más noticias.
  - Seed **no** ejecutado en producción.
- **Comandos:** `pnpm lhci` contra la URL de producción
- **Criterios de aceptación:** checklist 100 % marcada, o con sus excepciones documentadas.
- **Verificación:** la checklist commiteada con fecha.
- **Commit:** `docs: add executed launch checklist`

---

### T3.7 · Indexación y entrega al editor
- **Depende de:** T3.6
- **Ref. REQ:** RNF‑07, RNF‑17, §3 (KPIs)
- **Archivos:** `docs/runbooks/editor-guide.md`
- **Pasos:**
  1. (El usuario) verifica el dominio en Google Search Console, envía el sitemap y crea el Google Business Profile.
  2. Validar los rich results (`SportsEvent`, `NewsArticle`).
  3. Guía del editor con capturas: crear una noticia, programarla, cargar un resultado y sus eventos, actualizar la tabla, cambiar el banner de alerta y la home.
  4. Medir que un editor nuevo publique una noticia en ≤ 10 min (RNF‑17).
- **Comandos:** —
- **Criterios de aceptación:** sitemap enviado sin errores · guía entregada · prueba de los 10 minutos superada.
- **Verificación:** Search Console sin errores de cobertura en 48–72 h.
- **Commit:** `docs: add editor guide`

**✅ Salida de F3 (MVP en producción):** sitio en el dominio oficial, monitoreado, con backups probados, indexado y con contenido real.

---

## 8. F4–F6 — Épicas de monetización

> Estas fases se **detallan tarea por tarea al llegar a ellas**, siguiendo el mismo formato de ficha. Antes de empezar cada una, ejecuta en plan mode: *"Detalla la épica E‑F4 de AITools/plan-cc.md en tareas T4.x con el formato de §0.3"*.

### E‑F4 · Tienda, cuentas de hinchas y pagos
- **Objetivo:** vender merchandising de punta a punta, con factura electrónica. REQ §7.8, §7.9, §7.10.
- **Prerrequisitos de negocio:** NIT, RUT y cámara de comercio · cuenta comercial en la pasarela aprobada · proveedor de factura electrónica contratado · Vercel Pro · política de cambios revisada por un abogado.
- **Dependencias técnicas:** F3 completa · `src/lib/rate-limit.ts` distribuido · `EmailProvider` (T2.13).
- **Nuevas colecciones:** `customers` (colección de auth separada de `users`), `products`, `product-variants`, `product-categories`, `carts`, `orders`, `order-items`, `coupons`, `shipping-zones`, `payments`, `webhook-events`, `invoices`.
- **Módulos:** `shop` (precios, carrito, cupones, envío), `payments` (interfaz `PaymentProvider`, `wompi/`, `order-state-machine.ts`), `invoicing` (interfaz `InvoiceProvider`).
- **Decisiones (ADR):** ADR‑004 pasarela (Wompi recomendada) · ADR‑005 proveedor DIAN · ADR‑006 auth de clientes (Payload auth + OAuth de Google).
- **Puntos críticos:**
  - **Pagos:**
    - El webhook es la única fuente de verdad y debe verificar la firma.
    - Idempotencia por `event.id` en `webhook-events`.
    - Los montos van en centavos y el precio siempre se recalcula en el servidor.
  - **Inventario:** se descuenta con un `UPDATE … WHERE stock >= qty` atómico.
- **Tareas a detallar:** cuentas y "Mi cuenta" · catálogo y variantes · carrito · checkout y envíos · integración de la pasarela en sandbox · webhook y máquina de estados · emails transaccionales · factura electrónica · admin de pedidos · tests de integración de pagos · flag `shopEnabled` y salida a producción.
- **Salida:** compra real en producción con factura emitida (REQ §14 F4).

### E‑F5 · Socios
- **Objetivo:** vender membresías con carnet digital y beneficios. REQ §7.11.
- **Dependencias técnicas:** E‑F4 (checkout, pagos y cuentas).
- **Nuevas colecciones:** `membership-plans`, `memberships`.
- **Módulos:** `membership` (emisión, vigencia, beneficios) · `src/lib/qr.ts` (token firmado HMAC/JWT con `exp`, sin datos personales) · crons (recordatorios a 30, 7 y 1 día).
- **Puntos críticos:**
  - Socio infantil con consentimiento del representante (Ley 1098 / 1581).
  - Pago único por periodo en la v1; el débito recurrente es Could.
  - Descuento automático en la tienda vía `shop/pricing`.
- **Tareas a detallar:** planes · compra y renovación · carnet y QR · descuento de socio en la tienda · preventa (flag para F6) · crons y recordatorios · flujo de menores · flag `membershipEnabled`.
- **Salida:** un socio compra, recibe su carnet y obtiene su descuento en la tienda.

### E‑F6 · Boletería
- **Objetivo:** venta de boletas nominativas con QR y validación en puerta. REQ §7.12, §11.5.
- **Decisión previa:** REQ D5. Durante la primera temporada, enlazar a un operador externo desde `NextMatchHero` (ya soportado en T2.10) mientras se construye la F6.
- **Dependencias técnicas:** E‑F4 (pagos) · E‑F5 (QR, preventa de socios) · `venues.sections`.
- **Nuevas colecciones:** `ticketed-events`, `sections`, `ticket-types`, `reservations`, `tickets`, `scans`.
- **Módulos:** `ticketing` (reservas con TTL, límites por documento, emisión, validación atómica de `USED`) · ruta `(validador)/validar` como PWA con caché local de hashes · cron de expiración de reservas · reportes en tiempo real.
- **Puntos críticos:**
  - **Inventario y doble ingreso:**
    - Sin sobreventa: transacción y `UPDATE … WHERE available >= qty`.
    - Índice único por documento cuando aplique el límite.
    - La validación es atómica para impedir el doble ingreso.
  - **Antes de producción:**
    - Prueba de carga con k6 (p95 < 1 s, 0 sobreventas).
    - Ensayo en un partido amistoso.
    - Revisión legal (Ley 1270 / 1445 y Alcaldía de Bogotá).
- **Tareas a detallar:** modelo de evento y localidades · reservas y expiración · checkout de boletas · emisión de QR, PDF y email · preventa y abonos · PWA validadora · modo sin conexión · reportes · cortesías · aplazamientos y reembolsos · pruebas de carga · ensayo · flag `ticketingEnabled`.
- **Salida:** partido oficial con ingreso validado 100 % por QR y sin incidentes críticos.

---

## 9. Grafo de dependencias

```mermaid
flowchart TD
    subgraph F1[F1 · Fundaciones]
        T1_1["T1.1"] --> T1_2["T1.2"]
        T1_1["T1.1"] --> T1_3["T1.3"]
        T1_2["T1.2"] --> T1_4["T1.4"]
        T1_3["T1.3"] --> T1_4["T1.4"]
        T1_4["T1.4"] --> T1_5["T1.5"]
        T1_4["T1.4"] --> T1_8["T1.8"]
        T1_5["T1.5"] --> T1_6["T1.6"]
        T1_5["T1.5"] --> T1_7["T1.7"]
        T1_7["T1.7"] --> T1_9["T1.9"]
        T1_8["T1.8"] --> T1_9["T1.9"]
        T1_6["T1.6"] --> T1_10["T1.10"]
        T1_9["T1.9"] --> T1_10["T1.10"]
    end

    subgraph F2[F2 · MVP de contenidos]
        T2_1["T2.1"] --> T2_2["T2.2"]
        T2_2["T2.2"] --> T2_3["T2.3"]
        T2_2["T2.2"] --> T2_4["T2.4"]
        T2_1["T2.1"] --> T2_5["T2.5"]
        T2_5["T2.5"] --> T2_6["T2.6"]
        T2_6["T2.6"] --> T2_7["T2.7"]
        T2_7["T2.7"] --> T2_8["T2.8"]
        T2_5["T2.5"] --> T2_9["T2.9"]
        T2_1["T2.1"] --> T2_11["T2.11"]
        T2_1["T2.1"] --> T2_12["T2.12"]
        T2_5["T2.5"] --> T2_12["T2.12"]
        T2_12["T2.12"] --> T2_13["T2.13"]
        T2_3["T2.3"] --> T2_10["T2.10"]
        T2_7["T2.7"] --> T2_10["T2.10"]
        T2_9["T2.9"] --> T2_10["T2.10"]
        T2_11["T2.11"] --> T2_10["T2.10"]
        T2_2["T2.2"] --> T2_15["T2.15"]
        T2_6["T2.6"] --> T2_15["T2.15"]
        T2_7["T2.7"] --> T2_15["T2.15"]
        T2_10["T2.10"] --> T2_16["T2.16"]
        T2_11["T2.11"] --> T2_16["T2.16"]
        T2_12["T2.12"] --> T2_16["T2.16"]
        T2_13["T2.13"] --> T2_17["T2.17"]
        T2_14["T2.14"] --> T2_17["T2.17"]
        T2_15["T2.15"] --> T2_17["T2.17"]
        T2_16["T2.16"] --> T2_17["T2.17"]
    end

    subgraph F3[F3 · Lanzamiento]
        T3_1["T3.1"] --> T3_2["T3.2"] --> T3_3["T3.3"]
        T3_3["T3.3"] --> T3_4["T3.4"] --> T3_6["T3.6"] --> T3_7["T3.7"]
        T3_3["T3.3"] --> T3_5["T3.5"]
    end

    T1_10["T1.10"] --> T2_1["T2.1"]
    T1_9["T1.9"] --> T2_14["T2.14"]
    T2_17["T2.17"] --> T3_1["T3.1"]
    T3_7["T3.7"] --> EF4[E-F4 Tienda + Pagos]
    EF4 --> EF5[E-F5 Socios]
    EF5 --> EF6[E-F6 Boletería]
```

**Camino crítico al MVP:** T1.1 → T1.3 → T1.4 → T1.5 → T1.7 → T1.9 → T1.10 → T2.1 → T2.5 → T2.6 → T2.7 → T2.10 → T2.16 → T2.17 → T3.1 → T3.2 → T3.3 → T3.4 → T3.6 → T3.7.

**Paralelizables** (útil si alguna tarea queda bloqueada): T1.6 y T1.7 · T1.8 y T1.5–T1.7 · T2.11, T2.12 y T2.14 respecto a la línea de partidos · T3.5 respecto a T3.4.

---

## 10. Definition of Done y verificación global

### 10.1 DoD por tarea
- [ ] Alcance de la ficha implementado, sin adelantar otras tareas.
- [ ] Criterios de aceptación y verificación de la ficha cumplidos.
- [ ] Lógica de negocio en `src/modules/*` con tests unitarios.
- [ ] Si cambió el esquema: `generate:types` y migración creada y commiteada.
- [ ] Textos de UI en `src/i18n/es.ts` o en el CMS; imágenes con `alt`; navegable por teclado.
- [ ] Probado en un viewport de 360 px.
- [ ] Variables nuevas en `.env.example` y `src/lib/env.ts`.
- [ ] `CLAUDE.md`, ADRs o `README` actualizados si cambió algo estructural.
- [ ] Tarea marcada en §11 y commit con el mensaje de la ficha.

### 10.2 Verificación global (antes de cada commit o PR)
```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
# desde T2.17:
pnpm test:e2e
```

### 10.3 Salidas de fase
| Fase | Gate |
|---|---|
| F1 | CI en verde · `/admin` con roles · layout editable |
| F2 | Must del MVP · Lighthouse ≥ 90 · E2E y axe en verde |
| F3 | Producción en el dominio · monitoreo · backup probado · indexado · editor autónomo |

---

## 11. Tablero de progreso

### F1 — Fundaciones
- [ ] T1.1 Scaffold con el template de Payload
- [ ] T1.2 `CLAUDE.md`, `README` y ADRs
- [ ] T1.3 Postgres en Docker Compose
- [ ] T1.4 Reestructurar la arquitectura 🧠
- [ ] T1.5 Calidad de código
- [ ] T1.6 `env` y `format` + Vitest
- [ ] T1.7 Design tokens + shadcn/ui
- [ ] T1.8 Roles y access control 🧠
- [ ] T1.9 Layout y globals
- [ ] T1.10 CI en GitHub Actions

### F2 — MVP de contenidos
- [ ] T2.1 Campos reutilizables y medios
- [ ] T2.2 Noticias 🧠
- [ ] T2.3 Embebidos, compartir y OG
- [ ] T2.4 Revalidación ISR
- [ ] T2.5 Temporadas, competencias, equipos y estadios
- [ ] T2.6 Plantel
- [ ] T2.7 Partidos 🧠
- [ ] T2.8 Estadísticas de jugador
- [ ] T2.9 Tabla de posiciones
- [ ] T2.10 Home por bloques 🧠
- [ ] T2.11 Patrocinadores
- [ ] T2.12 Club, contacto y anti‑bots
- [ ] T2.13 Email y newsletter
- [ ] T2.14 Cookies y legales
- [ ] T2.15 SEO y datos estructurados
- [ ] T2.16 Seed
- [ ] T2.17 E2E, a11y y Lighthouse CI

### F3 — Lanzamiento
- [ ] T3.1 Decisión de infraestructura cloud 🧠
- [ ] T3.2 Storage cloud y rate limit
- [ ] T3.3 Vercel y dominio
- [ ] T3.4 Observabilidad y seguridad
- [ ] T3.5 Backups y runbooks
- [ ] T3.6 QA de lanzamiento
- [ ] T3.7 Indexación y guía del editor

### F4–F6 — Épicas
- [ ] E‑F4 Tienda, cuentas y pagos (detallar al iniciar)
- [ ] E‑F5 Socios (detallar al iniciar)
- [ ] E‑F6 Boletería (detallar al iniciar)

---

**Siguiente paso:** ejecutar la **T1.1** con el prompt plantilla de §0.2.
