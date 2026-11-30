import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { Container } from "@/components/common/Container";
import { SectionHeading } from "@/components/common/SectionHeading";
import { MatchCard } from "@/components/matches/MatchCard";
import { NextMatchHero } from "@/components/matches/NextMatchHero";
import { PostCard } from "@/components/news/PostCard";
import { SponsorLogo } from "@/components/sponsors/SponsorLogo";
import { StandingsTable } from "@/components/standings/StandingsTable";
import { PlatziIsotype } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { es } from "@/i18n/es";
import { getSiteSettings, getSponsors } from "@/modules/club/queries";
import { getCurrentStanding } from "@/modules/competition/queries";
import { getPosts } from "@/modules/content/queries";
import { getLatestResult, getNextMatch, getUpcomingMatches } from "@/modules/matches/queries";

// TODO(T2.12): el orden y la visibilidad de las secciones vendrán de home_sections.
export default async function HomePage() {
  const [settings, next, latest, upcoming, posts, standing, sponsors] = await Promise.all([
    getSiteSettings(),
    getNextMatch(),
    getLatestResult(),
    getUpcomingMatches(4),
    getPosts({ limit: 6 }),
    getCurrentStanding(),
    getSponsors(),
  ]);
  const [featured, ...rest] = posts;

  return (
    <>
      <h1 className="sr-only">{settings.club_name} · {settings.tagline}</h1>
      <NextMatchHero match={next} ticketingEnabled={settings.ticketing_enabled} />

      <Container className="mt-14 grid gap-10 lg:grid-cols-[1fr_1.15fr]">
        {latest && (
          <section aria-labelledby="ultimo-resultado">
            <SectionHeading id="ultimo-resultado" title={es.home.latestResult} />
            <MatchCard match={latest} />
          </section>
        )}
        <section aria-labelledby="calendario">
          <SectionHeading id="calendario" title={es.match.upcoming} href="/partidos" linkLabel={es.home.seeCalendar} />
          <ul className="space-y-3">
            {upcoming.slice(1, 4).map((m) => (
              <li key={m.id}><MatchCard match={m} /></li>
            ))}
          </ul>
        </section>
      </Container>

      <Container className="mt-20">
        <section aria-labelledby="noticias">
          <SectionHeading id="noticias" title={es.home.latestNews} href="/noticias" linkLabel={es.home.seeAllNews} />
          <div className="grid gap-5 md:grid-cols-3">
            {featured && <PostCard post={featured} featured priority />}
            {rest.map((p) => <PostCard key={p.slug} post={p} />)}
          </div>
        </section>
      </Container>

      <Container className="mt-20 grid gap-10 lg:grid-cols-[1.2fr_1fr]">
        <section aria-labelledby="tabla">
          <SectionHeading id="tabla" title={es.home.standings} />
          <StandingsTable standing={standing} compact rows={8} />
        </section>
        <NewsletterCta />
      </Container>

      <Container className="mt-20">
        <section aria-labelledby="aliados">
          <SectionHeading id="aliados" title={es.home.sponsors} href="/patrocinadores" linkLabel={es.sponsors.becomeTitle} />
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {sponsors.map((s) => <li key={s.slug}><SponsorLogo sponsor={s} /></li>)}
          </ul>
        </section>
      </Container>
    </>
  );
}

function NewsletterCta() {
  return (
    <section aria-labelledby="newsletter" className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-primary p-8 text-primary-foreground">
      <PlatziIsotype className="absolute -right-8 -bottom-12 h-64 text-primary-foreground/10" />
      <div className="relative">
        <h2 id="newsletter" className="font-display text-3xl font-extrabold">{es.home.newsletterTitle}</h2>
        <p className="mt-3 max-w-sm text-primary-foreground/85">{es.home.newsletterBody}</p>
      </div>
      <div className="relative mt-8">
        <Button asChild size="lg" className="h-11 rounded-full bg-primary-foreground px-6 text-base font-semibold text-primary hover:bg-primary-foreground/90">
          <Link href="/contacto">
            {es.contact.title} <ArrowRightIcon aria-hidden="true" />
          </Link>
        </Button>
        <p className="mt-3 text-xs text-primary-foreground/80">{es.home.newsletterSoon}</p>
      </div>
    </section>
  );
}
