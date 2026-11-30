import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { Container } from "@/components/common/Container";
import { PageHeader } from "@/components/common/PageHeader";
import { SponsorLogo } from "@/components/sponsors/SponsorLogo";
import { Button } from "@/components/ui/button";
import { es } from "@/i18n/es";
import { getSponsors } from "@/modules/club/queries";
import type { SponsorTier } from "@/modules/types";

export const metadata: Metadata = { title: es.sponsors.title, description: es.sponsors.lead };

const TIERS: SponsorTier[] = ["main", "official", "partner"];

export default async function SponsorsPage() {
  const sponsors = await getSponsors();
  return (
    <>
      <PageHeader eyebrow="Aliados" title={es.sponsors.title} lead={es.sponsors.lead} />
      <Container className="mt-12 space-y-14">
        {TIERS.map((tier) => {
          const group = sponsors.filter((s) => s.tier === tier);
          if (!group.length) return null;
          return (
            <section key={tier} aria-labelledby={`tier-${tier}`}>
              <h2 id={`tier-${tier}`} className="mb-5 font-display text-2xl font-bold">{es.sponsorTiers[tier]}</h2>
              <ul className={tier === "main" ? "grid gap-4" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
                {group.map((s) => (
                  <li key={s.slug}><SponsorLogo sponsor={s} className={tier === "main" ? "h-36 text-3xl" : undefined} /></li>
                ))}
              </ul>
            </section>
          );
        })}

        <section aria-labelledby="se-patrocinador" className="rounded-3xl border border-primary/40 bg-primary-container p-8 sm:p-12">
          <h2 id="se-patrocinador" className="font-display text-3xl font-extrabold text-primary sm:text-4xl">{es.sponsors.becomeTitle}</h2>
          <p className="mt-3 max-w-2xl text-lg text-primary-container-foreground">{es.sponsors.becomeBody}</p>
          <Button asChild size="lg" className="mt-8 h-11 rounded-full px-6 text-base font-semibold">
            <Link href="/contacto?tema=commercial">{es.sponsors.becomeCta} <ArrowRightIcon aria-hidden="true" /></Link>
          </Button>
        </section>
      </Container>
    </>
  );
}
