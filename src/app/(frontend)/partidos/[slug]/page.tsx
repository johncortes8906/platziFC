import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, CalendarIcon, MapPinIcon } from "lucide-react";
import { Container } from "@/components/common/Container";
import { RichText } from "@/components/common/RichText";
import { TeamCrest } from "@/components/common/TeamCrest";
import { MatchStatusBadge } from "@/components/matches/MatchStatusBadge";
import { es } from "@/i18n/es";
import { formatMatchKickoff } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getMatchBySlug, getMatchSlugs } from "@/modules/matches/queries";
import type { MatchDetail, MatchEvent } from "@/modules/types";

export async function generateStaticParams() {
  return (await getMatchSlugs()).map((slug) => ({ slug }));
}

const title = (m: MatchDetail) =>
  m.status === "finished" ? `${m.home_team.name} ${m.home_score}-${m.away_score} ${m.away_team.name}` : `${m.home_team.name} vs ${m.away_team.name}`;

export async function generateMetadata({ params }: PageProps<"/partidos/[slug]">): Promise<Metadata> {
  const match = await getMatchBySlug((await params).slug);
  if (!match) return {};
  return { title: title(match), description: `${match.competition.name} · ${match.round}` };
}

const EVENT_ICON: Record<MatchEvent["kind"], string> = {
  goal: "⚽", penalty_goal: "⚽", own_goal: "⚽", yellow: "🟨", red: "🟥", sub_in: "↑", sub_out: "↓",
};
const EVENT_LABEL: Record<MatchEvent["kind"], string> = {
  goal: "Gol", penalty_goal: "Gol de penal", own_goal: "Autogol", yellow: "Tarjeta amarilla", red: "Tarjeta roja", sub_in: "Entra", sub_out: "Sale",
};

export default async function MatchPage({ params }: PageProps<"/partidos/[slug]">) {
  const match = await getMatchBySlug((await params).slug);
  if (!match) notFound();
  const finished = match.status === "finished";
  const starters = match.lineup.filter((l) => l.is_starter);
  const subs = match.lineup.filter((l) => !l.is_starter);

  return (
    <article>
      <div className="relative overflow-hidden border-b border-border">
        <div className="pitch-lines pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
        <div className="glow-primary pointer-events-none absolute inset-0" aria-hidden="true" />
        <Container className="relative py-10 sm:py-14">
          <Link href="/partidos" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary">
            <ArrowLeftIcon className="size-4" aria-hidden="true" /> Partidos
          </Link>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <MatchStatusBadge status={match.status} />
            <span>{match.competition.name} · {match.round}</span>
          </div>
          <h1 className="sr-only">{title(match)}</h1>
          <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4 sm:gap-10">
            <Side team={match.home_team} />
            <div className="text-center">
              {finished ? (
                <p className="tabular font-mono text-5xl font-bold sm:text-7xl" aria-hidden="true">
                  {match.home_score}<span className="px-2 text-muted-foreground">-</span>{match.away_score}
                </p>
              ) : (
                <p className="font-display text-3xl font-extrabold text-muted-foreground">{es.match.vs}</p>
              )}
            </div>
            <Side team={match.away_team} />
          </div>
          <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <li className="inline-flex items-center gap-2"><CalendarIcon className="size-4 text-primary" aria-hidden="true" /><time dateTime={match.kickoff_at}>{formatMatchKickoff(match.kickoff_at)}</time></li>
            <li className="inline-flex items-center gap-2"><MapPinIcon className="size-4 text-primary" aria-hidden="true" />{match.venue?.name ?? es.match.venueTbd}</li>
          </ul>
        </Container>
      </div>

      <Container className="mt-12 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-12">
          {finished && (
            <section aria-labelledby="timeline">
              <h2 id="timeline" className="mb-4 font-display text-2xl font-bold">{es.match.timeline}</h2>
              {match.events.length === 0 ? (
                <p className="text-muted-foreground">{es.match.noEvents}</p>
              ) : (
                <ol className="divide-y divide-border rounded-2xl border border-border bg-card">
                  {match.events.map((e, i) => {
                    const home = e.team_id === match.home_team.id;
                    return (
                      <li key={i} className={cn("flex items-center gap-4 px-4 py-3", !home && "flex-row-reverse text-right")}>
                        <span className="tabular w-10 shrink-0 font-mono text-sm text-primary">{e.minute}&apos;</span>
                        <span aria-hidden="true">{EVENT_ICON[e.kind]}</span>
                        <span className="flex-1">
                          <span className="sr-only">{EVENT_LABEL[e.kind]}: </span>
                          {e.player_slug ? <Link href={`/plantel/${e.player_slug}`} className="font-medium hover:text-primary">{e.player_name}</Link> : e.player_name}
                          {e.kind === "penalty_goal" && <span className="text-muted-foreground"> (penal)</span>}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          )}
          <section aria-labelledby="relato">
            <h2 id="relato" className="mb-4 font-display text-2xl font-bold">{finished ? es.match.report : es.match.preview}</h2>
            <RichText doc={finished ? match.report : match.preview} />
          </section>
        </div>

        {match.lineup.length > 0 && (
          <aside aria-labelledby="alineacion">
            <h2 id="alineacion" className="mb-4 font-display text-2xl font-bold">{es.match.lineup} platziFC</h2>
            <LineupList title={es.match.starters} entries={starters} />
            <LineupList title={es.match.substitutes} entries={subs} className="mt-6" />
          </aside>
        )}
      </Container>
    </article>
  );
}

function Side({ team }: { team: MatchDetail["home_team"] }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <TeamCrest team={team} size={88} />
      <p className={cn("font-display text-lg font-extrabold sm:text-2xl", team.is_own_club && "text-primary")}>{team.name}</p>
    </div>
  );
}

function LineupList({ title, entries, className }: { title: string; entries: MatchDetail["lineup"]; className?: string }) {
  return (
    <div className={className}>
      <h3 className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{title}</h3>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
        {entries.map((l) => (
          <li key={l.shirt_number} className="flex items-center gap-3 px-4 py-2.5">
            <span className="tabular w-6 text-right font-mono text-sm text-primary">{l.shirt_number}</span>
            <Link href={`/plantel/${l.player.slug}`} className="flex-1 hover:text-primary">{l.player.full_name}</Link>
            <span className="font-mono text-xs text-muted-foreground">{es.position[l.player.position]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
