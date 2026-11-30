import Link from "next/link";
import { FormPills } from "@/components/matches/FormPills";
import { TeamCrest } from "@/components/common/TeamCrest";
import { es } from "@/i18n/es";
import { cn } from "@/lib/utils";
import type { Standing } from "@/modules/types";

/** Tabla accesible (caption + scope). Scroll horizontal solo dentro de la tabla. platziFC resaltado. */
export function StandingsTable({ standing, compact = false, rows }: { standing: Standing; compact?: boolean; rows?: number }) {
  const t = es.standings;
  const data = rows ? standing.rows.slice(0, rows) : standing.rows;
  const num = "px-2 py-3 text-center tabular font-mono";
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card">
      <table className="w-full min-w-[20rem] text-sm">
        <caption className="sr-only">
          {t.caption} · {standing.competition.name}
        </caption>
        <thead className="border-b border-border text-xs text-muted-foreground uppercase">
          <tr>
            <th scope="col" className="w-10 px-3 py-3 text-left"><abbr title="Posición">{t.pos}</abbr></th>
            <th scope="col" className="px-2 py-3 text-left">{t.team}</th>
            <th scope="col" className={num}><abbr title="Partidos jugados">{t.played}</abbr></th>
            {!compact && (
              <>
                <th scope="col" className={num}><abbr title="Ganados">{t.won}</abbr></th>
                <th scope="col" className={num}><abbr title="Empatados">{t.drawn}</abbr></th>
                <th scope="col" className={num}><abbr title="Perdidos">{t.lost}</abbr></th>
                <th scope="col" className={cn(num, "hidden sm:table-cell")}><abbr title="Goles a favor">{t.gf}</abbr></th>
                <th scope="col" className={cn(num, "hidden sm:table-cell")}><abbr title="Goles en contra">{t.ga}</abbr></th>
              </>
            )}
            <th scope="col" className={num}><abbr title="Diferencia de gol">{t.gd}</abbr></th>
            <th scope="col" className={cn(num, "pr-4")}><abbr title="Puntos">{t.pts}</abbr></th>
            {!compact && <th scope="col" className="hidden px-4 py-3 text-left md:table-cell">{t.form}</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => {
            const own = row.team.is_own_club;
            return (
              <tr key={row.team.id} className={cn("border-b border-border/60 last:border-0", own && "bg-primary-container/60")}>
                <td className={cn("px-3 py-3 font-mono font-semibold", own ? "text-primary" : "text-muted-foreground")}>{row.position}</td>
                <th scope="row" className="px-2 py-3 text-left font-normal">
                  <span className="flex items-center gap-3">
                    <TeamCrest team={row.team} size={28} />
                    <span className={cn("truncate font-heading font-semibold", own && "text-primary")}>{compact ? row.team.short_name : row.team.name}</span>
                  </span>
                </th>
                <td className={num}>{row.played}</td>
                {!compact && (
                  <>
                    <td className={num}>{row.won}</td>
                    <td className={num}>{row.drawn}</td>
                    <td className={num}>{row.lost}</td>
                    <td className={cn(num, "hidden sm:table-cell")}>{row.goals_for}</td>
                    <td className={cn(num, "hidden sm:table-cell")}>{row.goals_against}</td>
                  </>
                )}
                <td className={num}>{row.goal_diff > 0 ? `+${row.goal_diff}` : row.goal_diff}</td>
                <td className={cn(num, "pr-4 font-bold", own && "text-primary")}>{row.points}</td>
                {!compact && (
                  <td className="hidden px-4 py-3 md:table-cell">
                    <FormPills form={row.form} />
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {compact && (
        <p className="border-t border-border px-4 py-3 text-right text-sm">
          <Link href="/tabla-de-posiciones" className="font-semibold text-primary">{es.home.seeFullTable}</Link>
        </p>
      )}
    </div>
  );
}
