import { describe, expect, it } from "vitest";
import { buildMatches } from "@/modules/_mock/data";
import { computePlayerStats, ownResult } from "@/modules/matches/stats";
import { sortStandings } from "@/modules/competition/standings";
import { standing } from "@/modules/_mock/data";

const matches = buildMatches(Date.parse("2027-03-01T15:00:00Z"));

describe("computePlayerStats", () => {
  it("cuenta goles (incluido penal) y tarjetas solo de partidos finalizados", () => {
    // Dorsal 9 (Ledesma): goles en fechas 1, 2 y 5
    expect(computePlayerStats("wilmar-ledesma", matches)).toMatchObject({ goals: 3, appearances: 6, starts: 6 });
    // Dorsal 10 (Mojica): penal en fecha 3 y gol en fecha 6
    expect(computePlayerStats("santiago-mojica", matches).goals).toBe(2);
    // Dorsal 5 (Pedraza): roja en fecha 4
    expect(computePlayerStats("julian-pedraza", matches)).toMatchObject({ red_cards: 1, yellow_cards: 0 });
  });
  it("un suplente sin ingreso no suma partido jugado", () => {
    expect(computePlayerStats("teodoro-bejarano", matches)).toMatchObject({ appearances: 0, starts: 0 });
  });
});

describe("ownResult", () => {
  it("evalúa desde el punto de vista de platziFC, sea local o visitante", () => {
    const results = matches.filter((m) => m.status === "finished").map(ownResult);
    expect(results).toEqual(["W", "D", "W", "L", "W", "D"]);
  });
  it("devuelve null si no ha terminado", () => {
    expect(ownResult(matches[6])).toBeNull();
  });
});

describe("sortStandings", () => {
  it("ordena por puntos, luego diferencia y goles a favor", () => {
    const shuffled = [...standing.rows].reverse();
    const sorted = sortStandings(shuffled);
    expect(sorted.map((r) => r.team.slug).slice(0, 3)).toEqual(["cafetero-fc", "platzifc", "sabana-fc"]);
    expect(sorted.map((r) => r.position)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});
