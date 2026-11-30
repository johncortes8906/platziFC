import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { players, staff } from "@/modules/_mock/data";
import { getFinishedMatchDetails } from "@/modules/matches/queries";
import { computePlayerStats } from "@/modules/matches/stats";
import type { Player, PlayerDetail, PlayerPosition, StaffMember } from "@/modules/types";

// TODO(T2.7): players + player_seasons (temporada actual) y staff_members activos.

export const POSITION_ORDER: PlayerPosition[] = ["GK", "DF", "MF", "FW"];

export async function getSquad(): Promise<Player[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("squad");
  return [...players].sort(
    (a, b) =>
      POSITION_ORDER.indexOf(a.position) - POSITION_ORDER.indexOf(b.position) || a.shirt_number - b.shirt_number,
  );
}

export async function getStaff(): Promise<StaffMember[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("squad");
  return [...staff].sort((a, b) => a.position - b.position);
}

export async function getPlayerBySlug(slug: string): Promise<PlayerDetail | null> {
  const [squad, matches] = await Promise.all([getSquad(), getFinishedMatchDetails()]);
  const player = squad.find((p) => p.slug === slug);
  if (!player) return null;
  return { ...player, bio: null, stats: computePlayerStats(slug, matches) };
}

export async function getPlayerSlugs(): Promise<string[]> {
  return (await getSquad()).map((p) => p.slug);
}
