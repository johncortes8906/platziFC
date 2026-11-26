# platziFC — Documento de Requerimientos, Arquitectura y Plan de Trabajo

| Campo | Valor |
|---|---|
| Proyecto | Sitio web oficial de **platziFC** |
| Club | Equipo de fútbol profesional, Bogotá D.C., Colombia |
| Competencia | Segunda categoría del fútbol profesional colombiano (Torneo de Primera B – DIMAYOR) |
| Versión del documento | 1.1 |
| Cambios v1.1 | Backend migrado de Payload CMS / Neon / Docker a **Supabase** (Postgres + Auth + Storage). Se agrega la **política de RLS** (§12.4) y el panel `/admin` propio |
| Fecha | 2026-11-26 |
| Rol del autor | Senior Software Manager / Software Architect |
| Equipo de desarrollo | 1 persona (desarrollador full‑stack en formación) |
| Idioma del sitio | Español (es‑CO) |
| Estado | Borrador para validación |

---

## Índice

1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Contexto y supuestos](#2-contexto-y-supuestos)
3. [Objetivos y métricas de éxito](#3-objetivos-y-métricas-de-éxito)
4. [Usuarios y roles](#4-usuarios-y-roles)
5. [Alcance (MoSCoW por fase)](#5-alcance-moscow-por-fase)
6. [Mapa del sitio](#6-mapa-del-sitio)
7. [Requerimientos funcionales](#7-requerimientos-funcionales)
8. [Requerimientos no funcionales](#8-requerimientos-no-funcionales)
9. [Requerimientos legales y normativos (Colombia)](#9-requerimientos-legales-y-normativos-colombia)
10. [Identidad visual y diseño](#10-identidad-visual-y-diseño)
11. [Arquitectura técnica](#11-arquitectura-técnica)
12. [Modelo de datos](#12-modelo-de-datos)
13. [Estructura del proyecto](#13-estructura-del-proyecto)
14. [Plan de trabajo por fases](#14-plan-de-trabajo-por-fases)
15. [Backlog inicial (épicas e historias)](#15-backlog-inicial-épicas-e-historias)
16. [Estrategia de calidad y pruebas](#16-estrategia-de-calidad-y-pruebas)
17. [DevOps, entornos y despliegue](#17-devops-entornos-y-despliegue)
18. [Costos estimados de operación](#18-costos-estimados-de-operación)
19. [Riesgos y mitigaciones](#19-riesgos-y-mitigaciones)
20. [Decisiones pendientes](#20-decisiones-pendientes)
21. [Ruta de aprendizaje sugerida](#21-ruta-de-aprendizaje-sugerida)
22. [Glosario](#22-glosario)

---

## 1. Resumen ejecutivo

platziFC debuta en la segunda categoría del fútbol profesional colombiano y necesita un sitio web oficial que cumpla tres funciones:

1. **Presencia institucional y credibilidad** ante hinchas, patrocinadores, medios y la DIMAYOR.
2. **Construcción de comunidad** desde cero en Bogotá, una ciudad con mucha oferta futbolera (Millonarios, Santa Fe y otros clubes de ascenso).
3. **Generación de ingresos** con tienda oficial, programa de socios y boletería online.

Como el desarrollo lo hace **una sola persona que está aprendiendo**, la estrategia es **incremental y de bajo riesgo**:

- **Fase MVP (unas 12 semanas):** sitio de contenidos rápido, bien posicionado en buscadores y editable sin código (noticias, plantel, calendario, resultados, tabla, club y patrocinadores), más captación de hinchas con newsletter.
- **Fases de monetización (en orden de complejidad creciente):** Tienda → Socios → Boletería. Cada fase reutiliza lo que construyó la anterior: pagos, cuentas de usuario y notificaciones.

**Stack recomendado:** Next.js (App Router, TypeScript) + **Supabase** (PostgreSQL, Auth y Storage, con el esquema en migraciones SQL protegido por **Row Level Security**) + Tailwind CSS + shadcn/ui, con un panel `/admin` propio y desplegado en Vercel. No se usa Docker: desarrollo y producción son dos proyectos de Supabase en la nube. Para cobrar se usa una pasarela colombiana (**Wompi** como opción principal), con PSE, tarjetas, Nequi y Bancolombia.

---

## 2. Contexto y supuestos

### 2.1 Contexto del negocio
- Club nuevo, sin historia digital previa: no hay contenido, base de datos de hinchas ni redes consolidadas.
- Juega en Bogotá. El estadio sede está **por definir** (ver §20).
- La temporada colombiana tiene dos torneos al año (I y II semestre). El sitio debe manejar **varias temporadas y torneos** desde el principio.
- La DIMAYOR y los operadores de televisión tienen los derechos audiovisuales de los partidos. **El sitio no transmitirá partidos**; solo publicará contenido propio (fotos, entrevistas, highlights autorizados).

### 2.2 Supuestos del proyecto
| # | Supuesto | Impacto si es falso |
|---|---|---|
| S1 | Una sola persona desarrolla, con unas 10–15 h/semana | Cambian los plazos (ver §14) |
| S2 | El club nombra a alguien de prensa/comunicaciones que carga contenido en el panel `/admin` | Sin contenido, el sitio no aporta valor |
| S3 | No hay API oficial pública de datos de la Primera B; resultados y tablas se cargan a mano en el panel `/admin` | Se puede integrar un proveedor de datos después (ver §20) |
| S4 | El club tiene NIT y cuenta bancaria para abrir una pasarela de pagos | Sin esto no hay tienda, socios ni boletería |
| S5 | La identidad visual (escudo, colores, tipografía) **no existe** y es parte del proyecto | Si ya existe, la Fase 0 se acorta |
| S6 | Sitio solo en español; la arquitectura queda lista para agregar inglés sin reescribir | — |

---

## 3. Objetivos y métricas de éxito

| Objetivo | KPI | Meta a 6 meses del lanzamiento |
|---|---|---|
| Visibilidad | Sesiones orgánicas mensuales | ≥ 5.000 |
| Comunidad | Suscriptores al newsletter | ≥ 1.000 |
| Engagement | Páginas por sesión / tiempo en página | ≥ 2,5 / ≥ 1:30 min |
| Rendimiento | Core Web Vitals en verde (LCP, INP, CLS) | 100 % de las URLs |
| Ingresos – Tienda | Tasa de conversión | ≥ 1,5 % |
| Ingresos – Socios | Socios activos | ≥ 300 (primera temporada) |
| Ingresos – Boletería | % de boletas vendidas online | ≥ 40 % del total |
| Operación | Tiempo para publicar una noticia | ≤ 10 min sin ayuda técnica |

> Las metas son de referencia para un club nuevo de ascenso. Se ajustan después de 2–3 meses con datos reales.

---

## 4. Usuarios y roles

### 4.1 Personas (usuarios externos)
| Persona | Necesidades principales |
|---|---|
| **Hincha bogotano** (18–40 años, móvil) | Próximo partido, resultados, noticias, comprar boleta y camiseta rápido |
| **Familia / hincha casual** | Cómo llegar al estadio, precios, seguridad, plan familiar de socio |
| **Patrocinador actual o potencial** | Visibilidad de marca, audiencia, kit de patrocinio, contacto comercial |
| **Periodista / medio** | Sala de prensa, comunicados, fotos oficiales, acreditaciones |
| **Jugador / talento juvenil** | Información de convocatorias o pruebas (fase posterior) |

### 4.2 Roles internos (panel `/admin`)

> Los roles se guardan en la tabla `user_roles` (enum `app_role`) y se aplican en dos capas: en el servidor (`requireRole`) y en la base de datos (políticas RLS, §12.4). El rol `admin` hereda todos los demás.

| Rol | Permisos |
|---|---|
| **Super Admin** | Todo, incluida la configuración, los usuarios y las integraciones |
| **Editor de contenido** (prensa) | Noticias, galerías, plantel, partidos, resultados, páginas |
| **Comercial** | Patrocinadores, productos, inventario, cupones |
| **Taquilla / Operaciones** | Partidos a la venta, aforos, reportes de boletas, validación en puerta |
| **Atención al socio** | Membresías, pedidos y clientes (solo lectura y cambios de estado) |
| **Validador de acceso** | Solo escanear QR en puerta (app de validación) |

---

## 5. Alcance (MoSCoW por fase)

| Funcionalidad | MVP (F2) | Tienda (F4) | Socios (F5) | Boletería (F6) |
|---|---|---|---|---|
| Home con próximo partido, últimas noticias y patrocinadores | **Must** | | | |
| Noticias con categorías y etiquetas | **Must** | | | |
| Plantel y cuerpo técnico (ficha de jugador) | **Must** | | | |
| Calendario, resultados y ficha de partido | **Must** | | | |
| Tabla de posiciones | **Must** | | | |
| Páginas del club (historia, estadio, directiva, contacto) | **Must** | | | |
| Patrocinadores | **Must** | | | |
| Newsletter y formulario de contacto | **Must** | | | |
| SEO técnico, analítica y páginas legales | **Must** | | | |
| Galerías de fotos y video (embebido de YouTube) | Should | | | |
| Sala de prensa | Could | | | |
| Catálogo, carrito y checkout | | **Must** | | |
| Cuentas de usuario (registro, login) | | **Must** | | |
| Pagos con Wompi y facturación electrónica | | **Must** | | |
| Planes de socio y carnet digital con QR | | | **Must** | |
| Beneficios de socio (descuentos en tienda, preventa) | | | Should | |
| Venta de boletas por localidad con QR | | | | **Must** |
| Abonos de temporada | | | | Should |
| App (PWA) de validación en puerta | | | | **Must** |
| Inglés (i18n) | Won't (por ahora) | | | |
| Minuto a minuto en vivo | Won't (por ahora) | | | |
| App móvil nativa | Won't | | | |

---

## 6. Mapa del sitio

URLs en español, pensadas para SEO local:

```
/                                   Home
├── /noticias                       Listado (filtros por categoría)
│   └── /noticias/[slug]            Detalle de noticia
├── /plantel                        Primer equipo + cuerpo técnico
│   └── /plantel/[slug]             Ficha del jugador
├── /partidos                       Calendario y resultados (por temporada/torneo)
│   └── /partidos/[slug]            Ficha de partido (previa, alineaciones, crónica, galería)
├── /tabla-de-posiciones            Tabla del torneo vigente
├── /club
│   ├── /club/historia
│   ├── /club/estadio               Cómo llegar, localidades, normas de ingreso
│   ├── /club/directiva
│   └── /club/trabaja-con-nosotros
├── /patrocinadores                 Aliados + "Sé patrocinador" (formulario B2B)
├── /prensa                         Comunicados, kit de medios, acreditaciones
├── /multimedia                     Galerías y videos
├── /contacto
├── /tienda                         (F4)
│   ├── /tienda/[categoria]
│   ├── /tienda/producto/[slug]
│   ├── /carrito
│   └── /checkout
├── /socios                         (F5) Planes y beneficios
├── /boleteria                      (F6) Partidos a la venta
│   └── /boleteria/[partido]        Selección de localidad y compra
├── /mi-cuenta                      (F4+) Área privada
│   ├── /mi-cuenta/pedidos
│   ├── /mi-cuenta/membresia        Carnet digital
│   ├── /mi-cuenta/boletas          Boletas con QR
│   └── /mi-cuenta/datos
├── /legal/[slug]                   Términos, privacidad, cookies, cambios y devoluciones
├── /ingresar · /recuperar          Acceso (Supabase Auth)
└── /admin                          Panel de administración propio (rol de staff + RLS)
```

---

## 7. Requerimientos funcionales

Formato de IDs: `RF-<módulo>-<n>`. Prioridad: **M** = Must, **S** = Should, **C** = Could.

### 7.1 Módulo Home y navegación (HOM)
| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-HOM-01 | Hero con el próximo partido (rival, fecha, hora, estadio, cuenta regresiva y botón "Comprar boleta" cuando aplique) | M |
| RF-HOM-02 | Último resultado con marcador y enlace a la ficha del partido | M |
| RF-HOM-03 | Bloque de últimas noticias (3–6) y noticia destacada | M |
| RF-HOM-04 | Franja de patrocinadores por nivel (principal, oficial, aliado) | M |
| RF-HOM-05 | Mini tabla de posiciones con la posición de platziFC resaltada | S |
| RF-HOM-06 | Los bloques de la home se ordenan y activan desde `/admin` (tabla `home_sections`) | S |
| RF-HOM-07 | Menú responsive, footer con redes sociales, enlaces legales y newsletter | M |
| RF-HOM-08 | Banner de alerta global configurable (p. ej. "Partido aplazado") | S |

### 7.2 Módulo Noticias (NEW)
| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-NEW-01 | CRUD de noticias con título, slug, resumen, imagen destacada, cuerpo enriquecido, autor, categoría, etiquetas y fecha de publicación | M |
| RF-NEW-02 | Estados borrador / programada / publicada, con vista previa antes de publicar | M |
| RF-NEW-03 | Relacionar una noticia con jugadores y partidos (aparece en sus fichas) | S |
| RF-NEW-04 | Listado paginado con filtro por categoría | M |
| RF-NEW-05 | Botones para compartir (WhatsApp, X, Facebook) y metadatos Open Graph | M |
| RF-NEW-06 | Embebidos de YouTube, Instagram y X dentro del cuerpo | S |
| RF-NEW-07 | Búsqueda de noticias por texto | C |

### 7.3 Módulo Plantel (SQD)
| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-SQD-01 | Ficha de jugador: nombre, dorsal, posición, foto, fecha y lugar de nacimiento, nacionalidad, estatura, pie hábil, biografía y redes | M |
| RF-SQD-02 | Estadísticas por temporada: partidos, minutos, goles, asistencias, tarjetas (se calculan a partir de los eventos de partido) | S |
| RF-SQD-03 | Plantel agrupado por posición (POR, DEF, MED, DEL) y cuerpo técnico aparte | M |
| RF-SQD-04 | Plantel por temporada (histórico de jugadores) | S |
| RF-SQD-05 | Botón "Comprar camiseta de [jugador]" (F4) | C |

### 7.4 Módulo Partidos y Competencia (MAT)
| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-MAT-01 | Gestión de temporadas, torneos (Liga I/II, fases, cuadrangulares, Copa) y fechas | M |
| RF-MAT-02 | Gestión de rivales (nombre, escudo, ciudad) | M |
| RF-MAT-03 | Partido: torneo, fecha (jornada), local/visitante, estadio, fecha y hora (America/Bogota), estado (programado, en juego, finalizado, aplazado, suspendido) y marcador | M |
| RF-MAT-04 | Ficha de partido: previa, alineaciones, eventos (goles, tarjetas, cambios), crónica, galería y video | M |
| RF-MAT-05 | Calendario filtrable por torneo y vista de resultados | M |
| RF-MAT-06 | Tabla de posiciones cargada desde `/admin` (manual al inicio) y lista para integración externa | M |
| RF-MAT-07 | Exportar o suscribirse al calendario (.ics / Google Calendar) | C |
| RF-MAT-08 | Datos estructurados `SportsEvent` (schema.org) para rich results | S |

### 7.5 Módulo Club e institucional (CLB)
| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-CLB-01 | Páginas editables: historia, valores, directiva, estadio (mapa, transporte TransMilenio/SITP, parqueaderos, normas de ingreso) | M |
| RF-CLB-02 | Formulario de contacto con categorías (general, prensa, comercial, socios) que se enruta por correo | M |
| RF-CLB-03 | Sala de prensa: comunicados, kit de medios descargable y solicitud de acreditación | C |

### 7.6 Módulo Patrocinadores (SPN)
| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-SPN-01 | Patrocinador: nombre, logo (versiones clara y oscura), nivel, URL, orden y vigencia | M |
| RF-SPN-02 | Página de patrocinadores con formulario "Sé patrocinador" (lead B2B) | M |
| RF-SPN-03 | Medición de clics salientes por patrocinador (para reportarles) | S |

### 7.7 Módulo Comunidad (COM)
| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-COM-01 | Suscripción al newsletter con doble opt‑in y consentimiento de datos explícito | M |
| RF-COM-02 | Integración con un proveedor de email (Resend/Brevo) para envíos | M |
| RF-COM-03 | Enlaces a redes sociales y embebido del feed de Instagram | S |

### 7.8 Módulo Cuentas de usuario (ACC) — desde F4
| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-ACC-01 | Registro e inicio de sesión con email y contraseña, más login con Google (Supabase Auth). Al registrarse, un trigger crea el `profile` | M |
| RF-ACC-02 | Verificación de email y recuperación de contraseña | M |
| RF-ACC-03 | Perfil: nombre, tipo y número de documento (CC, CE, TI, PA), teléfono, fecha de nacimiento y dirección | M |
| RF-ACC-04 | Área "Mi cuenta" con pedidos, membresía y boletas | M |
| RF-ACC-05 | Descargar los datos personales y eliminar la cuenta (derechos Habeas Data) | M |

### 7.9 Módulo Tienda (SHP) — F4
| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-SHP-01 | Catálogo de productos con categorías, imágenes, descripción, precio en COP con IVA incluido | M |
| RF-SHP-02 | Variantes (talla, color, versión jugador/hincha) con SKU e inventario propio | M |
| RF-SHP-03 | Personalización de camiseta (nombre y número) con sobrecosto | S |
| RF-SHP-04 | Carrito persistente (invitado y usuario registrado) | M |
| RF-SHP-05 | Checkout: datos de facturación, envío (Bogotá y nacional) o recogida en sede, y pago | M |
| RF-SHP-06 | Cálculo de envío por zona (tabla `shipping_zones` configurable en `/admin`) | M |
| RF-SHP-07 | Cupones de descuento (porcentaje o valor fijo, vigencia, límite de usos) | S |
| RF-SHP-08 | Estados de pedido: pendiente de pago → pagado → en preparación → enviado → entregado / cancelado / reembolsado | M |
| RF-SHP-09 | Correos transaccionales: confirmación, pago aprobado, envío con guía | M |
| RF-SHP-10 | Emisión de factura electrónica (integración con un proveedor tecnológico DIAN) | M |
| RF-SHP-11 | Descuento automático para socios (F5) | S |

### 7.10 Módulo Pagos (PAY) — transversal desde F4
| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-PAY-01 | Integración con Wompi (Web Checkout o Widget): tarjetas, PSE, Nequi, Bancolombia | M |
| RF-PAY-02 | Confirmación del pago **solo por webhook firmado** (nunca confiar en la redirección del cliente) | M |
| RF-PAY-03 | Procesamiento idempotente de eventos (no duplicar órdenes ni boletas) | M |
| RF-PAY-04 | Capa de abstracción `PaymentProvider` para poder cambiar de pasarela (PayU, Mercado Pago) | S |
| RF-PAY-05 | Registro de transacciones y conciliación diaria (reporte en el admin) | S |
| RF-PAY-06 | Reembolsos registrados en el sistema (se ejecutan desde el panel de la pasarela) | S |

### 7.11 Módulo Socios (MEM) — F5
| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-MEM-01 | Planes de socio configurables (p. ej. Fundador, Adulto, Infantil, Familiar) con precio, vigencia (semestral/anual) y beneficios | M |
| RF-MEM-02 | Compra o renovación de membresía con pago único por periodo (sin débito recurrente en la primera versión) | M |
| RF-MEM-03 | Carnet digital con número de socio, foto, plan, vigencia y QR firmado | M |
| RF-MEM-04 | Recordatorios de renovación por email (30, 7 y 1 día antes) | S |
| RF-MEM-05 | Beneficios: descuento en tienda, preventa de boletas y precio preferencial | S |
| RF-MEM-06 | Socio infantil con consentimiento del representante legal | M |
| RF-MEM-07 | Programa "Socio Fundador" de cupo limitado para la primera temporada | C |
| RF-MEM-08 | Débito recurrente automático con tarjeta tokenizada | C |

### 7.12 Módulo Boletería (TKT) — F6
| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-TKT-01 | Configurar un partido para la venta: localidades (Oriental, Occidental, Norte, Sur, Palcos), aforo, precio y ventana de venta | M |
| RF-TKT-02 | Control de inventario por localidad con reserva temporal (p. ej. 10 min) mientras se paga | M |
| RF-TKT-03 | Boleta nominativa: tipo y número de documento del asistente (exigido por la normativa de seguridad en el fútbol) | M |
| RF-TKT-04 | Límite de boletas por documento y por compra (configurable) | M |
| RF-TKT-05 | Boleta digital con QR firmado único, en "Mi cuenta", PDF y email | M |
| RF-TKT-06 | Preventa exclusiva para socios y precio diferencial | S |
| RF-TKT-07 | Abonos de temporada (todos los partidos de local de un torneo) | S |
| RF-TKT-08 | PWA de validación en puerta: escaneo de QR, validación en línea con caché local de respaldo y prevención de doble ingreso | M |
| RF-TKT-09 | Reportes en tiempo real: vendidas, disponibles, ingresos y validadas por puerta | M |
| RF-TKT-10 | Cortesías y boletas de invitados generadas desde el admin | S |
| RF-TKT-11 | Gestionar partido aplazado o cancelado: reprogramar la validez o reembolsar | M |
| RF-TKT-12 | Selección de silla numerada en un mapa | C |

> **Nota de arquitectura:** antes de construir la boletería propia (la fase más compleja y con más carga regulatoria), se recomienda evaluar una **solución puente**: enlazar a un operador de boletería colombiano durante la primera temporada. Así se generan ingresos desde el día 1 mientras la F6 madura. Ver §20.

### 7.13 Módulo Administración (ADM)
| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-ADM-01 | Panel de administración propio en `/admin` (Next.js + shadcn/ui) con roles (ver §4.2); cada pantalla muestra solo los módulos del rol y RLS impide el resto | M |
| RF-ADM-02 | Biblioteca de medios sobre Supabase Storage, con texto alternativo obligatorio, punto focal y optimización vía `next/image` | M |
| RF-ADM-03 | Historial de versiones y restauración de contenido (tabla `content_revisions`) | S |
| RF-ADM-04 | Configuración global: redes sociales, datos de contacto, SEO por defecto y banner de alerta | M |
| RF-ADM-05 | Bitácora de auditoría de acciones sensibles (pedidos, reembolsos, boletas, cambios de roles) con triggers que escriben en `public.audit_log` (solo lectura para `admin`) | S |
| RF-ADM-06 | Gestión de usuarios del staff (solo `admin`): invitar por email, asignar y revocar roles | M |

---

## 8. Requerimientos no funcionales

| ID | Categoría | Requerimiento |
|---|---|---|
| RNF-01 | Rendimiento | LCP < 2,5 s, INP < 200 ms, CLS < 0,1 en móvil 4G (p75). Lighthouse ≥ 90 en todas las categorías |
| RNF-02 | Rendimiento | Páginas de contenido estáticas o con ISR (revalidación por evento al guardar en `/admin`). Imágenes en AVIF/WebP con `next/image` |
| RNF-03 | Escalabilidad | Aguantar picos de 50× el tráfico normal en apertura de boletería y días de partido (CDN + colas de reserva) |
| RNF-04 | Disponibilidad | 99,5 % mensual; 99,9 % durante ventanas de venta de boletería |
| RNF-05 | Mobile‑first | Diseño pensado primero para pantallas de 360 px; más del 80 % del tráfico esperado es móvil |
| RNF-06 | Accesibilidad | WCAG 2.2 nivel AA: contraste, navegación por teclado, `alt` obligatorio, foco visible, formularios etiquetados |
| RNF-07 | SEO | Metadatos por página, sitemap.xml, robots.txt, URLs limpias en español, schema.org (`SportsTeam`, `SportsEvent`, `NewsArticle`, `Product`, `Person`), Open Graph |
| RNF-08 | Seguridad | OWASP Top 10, cabeceras de seguridad (CSP, HSTS), validación con Zod en servidor, protección CSRF, rate limiting en login, formularios y checkout, CAPTCHA (Cloudflare Turnstile) |
| RNF-09 | Seguridad | Ningún dato de tarjeta pasa por nuestros servidores (PCI DSS delegado en la pasarela) |
| RNF-10 | Seguridad | Secretos solo en variables de entorno; firma HMAC de webhooks y de QR; contraseñas y sesiones gestionadas por Supabase Auth; la clave secreta de Supabase solo en el servidor (`server-only`) |
| RNF-18 | Seguridad de datos | **RLS habilitado en el 100 % de las tablas de `public`** según la política de §12.4, verificado en CI y con pruebas automáticas de la matriz de acceso |
| RNF-11 | Privacidad | Banner de cookies con consentimiento granular; analítica sin datos personales hasta que haya consentimiento |
| RNF-12 | Zona horaria y formato | Todas las fechas se guardan en UTC y se muestran en `America/Bogota`; moneda COP sin decimales (`$ 120.000`); formato `es-CO` |
| RNF-13 | Mantenibilidad | TypeScript estricto, ESLint + Prettier, convención de commits, ADRs para decisiones relevantes |
| RNF-14 | Observabilidad | Registro de errores (Sentry), logs estructurados y alertas para pagos fallidos o webhooks rechazados |
| RNF-15 | Respaldo | Backups diarios automáticos del proyecto de producción en Supabase (plan Pro, retención de 7 días; PITR opcional) más un export semanal externo; prueba de restauración trimestral |
| RNF-16 | Internacionalización | Textos de interfaz centralizados para poder agregar inglés en el futuro sin refactorizar |
| RNF-17 | Usabilidad del admin | Un editor sin conocimientos técnicos publica una noticia completa en ≤ 10 minutos |

---

## 9. Requerimientos legales y normativos (Colombia)

> ⚠️ Esta sección es una guía técnica, no asesoría legal. **Valídala con un abogado** antes de lanzar las fases transaccionales.

| Norma / tema | Qué implica para el sitio | Fase |
|---|---|---|
| **Ley 1581 de 2012** (Habeas Data) y decretos reglamentarios (compilados en el Decreto 1074 de 2015) | Política de tratamiento de datos publicada, autorización previa y expresa (checkbox no premarcado), aviso de privacidad, canal para consultas y reclamos, registro de bases de datos ante la SIC (RNBD) si el club está obligado | MVP |
| **Datos de menores** (Ley 1098 de 2006 y Ley 1581) | Socio infantil y boletas de menores con autorización del representante legal | F5–F6 |
| **Ley 1480 de 2011** (Estatuto del Consumidor) | Información clara de precio total (IVA incluido), derecho de retracto (art. 47), reversión del pago (art. 51), deberes del comercio electrónico (art. 50), política de cambios y garantías | F4 |
| **Ley 527 de 1999** (comercio electrónico) | Validez de los mensajes de datos y de la aceptación electrónica de términos | F4 |
| **Facturación electrónica DIAN** | Factura electrónica por cada venta, con un proveedor tecnológico autorizado (p. ej. Siigo, Alegra, Facture) integrado por API | F4 |
| **Seguridad y convivencia en el fútbol** (Ley 1270 de 2009, Ley 1445 de 2011 y disposiciones del Ministerio del Interior, la Alcaldía de Bogotá y la Comisión Local de Seguridad) | Boleta nominativa con documento, control de aforo autorizado, restricciones de venta por localidad (p. ej. barras visitantes), posibles requisitos de registro del hincha | F6 |
| **Reglamentos de la DIMAYOR** | Uso de marcas de la competencia, derechos audiovisuales (no transmitir partidos) y publicación de información oficial | MVP |
| **Derechos de imagen** | Autorización de jugadores y cuerpo técnico para usar su imagen en el sitio y en productos | MVP / F4 |
| **Propiedad intelectual** | Registro del escudo y la marca platziFC ante la SIC antes de vender merchandising | F0 / F4 |
| **Cookies** | Banner y política de cookies; no cargar scripts de marketing antes del consentimiento | MVP |

**Páginas legales mínimas:** Términos y condiciones · Política de tratamiento de datos · Aviso de privacidad · Política de cookies · Cambios, devoluciones y garantías (F4) · Términos de boletería (F6) · Reglamento de socios (F5).

---

## 10. Identidad visual y diseño

Como la marca **no existe aún**, la Fase 0 incluye definir una identidad mínima viable:

### 10.1 Entregables de marca
- **Escudo** en versiones completa, simplificada (favicon / app icon) y monocromática.
- **Paleta**: 2 colores institucionales + 1 de acento + neutros, con contraste AA verificado.
- **Tipografía**: 1 display (titulares deportivos, condensada) + 1 de texto (alta legibilidad). Ambas de Google Fonts o licencia web incluida.
- **Sistema de íconos** y estilo fotográfico.
- **Manual de marca breve** (1–3 páginas) guardado en `docs/brand/`.

### 10.2 Lineamientos de diseño UI
- Diseño mobile‑first con *design tokens* (colores, espaciados, radios, sombras) definidos en Tailwind.
- Biblioteca de componentes basada en **shadcn/ui** (accesible y personalizable).
- Prototipo en Figma de las pantallas clave: Home, Noticia, Plantel, Ficha de jugador, Partidos, Ficha de partido, Producto, Checkout, Carnet de socio y Boleta.
- Modo oscuro opcional (Should), útil para la página en vivo de día de partido.

> Si no hay presupuesto para un diseñador gráfico, el escudo y la paleta pueden salir de un concurso entre hinchas (también genera comunidad) o de un freelancer local, y luego se refinan.

---

## 11. Arquitectura técnica

### 11.1 Decisión de stack

| Capa | Tecnología | Por qué |
|---|---|---|
| Framework web | **Next.js** (App Router, React Server Components, Server Actions, TypeScript) | SEO, rendimiento (SSG/ISR), ecosistema enorme y mucho material de aprendizaje |
| Backend (BaaS) | **Supabase** | PostgreSQL gestionado más Auth, Storage, Data API, Cron y Realtime en un solo proveedor, con un plan gratuito generoso. **No requiere Docker** si se trabaja contra proyectos en la nube |
| Base de datos | **PostgreSQL de Supabase** | Relacional: pedidos, inventario y boletas necesitan transacciones ACID |
| Esquema | **Migraciones SQL versionadas** en `supabase/migrations/`, aplicadas con la Supabase CLI (`supabase db push`) | El esquema, los índices y las **políticas RLS** viven en el repositorio como fuente de verdad |
| Tipos | `supabase gen types typescript` → `src/lib/supabase/database.types.ts` | Consultas tipadas de punta a punta |
| Acceso a datos | `@supabase/supabase-js` + `@supabase/ssr` | Sesión en cookies para Server Components, Server Actions y Route Handlers |
| Autorización | **Row Level Security (RLS)** en todas las tablas, más roles en `user_roles` (ver §12.4) | La base de datos es la última barrera: aunque falle el código, Postgres no entrega filas no autorizadas |
| Autenticación | **Supabase Auth** (email/contraseña e invitaciones para el staff; Google OAuth para hinchas desde F4) | Verificación de email, recuperación, sesiones y hash de contraseñas resueltos |
| Panel de administración | **Propio en Next.js** (`/admin`) con shadcn/ui, TanStack Table, React Hook Form + Zod | Hecho a la medida del club; los permisos se aplican con RLS |
| Editor de contenido | **Tiptap** (documento JSON en una columna `jsonb`, renderizado en el servidor) | Editor enriquecido extensible (embebidos de YouTube, X e Instagram) |
| Medios | **Supabase Storage** (buckets con políticas) + `next/image` | CDN, permisos por rol y optimización de imágenes en Next.js |
| Estilos | **Tailwind CSS** + **shadcn/ui** | Productividad, design tokens y componentes accesibles |
| Validación | **Zod** | Esquemas compartidos entre cliente y servidor |
| Email | **Resend** + React Email (también como SMTP de Supabase Auth) | Correos transaccionales y de autenticación con plantillas propias |
| Pagos | **Wompi** (alternativas: PayU, Mercado Pago) | Opera en Colombia con PSE, Nequi y Bancolombia |
| Facturación | Proveedor tecnológico DIAN con API (Alegra, Siigo, etc.) | Obligación legal |
| Hosting | **Vercel** | Despliegue nativo de Next.js, previews por PR y CDN global |
| Tareas programadas | **Supabase Cron** (`pg_cron`) para tareas de base de datos y **Vercel Cron** para tareas que llaman servicios externos | Expirar reservas, recordatorios, revalidación y conciliación |
| Tiempo real | **Supabase Realtime** (F6+) | Reportes de boletería en vivo y minuto a minuto futuro |
| Anti‑bots | Cloudflare Turnstile | CAPTCHA gratuito y amigable |
| Analítica | Vercel Analytics + GA4 (o PostHog) | Tráfico y embudos de conversión |
| Errores | **Sentry** | Captura de errores en el front y el back |
| Pruebas | Vitest + Testing Library + Playwright, más **pruebas de RLS** con `supabase-js` | Unitarias, de componentes, E2E y permisos |
| CI/CD | GitHub Actions + Vercel | Lint, tipos, pruebas, migraciones y despliegue automático |

> **ADR‑001 (revisado en v1.1): Supabase como backend completo, sin Payload CMS ni Docker.**
> **Motivos:**
> - Un solo proveedor para la base de datos, la autenticación y los archivos.
> - El esquema SQL explícito es la fuente de verdad, con seguridad a nivel de fila aplicada por la propia base de datos.
> - Supabase Auth cubre las cuentas de hinchas de F4 sin trabajo extra.
> - No hace falta Docker en ninguna etapa.
>
> **Costo de la decisión:** hay que construir el panel `/admin`, la vista previa y el historial de contenido, lo que suma unas **2–3 semanas a F2**.
>
> **Alternativa descartada:** Payload sobre el Postgres de Supabase. Habría dos fuentes de esquema, y RLS solo serviría para bloquear la API pública.

### 11.2 Diagrama de arquitectura

```mermaid
flowchart LR
    subgraph Cliente
        U[Hincha<br/>navegador móvil/desktop]
        V[PWA Validador<br/>en puerta]
        E[Staff del club<br/>editor / comercial / taquilla]
    end

    subgraph Vercel["Vercel (CDN + Serverless)"]
        N[Next.js App Router<br/>sitio público SSG/ISR]
        A[Panel /admin<br/>Server Actions]
        W[Route Handlers<br/>/api/webhooks/* · /api/cron/*]
    end

    subgraph SB["Supabase (proyecto dev / proyecto prod)"]
        AU[Auth]
        DB[(PostgreSQL<br/>+ RLS)]
        ST[(Storage<br/>buckets con políticas)]
        CR[Cron · pg_cron]
        RT[Realtime]
    end

    PG[Wompi<br/>Pasarela de pagos]
    FE[Proveedor<br/>Factura electrónica DIAN]
    EM[Resend<br/>Email + SMTP de Auth]
    SE[Sentry / Analytics]

    U --> N
    V --> W
    E --> A
    N -- clave publishable<br/>(sujeto a RLS) --> DB
    A -- sesión del usuario<br/>(sujeto a RLS) --> DB
    A --> ST
    U --> AU
    E --> AU
    AU --> EM
    N -- checkout --> PG
    PG -- webhook firmado --> W
    W -- clave secreta<br/>(solo servidor) --> DB
    W --> FE
    W --> EM
    CR --> DB
    DB --> RT
    N --> SE
```

### 11.3 Principios de arquitectura
1. **Monolito modular:** una sola app de Next.js organizada por **módulos de dominio** (`content`, `matches`, `shop`, `membership`, `ticketing`, `payments`, `notifications`). Cada módulo agrupa sus consultas a Supabase y su lógica de negocio pura.
2. **Defensa en profundidad con RLS:** la autorización se verifica en el servidor (`requireRole`) **y** en la base de datos (políticas RLS). Si una de las dos falla, la otra protege los datos.
3. **Tres clientes de Supabase con propósitos distintos:**
   - **Público**, con la clave *publishable* y sin sesión: páginas estáticas e ISR. Solo ve lo que RLS permite a `anon`.
   - **De sesión**, con la clave *publishable* más las cookies del usuario: admin, "Mi cuenta" y acciones del usuario. RLS se aplica según `auth.uid()` y sus roles.
   - **Administrativo**, con la clave **secreta**, que ignora RLS: **solo en servidor** (`import 'server-only'`) y solo en módulos de confianza (webhooks, crons, seed, formularios públicos después de validar Turnstile).
4. **El servidor es la fuente de verdad:** precios, inventario y estados se calculan en el servidor; el cliente nunca envía precios.
5. **Pagos dirigidos por eventos:** `Orden creada (pendiente)` → redirección a Wompi → **webhook** `transaction.updated` → verificar la firma → transición idempotente del estado → efectos (factura, email, emisión de boleta o membresía).
6. **Contenido estático, comercio dinámico:** las páginas de contenido se generan estáticas o con ISR. Cada Server Action del admin que guarda contenido llama a `revalidateTag` / `revalidatePath`. Carrito, checkout y cuenta se renderizan dinámicamente.
7. **Abstracciones en los bordes:** `PaymentProvider`, `InvoiceProvider` y `EmailProvider` como interfaces, para cambiar de proveedor sin tocar el dominio.
8. **Migraciones compatibles hacia atrás** (patrón *expand / contract*): el despliegue de Vercel y la migración de producción no son atómicos entre sí.

### 11.4 Flujo de compra (tienda, membresía y boleta comparten el mismo patrón)

```mermaid
sequenceDiagram
    actor H as Hincha
    participant APP as Next.js (Server Action)
    participant DB as Supabase Postgres
    participant WP as Wompi
    participant WH as Webhook Handler (clave secreta)
    participant FE as Factura DIAN
    participant EM as Email

    H->>APP: Confirmar checkout (sesión del usuario)
    APP->>DB: RPC create_shop_order() → Order(pending) + stock descontado (la orden vence en 30 min)
    APP->>WP: Generar referencia + firma de integridad
    APP-->>H: Redirigir a Wompi Checkout
    H->>WP: Pagar (PSE / tarjeta / Nequi)
    WP-->>H: Redirigir a /checkout/resultado (solo informativo)
    WP->>WH: POST evento transaction.updated
    WH->>WH: Verificar checksum y llamar RPC apply_payment_event() (idempotente, usa private.webhook_events)
    alt APPROVED
        WH->>DB: Order → PAID, confirmar inventario
        WH->>FE: Emitir factura electrónica
        WH->>EM: Confirmación + boleta/carnet con QR
    else DECLINED / ERROR / VOIDED
        WH->>DB: Pago → declined (la orden sigue pendiente: el hincha puede reintentar)
        WH->>EM: Notificar pago rechazado
        Note over DB: El cron expire-pending-orders libera inventario al vencer la orden
    end
```

### 11.5 Seguridad de QR (boletas y carnet)
- El QR contiene un **token firmado** (JWT compacto o HMAC‑SHA256) con `ticketId`, `matchId` y `exp`, nunca datos personales.
- La validación en puerta llama a un endpoint del servidor que verifica el rol `validator` y ejecuta una función SQL que marca la boleta como `used` en una transacción atómica (`UPDATE … WHERE status = 'valid'`), para evitar doble ingreso.
- Modo de respaldo: la PWA descarga antes del partido la lista de boletas válidas (solo hashes) para validar sin conexión y sincroniza después.

---

## 12. Modelo de datos

### 12.1 Esquemas de base de datos
| Esquema | Contenido | ¿Expuesto por la Data API? |
|---|---|---|
| `public` | Tablas del negocio. **Todas con RLS habilitado** | Sí (por eso RLS es obligatorio) |
| `private` | Funciones de apoyo para las políticas (`has_role`, `has_any_role`), triggers, funciones de cron y tablas internas (`webhook_events`, `rate_limits`, `app_environment`) | **No** |
| `auth`, `storage` | Gestionados por Supabase (usuarios, archivos) | Parcial (lo gestiona Supabase) |

### 12.2 Tablas principales (`public`)

| Dominio | Tablas |
|---|---|
| Identidad | `profiles` (1:1 con `auth.users`), `user_roles` |
| Configuración | `site_settings` (fila única), `navigation_items`, `alert_banners`, `home_sections` |
| Contenido | `posts`, `categories`, `tags`, `post_tags`, `pages`, `media`, `galleries`, `gallery_items`, `content_revisions` |
| Club | `players`, `player_seasons`, `staff_members`, `sponsors`, `venues` |
| Competencia | `seasons`, `competitions`, `teams`, `matches`, `match_lineups`, `match_events`, `standings`, `standing_rows` |
| Comunidad | `newsletter_subscribers`, `contact_messages`, `sponsor_leads` |
| Tienda (F4) | `product_categories`, `products`, `product_variants`, `carts`, `cart_items`, `orders`, `order_items`, `coupons`, `shipping_zones` |
| Pagos (F4) | `payments`, `invoices` (más `private.webhook_events`), `customer_addresses` |
| Socios (F5) | `membership_plans`, `memberships` |
| Boletería (F6) | `ticketed_events`, `sections`, `ticket_types`, `tickets` (en estado `pending` actúan como reserva), `scans` |

### 12.3 Diagrama entidad‑relación (simplificado)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1"
    AUTH_USERS ||--o{ USER_ROLES : tiene

    SEASONS ||--o{ COMPETITIONS : contiene
    COMPETITIONS ||--o{ MATCHES : programa
    VENUES ||--o{ MATCHES : "se juega en"
    TEAMS ||--o{ MATCHES : "local/visitante"
    MATCHES ||--o{ MATCH_LINEUPS : alinea
    MATCHES ||--o{ MATCH_EVENTS : registra
    PLAYERS ||--o{ MATCH_EVENTS : protagoniza
    PLAYERS ||--o{ PLAYER_SEASONS : "dorsal por temporada"
    COMPETITIONS ||--o{ STANDINGS : tiene
    STANDINGS ||--|{ STANDING_ROWS : filas
    CATEGORIES ||--o{ POSTS : clasifica
    POSTS }o--o{ TAGS : "post_tags"

    PROFILES ||--o{ ORDERS : realiza
    ORDERS ||--|{ ORDER_ITEMS : contiene
    PRODUCTS ||--|{ PRODUCT_VARIANTS : tiene
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : "vendido como"
    ORDERS ||--o{ PAYMENTS : "pagado con"
    ORDERS ||--o| INVOICES : factura

    MEMBERSHIP_PLANS ||--o{ MEMBERSHIPS : define
    PROFILES ||--o{ MEMBERSHIPS : posee

    MATCHES ||--o| TICKETED_EVENTS : "a la venta como"
    TICKETED_EVENTS ||--|{ SECTIONS : localidades
    SECTIONS ||--|{ TICKET_TYPES : precios
    TICKET_TYPES ||--o{ TICKETS : emite
    ORDERS ||--o{ TICKETS : origina
    TICKETS ||--o{ SCANS : "validado en"
```

### 12.4 Política de Row Level Security (RLS)

Esta política es **obligatoria** para todo el esquema y la siguen todas las migraciones. Gracias a ella, Supabase puede crear el esquema y las tablas desde `supabase/migrations/` con la seguridad incluida desde el primer `create table`.

#### 12.4.1 Reglas
1. **RLS habilitado en el 100 % de las tablas de `public`**, en la **misma migración** que crea la tabla (`alter table … enable row level security`). Sin excepciones, incluidas las tablas de catálogo.
2. **Denegar por defecto:** una tabla sin políticas no es accesible para `anon` ni para `authenticated`. Solo se agregan las políticas necesarias.
3. **Una política por operación** (`select`, `insert`, `update`, `delete`) y por rol de Postgres (`to anon`, `to authenticated`). **Nunca** `for all` ni `to public`.
4. **Grants explícitos con privilegio mínimo:** cada migración hace `revoke all … from anon, authenticated` y luego otorga solo lo necesario. Así no se depende de los privilegios por defecto del proyecto. Las restricciones por columna se hacen con `grant update (col, …)`.
5. **Roles de aplicación** (`admin`, `editor`, `commercial`, `operations`, `member_support`, `validator`) en `public.user_roles`, consultados con `private.has_role()` / `private.has_any_role()`. Estas funciones son `security definer`, `stable` y con `set search_path = ''`. **`admin` hereda todos los roles.**
6. **Rendimiento:**
   - `auth.uid()` y las funciones de rol se envuelven en `(select …)`, para que Postgres las evalúe una sola vez por consulta.
   - Se indexan las columnas que usan las políticas (`user_id`, `status`, `published_at`).
7. **`with check` en todo `insert` y `update`**, para que nadie pueda escribir filas que no podría leer ni cambiar el dueño (`user_id`) de una fila.
8. **Escrituras sensibles solo desde el servidor** con la clave secreta, después de validar: pedidos, pagos, boletas, membresías, reservas, y los formularios públicos (contacto, newsletter, leads), que requieren Turnstile y rate limit. Esas tablas **no tienen políticas de escritura** para el cliente.
9. **Vistas con `security_invoker = true`**. Las funciones `security definer` viven solo en `private`, con `search_path` vacío y `execute` otorgado de forma explícita.
10. **La clave secreta nunca llega al navegador:** no lleva prefijo `NEXT_PUBLIC_` y el módulo que la usa importa `server-only`.
11. **Chequeo automático en CI:**
    - Falla si alguna tabla de `public` tiene RLS deshabilitado (`scripts/db-audit.ts`, ver `plan-supabase.md` §12).
    - El *Security Advisor* de Supabase debe estar sin alertas antes de cada despliegue a producción.
12. **Pruebas de la matriz:** cada política de §12.4.2 tiene una prueba automática con tres clientes: anónimo, hincha autenticado y staff con rol (`tests/rls/`).

#### 12.4.2 Matriz de acceso

Leyenda:
- **R** = leer · **W** = insertar, actualizar y eliminar · **U(cols)** = actualizar solo esas columnas · **—** = sin acceso.
- **propio** = solo filas donde `user_id = auth.uid()` · **srv** = solo el servidor con la clave secreta (ignora RLS).

| Tabla(s) | `anon` | `authenticated` (hincha) | Staff (rol) | Escritura desde servidor |
|---|---|---|---|---|
| `site_settings`, `navigation_items`, `alert_banners`, `home_sections` | R | R | `admin`: W · `editor`: W en `alert_banners` y `home_sections` | — |
| `posts`, `pages`, `galleries`, `gallery_items` | R (solo `status = 'published'` y `published_at <= now()`) | R (ídem) | `editor`: R todo + W | — |
| `categories`, `tags`, `post_tags`, `media` | R | R | `editor`: W · `commercial`: W en `media` | — |
| `content_revisions` | — | — | `editor`: R + insert | — |
| `players`, `player_seasons`, `staff_members`, `seasons`, `competitions`, `teams`, `venues` | R | R | `editor`: W | — |
| `matches`, `match_lineups`, `match_events`, `standings`, `standing_rows` | R | R | `editor`: W | — |
| `sponsors` | R (solo activos y vigentes) | R (ídem) | `commercial`: R todo + W | — |
| `contact_messages` | — | — | `editor`, `commercial`: R + U(`status`) | srv (insert tras Turnstile) |
| `sponsor_leads` | — | — | `commercial`: R + U(`status`) | srv |
| `newsletter_subscribers` | — | — | `editor`: R | srv (alta, confirmación, baja) |
| `profiles` | — | propio: R + U(datos personales) | `member_support`: R | srv (trigger al registrarse) |
| `user_roles` | — | propio: R | `admin`: W | — |
| `product_categories`, `products`, `product_variants`, `shipping_zones`, `membership_plans` | R (solo activos) | R (ídem) | `commercial`: R todo + W | — |
| `coupons` | — | — | `commercial`: W | srv (validación y consumo) |
| `carts`, `cart_items` | — | propio: R + W | — | srv (carritos de invitado) |
| `orders`, `order_items` | — | propio: R | `commercial`, `member_support`: R · `commercial`: U(`fulfillment_status`, `tracking_number`) | srv (crear, estados de pago) |
| `payments` | — | — | `admin`, `member_support`: R | srv |
| `invoices` | — | propio: R | `commercial`, `member_support`: R | srv |
| `memberships` | — | propio: R | `member_support`: R | srv |
| `ticketed_events`, `sections`, `ticket_types` | R (solo publicados) | R (ídem) | `operations`: R todo + W | — |
| `tickets` | — | propio: R | `operations`: R | srv (emisión, validación) |
| `scans` | — | — | `operations`, `validator`: R | srv (vía endpoint del validador) |
| `audit_log` | — | — | `admin`: R | triggers |
| `private.*` (`webhook_events`, `rate_limits`, `app_environment`) | — | — | — (no expuesto) | funciones RPC |

**Storage (`storage.objects`):**

| Bucket | Público | Lectura | Escritura |
|---|---|---|---|
| `media` (fotos, logos, escudos) | Sí (URL pública; no se permite listar) | Por URL | `editor`, `commercial`: insert, update y delete |
| `documents` (facturas PDF, carnets, boletas) | No | Propietario: carpeta `{user_id}/…` · staff con rol | srv |
| `press-kit` | Sí | Por URL | `editor` |

#### 12.4.3 Migración base de identidad, roles y helpers

> 📌 **El SQL definitivo y probado de TODAS las migraciones está en [`AITools/plan-supabase.md`](./plan-supabase.md)**, que es la fuente de verdad del esquema, las políticas RLS, las llaves y el despliegue. Los fragmentos de §12.4.3 y §12.4.4 son ilustrativos y pueden diferir en detalles (p. ej. el SQL final agrega `email` a `profiles`, el dominio `slug_text` y el bloqueo de funciones de `private`).

Es la primera migración del proyecto (`supabase/migrations/<timestamp>_identity_roles_rls.sql`):

```sql
-- =========================================================
-- Esquema privado: no se expone por la Data API
-- =========================================================
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;   -- necesario para evaluar las políticas

-- =========================================================
-- Roles de aplicación
-- =========================================================
create type public.app_role as enum (
  'admin', 'editor', 'commercial', 'operations', 'member_support', 'validator'
);

-- =========================================================
-- Perfiles (1:1 con auth.users)
-- =========================================================
create table public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  full_name        text,
  document_type    text check (document_type in ('CC', 'CE', 'TI', 'PA')),
  document_number  text,
  phone            text,
  birth_date       date,
  marketing_consent_at timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- =========================================================
-- Asignación de roles
-- =========================================================
create table public.user_roles (
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       public.app_role not null,
  granted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);
alter table public.user_roles enable row level security;

-- =========================================================
-- Helpers para políticas (security definer, search_path vacío)
-- 'admin' hereda todos los roles
-- =========================================================
create or replace function private.has_role(required public.app_role)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and (ur.role = required or ur.role = 'admin')
  );
$$;

create or replace function private.has_any_role(required public.app_role[])
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and (ur.role = any (required) or ur.role = 'admin')
  );
$$;

revoke execute on function private.has_role(public.app_role) from public;
revoke execute on function private.has_any_role(public.app_role[]) from public;
grant execute on function private.has_role(public.app_role) to authenticated;
grant execute on function private.has_any_role(public.app_role[]) to authenticated;

-- =========================================================
-- Triggers utilitarios
-- =========================================================
create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- =========================================================
-- Grants + políticas: profiles
-- =========================================================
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

-- =========================================================
-- Grants + políticas: user_roles
-- =========================================================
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
```

> El **primer administrador** no se puede crear desde la app, porque nadie tiene el rol todavía. Se asigna con un script de servidor (`scripts/grant-admin.ts`, que usa la cadena de conexión de la DB) o desde el SQL Editor del dashboard de Supabase.

#### 12.4.4 Plantillas de política por tipo de tabla

**A. Contenido publicable** (patrón para `posts`, `pages`, `galleries`):
```sql
create type public.publish_status as enum ('draft', 'published', 'archived');

create table public.posts (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  slug          text not null unique,
  excerpt       text,
  content       jsonb not null default '{}'::jsonb,       -- documento Tiptap
  hero_image_id uuid references public.media (id) on delete set null,
  category_id   uuid references public.categories (id) on delete set null,
  status        public.publish_status not null default 'draft',
  published_at  timestamptz,
  author_id     uuid references auth.users (id) on delete set null default auth.uid(),
  seo           jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint posts_published_needs_date check (status <> 'published' or published_at is not null)
);
create index posts_public_idx on public.posts (status, published_at desc);
create trigger posts_set_updated_at before update on public.posts
  for each row execute function private.set_updated_at();

alter table public.posts enable row level security;
revoke all on table public.posts from anon, authenticated;
grant select on table public.posts to anon;
grant select, insert, update, delete on table public.posts to authenticated;

-- Lectura pública: solo publicado y con fecha cumplida (esto resuelve la publicación programada)
create policy "posts: público lee publicados"
  on public.posts for select to anon, authenticated
  using (status = 'published' and published_at <= now());

create policy "posts: editores leen todo"
  on public.posts for select to authenticated
  using ((select private.has_role('editor')));

create policy "posts: editores crean"
  on public.posts for insert to authenticated
  with check ((select private.has_role('editor')));

create policy "posts: editores actualizan"
  on public.posts for update to authenticated
  using ((select private.has_role('editor')))
  with check ((select private.has_role('editor')));

create policy "posts: editores eliminan"
  on public.posts for delete to authenticated
  using ((select private.has_role('editor')));
```

**B. Catálogo de lectura pública** (patrón para `players`, `matches`, `teams`, `standings`, etc.):
- Igual que A, pero la política de lectura pública es `using (true)`, o `using (is_active)` cuando la tabla tiene esa bandera.
- La escritura queda limitada al rol dueño del dominio (`editor`, `commercial` u `operations`).

**C. Datos del propietario con escritura del servidor** (patrón para `orders`, `memberships`, `tickets`):
```sql
alter table public.orders enable row level security;
revoke all on table public.orders from anon, authenticated;
grant select on table public.orders to authenticated;
grant update (fulfillment_status, tracking_number) on table public.orders to authenticated;
create index orders_user_id_idx on public.orders (user_id);

create policy "orders: el dueño lee sus pedidos"
  on public.orders for select to authenticated
  using (user_id = (select auth.uid()));

create policy "orders: staff lee pedidos"
  on public.orders for select to authenticated
  using ((select private.has_any_role(array['commercial', 'member_support']::public.app_role[])));

create policy "orders: comercial actualiza el despacho"
  on public.orders for update to authenticated
  using ((select private.has_role('commercial')))
  with check ((select private.has_role('commercial')));

-- Sin políticas de insert/delete: crear pedidos y cambiar estados de pago es solo del servidor (clave secreta)
```

**D. Bandeja de formularios públicos** (patrón para `contact_messages`, `sponsor_leads`, `newsletter_subscribers`):
- RLS habilitado y **sin grants ni políticas para `anon`**.
- El servidor inserta con la clave secreta después de validar Turnstile, el rate limit y Zod.
- El staff con rol lee la bandeja y actualiza `status` mediante un grant por columna.

**E. Storage:**
```sql
insert into storage.buckets (id, name, public) values
  ('media', 'media', true),
  ('documents', 'documents', false),
  ('press-kit', 'press-kit', true)
on conflict (id) do nothing;

create policy "media: staff sube archivos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'media'
    and (select private.has_any_role(array['editor', 'commercial']::public.app_role[]))
  );

create policy "media: staff actualiza archivos"
  on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select private.has_any_role(array['editor', 'commercial']::public.app_role[])))
  with check (bucket_id = 'media' and (select private.has_any_role(array['editor', 'commercial']::public.app_role[])));

create policy "media: staff elimina archivos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select private.has_any_role(array['editor', 'commercial']::public.app_role[])));

create policy "documents: el dueño lee su carpeta"
  on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
```

#### 12.4.5 Chequeo de RLS en CI
```sql
-- Debe devolver 0 filas; si no, el pipeline falla
select schemaname, tablename
from pg_tables
where schemaname = 'public' and rowsecurity = false;
```

### 12.5 Reglas de integridad clave
- **Inventario:** se decrementa con `UPDATE … SET stock = stock - $qty WHERE id = $id AND stock >= $qty` dentro de una función SQL transaccional. Las reservas expiran con **Supabase Cron**.
- **Órdenes:** máquina de estados explícita; solo el webhook (servidor con clave secreta) puede pasar una orden a `paid`.
- **Montos:** enteros en centavos de COP (`amount_cents bigint`), igual que espera Wompi.
- **Fechas:** siempre `timestamptz` (UTC); se muestran en `America/Bogota`.
- **Boletas:** índice único `(ticketed_event_id, attendee_document)` cuando aplique el límite por documento.
- **Llaves foráneas:** `on delete restrict` en datos transaccionales y `set null` o `cascade` solo donde tiene sentido.
- **Toda tabla** tiene `created_at` y `updated_at` (trigger `private.set_updated_at`).

---

## 13. Estructura del proyecto

Un solo repositorio (Next.js + migraciones de Supabase). Estructura propuesta:

```
platziFC/
├── AITools/                              # Documentación y prompts para trabajar con IA
│   ├── platziFC-requerimientos.md        # Este documento
│   └── plan-cc.md                        # Plan de ejecución para Claude Code
├── docs/
│   ├── adr/                              # Architecture Decision Records
│   ├── brand/                            # Manual de marca, logos fuente
│   ├── legal/                            # Borradores de políticas (revisados por abogado)
│   └── runbooks/                         # Día de partido, incidentes de pago, restauración de backup
├── public/
│   ├── favicon.ico
│   ├── icons/                            # Íconos PWA
│   └── og/                               # Imágenes Open Graph por defecto
├── supabase/
│   ├── config.toml                       # Generado por `supabase init` (no se usan servicios locales)
│   ├── migrations/                       # SQL versionado: tablas + índices + RLS + grants + storage (16 migraciones, ver plan-supabase.md)
│   └── seeds/dev_seed.sql                # Datos de ejemplo SOLO para dev (guard por entorno)
├── scripts/
│   ├── lib/db.ts                         # Conexión a la DB (Session pooler)
│   ├── db-audit.ts                       # Auditoría de seguridad (RLS, grants, funciones); falla si hay violaciones
│   ├── sql/audit.sql                     # Consulta de auditoría (0 filas = OK)
│   ├── run-sql.ts                        # Ejecuta un archivo SQL (semilla)
│   ├── set-environment.ts                # Marca el proyecto como dev o prod
│   └── grant-admin.ts                    # Asigna el primer admin
├── src/
│   ├── app/
│   │   ├── (frontend)/                   # Sitio público (rutas en español)
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx                  # Home
│   │   │   ├── noticias/  plantel/  partidos/  tabla-de-posiciones/
│   │   │   ├── club/[slug]/  patrocinadores/  prensa/  contacto/  legal/[slug]/
│   │   │   ├── tienda/  carrito/  checkout/        # F4
│   │   │   ├── socios/                              # F5
│   │   │   ├── boleteria/                           # F6
│   │   │   └── mi-cuenta/                           # F4+ (requiere sesión)
│   │   ├── (auth)/
│   │   │   ├── ingresar/page.tsx
│   │   │   ├── recuperar/page.tsx
│   │   │   └── auth/callback/route.ts    # Intercambio de código (OAuth, magic link, invitaciones)
│   │   ├── admin/                        # Panel propio (requiere un rol de staff)
│   │   │   ├── layout.tsx                # requireStaff() + sidebar
│   │   │   ├── page.tsx                  # Dashboard
│   │   │   ├── noticias/  paginas/  medios/  plantel/  partidos/  tabla/
│   │   │   ├── patrocinadores/  home/  mensajes/  newsletter/
│   │   │   ├── usuarios/                 # Solo admin: invitaciones y roles
│   │   │   └── configuracion/
│   │   ├── (validador)/validar/page.tsx  # F6 – PWA de validación en puerta
│   │   ├── api/
│   │   │   ├── webhooks/wompi/route.ts
│   │   │   ├── revalidate/route.ts
│   │   │   └── cron/                     # Endpoints de Vercel Cron (protegidos con CRON_SECRET)
│   │   ├── sitemap.ts
│   │   ├── robots.ts
│   │   └── not-found.tsx
│   │
│   ├── modules/                          # Dominio: consultas + lógica pura, testeable
│   │   ├── content/                      # posts, pages, media
│   │   ├── matches/                      # calendario, tabla, estadísticas
│   │   ├── club/                         # plantel, patrocinadores, configuración
│   │   ├── community/                    # contacto, newsletter, leads
│   │   ├── shop/                         # carrito, precios, cupones, envío (F4)
│   │   ├── membership/                   # planes, carnet, renovaciones (F5)
│   │   ├── ticketing/                    # aforos, reservas, QR (F6)
│   │   ├── payments/                     # PaymentProvider, wompi/, order-state-machine.ts
│   │   ├── invoicing/                    # InvoiceProvider
│   │   └── notifications/                # EmailProvider + plantillas React Email
│   │
│   ├── components/
│   │   ├── ui/                           # shadcn/ui
│   │   ├── layout/                       # Header, Footer, Nav, AlertBanner
│   │   ├── admin/                        # DataTable, FormKit, RichTextEditor (Tiptap), MediaPicker
│   │   ├── sections/                     # Secciones de la home
│   │   ├── match/  player/  shop/
│   │   └── common/                       # SEO, ShareButtons, RichTextRenderer, Image
│   │
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── public.ts                 # Cliente anónimo sin cookies (SSG/ISR)
│   │   │   ├── server.ts                 # Cliente con sesión (RSC, Server Actions, Route Handlers)
│   │   │   ├── browser.ts                # Cliente de navegador (uploads, auth UI)
│   │   │   ├── admin.ts                  # Clave secreta · import 'server-only'
│   │   │   ├── middleware.ts             # Refresco de sesión
│   │   │   └── database.types.ts         # Generado: supabase gen types
│   │   ├── auth.ts                       # getUser, getRoles, requireRole, requireStaff
│   │   ├── env.ts                        # Validación de variables con Zod
│   │   ├── format.ts                     # COP, fechas America/Bogota
│   │   ├── seo.ts                        # Metadata + JSON-LD
│   │   ├── rate-limit.ts                 # Llama al RPC public.rate_limit_hit (clave secreta)
│   │   └── qr.ts                         # Firma y verificación de tokens QR
│   ├── i18n/es.ts                        # Textos de UI
│   ├── styles/globals.css                # Tailwind + design tokens
│   └── middleware.ts                     # (o proxy.ts según la versión de Next.js) sesión + guardia de /admin
│
├── tests/
│   ├── unit/                             # Vitest: modules/*, lib/*
│   ├── integration/                      # Server Actions, webhooks, funciones SQL (contra el proyecto dev)
│   ├── rls/                              # Matriz §12.4.2 con clientes anon / hincha / staff
│   └── e2e/                              # Playwright
├── .github/
│   ├── workflows/ci.yml                  # lint + typecheck + test + migraciones dev + db-audit + build
│   ├── workflows/migrate-prod.yml        # db push a producción al hacer merge a main
│   └── pull_request_template.md
├── .env.example
├── eslint.config.mjs
├── .prettierrc
├── next.config.ts
├── tsconfig.json
├── vitest.config.ts
├── playwright.config.ts
├── package.json
├── CLAUDE.md                             # Contexto del proyecto para asistentes de IA
└── README.md
```

### 13.1 Convenciones
- **Rutas y slugs** en español; **código**, tablas y columnas (`snake_case`) en inglés.
- **Migraciones:** un archivo por cambio, creado con `supabase migration new <nombre>`. Nunca se edita una migración ya aplicada en producción; se crea una nueva.
- **Ramas:** `main` (producción) + ramas cortas `feat/…`, `fix/…`, `chore/…`. Un PR por historia, aunque trabajes solo (genera previews y disciplina).
- **Commits:** Conventional Commits (`feat(shop): agrega selector de talla`).
- **Gestor de paquetes:** pnpm. **Node** LTS fijado en `.nvmrc`.
- **Gestión del trabajo:** GitHub Projects (tablero Kanban: Backlog → Ready → In progress → Review → Done).

---

## 14. Plan de trabajo por fases

**Supuesto de capacidad:** 1 desarrollador, unas **10–15 h/semana**, sprints de **2 semanas**. Con más horas, el plan se comprime de forma proporcional.

> 📅 **Hito crítico:** el MVP debe estar en línea **antes del primer partido oficial de platziFC**. Si el debut es en el torneo del primer semestre de 2027 (estos torneos suelen arrancar entre enero y febrero), hay que empezar ya y proteger el alcance del MVP. Ver §20.

### Vista general (cronograma)

```mermaid
gantt
    title Roadmap platziFC (estimado, 1 dev part-time)
    dateFormat  YYYY-MM-DD
    axisFormat  %b %Y
    section Fundación
    F0 Descubrimiento y marca      :f0, 2026-12-01, 14d
    F1 Fundaciones técnicas        :f1, after f0, 14d
    section MVP
    F2 MVP de contenidos + admin   :f2, after f1, 49d
    F3 Lanzamiento                 :milestone, f3, after f2, 7d
    section Monetización
    F4 Tienda + cuentas + pagos    :f4, after f3, 35d
    F5 Socios                      :f5, after f4, 28d
    F6 Boletería                   :f6, after f5, 42d
    section Evolución
    F7 Mejora continua             :f7, after f6, 60d
```

### F0 — Descubrimiento y marca (2 semanas)
**Objetivo:** alinear la visión y tener la identidad mínima para diseñar.
- Entrevista con la directiva: objetivos, estadio, fecha de debut, presupuesto y responsable de contenidos.
- Benchmark de 4–5 sitios de clubes (ascenso colombiano, MLS, clubes europeos de segunda división).
- Definir escudo, paleta y tipografía (§10).
- Registrar el dominio (`platzifc.co` / `.com`) y crear las redes sociales oficiales (reservar el handle).
- Wireframes de baja fidelidad de Home, Noticia, Plantel y Partido.
- **Criterio de salida:** marca aprobada, wireframes validados, responsable de contenido designado.

### F1 — Fundaciones técnicas (2 semanas)
**Objetivo:** un esqueleto con calidad automatizada, conectado a Supabase y con el acceso del staff resuelto.
- Crear el proyecto Next.js (TypeScript, Tailwind, App Router) en el repositorio existente.
- Crear los proyectos de Supabase **`platzifc-dev`** y **`platzifc-prod`**, instalar la Supabase CLI y vincular el proyecto dev (sin Docker).
- Primera migración: esquema `private`, `profiles`, `user_roles`, helpers de rol y políticas RLS (§12.4.3), más el script `db-audit`.
- Configurar TypeScript estricto, ESLint, Prettier, shadcn/ui y variables de entorno validadas con Zod.
- Acceso del staff con Supabase Auth (invitación y contraseña) y protección de `/admin` por rol.
- CI en GitHub Actions: lint, typecheck, test, migraciones al proyecto dev, `db-audit`, pruebas de RLS y build.
- `CLAUDE.md`, ADR‑001 (Supabase) y ADR‑002 (entornos cloud sin Docker).
- Layout base: Header, Footer, design tokens y página 404.
- **Criterio de salida:** CI en verde; un admin entra a `/admin` y RLS bloquea a los usuarios sin rol.

### F2 — MVP de contenidos + panel de administración (7 semanas, unos 3,5 sprints)
| Sprint | Entregables |
|---|---|
| S1 | Kit del admin (tablas de datos, formularios, editor Tiptap, selector de medios); `media` y Storage con políticas; noticias (`posts`, `categories`, `tags`) con RLS, admin, listado y detalle |
| S2 | `seasons`, `competitions`, `teams`, `venues`, `players`, `staff_members`; admin y páginas de plantel y ficha de jugador |
| S3 | `matches`, `match_lineups`, `match_events`, `standings`; admin de partidos y resultados; calendario, ficha de partido y tabla de posiciones; estadísticas |
| S4 | Home por secciones, patrocinadores, páginas del club, contacto, newsletter, cookies, legales, SEO, seed y suite de pruebas E2E y RLS |
- **Criterio de salida:** todos los "Must" del MVP en §5 · todas las tablas con RLS y su matriz probada · Lighthouse ≥ 90 · E2E en verde.

### F3 — Lanzamiento (1 semana)
- Carga de contenido real: plantel completo con fotos, calendario del torneo y 5+ noticias.
- Capacitación de 1 h al editor de contenido y entrega de una guía rápida.
- QA en dispositivos reales (Android de gama media, iPhone) y revisión de accesibilidad.
- Conectar el dominio, HTTPS, Google Search Console y Google Business Profile.
- Plan de comunicación del lanzamiento en redes.
- **Criterio de salida:** sitio en producción, indexado y con monitoreo activo.

### F4 — Tienda + cuentas + pagos (5 semanas)
- Cuentas de hinchas (`customers`): registro, login, Google y verificación de email.
- Catálogo, variantes, inventario, carrito y checkout.
- **Módulo de pagos** con Wompi en sandbox: firma de integridad, webhook, idempotencia y máquina de estados.
- Envíos por zona, cupones, correos transaccionales y factura electrónica.
- "Mi cuenta → Pedidos" y política de cambios y devoluciones.
- Pruebas de integración de pagos (aprobado, rechazado, pendiente PSE, webhook duplicado).
- **Prerrequisito:** cuenta comercial en Wompi aprobada y proveedor de facturación contratado (gestionarlos desde F2).
- **Criterio de salida:** compra real de punta a punta en producción, con factura emitida.

### F5 — Socios (4 semanas)
- Planes, compra o renovación (reutiliza el checkout y los pagos de F4).
- Carnet digital con QR firmado en "Mi cuenta" y descargable (Apple/Google Wallet como opción Could).
- Beneficios: descuento automático en la tienda y bandera de preventa.
- Cron de recordatorios de renovación y flujo para socio infantil.
- **Criterio de salida:** un socio compra, recibe su carnet y obtiene su descuento en la tienda.

### F6 — Boletería (6 semanas)
- Modelo de eventos con boletería, localidades, tipos de boleta y aforo.
- Reserva temporal con expiración, límites por documento y boleta nominativa.
- Emisión de QR, PDF y email; preventa para socios; abonos.
- **PWA de validación** con modo de respaldo sin conexión y reportes en tiempo real.
- Prueba de carga (k6) que simule la apertura de ventas.
- **Ensayo general** en un partido amistoso antes del uso en partido oficial.
- **Criterio de salida:** partido oficial con ingreso validado 100 % por QR, sin incidentes críticos.

### F7 — Mejora continua
- Integración con un proveedor de datos deportivos (resultados y tablas automáticas).
- Minuto a minuto en vivo, versión en inglés y Wallet passes.
- Sección de cantera y pruebas de talento, y tienda con dropshipping o drops limitados.
- Optimización de la conversión basada en analítica.

---

## 15. Backlog inicial (épicas e historias)

### Épica E1 — Fundaciones
- **H1.1** Como desarrollador, quiero CI que corra lint, tipos y pruebas en cada PR, para no romper producción.
- **H1.2** Como administrador, quiero entrar a `/admin` con mi usuario y rol, para gestionar el sitio.

### Épica E2 — Noticias
- **H2.1** Como editor, quiero crear y programar una noticia con imagen y categoría, para publicar sin ayuda técnica.
  - *Criterios de aceptación:* (1) se puede guardar como borrador; (2) se puede previsualizar; (3) con una fecha futura se publica sola; (4) la imagen exige texto alternativo; (5) al publicar, la home se actualiza en menos de 60 s.
- **H2.2** Como hincha, quiero compartir una noticia por WhatsApp con una vista previa atractiva.

### Épica E3 — Partidos y competencia
- **H3.1** Como hincha, quiero ver en la home cuándo y dónde es el próximo partido, con cuenta regresiva.
- **H3.2** Como editor, quiero cargar el resultado y los goleadores al terminar el partido, para que se actualicen la ficha, la home y las estadísticas del jugador.
- **H3.3** Como hincha, quiero ver la tabla de posiciones con platziFC resaltado.

### Épica E4 — Plantel
- **H4.1** Como hincha, quiero ver el plantel por posiciones y la ficha de cada jugador con sus estadísticas.

### Épica E5 — Comunidad y comercial
- **H5.1** Como hincha, quiero suscribirme al newsletter aceptando la política de datos.
- **H5.2** Como empresa, quiero enviar una solicitud de patrocinio y recibir confirmación.

### Épica E6 — Tienda (F4)
- **H6.1** Como hincha, quiero elegir la talla de la camiseta, agregarla al carrito y pagar con PSE o Nequi.
- **H6.2** Como sistema, solo debo marcar un pedido como pagado cuando llegue un webhook válido de Wompi, y sin duplicar si llega dos veces.
- **H6.3** Como comercial, quiero ver los pedidos pagados y cambiar su estado a "enviado" con el número de guía.

### Épica E7 — Socios (F5)
- **H7.1** Como hincha, quiero hacerme socio y llevar mi carnet digital en el celular.
- **H7.2** Como socio, quiero que mi descuento se aplique solo en la tienda.

### Épica E8 — Boletería (F6)
- **H8.1** Como hincha, quiero comprar 2 boletas para la tribuna Occidental, registrando el documento de cada asistente.
- **H8.2** Como validador, quiero escanear un QR y ver en menos de 1 s si es válido, ya usado o falso.
- **H8.3** Como taquilla, quiero ver en vivo cuántas boletas se han vendido e ingresado por localidad.

**Definition of Done (DoD):** código en `main` vía PR · CI en verde · pruebas de la lógica de dominio · accesible por teclado · probado en móvil · contenido administrable desde `/admin` (si aplica) · tabla nueva con RLS y su prueba · documentación o ADR actualizados si hubo una decisión.

---

## 16. Estrategia de calidad y pruebas

| Nivel | Herramienta | Qué se prueba | Cobertura objetivo |
|---|---|---|---|
| Estático | TypeScript estricto, ESLint | Tipos y errores comunes | 100 % del código |
| Unitarias | Vitest | `modules/*`: precios, cupones, máquina de estados, firma de QR, formateo COP y fechas | ≥ 80 % en `modules/` |
| Integración | Vitest contra el proyecto Supabase **dev** (datos de prueba con prefijo y limpieza al final) | Server Actions, funciones SQL, webhook de Wompi (firma válida e inválida, duplicados), inventario concurrente, expiración de reservas | Todos los flujos de dinero |
| Seguridad de datos (RLS) | Vitest + `supabase-js` con clientes anónimo, hincha y staff por rol | Cada celda de la matriz de §12.4.2 (permitido y denegado) más `db-audit` (ninguna tabla sin RLS) | 100 % de las tablas de `public` |
| E2E | Playwright | Navegación del MVP, checkout en sandbox, compra de boleta, validación de QR | Flujos críticos |
| Accesibilidad | axe (Playwright) + Lighthouse CI | WCAG AA | Sin errores críticos |
| Rendimiento | Lighthouse CI, Vercel Speed Insights | Core Web Vitals | ≥ 90 |
| Carga | k6 | Apertura de boletería (p. ej. 500 usuarios concurrentes) | p95 < 1 s, 0 sobreventas |
| Manual | Checklist | Dispositivos reales y día de partido | Antes de cada fase |

---

## 17. DevOps, entornos y despliegue

| Entorno | URL | Base de datos | Pasarela | Uso |
|---|---|---|---|---|
| Local | `localhost:3000` | Proyecto Supabase **`platzifc-dev`** (nube) | Wompi sandbox | Desarrollo |
| Preview | `*.vercel.app` por PR | Proyecto Supabase **`platzifc-dev`** | Wompi sandbox | Revisión |
| Producción | `platzifc.co` | Proyecto Supabase **`platzifc-prod`** (plan Pro antes del lanzamiento) | Wompi producción | Público |

- **Sin Docker:** no se ejecuta `supabase start` ni ningún servicio local. Se usan comandos de la CLI que trabajan contra proyectos remotos:
  - `supabase migration new` para crear migraciones.
  - `supabase db push` para aplicarlas.
  - `supabase gen types typescript --project-id` para generar los tipos.
  - Los comandos que necesitan una base de sombra local (`supabase db diff`, `db reset`) **no se usan**: las migraciones se escriben a mano.
- **Migraciones:**
  - Versionadas en `supabase/migrations/`.
  - En cada PR, el CI las aplica al proyecto dev y corre `db-audit` y las pruebas de RLS.
  - Al hacer merge a `main`, el workflow `migrate-prod.yml` las aplica a producción.
  - Deben ser compatibles hacia atrás (*expand / contract*).
- **Conexión desde CI:** usar la cadena del **Session pooler** de Supabase (IPv4), porque los runners de GitHub no siempre tienen IPv6.
- **Variables de entorno** documentadas en `.env.example` y validadas al arrancar (`src/lib/env.ts`). La clave secreta de Supabase nunca lleva el prefijo `NEXT_PUBLIC_`.
- **Backups:**
  - Backups diarios de Supabase Pro en producción, con PITR opcional.
  - `pg_dump` semanal cifrado hacia un almacenamiento externo (GitHub Actions).
- **Pausa del plan gratuito:** los proyectos gratuitos de Supabase se pausan tras unos días sin actividad. Se acepta para dev, pero **producción debe estar en plan Pro**.
- **Runbook "día de partido":** monitoreo de Sentry, contacto de soporte de Wompi, procedimiento de contingencia si la validación QR falla (lista impresa o modo sin conexión).
- **Feature flags** sencillos (en `site-settings`) para activar tienda, socios y boletería sin redesplegar.

---

## 18. Costos estimados de operación

> Valores aproximados en USD/mes. **Verifica los precios vigentes** de cada proveedor; cambian con frecuencia.

| Servicio | MVP | Con comercio activo | Nota |
|---|---|---|---|
| Dominio `.co` | ~1–3 (anual prorrateado) | ~1–3 | |
| Vercel | 0 (Hobby) → **20 (Pro)** | 20+ | El plan Hobby no permite uso comercial: pasar a Pro antes de vender |
| Supabase dev (DB + Auth + Storage) | 0 | 0 | Plan gratuito (se pausa por inactividad) |
| Supabase prod (DB + Auth + Storage) | 0 antes del lanzamiento → **25 (Pro)** | 25+ | Pro: sin pausas, backups diarios y más Storage; el uso extra se cobra aparte |
| Resend (email) | 0 | 0–20 | Plan gratuito con límite diario |
| Sentry | 0 | 0–26 | |
| Wompi | Sin mensualidad | % + valor fijo por transacción | Revisar la tarifa vigente |
| Factura electrónica | — | ~10–40 | Según el proveedor y el volumen de documentos |
| **Total aproximado** | **~0–50** (Pro de Vercel y Supabase al lanzar) | **~75–160 + comisiones** | |

---

## 19. Riesgos y mitigaciones

| # | Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|---|
| R1 | Un solo desarrollador: si se enferma o le falta tiempo, todo se detiene | Alta | Alto | Alcance MVP estricto, documentación (`CLAUDE.md`, ADRs, runbooks), servicios gestionados, uso de asistentes de IA |
| R2 | El MVP no está listo para el debut | Media | Alto | Empezar ya, recortar "Should/Could", plan B: landing de una página con próximo partido y redes |
| R3 | Nadie del club carga contenido | Media | Alto | Designar un responsable en F0, capacitación, plantillas de noticia y un admin fácil de usar |
| R4 | Retrasos en la aprobación de la pasarela o la facturación | Media | Alto | Iniciar los trámites en F2 (necesitan NIT, RUT y cámara de comercio) |
| R5 | Fallas o sobreventa en la boletería el día del partido | Media | Crítico | Solución puente con un operador externo en la primera temporada, prueba de carga, ensayo en un amistoso, modo sin conexión |
| R6 | Incumplimiento normativo (datos o consumidor) | Baja | Alto | Revisión legal antes de F4, checklist de §9 |
| R7 | Curva de aprendizaje del stack (SQL, RLS, Auth) y esfuerzo extra de construir el admin propio | Alta | Medio | Ruta de aprendizaje (§21), plantillas de política (§12.4.4), kit de admin reutilizable desde el primer CRUD, construir por partes pequeñas |
| R8 | Fraude o bots en compras | Baja | Medio | Turnstile, rate limiting, límites por documento, antifraude de la pasarela |
| R9 | Picos de tráfico (derbi, ascenso) | Baja | Medio | Contenido estático en CDN, colas de reserva, plan Pro |
| R10 | RLS mal configurado expone datos personales o permite escrituras indebidas | Media | Crítico | Política de §12.4 (denegar por defecto, grants explícitos), `db-audit` en CI, pruebas de la matriz, Security Advisor sin alertas, clave secreta solo en servidor |
| R11 | Pruebas y desarrollo comparten el proyecto dev y se ensucian los datos | Media | Bajo | Datos de prueba con prefijo y limpieza, seed idempotente, opción de un proyecto `platzifc-test` si crece el equipo |

---

## 20. Decisiones pendientes

| # | Decisión | Responsable | Fecha límite sugerida |
|---|---|---|---|
| D1 | **Fecha exacta del debut** y calendario del primer torneo | Directiva | Antes de F1 |
| D2 | Estadio sede (p. ej. Estadio Metropolitano de Techo u otro), aforo autorizado y localidades | Directiva / Operaciones | Antes de F2 |
| D3 | Nombre de dominio definitivo y handles de redes | Directiva / Desarrollador | F0 |
| D4 | Responsable de contenidos y prensa | Directiva | F0 |
| D5 | ¿Boletería propia desde el inicio o **operador externo** durante la primera temporada? (recomendado: externo y luego propia en F6) | Directiva / Arquitecto | Antes de F4 |
| D6 | Pasarela definitiva (Wompi recomendada) y proveedor de factura electrónica | Gerencia financiera | F2 |
| D7 | Logística de la tienda: inventario propio vs. bajo demanda; operador de envíos (Servientrega, Coordinadora, Interrapidísimo, etc.) | Comercial | Antes de F4 |
| D8 | Precios y beneficios de los planes de socio | Comercial / Directiva | Antes de F5 |
| D9 | Proveedor de datos deportivos (resultados y tablas automáticas) vs. carga manual | Desarrollador | F7 |
| D10 | Presupuesto mensual de infraestructura (ver §18) | Gerencia | F0 |

---

## 21. Ruta de aprendizaje sugerida

Como estás aprendiendo, cada fase trae su propio aprendizaje. Estudia "justo a tiempo", antes de empezar cada fase:

| Antes de… | Aprende | Practica con |
|---|---|---|
| F1 | Git y GitHub (ramas, PRs), TypeScript básico, React (componentes, props, estado) | Configurar el repositorio y el CI |
| F2 | Next.js App Router (Server Components, rutas dinámicas, `generateMetadata`, ISR), Tailwind CSS | Páginas de noticias y plantel |
| F1 | Supabase: SQL básico de Postgres, migraciones, Auth con `@supabase/ssr`, **Row Level Security** y políticas | Migración de `profiles` y `user_roles` |
| F2 | Formularios con React Hook Form + Zod, Server Actions, TanStack Table, Tiptap, Supabase Storage | Admin de noticias y plantel |
| F3 | SEO técnico, Core Web Vitals, accesibilidad web básica | Auditoría con Lighthouse |
| F4 | Server Actions, autenticación, bases de datos relacionales y transacciones, webhooks, seguridad web (OWASP) | Checkout con Wompi sandbox |
| F5 | Cron jobs, emails transaccionales, firma criptográfica (HMAC/JWT) | Carnet con QR |
| F6 | Concurrencia y bloqueos en Postgres, PWA y Service Workers, pruebas de carga | Reservas de boletas y validador |

**Recomendaciones:**
- Escribe **cada tabla junto con su RLS** en la misma migración (plantillas de §12.4.4). Nunca dejes "lo de seguridad para después".
- Construye el **kit del admin** (tabla, formulario, selector de medios) en el primer CRUD y reutilízalo en los demás.
- Construye por **rebanadas verticales**: una funcionalidad completa (migración con RLS → admin → página → prueba) antes de empezar la siguiente.
- Mantén `CLAUDE.md` y este documento actualizados para que los asistentes de IA tengan contexto preciso del proyecto.

---

## 22. Glosario

| Término | Definición |
|---|---|
| **DIMAYOR** | División Mayor del Fútbol Colombiano, organizadora de las ligas profesionales |
| **Primera B / Torneo de Ascenso** | Segunda categoría del fútbol profesional colombiano |
| **MVP** | Producto mínimo viable: la versión más pequeña que aporta valor real |
| **Supabase** | Plataforma *backend as a service* sobre PostgreSQL: base de datos, autenticación, almacenamiento de archivos, cron y tiempo real |
| **RLS (Row Level Security)** | Seguridad a nivel de fila de PostgreSQL: políticas que deciden qué filas puede leer o modificar cada usuario |
| **Migración** | Archivo SQL versionado que cambia el esquema de la base de datos de forma reproducible |
| **SSG / ISR** | Generación estática / regeneración estática incremental de páginas en Next.js |
| **Webhook** | Notificación HTTP que un servicio externo (p. ej. Wompi) envía a nuestro servidor cuando ocurre un evento |
| **Idempotencia** | Propiedad de una operación que produce el mismo resultado aunque se ejecute varias veces |
| **PSE** | Pagos Seguros en Línea: débito desde cuentas bancarias colombianas |
| **ADR** | Architecture Decision Record: documento corto que registra una decisión técnica y su porqué |
| **PWA** | Progressive Web App: aplicación web instalable y con capacidades sin conexión |
| **Core Web Vitals** | Métricas de experiencia de Google: LCP (carga), INP (interactividad), CLS (estabilidad visual) |
| **Habeas Data** | Derecho constitucional a conocer, actualizar y rectificar los datos personales |

---

### Próximos pasos inmediatos
1. Validar este documento con la directiva de platziFC y resolver **D1–D4**.
2. Arrancar **F0**: dominio, redes y brief de marca.
3. Crear los proyectos `platzifc-dev` y `platzifc-prod` en Supabase, el proyecto Next.js en el repositorio y el tablero de GitHub Projects con las épicas de §15.
4. Iniciar desde ya los trámites de la pasarela de pagos y la facturación electrónica (tardan semanas).
