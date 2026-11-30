import type { Metadata } from "next";
import { Container } from "@/components/common/Container";
import { PageHeader } from "@/components/common/PageHeader";
import { StandingsTable } from "@/components/standings/StandingsTable";
import { es } from "@/i18n/es";
import { getCurrentStanding } from "@/modules/competition/queries";

export const metadata: Metadata = { title: es.standings.title, description: "Tabla de posiciones del torneo vigente." };

export default async function StandingsPage() {
  const standing = await getCurrentStanding();
  return (
    <>
      <PageHeader eyebrow={standing.competition.season_name} title={es.standings.title} lead={`${standing.competition.name} · ${standing.competition.stage ?? ""}`} />
      <Container className="mt-10">
        <StandingsTable standing={standing} />
        <p className="mt-4 text-xs text-muted-foreground">{es.standings.legend}</p>
      </Container>
    </>
  );
}
