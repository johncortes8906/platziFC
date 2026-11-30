/**
 * DATOS DE EJEMPLO — espejo de supabase/seeds/dev_seed.sql (AITools/plan-supabase.md §11).
 *
 * Existen solo para construir el front antes de conectar Supabase (T1.3).
 * Las consultas de src/modules/<dominio>/queries.ts los leen hoy; al conectar
 * la base se reemplaza el cuerpo de cada consulta por la de supabase-js y
 * este archivo se elimina. Todo nombre de equipo, persona y empresa es ficticio.
 */
import type {
  AlertBanner,
  Category,
  Competition,
  FormResult,
  LineupEntry,
  MatchDetail,
  MatchEvent,
  MatchEventKind,
  NavigationItem,
  Page,
  Player,
  PlayerPosition,
  Post,
  RichTextDoc,
  SiteSettings,
  Sponsor,
  StaffMember,
  Standing,
  Team,
  Venue,
} from "@/modules/types";
import { toBogotaParts } from "@/lib/format";

const DAY = 86_400_000;

export const doc = (...paragraphs: string[]): RichTextDoc => ({
  type: "doc",
  content: paragraphs.map((text) =>
    text.startsWith("## ")
      ? { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: text.slice(3) }] }
      : { type: "paragraph", content: [{ type: "text", text }] },
  ),
});

// ---------------------------------------------------------------- Club
export const siteSettings: SiteSettings = {
  club_name: "platziFC",
  short_name: "PFC",
  tagline: "Bogotá, nuestra casa. Nuestro fútbol.",
  social: {
    instagram: "https://instagram.com/platzifc",
    x: "https://x.com/platzifc",
    youtube: "https://youtube.com/@platzifc",
    tiktok: "https://tiktok.com/@platzifc",
  },
  contact_email: "contacto@platzifc.example",
  contact_phone: "+57 601 000 0000",
  address: "Bogotá D.C., Colombia",
  shop_enabled: false,
  membership_enabled: false,
  ticketing_enabled: false,
};

const nav = (location: NavigationItem["location"], label: string, url: string, position: number): NavigationItem => ({
  location,
  label,
  url,
  position,
  opens_new_tab: false,
});

export const navigation: NavigationItem[] = [
  nav("header", "Noticias", "/noticias", 1),
  nav("header", "Plantel", "/plantel", 2),
  nav("header", "Partidos", "/partidos", 3),
  nav("header", "Tabla", "/tabla-de-posiciones", 4),
  nav("header", "El club", "/club/historia", 5),
  nav("header", "Patrocinadores", "/patrocinadores", 6),
  nav("header", "Contacto", "/contacto", 7),
  nav("legal", "Términos y condiciones", "/legal/terminos", 1),
  nav("legal", "Tratamiento de datos", "/legal/tratamiento-de-datos", 2),
  nav("legal", "Aviso de privacidad", "/legal/aviso-de-privacidad", 3),
  nav("legal", "Política de cookies", "/legal/cookies", 4),
];

/** En el seed el banner está desactivado (is_active = false). */
export const activeAlert: AlertBanner | null = null;

export const sponsors: Sponsor[] = [
  { name: "Aliado Principal S.A.", slug: "aliado-principal", tier: "main", url: "https://example.com", position: 1 },
  { name: "Marca Oficial Ltda.", slug: "marca-oficial", tier: "official", url: "https://example.com", position: 2 },
  { name: "Cafetería del Barrio", slug: "cafeteria-del-barrio", tier: "partner", url: "https://example.com", position: 3 },
];

// ---------------------------------------------------------------- Competencia
const team = (slug: string, name: string, short_name: string, city: string, is_own_club = false): Team => ({
  id: `team-${slug}`,
  slug,
  name,
  short_name,
  city,
  is_own_club,
  crest_url: null,
});

export const teams: Record<string, Team> = Object.fromEntries(
  [
    team("platzifc", "platziFC", "PFC", "Bogotá", true),
    team("sabana-fc", "Sabana FC", "SAB", "Chía"),
    team("andino-sc", "Andino SC", "AND", "Tunja"),
    team("llanos-united", "Llanos United", "LLA", "Villavicencio"),
    team("cafetero-fc", "Cafetero FC", "CAF", "Manizales"),
    team("pacifico-atletico", "Pacífico Atlético", "PAC", "Buenaventura"),
    team("altiplano-fc", "Altiplano FC", "ALT", "Duitama"),
    team("valle-dorado", "Valle Dorado", "VAL", "Palmira"),
  ].map((t) => [t.slug, t]),
);

export const ownTeam = teams["platzifc"];

export const venue: Venue = {
  name: "Estadio Demo del Norte",
  slug: "estadio-demo-del-norte",
  address: "Calle 100 # 10-00, Bogotá",
  city: "Bogotá",
  capacity: 8000,
};

export const competition: Competition = {
  id: "comp-ascenso-2027-i",
  name: "Torneo de Ascenso 2027-I",
  slug: "torneo-ascenso-2027-i",
  stage: "Todos contra todos",
  season_name: "Temporada 2027",
};

export const standing: Standing = {
  competition,
  stage: "general",
  rows: (
    [
      ["cafetero-fc", 6, 4, 1, 1, 10, 5, "WWDWL"],
      ["platzifc", 6, 3, 2, 1, 9, 6, "DLWWD"],
      ["sabana-fc", 6, 3, 1, 2, 8, 7, "WLWDL"],
      ["andino-sc", 6, 2, 3, 1, 7, 6, "DDWLD"],
      ["altiplano-fc", 6, 2, 2, 2, 9, 9, "DWLLD"],
      ["llanos-united", 6, 2, 1, 3, 7, 9, "LWLDL"],
      ["valle-dorado", 6, 1, 2, 3, 5, 8, "LDLWD"],
      ["pacifico-atletico", 6, 0, 2, 4, 4, 12, "LLDLD"],
    ] as const
  ).map(([slug, played, won, drawn, lost, gf, ga, form], i) => ({
    position: i + 1,
    team: teams[slug],
    played,
    won,
    drawn,
    lost,
    goals_for: gf,
    goals_against: ga,
    goal_diff: gf - ga,
    points: won * 3 + drawn,
    form: form.split("") as FormResult[],
  })),
};

// ---------------------------------------------------------------- Plantel
const P = (
  full_name: string,
  nickname: string | null,
  slug: string,
  position: PlayerPosition,
  birth_date: string,
  birth_place: string,
  height_cm: number,
  foot: Player["foot"],
  shirt_number: number,
): Player => ({
  full_name,
  nickname,
  slug,
  position,
  birth_date,
  birth_place,
  height_cm,
  foot,
  shirt_number,
  nationality: "Colombia",
  portrait_url: null,
});

export const players: Player[] = [
  P("Anselmo Quiroga", null, "anselmo-quiroga", "GK", "1994-03-12", "Bogotá", 188, "right", 1),
  P("Teodoro Bejarano", null, "teodoro-bejarano", "GK", "1999-07-21", "Zipaquirá", 185, "right", 12),
  P("Ciro Almanza", null, "ciro-almanza", "GK", "2003-01-30", "Bogotá", 183, "left", 22),
  P("Rodrigo Ocampo", "Rodri", "rodrigo-ocampo", "DF", "1996-05-04", "Cali", 181, "right", 2),
  P("Fabián Sarmiento", null, "fabian-sarmiento", "DF", "1997-11-18", "Bucaramanga", 184, "left", 3),
  P("Néstor Valbuena", null, "nestor-valbuena", "DF", "1993-09-09", "Ibagué", 186, "right", 4),
  P("Julián Pedraza", null, "julian-pedraza", "DF", "2000-02-14", "Bogotá", 178, "right", 5),
  P("Mauricio Cardozo", null, "mauricio-cardozo", "DF", "1998-06-25", "Soacha", 180, "left", 13),
  P("Esteban Lozada", null, "esteban-lozada", "DF", "2002-12-02", "Bogotá", 177, "right", 15),
  P("Hernán Arbeláez", null, "hernan-arbelaez", "DF", "1995-04-17", "Pereira", 182, "right", 23),
  P("Gustavo Pinzón", "Tavo", "gustavo-pinzon", "MF", "1995-08-08", "Bogotá", 176, "right", 6),
  P("Iván Cifuentes", null, "ivan-cifuentes", "MF", "1998-10-03", "Facatativá", 174, "both", 8),
  P("Santiago Mojica", "Santi", "santiago-mojica", "MF", "1997-01-26", "Bogotá", 175, "left", 10),
  P("Leonel Tamayo", null, "leonel-tamayo", "MF", "1999-03-31", "Medellín", 178, "right", 14),
  P("Alexis Guerrero", null, "alexis-guerrero", "MF", "2001-05-19", "Bogotá", 172, "right", 16),
  P("Brayan Mendivelso", null, "brayan-mendivelso", "MF", "2004-09-11", "Chía", 173, "left", 18),
  P("Darío Escandón", null, "dario-escandon", "MF", "1996-07-07", "Bogotá", 177, "right", 21),
  P("Wilmar Ledesma", "Wil", "wilmar-ledesma", "FW", "1996-02-22", "Quibdó", 180, "right", 9),
  P("Camilo Barragán", null, "camilo-barragan", "FW", "1999-12-12", "Bogotá", 179, "right", 11),
  P("Yeison Cuéllar", null, "yeison-cuellar", "FW", "1997-06-06", "Neiva", 176, "left", 7),
  P("Óscar Rangel", null, "oscar-rangel", "FW", "2002-08-29", "Bogotá", 181, "right", 17),
  P("Mateo Villamil", null, "mateo-villamil", "FW", "2003-04-04", "Bogotá", 175, "both", 19),
];

export const staff: StaffMember[] = [
  { full_name: "Hernando Beltrán", role: "head_coach", photo_url: null, position: 1 },
  { full_name: "Marcela Rivas", role: "assistant_coach", photo_url: null, position: 2 },
  { full_name: "Pablo Echeverri", role: "goalkeeper_coach", photo_url: null, position: 3 },
  { full_name: "Dra. Natalia Cortés", role: "doctor", photo_url: null, position: 4 },
];

const byShirt = (n: number) => players.find((p) => p.shirt_number === n)!;

// ---------------------------------------------------------------- Partidos
/** Medianoche de hoy en Bogotá (UTC-5, sin horario de verano) + 20:00 + días. */
function kickoffAt(now: number, days: number): string {
  const bogotaNow = new Date(now - 5 * 3_600_000);
  const midnightUtc = Date.UTC(bogotaNow.getUTCFullYear(), bogotaNow.getUTCMonth(), bogotaNow.getUTCDate());
  return new Date(midnightUtc + 5 * 3_600_000 + 20 * 3_600_000 + days * DAY).toISOString();
}

/** YYYY-MM-DD en hora de Bogotá (regla del slug de partidos, T2.8). */
function bogotaDate(iso: string): string {
  const { year, month, day } = toBogotaParts(iso);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

const FIXTURES: [fecha: number, rival: string, home: boolean, days: number, pf: number, rv: number][] = [
  [1, "sabana-fc", true, -42, 2, 0],
  [2, "andino-sc", false, -35, 1, 1],
  [3, "llanos-united", true, -28, 3, 1],
  [4, "cafetero-fc", false, -21, 0, 2],
  [5, "pacifico-atletico", true, -14, 1, 0],
  [6, "altiplano-fc", false, -7, 2, 2],
  [7, "valle-dorado", true, 7, 0, 0],
  [8, "sabana-fc", false, 14, 0, 0],
  [9, "andino-sc", true, 21, 0, 0],
  [10, "llanos-united", false, 28, 0, 0],
  [11, "cafetero-fc", true, 35, 0, 0],
  [12, "pacifico-atletico", false, 42, 0, 0],
];

const OWN_EVENTS: [fecha: number, minute: number, kind: MatchEventKind, shirt: number][] = [
  [1, 23, "goal", 9],
  [1, 67, "goal", 11],
  [2, 55, "goal", 9],
  [3, 12, "goal", 11],
  [3, 34, "penalty_goal", 10],
  [3, 78, "goal", 7],
  [5, 88, "goal", 9],
  [6, 30, "goal", 7],
  [6, 74, "goal", 10],
  [2, 40, "yellow", 6],
  [4, 62, "yellow", 4],
  [4, 85, "red", 5],
  [6, 51, "yellow", 8],
];

const RIVAL_EVENTS: [fecha: number, minute: number, team: string, scorer: string][] = [
  [2, 80, "andino-sc", "Delantero de Andino"],
  [3, 90, "llanos-united", "Extremo de Llanos"],
  [4, 18, "cafetero-fc", "Volante de Cafetero"],
  [4, 71, "cafetero-fc", "Delantero de Cafetero"],
  [6, 20, "altiplano-fc", "Capitán de Altiplano"],
  [6, 83, "altiplano-fc", "Delantero de Altiplano"],
];

const LINEUP_SHIRTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 17];

export function buildMatches(now: number): MatchDetail[] {
  return FIXTURES.map(([fecha, rivalSlug, home, days, pf, rv]) => {
    const rival = teams[rivalSlug];
    const finished = days < 0;
    const kickoff_at = kickoffAt(now, days);

    const events: MatchEvent[] = finished
      ? [
          ...OWN_EVENTS.filter((e) => e[0] === fecha).map(([, minute, kind, shirt]) => {
            const p = byShirt(shirt);
            return { minute, extra_minute: null, kind, team_id: ownTeam.id, player_name: p.full_name, player_slug: p.slug };
          }),
          ...RIVAL_EVENTS.filter((e) => e[0] === fecha).map(([, minute, t, scorer]) => ({
            minute,
            extra_minute: null,
            kind: "goal" as const,
            team_id: teams[t].id,
            player_name: scorer,
            player_slug: null,
          })),
        ].sort((a, b) => a.minute - b.minute)
      : [];

    const lineup: LineupEntry[] = finished
      ? [...LINEUP_SHIRTS]
          .sort((a, b) => a - b)
          .map((shirt, i) => {
            const p = byShirt(shirt);
            return {
              shirt_number: shirt,
              is_starter: i < 11,
              player: { full_name: p.full_name, slug: p.slug, position: p.position },
            };
          })
      : [];

    return {
      id: `match-${fecha}`,
      slug: `platzifc-vs-${rival.slug}-${bogotaDate(kickoff_at)}`,
      round: `Fecha ${fecha}`,
      competition,
      home_team: home ? ownTeam : rival,
      away_team: home ? rival : ownTeam,
      venue: home ? venue : null,
      kickoff_at,
      status: finished ? "finished" : "scheduled",
      home_score: finished ? (home ? pf : rv) : null,
      away_score: finished ? (home ? rv : pf) : null,
      ticket_url: null,
      preview: doc(
        `platziFC recibe la ${fecha}.ª fecha del ${competition.name} con la ilusión intacta.`,
        "Previa del partido (texto de ejemplo).",
      ),
      report: finished ? doc("Crónica del partido (texto de ejemplo).") : null,
      events,
      lineup,
    };
  });
}

// ---------------------------------------------------------------- Contenido
export const categories: Category[] = [
  { name: "Club", slug: "club" },
  { name: "Partidos", slug: "partidos" },
  { name: "Comunidad", slug: "comunidad" },
];

const POSTS: [title: string, slug: string, excerpt: string, cat: string, status: "published" | "draft", days: number, featured: boolean][] = [
  ["platziFC presenta su plantel para el torneo", "presenta-plantel-torneo", "El club presentó a los 22 jugadores que afrontarán la temporada.", "club", "published", -50, true],
  ["Así será la nueva casa del club en Bogotá", "nueva-casa-del-club", "Estadio, accesos y servicios para los hinchas.", "club", "published", -45, false],
  ["Crónica: platziFC 2-0 Sabana FC", "cronica-platzifc-sabana-fc", "Debut ganador en casa con goles de Ledesma y Barragán.", "partidos", "published", -41, false],
  ["Crónica: platziFC 3-1 Llanos United", "cronica-platzifc-llanos-united", "Triplete de ideas ofensivas en la tercera fecha.", "partidos", "published", -27, false],
  ["Abiertas las inscripciones a la escuela de fútbol", "inscripciones-escuela-futbol", "Niños y niñas de 6 a 14 años podrán inscribirse.", "comunidad", "published", -20, false],
  ["Crónica: Altiplano FC 2-2 platziFC", "cronica-altiplano-platzifc", "Empate agónico en Duitama.", "partidos", "published", -6, false],
  ["Previa: platziFC vs Valle Dorado", "previa-platzifc-valle-dorado", "Todo lo que debes saber del partido de la fecha 7.", "partidos", "published", -1, false],
  ["Anuncio programado: nueva camiseta alterna", "nueva-camiseta-alterna", "Se publicará automáticamente en unos días.", "club", "published", 5, false],
  ["Borrador: entrevista al técnico", "borrador-entrevista-tecnico", "Texto en preparación.", "club", "draft", 0, false],
];

/** Igual que la política RLS de posts para anon: status = 'published' y published_at <= now(). */
export function buildPublishedPosts(now: number): Post[] {
  return POSTS.filter(([, , , , status, days]) => status === "published" && days <= 0)
    .map(([title, slug, excerpt, cat, , days, featured]) => ({
      title,
      slug,
      excerpt,
      category: categories.find((c) => c.slug === cat) ?? null,
      hero_image_url: null,
      hero_image_alt: null,
      author_name: "Prensa platziFC",
      published_at: new Date(now + days * DAY).toISOString(),
      is_featured: featured,
      content: doc(excerpt, "Contenido de ejemplo para probar el diseño del sitio."),
    }))
    .sort((a, b) => b.published_at.localeCompare(a.published_at));
}

const PAGES: [section: Page["section"], slug: string, title: string, body: string][] = [
  ["club", "historia", "Nuestra historia", "platziFC nace en Bogotá con la ilusión de competir en el fútbol profesional colombiano. (Texto de ejemplo)"],
  ["club", "directiva", "Directiva", "Conoce a quienes dirigen el club. (Texto de ejemplo)"],
  ["club", "estadio", "El estadio", "Cómo llegar, localidades y normas de ingreso. (Texto de ejemplo)"],
  ["club", "trabaja-con-nosotros", "Trabaja con nosotros", "Vacantes y convocatorias del club. (Texto de ejemplo)"],
  ["legal", "terminos", "Términos y condiciones", "PENDIENTE DE REVISIÓN LEGAL. Texto provisional."],
  ["legal", "tratamiento-de-datos", "Política de tratamiento de datos personales", "PENDIENTE DE REVISIÓN LEGAL. Texto provisional (Ley 1581 de 2012)."],
  ["legal", "aviso-de-privacidad", "Aviso de privacidad", "PENDIENTE DE REVISIÓN LEGAL. Texto provisional."],
  ["legal", "cookies", "Política de cookies", "PENDIENTE DE REVISIÓN LEGAL. Texto provisional."],
];

export function buildPages(now: number): Page[] {
  return PAGES.map(([section, slug, title, body]) => ({
    section,
    slug,
    title,
    content: doc(body),
    published_at: new Date(now).toISOString(),
  }));
}
