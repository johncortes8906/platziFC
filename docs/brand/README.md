# Identidad visual de platziFC

platziFC usa la identidad de **Platzi**. La fuente es su sistema de diseño público, **Sinapsis**, en tema oscuro, tomado de platzi.com el 2026-11-30.

## Logotipo
- **Logo oficial de Platzi** (isotipo + wordmark):
  - Copia estática: `public/brand/platzi-logo.svg` y `public/brand/platzi-isotipo.svg`.
  - Componente: `src/components/brand/Logo.tsx`, que se pinta con `currentColor`.
- **Lockup del club:** el logo de Platzi seguido de una placa **FC** (`<ClubLogo />`).
- **Escudo:** el club no tiene escudo propio (REQ §10, F0). En su lugar se usa el isotipo sobre `primary-container` (`<TeamCrest />`).
- ⚠️ **Uso de marca:** para usar la marca Platzi en producción se necesita autorización escrita de Platzi. Si Platzi entrega un kit oficial, sus archivos reemplazan a los de `platzi-paths.ts`.

## Color (tokens en `src/app/globals.css`)
| Token | Hex | Uso |
|---|---|---|
| `--primary` | `#09E989` | Verde Platzi: CTA, enlaces, acentos, platziFC en tablas |
| `--primary-foreground` | `#033922` | Texto sobre verde |
| `--primary-container` | `#0A492E` | Fondos de marca suaves |
| `--background` | `#121413` | Fondo del sitio |
| `--card` | `#1C1F1E` | Tarjetas |
| `--foreground` | `#DCE5E4` | Texto principal |
| `--muted-foreground` | `#BEC8C9` | Texto secundario |
| `--brand-yellow` | `#FFDE17` | Empates, avisos |
| `--brand-red` | `#FC3554` | En vivo, derrotas, errores |
| `--brand-blue` | `#00B2EA` | Información |

Todos los pares texto/fondo usados cumplen **WCAG AA**; el más bajo es 5,1:1. En el código nunca se usa un hex suelto, siempre la utilidad de Tailwind (`bg-primary`, etc.).

## Tipografía (Google Fonts vía `next/font`)
- **Bricolage Grotesque:** display y títulos (`font-display` / `font-heading`).
- **Plus Jakarta Sans:** texto (`font-sans`).
- **IBM Plex Mono:** marcadores, minutos, dorsales y etiquetas (`font-mono`).

Platzi usa además Roobert, que tiene licencia comercial; aquí no se usa.
