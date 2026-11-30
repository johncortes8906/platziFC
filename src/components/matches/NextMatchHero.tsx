import Link from "next/link";
import { CalendarIcon, MapPinIcon, TicketIcon } from "lucide-react";
import { Container } from "@/components/common/Container";
import { TeamCrest } from "@/components/common/TeamCrest";
import { Button } from "@/components/ui/button";
import { es } from "@/i18n/es";
import { formatMatchKickoff } from "@/lib/format";
import type { Match } from "@/modules/types";
import { Countdown } from "./Countdown";

export function NextMatchHero({ match, ticketingEnabled }: { match: Match | null; ticketingEnabled: boolean }) {
  return (
    <section aria-labelledby="proximo-partido" className="relative overflow-hidden border-b border-border">
      <div className="pitch-lines pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="glow-primary pointer-events-none absolute inset-0" aria-hidden="true" />
      <Container className="relative py-14 sm:py-20">
        <p id="proximo-partido" className="font-mono text-xs font-medium tracking-[0.25em] text-primary uppercase">
          {es.home.nextMatch}
        </p>

        {!match ? (
          <p className="mt-6 font-display text-3xl font-bold">{es.home.noUpcoming}</p>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted-foreground">
              {match.competition.name} · {match.round}
            </p>

            <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4 sm:gap-10">
              <HeroTeam team={match.home_team} label={es.match.home} />
              <span className="font-display text-2xl font-extrabold text-muted-foreground sm:text-4xl">{es.match.vs}</span>
              <HeroTeam team={match.away_team} label={es.match.away} />
            </div>

            <div className="mt-10 flex flex-col items-center gap-6">
              <Countdown target={match.kickoff_at} />
              <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
                <li className="inline-flex items-center gap-2">
                  <CalendarIcon className="size-4 text-primary" aria-hidden="true" />
                  <time dateTime={match.kickoff_at}>{formatMatchKickoff(match.kickoff_at)}</time>
                </li>
                <li className="inline-flex items-center gap-2">
                  <MapPinIcon className="size-4 text-primary" aria-hidden="true" />
                  {match.venue?.name ?? es.match.venueTbd}
                </li>
              </ul>
              <div className="flex flex-wrap justify-center gap-3">
                {ticketingEnabled && match.ticket_url && (
                  <Button asChild size="lg" className="h-11 rounded-full px-6 text-base font-semibold">
                    <Link href={match.ticket_url}>
                      <TicketIcon aria-hidden="true" /> {es.match.buyTicket}
                    </Link>
                  </Button>
                )}
                <Button asChild size="lg" className="h-11 rounded-full px-6 text-base font-semibold">
                  <Link href={`/partidos/${match.slug}`}>{es.home.matchCentre}</Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-11 rounded-full px-6 text-base">
                  <Link href="/partidos">{es.home.seeCalendar}</Link>
                </Button>
              </div>
            </div>
          </>
        )}
      </Container>
    </section>
  );
}

function HeroTeam({ team, label }: { team: Match["home_team"]; label: string }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <TeamCrest team={team} size={96} className="sm:hidden" />
      <TeamCrest team={team} size={128} className="hidden sm:inline-grid" />
      <div>
        <p className={team.is_own_club ? "font-display text-xl font-extrabold text-primary sm:text-3xl" : "font-display text-xl font-extrabold sm:text-3xl"}>
          {team.name}
        </p>
        <p className="text-xs tracking-wider text-muted-foreground uppercase">{label}</p>
      </div>
    </div>
  );
}
