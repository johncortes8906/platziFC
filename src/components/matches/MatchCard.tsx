import Link from "next/link";
import { TeamCrest } from "@/components/common/TeamCrest";
import { es } from "@/i18n/es";
import { formatMatchKickoff } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ownResult } from "@/modules/matches/stats";
import type { Match } from "@/modules/types";
import { MatchStatusBadge } from "./MatchStatusBadge";

const RESULT_BAR = { W: "before:bg-win", D: "before:bg-draw", L: "before:bg-loss" } as const;

/** Fila de calendario/resultados. Toda la tarjeta es un enlace a la ficha del partido. */
export function MatchCard({ match }: { match: Match }) {
  const result = ownResult(match);
  const finished = match.status === "finished";
  return (
    <Link
      href={`/partidos/${match.slug}`}
      className={cn(
        "group relative grid grid-cols-[1fr_auto_1fr] items-center gap-3 overflow-hidden rounded-2xl border border-border bg-card p-4 pt-10 transition-colors hover:border-primary/60 sm:gap-6 sm:p-5 sm:pt-11",
        result && "before:absolute before:inset-y-0 before:left-0 before:w-1",
        result && RESULT_BAR[result],
      )}
    >
      <div className="absolute inset-x-4 top-3 flex items-center justify-between gap-2 text-xs text-muted-foreground sm:inset-x-5">
        <span className="truncate">
          {match.round} · {match.competition.name}
        </span>
        <MatchStatusBadge status={match.status} />
      </div>

      <TeamSide name={match.home_team.name} short={match.home_team.short_name} crest={<TeamCrest team={match.home_team} size={40} />} own={match.home_team.is_own_club} />

      <div className="text-center">
        {finished ? (
          <p className="tabular font-mono text-3xl font-bold" aria-label={`${match.home_score} a ${match.away_score}`}>
            {match.home_score}
            <span className="px-1.5 text-muted-foreground">-</span>
            {match.away_score}
          </p>
        ) : (
          <p className="font-mono text-sm font-semibold text-primary">{es.match.vs}</p>
        )}
        <p className="mt-1 text-xs whitespace-nowrap text-muted-foreground">
          <time dateTime={match.kickoff_at}>{formatMatchKickoff(match.kickoff_at)}</time>
        </p>
      </div>

      <TeamSide name={match.away_team.name} short={match.away_team.short_name} crest={<TeamCrest team={match.away_team} size={40} />} own={match.away_team.is_own_club} align="end" />
    </Link>
  );
}

function TeamSide({ name, short, crest, own, align = "start" }: { name: string; short: string; crest: React.ReactNode; own: boolean; align?: "start" | "end" }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3", align === "end" && "flex-row-reverse text-right")}>
      {crest}
      <span className={cn("min-w-0 font-heading text-sm font-semibold sm:text-base", own && "text-primary")}>
        <abbr title={name} className="no-underline sm:hidden">{short}</abbr>
        <span className="hidden truncate sm:block">{name}</span>
      </span>
    </div>
  );
}
