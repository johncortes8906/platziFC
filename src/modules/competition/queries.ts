import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { standing } from "@/modules/_mock/data";
import type { Standing } from "@/modules/types";
import { sortStandings } from "./standings";

// TODO(T2.10): standings + standing_rows (con teams embebido) de la competencia activa.
export async function getCurrentStanding(): Promise<Standing> {
  "use cache";
  cacheLife("minutes");
  cacheTag("standings");
  return { ...standing, rows: sortStandings(standing.rows) };
}
