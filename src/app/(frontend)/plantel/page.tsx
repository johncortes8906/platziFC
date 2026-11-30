import type { Metadata } from "next";
import { Container } from "@/components/common/Container";
import { PageHeader } from "@/components/common/PageHeader";
import { PlayerCard } from "@/components/squad/PlayerCard";
import { es } from "@/i18n/es";
import { getSquad, getStaff, POSITION_ORDER } from "@/modules/squad/queries";

export const metadata: Metadata = { title: es.squad.title, description: es.squad.lead };

export default async function SquadPage() {
  const [squad, staff] = await Promise.all([getSquad(), getStaff()]);
  return (
    <>
      <PageHeader eyebrow="Temporada 2027" title={es.squad.title} lead={es.squad.lead} />
      <Container className="mt-12 space-y-16">
        {POSITION_ORDER.map((pos) => {
          const group = squad.filter((p) => p.position === pos);
          if (!group.length) return null;
          return (
            <section key={pos} aria-labelledby={`pos-${pos}`}>
              <h2 id={`pos-${pos}`} className="mb-6 flex items-baseline gap-3 font-display text-3xl font-bold">
                {es.positions[pos]}
                <span className="font-mono text-sm font-normal text-muted-foreground">{group.length}</span>
              </h2>
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {group.map((p) => <li key={p.slug}><PlayerCard player={p} /></li>)}
              </ul>
            </section>
          );
        })}
        <section aria-labelledby="cuerpo-tecnico">
          <h2 id="cuerpo-tecnico" className="mb-6 font-display text-3xl font-bold">{es.squad.staff}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {staff.map((s) => (
              <li key={s.full_name} className="rounded-2xl border border-border bg-card p-5">
                <p className="font-mono text-xs tracking-wider text-primary uppercase">{es.staffRoles[s.role]}</p>
                <p className="mt-2 font-display text-lg font-bold">{s.full_name}</p>
              </li>
            ))}
          </ul>
        </section>
      </Container>
    </>
  );
}
