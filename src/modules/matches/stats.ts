import type { MatchDetail, PlayerStats } from "@/modules/types";

/**
 * Estadísticas de un jugador derivadas de alineaciones y eventos (no se guardan:
 * se calculan, así nunca se desincronizan). Solo cuenta partidos finalizados.
 */
export function computePlayerStats(playerSlug: string, matches: MatchDetail[]): PlayerStats {
  const stats: PlayerStats = { appearances: 0, starts: 0, goals: 0, yellow_cards: 0, red_cards: 0 };
  for (const match of matches) {
    if (match.status !== "finished") continue;
    const entry = match.lineup.find((l) => l.player.slug === playerSlug);
    const subbedIn = match.events.some((e) => e.kind === "sub_in" && e.player_slug === playerSlug);
    if (entry?.is_starter || subbedIn) stats.appearances++;
    if (entry?.is_starter) stats.starts++;
    for (const e of match.events) {
      if (e.player_slug !== playerSlug) continue;
      if (e.kind === "goal" || e.kind === "penalty_goal") stats.goals++;
      else if (e.kind === "yellow") stats.yellow_cards++;
      else if (e.kind === "red") stats.red_cards++;
    }
  }
  return stats;
}

/** Resultado desde el punto de vista del club: W / D / L, o null si no ha terminado. */
export function ownResult(match: Pick<MatchDetail, "status" | "home_team" | "home_score" | "away_score">) {
  if (match.status !== "finished" || match.home_score == null || match.away_score == null) return null;
  const own = match.home_team.is_own_club ? match.home_score : match.away_score;
  const rival = match.home_team.is_own_club ? match.away_score : match.home_score;
  return own > rival ? "W" : own < rival ? "L" : "D";
}
