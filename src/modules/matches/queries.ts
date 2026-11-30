import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { buildMatches } from "@/modules/_mock/data";
import type { Match, MatchDetail } from "@/modules/types";

// TODO(T2.8): matches con competition, home_team, away_team y venue embebidos (is_published = true).

async function allMatches(): Promise<MatchDetail[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("matches");
  return buildMatches(Date.now());
}

const toSummary = ({ preview, report, events, lineup, ...m }: MatchDetail): Match => m;

/** Próximos (programados, en vivo o aplazados), del más cercano al más lejano. */
export async function getUpcomingMatches(limit?: number): Promise<Match[]> {
  const list = (await allMatches())
    .filter((m) => m.status === "scheduled" || m.status === "live" || m.status === "postponed")
    .sort((a, b) => a.kickoff_at.localeCompare(b.kickoff_at))
    .map(toSummary);
  return limit ? list.slice(0, limit) : list;
}

/** Resultados (finalizados), del más reciente al más antiguo. */
export async function getResults(limit?: number): Promise<Match[]> {
  const list = (await allMatches())
    .filter((m) => m.status === "finished")
    .sort((a, b) => b.kickoff_at.localeCompare(a.kickoff_at))
    .map(toSummary);
  return limit ? list.slice(0, limit) : list;
}

export async function getNextMatch(): Promise<Match | null> {
  return (await getUpcomingMatches(1))[0] ?? null;
}

export async function getLatestResult(): Promise<MatchDetail | null> {
  const [latest] = await getResults(1);
  return latest ? getMatchBySlug(latest.slug) : null;
}

export async function getMatchBySlug(slug: string): Promise<MatchDetail | null> {
  return (await allMatches()).find((m) => m.slug === slug) ?? null;
}

/** Para estadísticas de jugador (función pura en ./stats.ts). */
export async function getFinishedMatchDetails(): Promise<MatchDetail[]> {
  return (await allMatches()).filter((m) => m.status === "finished");
}

export async function getMatchSlugs(): Promise<string[]> {
  return (await allMatches()).map((m) => m.slug);
}
