import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";
import { Container } from "@/components/common/Container";
import { RichText } from "@/components/common/RichText";
import { PlayerPortrait } from "@/components/squad/PlayerPortrait";
import { es } from "@/i18n/es";
import { ageFrom } from "@/lib/format";
import { getPlayerBySlug, getPlayerSlugs } from "@/modules/squad/queries";

export async function generateStaticParams() {
  return (await getPlayerSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/plantel/[slug]">): Promise<Metadata> {
  const player = await getPlayerBySlug((await params).slug);
  if (!player) return {};
  return { title: player.full_name, description: `${es.position[player.position]} de platziFC · #${player.shirt_number}` };
}

export default async function PlayerPage({ params }: PageProps<"/plantel/[slug]">) {
  const player = await getPlayerBySlug((await params).slug);
  if (!player) notFound();
  const t = es.squad;

  return (
    <article>
      <div className="relative overflow-hidden border-b border-border">
        <div className="glow-primary pointer-events-none absolute inset-0" aria-hidden="true" />
        <Container className="relative grid items-end gap-8 pt-10 md:grid-cols-[minmax(0,22rem)_1fr]">
          <PlayerPortrait src={player.portrait_url} name={player.full_name} number={player.shirt_number} className="rounded-t-3xl" sizes="(min-width: 768px) 352px, 100vw" />
          <div className="pb-10">
            <Link href="/plantel" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary">
              <ArrowLeftIcon className="size-4" aria-hidden="true" /> {t.back}
            </Link>
            <p className="mt-6 font-mono text-sm text-primary">#{player.shirt_number} · {es.position[player.position]}</p>
            <h1 className="mt-2 font-display text-5xl leading-none font-extrabold sm:text-7xl">{player.full_name}</h1>
            {player.nickname && <p className="mt-3 text-xl text-muted-foreground">“{player.nickname}”</p>}
          </div>
        </Container>
      </div>

      <Container className="mt-12 grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <section aria-labelledby="datos">
          <h2 id="datos" className="sr-only">Datos personales</h2>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border [&>div:last-child:nth-child(odd)]:col-span-2">
            {player.birth_date && (
              <Fact label={t.age}>
                <Suspense fallback="—"><Age birthDate={player.birth_date} /></Suspense>
              </Fact>
            )}
            {player.height_cm && <Fact label={t.height}>{(player.height_cm / 100).toFixed(2).replace(".", ",")} m</Fact>}
            {player.foot && <Fact label={t.foot}>{es.foot[player.foot]}</Fact>}
            {player.birth_place && <Fact label={t.birthPlace}>{player.birth_place}</Fact>}
            <Fact label={t.nationality}>{player.nationality}</Fact>
          </dl>
          <div className="mt-8"><RichText doc={player.bio} /></div>
        </section>

        <section aria-labelledby="estadisticas">
          <h2 id="estadisticas" className="mb-4 font-display text-2xl font-bold">{t.season}</h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat label={t.appearances} value={player.stats.appearances} />
            <Stat label={t.starts} value={player.stats.starts} />
            <Stat label={t.goals} value={player.stats.goals} highlight />
            <Stat label={t.yellows} value={player.stats.yellow_cards} />
            <Stat label={t.reds} value={player.stats.red_cards} />
          </dl>
        </section>
      </Container>
    </article>
  );
}

/** La edad depende de la fecha actual: se calcula por solicitud (Cache Components). */
async function Age({ birthDate }: { birthDate: string }) {
  await connection();
  return <>{ageFrom(birthDate, new Date())} {es.squad.years}</>;
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="bg-card p-4">
      <dt className="text-xs tracking-wider text-muted-foreground uppercase">{label}</dt>
      <dd className="mt-1 font-heading text-lg font-semibold">{children}</dd>
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className={highlight ? "rounded-2xl bg-primary p-5 text-primary-foreground" : "rounded-2xl border border-border bg-card p-5"}>
      <dt className={highlight ? "text-xs tracking-wider uppercase" : "text-xs tracking-wider text-muted-foreground uppercase"}>{label}</dt>
      <dd className="tabular mt-1 font-mono text-4xl font-bold">{value}</dd>
    </div>
  );
}
