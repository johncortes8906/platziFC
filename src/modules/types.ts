/**
 * Tipos de lectura del sitio público.
 *
 * Reflejan las tablas de AITools/plan-supabase.md §7 (mismos nombres de
 * columna en snake_case y mismos enums). Cuando exista
 * src/lib/supabase/database.types.ts (pnpm db:types), estos tipos se
 * derivan de él: `Tables<'matches'>` + relaciones embebidas.
 */

// ---------- Enums (public.*) ----------
export type PlayerPosition = "GK" | "DF" | "MF" | "FW";
export type MatchStatus = "scheduled" | "live" | "finished" | "postponed" | "suspended";
export type MatchEventKind = "goal" | "penalty_goal" | "own_goal" | "yellow" | "red" | "sub_in" | "sub_out";
export type SponsorTier = "main" | "official" | "partner";
export type AlertLevel = "info" | "warning" | "critical";
export type NavLocation = "header" | "footer" | "legal";
export type PageSection = "club" | "legal" | "generic";
export type StaffRole =
  | "head_coach"
  | "assistant_coach"
  | "fitness_coach"
  | "goalkeeper_coach"
  | "physio"
  | "doctor"
  | "team_manager"
  | "other";
export type FormResult = "W" | "D" | "L";

/** Documento Tiptap guardado en jsonb (posts.content, pages.content, matches.preview/report). */
export interface RichTextNode {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  content?: RichTextNode[];
}
export type RichTextDoc = RichTextNode & { type: "doc" };

// ---------- Club ----------
export interface SiteSettings {
  club_name: string;
  short_name: string;
  tagline: string;
  social: { instagram?: string; x?: string; tiktok?: string; youtube?: string; facebook?: string };
  contact_email: string;
  contact_phone: string | null;
  address: string | null;
  shop_enabled: boolean;
  membership_enabled: boolean;
  ticketing_enabled: boolean;
}

export interface NavigationItem {
  location: NavLocation;
  label: string;
  url: string;
  position: number;
  opens_new_tab: boolean;
}

export interface AlertBanner {
  message: string;
  level: AlertLevel;
  url: string | null;
}

export interface Sponsor {
  name: string;
  slug: string;
  tier: SponsorTier;
  url: string | null;
  position: number;
}

// ---------- Competencia ----------
export interface Team {
  id: string;
  name: string;
  short_name: string;
  slug: string;
  city: string | null;
  is_own_club: boolean;
  crest_url: string | null;
}

export interface Venue {
  name: string;
  slug: string;
  address: string | null;
  city: string | null;
  capacity: number | null;
}

export interface Competition {
  id: string;
  name: string;
  slug: string;
  stage: string | null;
  season_name: string;
}

export interface StandingRow {
  position: number;
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_diff: number;
  points: number;
  form: FormResult[];
}

export interface Standing {
  competition: Competition;
  stage: string;
  rows: StandingRow[];
}

// ---------- Partidos ----------
export interface MatchEvent {
  minute: number;
  extra_minute: number | null;
  kind: MatchEventKind;
  team_id: string;
  player_name: string;
  player_slug: string | null;
}

export interface LineupEntry {
  shirt_number: number;
  is_starter: boolean;
  player: { full_name: string; slug: string; position: PlayerPosition };
}

export interface Match {
  id: string;
  slug: string;
  round: string | null;
  competition: Competition;
  home_team: Team;
  away_team: Team;
  venue: Venue | null;
  kickoff_at: string; // ISO UTC
  status: MatchStatus;
  home_score: number | null;
  away_score: number | null;
  ticket_url: string | null;
}

export interface MatchDetail extends Match {
  preview: RichTextDoc | null;
  report: RichTextDoc | null;
  events: MatchEvent[];
  lineup: LineupEntry[];
}

// ---------- Plantel ----------
export interface Player {
  full_name: string;
  nickname: string | null;
  slug: string;
  position: PlayerPosition;
  shirt_number: number;
  portrait_url: string | null;
  birth_date: string | null;
  birth_place: string | null;
  nationality: string;
  height_cm: number | null;
  foot: "right" | "left" | "both" | null;
}

export interface PlayerStats {
  appearances: number;
  starts: number;
  goals: number;
  yellow_cards: number;
  red_cards: number;
}

export interface PlayerDetail extends Player {
  bio: RichTextDoc | null;
  stats: PlayerStats;
}

export interface StaffMember {
  full_name: string;
  role: StaffRole;
  photo_url: string | null;
  position: number;
}

// ---------- Contenido ----------
export interface Category {
  name: string;
  slug: string;
}

export interface PostSummary {
  title: string;
  slug: string;
  excerpt: string | null;
  category: Category | null;
  hero_image_url: string | null;
  hero_image_alt: string | null;
  author_name: string | null;
  published_at: string;
  is_featured: boolean;
}

export interface Post extends PostSummary {
  content: RichTextDoc;
}

export interface Page {
  section: PageSection;
  slug: string;
  title: string;
  content: RichTextDoc;
  published_at: string;
}
