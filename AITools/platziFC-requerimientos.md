# platziFC — Documento de Requerimientos, Arquitectura y Plan de Trabajo

| Campo | Valor |
|---|---|
| Proyecto | Sitio web oficial de **platziFC** |
| Club | Equipo de fútbol profesional, Bogotá D.C., Colombia |
| Competencia | Segunda categoría del fútbol profesional colombiano (Torneo de Primera B – DIMAYOR) |
| Versión del documento | 1.0 |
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

- **Fase MVP (unas 10 semanas):** sitio de contenidos rápido, bien posicionado en buscadores y editable sin código (noticias, plantel, calendario, resultados, tabla, club y patrocinadores), más captación de hinchas con newsletter.
- **Fases de monetización (en orden de complejidad creciente):** Tienda → Socios → Boletería. Cada fase reutiliza lo que construyó la anterior: pagos, cuentas de usuario y notificaciones.

**Stack recomendado:** Next.js (App Router, TypeScript) + **Payload CMS** (CMS headless que se instala dentro de la misma app de Next.js) + PostgreSQL + Tailwind CSS, desplegado en Vercel. Para cobrar se usa una pasarela colombiana (**Wompi** como opción principal), con PSE, tarjetas, Nequi y Bancolombia.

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
| S2 | El club nombra a alguien de prensa/comunicaciones que carga contenido en el CMS | Sin contenido, el sitio no aporta valor |
| S3 | No hay API oficial pública de datos de la Primera B; resultados y tablas se cargan a mano en el CMS | Se puede integrar un proveedor de datos después (ver §20) |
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

### 4.2 Roles internos (CMS / backoffice)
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
└── /admin                          Panel del CMS (Payload)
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
| RF-HOM-06 | Los bloques de la home se ordenan y activan desde el CMS (page builder por bloques) | S |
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
| RF-MAT-06 | Tabla de posiciones cargada desde el CMS (manual al inicio) y lista para integración externa | M |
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
| RF-ACC-01 | Registro e inicio de sesión con email y contraseña, más login con Google | M |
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
| RF-SHP-06 | Cálculo de envío por zona (tabla configurable en el CMS) | M |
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
| RF-ADM-01 | Panel de administración (Payload Admin) con roles y permisos por colección (ver §4.2) | M |
| RF-ADM-02 | Biblioteca de medios con recorte, texto alternativo obligatorio y optimización automática | M |
| RF-ADM-03 | Historial de versiones y restauración de contenido | S |
| RF-ADM-04 | Configuración global: redes sociales, datos de contacto, SEO por defecto y banner de alerta | M |
| RF-ADM-05 | Bitácora de auditoría de acciones sensibles (pedidos, reembolsos, boletas) | S |

---

## 8. Requerimientos no funcionales

| ID | Categoría | Requerimiento |
|---|---|---|
| RNF-01 | Rendimiento | LCP < 2,5 s, INP < 200 ms, CLS < 0,1 en móvil 4G (p75). Lighthouse ≥ 90 en todas las categorías |
| RNF-02 | Rendimiento | Páginas de contenido estáticas o con ISR (revalidación por evento desde el CMS). Imágenes en AVIF/WebP con `next/image` |
| RNF-03 | Escalabilidad | Aguantar picos de 50× el tráfico normal en apertura de boletería y días de partido (CDN + colas de reserva) |
| RNF-04 | Disponibilidad | 99,5 % mensual; 99,9 % durante ventanas de venta de boletería |
| RNF-05 | Mobile‑first | Diseño pensado primero para pantallas de 360 px; más del 80 % del tráfico esperado es móvil |
| RNF-06 | Accesibilidad | WCAG 2.2 nivel AA: contraste, navegación por teclado, `alt` obligatorio, foco visible, formularios etiquetados |
| RNF-07 | SEO | Metadatos por página, sitemap.xml, robots.txt, URLs limpias en español, schema.org (`SportsTeam`, `SportsEvent`, `NewsArticle`, `Product`, `Person`), Open Graph |
| RNF-08 | Seguridad | OWASP Top 10, cabeceras de seguridad (CSP, HSTS), validación con Zod en servidor, protección CSRF, rate limiting en login, formularios y checkout, CAPTCHA (Cloudflare Turnstile) |
| RNF-09 | Seguridad | Ningún dato de tarjeta pasa por nuestros servidores (PCI DSS delegado en la pasarela) |
| RNF-10 | Seguridad | Secretos solo en variables de entorno; firma HMAC de webhooks y de QR; contraseñas con hash (bcrypt/argon2) |
| RNF-11 | Privacidad | Banner de cookies con consentimiento granular; analítica sin datos personales hasta que haya consentimiento |
| RNF-12 | Zona horaria y formato | Todas las fechas se guardan en UTC y se muestran en `America/Bogota`; moneda COP sin decimales (`$ 120.000`); formato `es-CO` |
| RNF-13 | Mantenibilidad | TypeScript estricto, ESLint + Prettier, convención de commits, ADRs para decisiones relevantes |
| RNF-14 | Observabilidad | Registro de errores (Sentry), logs estructurados y alertas para pagos fallidos o webhooks rechazados |
| RNF-15 | Respaldo | Backups diarios automáticos de la base de datos con retención de 7–30 días; prueba de restauración trimestral |
| RNF-16 | Internacionalización | Textos de interfaz centralizados para poder agregar inglés en el futuro sin refactorizar |
| RNF-17 | Usabilidad del CMS | Un editor sin conocimientos técnicos publica una noticia completa en ≤ 10 minutos |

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
| Framework web | **Next.js 15+** (App Router, React Server Components, TypeScript) | SEO, rendimiento (SSG/ISR), ecosistema enorme y mucho material de aprendizaje |
| CMS headless | **Payload CMS 3** | Se instala **dentro** de la misma app de Next.js: un solo repositorio y un solo despliegue. Escrito en TypeScript, usa PostgreSQL, incluye autenticación, roles, versiones, biblioteca de medios y API REST/GraphQL/Local. Ideal para un desarrollador solo |
| Base de datos | **PostgreSQL** (Neon o Supabase) | Relacional: pedidos, inventario y boletas necesitan transacciones ACID |
| ORM / acceso | Adaptador Postgres de Payload (Drizzle por debajo) | Esquema tipado y migraciones |
| Estilos | **Tailwind CSS** + **shadcn/ui** | Productividad, design tokens y componentes accesibles |
| Validación | **Zod** | Esquemas compartidos entre cliente y servidor |
| Medios | Vercel Blob o Cloudinary / S3 | CDN y transformaciones de imagen |
| Email | **Resend** + React Email | Correos transaccionales con plantillas en React |
| Pagos | **Wompi** (alternativas: PayU, Mercado Pago) | Opera en Colombia con PSE, Nequi y Bancolombia; buena documentación |
| Facturación | Proveedor tecnológico DIAN con API (Alegra, Siigo, etc.) | Obligación legal |
| Hosting | **Vercel** | Despliegue nativo de Next.js, previews por PR y CDN global |
| Tareas programadas | Vercel Cron Jobs | Expirar reservas, recordatorios de renovación y conciliación |
| Anti‑bots | Cloudflare Turnstile | CAPTCHA gratuito y amigable |
| Analítica | Vercel Analytics + GA4 (o PostHog) | Tráfico y embudos de conversión |
| Errores | **Sentry** | Captura de errores en el front y el back |
| Pruebas | Vitest + Testing Library + Playwright | Pruebas unitarias, de componentes y E2E |
| CI/CD | GitHub Actions + Vercel | Lint, tipos, pruebas y despliegue automático |

> **ADR‑001:** Se elige Payload en lugar de Sanity o Strapi porque Sanity guarda el contenido en su nube (habría que montar aparte la base transaccional para pedidos y boletas) y Strapi exige desplegar y mantener un segundo servidor. Payload unifica contenido, usuarios y comercio en un solo Postgres y un solo despliegue: menos piezas que operar para una persona sola.

### 11.2 Diagrama de arquitectura

```mermaid
flowchart LR
    subgraph Cliente
        U[Hincha<br/>navegador móvil/desktop]
        V[PWA Validador<br/>en puerta]
        E[Editor / Admin]
    end

    subgraph Vercel["Vercel (CDN + Serverless)"]
        N[Next.js App Router<br/>páginas SSG/ISR + Server Actions]
        P[Payload CMS<br/>/admin + API]
        W[Route Handlers<br/>/api/webhooks/*]
        C[Cron Jobs]
    end

    DB[(PostgreSQL<br/>Neon/Supabase)]
    S3[(Almacenamiento de medios<br/>Blob/Cloudinary)]
    PG[Wompi<br/>Pasarela de pagos]
    FE[Proveedor<br/>Factura electrónica DIAN]
    EM[Resend<br/>Email]
    SE[Sentry / Analytics]

    U --> N
    V --> N
    E --> P
    N <--> P
    P <--> DB
    P <--> S3
    N -- checkout --> PG
    PG -- webhook firmado --> W
    W --> DB
    W --> FE
    W --> EM
    C --> DB
    C --> EM
    N --> SE
```

### 11.3 Principios de arquitectura
1. **Monolito modular:** una sola app de Next.js organizada por **módulos de dominio** (`content`, `matches`, `shop`, `membership`, `ticketing`, `payments`, `notifications`). Más simple que microservicios y fácil de dividir después si hace falta.
2. **El servidor es la fuente de verdad:** precios, inventario y estados se calculan en el servidor; el cliente nunca envía precios.
3. **Pagos dirigidos por eventos:** `Orden creada (pendiente)` → redirección a Wompi → **webhook** `transaction.updated` → verificar la firma → transición idempotente del estado → efectos (factura, email, emisión de boleta o membresía).
4. **Contenido estático, comercio dinámico:** las páginas de contenido se generan estáticas o con ISR y se revalidan con *hooks* `afterChange` de Payload; carrito, checkout y cuenta se renderizan dinámicamente.
5. **Abstracciones en los bordes:** `PaymentProvider`, `InvoiceProvider` y `EmailProvider` como interfaces, para cambiar de proveedor sin tocar el dominio.

### 11.4 Flujo de compra (tienda, membresía y boleta comparten el mismo patrón)

```mermaid
sequenceDiagram
    actor H as Hincha
    participant APP as Next.js (Server Action)
    participant DB as PostgreSQL
    participant WP as Wompi
    participant WH as Webhook Handler
    participant FE as Factura DIAN
    participant EM as Email

    H->>APP: Confirmar checkout
    APP->>DB: Crear Order(PENDING) + reservar inventario (TTL 10 min)
    APP->>WP: Generar referencia + firma de integridad
    APP-->>H: Redirigir a Wompi Checkout
    H->>WP: Pagar (PSE / tarjeta / Nequi)
    WP-->>H: Redirigir a /checkout/resultado (solo informativo)
    WP->>WH: POST evento transaction.updated
    WH->>WH: Verificar checksum + idempotencia
    alt APPROVED
        WH->>DB: Order → PAID, confirmar inventario
        WH->>FE: Emitir factura electrónica
        WH->>EM: Confirmación + boleta/carnet con QR
    else DECLINED / ERROR / VOIDED
        WH->>DB: Order → FAILED, liberar inventario
        WH->>EM: Notificar pago rechazado
    end
```

### 11.5 Seguridad de QR (boletas y carnet)
- El QR contiene un **token firmado** (JWT compacto o HMAC‑SHA256) con `ticketId`, `matchId` y `exp`, nunca datos personales.
- La validación en puerta consulta el servidor y marca la boleta como `USED` en una transacción atómica, para evitar doble ingreso.
- Modo de respaldo: la PWA descarga antes del partido la lista de boletas válidas (solo hashes) para validar sin conexión y sincroniza después.

---

## 12. Modelo de datos

### 12.1 Colecciones principales (Payload)

| Dominio | Colecciones |
|---|---|
| Contenido | `posts`, `categories`, `tags`, `pages`, `media`, `galleries`, `press-releases` |
| Club | `players`, `staff`, `sponsors`, `venues` (estadios) |
| Competencia | `seasons`, `competitions`, `teams` (rivales), `matches`, `match-events`, `standings` |
| Comunidad | `newsletter-subscribers`, `contact-messages`, `sponsor-leads` |
| Usuarios | `users` (admins/staff con roles), `customers` (hinchas con cuenta) |
| Tienda | `products`, `product-variants`, `product-categories`, `carts`, `orders`, `order-items`, `coupons`, `shipping-zones` |
| Pagos | `payments` (transacciones), `webhook-events` (registro de idempotencia), `invoices` |
| Socios | `membership-plans`, `memberships` |
| Boletería | `ticketed-events`, `sections` (localidades), `ticket-types`, `reservations`, `tickets`, `scans` |
| Globals | `site-settings`, `header`, `footer`, `seo-defaults`, `alert-banner` |

### 12.2 Diagrama entidad‑relación (simplificado)

```mermaid
erDiagram
    SEASON ||--o{ COMPETITION : contiene
    COMPETITION ||--o{ MATCH : programa
    VENUE ||--o{ MATCH : "se juega en"
    TEAM ||--o{ MATCH : "rival de"
    MATCH ||--o{ MATCH_EVENT : registra
    PLAYER ||--o{ MATCH_EVENT : protagoniza
    COMPETITION ||--o{ STANDING : tiene
    POST }o--o{ PLAYER : menciona
    POST }o--o{ MATCH : relaciona

    CUSTOMER ||--o{ ORDER : realiza
    ORDER ||--|{ ORDER_ITEM : contiene
    PRODUCT ||--|{ PRODUCT_VARIANT : tiene
    PRODUCT_VARIANT ||--o{ ORDER_ITEM : "vendido como"
    ORDER ||--o{ PAYMENT : "pagado con"
    ORDER ||--o| INVOICE : factura

    MEMBERSHIP_PLAN ||--o{ MEMBERSHIP : define
    CUSTOMER ||--o{ MEMBERSHIP : posee
    ORDER ||--o| MEMBERSHIP : origina

    MATCH ||--o| TICKETED_EVENT : "a la venta como"
    TICKETED_EVENT ||--|{ SECTION : "localidades"
    SECTION ||--|{ TICKET_TYPE : precios
    TICKET_TYPE ||--o{ TICKET : emite
    ORDER ||--o{ TICKET : origina
    TICKET ||--o{ SCAN : "validado en"
```

### 12.3 Reglas de integridad clave
- **Inventario:** se decrementa con `UPDATE ... WHERE stock >= qty` dentro de una transacción; las reservas expiran con un cron.
- **Órdenes:** máquina de estados explícita; solo el webhook puede pasar una orden a `PAID`.
- **Montos:** se guardan como enteros en centavos de COP (`amount_in_cents`), igual que espera Wompi.
- **Boletas:** índice único `(ticketed_event_id, attendee_document)` cuando aplique el límite por documento.

---

## 13. Estructura del proyecto

Un solo repositorio (Next.js + Payload). Estructura propuesta:

```
platziFC/
├── AITools/                              # Documentación y prompts para trabajar con IA
│   └── platziFC-requerimientos.md        # Este documento
├── docs/
│   ├── adr/                              # Architecture Decision Records (ADR-001-cms.md, …)
│   ├── brand/                            # Manual de marca, logos fuente
│   ├── legal/                            # Borradores de políticas (revisados por abogado)
│   └── runbooks/                         # Procedimientos: día de partido, incidentes de pago, restauración de backup
├── public/
│   ├── favicon.ico
│   ├── icons/                            # Íconos PWA
│   └── og/                               # Imágenes Open Graph por defecto
├── src/
│   ├── app/
│   │   ├── (frontend)/                   # Sitio público
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx                  # Home
│   │   │   ├── noticias/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/page.tsx
│   │   │   ├── plantel/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/page.tsx
│   │   │   ├── partidos/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/page.tsx
│   │   │   ├── tabla-de-posiciones/page.tsx
│   │   │   ├── club/[slug]/page.tsx
│   │   │   ├── patrocinadores/page.tsx
│   │   │   ├── prensa/page.tsx
│   │   │   ├── contacto/page.tsx
│   │   │   ├── legal/[slug]/page.tsx
│   │   │   ├── tienda/                   # F4
│   │   │   ├── carrito/page.tsx          # F4
│   │   │   ├── checkout/                 # F4 (page + resultado)
│   │   │   ├── socios/                   # F5
│   │   │   ├── boleteria/                # F6
│   │   │   ├── (auth)/                   # ingresar, registro, recuperar
│   │   │   └── mi-cuenta/                # Área privada (middleware de sesión)
│   │   ├── (validador)/                  # F6 – PWA de validación en puerta
│   │   │   └── validar/page.tsx
│   │   ├── (payload)/                    # Generado por Payload: /admin y /api
│   │   │   ├── admin/[[...segments]]/page.tsx
│   │   │   └── api/[...slug]/route.ts
│   │   ├── api/
│   │   │   ├── webhooks/wompi/route.ts
│   │   │   ├── revalidate/route.ts
│   │   │   └── cron/                     # expire-reservations, membership-reminders
│   │   ├── sitemap.ts
│   │   ├── robots.ts
│   │   └── not-found.tsx
│   │
│   ├── payload/                          # Configuración del CMS
│   │   ├── collections/                  # Una carpeta por colección (Posts, Players, Matches, Orders, …)
│   │   ├── globals/                      # SiteSettings, Header, Footer, AlertBanner
│   │   ├── blocks/                       # Bloques del page builder (Hero, NewsGrid, SponsorStrip…)
│   │   ├── access/                       # Reglas de acceso por rol (isAdmin, isEditor, isOwner…)
│   │   ├── hooks/                        # revalidatePath, slugify, auditLog
│   │   └── fields/                       # Campos reutilizables (slug, seo, money)
│   ├── payload.config.ts
│   │
│   ├── modules/                          # Lógica de dominio (independiente de la UI)
│   │   ├── content/                      # queries de noticias, páginas
│   │   ├── matches/                      # calendario, tabla, estadísticas
│   │   ├── shop/                         # carrito, precios, cupones, envío
│   │   ├── membership/                   # planes, emisión de carnet, renovaciones
│   │   ├── ticketing/                    # aforos, reservas, emisión y validación de QR
│   │   ├── payments/
│   │   │   ├── payment-provider.ts       # Interfaz
│   │   │   ├── wompi/                    # Implementación + verificación de firma
│   │   │   └── order-state-machine.ts
│   │   ├── invoicing/                    # Interfaz + proveedor DIAN
│   │   └── notifications/                # Envío de emails + plantillas React Email
│   │
│   ├── components/
│   │   ├── ui/                           # shadcn/ui (button, card, dialog…)
│   │   ├── layout/                       # Header, Footer, Nav, AlertBanner
│   │   ├── blocks/                       # Render de bloques del CMS
│   │   ├── match/                        # MatchCard, Scoreboard, Countdown, LineUp
│   │   ├── player/                       # PlayerCard, PlayerStats
│   │   ├── shop/                         # ProductCard, CartDrawer, VariantPicker
│   │   └── common/                       # SEO, ShareButtons, RichText, Image
│   │
│   ├── lib/                              # Utilidades transversales
│   │   ├── env.ts                        # Validación de variables de entorno con Zod
│   │   ├── format.ts                     # COP, fechas America/Bogota
│   │   ├── seo.ts                        # Generadores de metadata + JSON-LD
│   │   ├── auth.ts
│   │   ├── rate-limit.ts
│   │   └── qr.ts                         # Firma y verificación de tokens QR
│   ├── i18n/
│   │   └── es.ts                         # Textos de UI (listo para agregar en.ts)
│   └── styles/
│       └── globals.css                   # Tailwind + design tokens
│
├── tests/
│   ├── unit/                             # Vitest: modules/*
│   ├── integration/                      # Webhooks, máquina de estados, inventario
│   └── e2e/                              # Playwright: navegación, checkout, validación QR
├── .github/
│   ├── workflows/ci.yml                  # lint + typecheck + test + build
│   └── pull_request_template.md
├── .env.example
├── .eslintrc / eslint.config.mjs
├── .prettierrc
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── vitest.config.ts
├── playwright.config.ts
├── package.json
├── CLAUDE.md                             # Contexto del proyecto para asistentes de IA
└── README.md
```

### 13.1 Convenciones
- **Rutas y slugs** en español; **código** (variables, funciones, carpetas técnicas) en inglés.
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
    F2 MVP de contenidos           :f2, after f1, 35d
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
**Objetivo:** un esqueleto desplegado en producción, con calidad automatizada.
- Crear el repositorio y el proyecto con la plantilla oficial de Payload + Next.js.
- Configurar TypeScript estricto, ESLint, Prettier, Tailwind y shadcn/ui.
- Base de datos Postgres (Neon), almacenamiento de medios y variables de entorno validadas con Zod.
- CI en GitHub Actions (lint, typecheck, test, build) y despliegue en Vercel con previews por PR.
- Sentry, Vercel Analytics, `CLAUDE.md` y ADR‑001.
- Layout base: Header, Footer, design tokens y página 404.
- **Criterio de salida:** `main` se despliega solo; `/admin` funciona con un usuario administrador.

### F2 — MVP de contenidos (5 semanas, unos 2,5 sprints)
| Sprint | Entregables |
|---|---|
| S1 | Colecciones `posts`, `categories`, `media`, `pages`; listado y detalle de noticias; RichText; SEO por página |
| S2 | `players`, `staff`, `seasons`, `competitions`, `teams`, `venues`, `matches`; páginas de plantel, ficha de jugador, calendario y ficha de partido |
| S3 | Home con bloques (próximo partido con cuenta regresiva, resultados, noticias, patrocinadores); tabla de posiciones; páginas del club; patrocinadores; contacto; newsletter; banner de cookies; páginas legales; sitemap, robots y JSON‑LD |
- **Criterio de salida:** todos los "Must" del MVP en §5, Lighthouse ≥ 90 y pruebas E2E de navegación pasando.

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

**Definition of Done (DoD):** código en `main` vía PR · CI en verde · pruebas de la lógica de dominio · accesible por teclado · probado en móvil · contenido administrable desde el CMS (si aplica) · documentación o ADR actualizados si hubo una decisión.

---

## 16. Estrategia de calidad y pruebas

| Nivel | Herramienta | Qué se prueba | Cobertura objetivo |
|---|---|---|---|
| Estático | TypeScript estricto, ESLint | Tipos y errores comunes | 100 % del código |
| Unitarias | Vitest | `modules/*`: precios, cupones, máquina de estados, firma de QR, formateo COP y fechas | ≥ 80 % en `modules/` |
| Integración | Vitest + Postgres de prueba | Webhook de Wompi (firma válida e inválida, duplicados), inventario concurrente, expiración de reservas | Todos los flujos de dinero |
| E2E | Playwright | Navegación del MVP, checkout en sandbox, compra de boleta, validación de QR | Flujos críticos |
| Accesibilidad | axe (Playwright) + Lighthouse CI | WCAG AA | Sin errores críticos |
| Rendimiento | Lighthouse CI, Vercel Speed Insights | Core Web Vitals | ≥ 90 |
| Carga | k6 | Apertura de boletería (p. ej. 500 usuarios concurrentes) | p95 < 1 s, 0 sobreventas |
| Manual | Checklist | Dispositivos reales y día de partido | Antes de cada fase |

---

## 17. DevOps, entornos y despliegue

| Entorno | URL | Base de datos | Pasarela | Uso |
|---|---|---|---|---|
| Local | `localhost:3000` | Postgres local (Docker) o rama de Neon | Wompi sandbox | Desarrollo |
| Preview | `*.vercel.app` por PR | Rama de Neon por PR | Wompi sandbox | Revisión |
| Producción | `platzifc.co` | Neon (rama main) | Wompi producción | Público |

- **Migraciones** de base de datos versionadas (Payload migrations) y aplicadas en el pipeline antes del despliegue.
- **Variables de entorno** documentadas en `.env.example` y validadas al arrancar (`src/lib/env.ts`).
- **Backups:** point‑in‑time recovery de Neon más un export semanal a almacenamiento externo.
- **Runbook "día de partido":** monitoreo de Sentry, contacto de soporte de Wompi, procedimiento de contingencia si la validación QR falla (lista impresa o modo sin conexión).
- **Feature flags** sencillos (en `site-settings`) para activar tienda, socios y boletería sin redesplegar.

---

## 18. Costos estimados de operación

> Valores aproximados en USD/mes. **Verifica los precios vigentes** de cada proveedor; cambian con frecuencia.

| Servicio | MVP | Con comercio activo | Nota |
|---|---|---|---|
| Dominio `.co` | ~1–3 (anual prorrateado) | ~1–3 | |
| Vercel | 0 (Hobby) → **20 (Pro)** | 20+ | El plan Hobby no permite uso comercial: pasar a Pro antes de vender |
| Neon / Supabase (Postgres) | 0 | 19–25 | Plan gratuito suficiente para el MVP |
| Medios (Vercel Blob / Cloudinary) | 0–5 | 5–20 | Según el volumen de fotos |
| Resend (email) | 0 | 0–20 | Plan gratuito con límite diario |
| Sentry | 0 | 0–26 | |
| Wompi | Sin mensualidad | % + valor fijo por transacción | Revisar la tarifa vigente |
| Factura electrónica | — | ~10–40 | Según el proveedor y el volumen de documentos |
| **Total aproximado** | **~0–30** | **~60–150 + comisiones** | |

---

## 19. Riesgos y mitigaciones

| # | Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|---|
| R1 | Un solo desarrollador: si se enferma o le falta tiempo, todo se detiene | Alta | Alto | Alcance MVP estricto, documentación (`CLAUDE.md`, ADRs, runbooks), servicios gestionados, uso de asistentes de IA |
| R2 | El MVP no está listo para el debut | Media | Alto | Empezar ya, recortar "Should/Could", plan B: landing de una página con próximo partido y redes |
| R3 | Nadie del club carga contenido | Media | Alto | Designar un responsable en F0, capacitación, plantillas de noticia y CMS fácil de usar |
| R4 | Retrasos en la aprobación de la pasarela o la facturación | Media | Alto | Iniciar los trámites en F2 (necesitan NIT, RUT y cámara de comercio) |
| R5 | Fallas o sobreventa en la boletería el día del partido | Media | Crítico | Solución puente con un operador externo en la primera temporada, prueba de carga, ensayo en un amistoso, modo sin conexión |
| R6 | Incumplimiento normativo (datos o consumidor) | Baja | Alto | Revisión legal antes de F4, checklist de §9 |
| R7 | Curva de aprendizaje del stack | Alta | Medio | Ruta de aprendizaje (§21), empezar con la plantilla oficial de Payload, construir por partes pequeñas |
| R8 | Fraude o bots en compras | Baja | Medio | Turnstile, rate limiting, límites por documento, antifraude de la pasarela |
| R9 | Picos de tráfico (derbi, ascenso) | Baja | Medio | Contenido estático en CDN, colas de reserva, plan Pro |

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
| F2 | Payload CMS (colecciones, campos, relaciones, access control, hooks) | Modelar `players` y `matches` |
| F3 | SEO técnico, Core Web Vitals, accesibilidad web básica | Auditoría con Lighthouse |
| F4 | Server Actions, autenticación, bases de datos relacionales y transacciones, webhooks, seguridad web (OWASP) | Checkout con Wompi sandbox |
| F5 | Cron jobs, emails transaccionales, firma criptográfica (HMAC/JWT) | Carnet con QR |
| F6 | Concurrencia y bloqueos en Postgres, PWA y Service Workers, pruebas de carga | Reservas de boletas y validador |

**Recomendaciones:**
- Usa la **plantilla oficial "website" de Payload** como punto de partida: ya trae páginas, posts, medios, SEO y bloques.
- Construye por **rebanadas verticales**: una funcionalidad completa (CMS → página → prueba) antes de empezar la siguiente.
- Mantén `CLAUDE.md` y este documento actualizados para que los asistentes de IA tengan contexto preciso del proyecto.

---

## 22. Glosario

| Término | Definición |
|---|---|
| **DIMAYOR** | División Mayor del Fútbol Colombiano, organizadora de las ligas profesionales |
| **Primera B / Torneo de Ascenso** | Segunda categoría del fútbol profesional colombiano |
| **MVP** | Producto mínimo viable: la versión más pequeña que aporta valor real |
| **CMS headless** | Sistema de gestión de contenido que expone datos por API, separado de la presentación |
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
3. Crear el repositorio con la plantilla de Payload + Next.js y el tablero de GitHub Projects con las épicas de §15.
4. Iniciar desde ya los trámites de la pasarela de pagos y la facturación electrónica (tardan semanas).
