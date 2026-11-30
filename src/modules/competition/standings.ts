import type { StandingRow } from "@/modules/types";

/** Orden de la tabla: puntos → diferencia de gol → goles a favor → nombre. Recalcula la posición. */
export function sortStandings(rows: StandingRow[]): StandingRow[] {
  return [...rows]
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.goal_diff - a.goal_diff ||
        b.goals_for - a.goals_for ||
        a.team.name.localeCompare(b.team.name, "es"),
    )
    .map((row, i) => ({ ...row, position: i + 1 }));
}
