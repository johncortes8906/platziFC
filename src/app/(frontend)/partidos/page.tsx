import type { Metadata } from "next";
import { Container } from "@/components/common/Container";
import { PageHeader } from "@/components/common/PageHeader";
import { MatchCard } from "@/components/matches/MatchCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { es } from "@/i18n/es";
import { getResults, getUpcomingMatches } from "@/modules/matches/queries";
import type { Match } from "@/modules/types";

export const metadata: Metadata = { title: "Partidos", description: "Calendario y resultados de platziFC." };

// TODO(T2.8): filtro por competencia cuando haya más de un torneo en la temporada.
export default async function MatchesPage() {
  const [upcoming, results] = await Promise.all([getUpcomingMatches(), getResults()]);
  return (
    <>
      <PageHeader eyebrow={upcoming[0]?.competition.name ?? results[0]?.competition.name} title="Partidos" lead="Calendario y resultados. Horarios en hora de Bogotá." />
      <Container className="mt-10">
        <Tabs defaultValue="proximos">
          <TabsList className="mb-6">
            <TabsTrigger value="proximos">{es.match.upcoming} <span className="font-mono text-xs text-muted-foreground">{upcoming.length}</span></TabsTrigger>
            <TabsTrigger value="resultados">{es.match.results} <span className="font-mono text-xs text-muted-foreground">{results.length}</span></TabsTrigger>
          </TabsList>
          <TabsContent value="proximos" forceMount className="data-[state=inactive]:hidden"><MatchList matches={upcoming} /></TabsContent>
          <TabsContent value="resultados" forceMount className="data-[state=inactive]:hidden"><MatchList matches={results} /></TabsContent>
        </Tabs>
      </Container>
    </>
  );
}

function MatchList({ matches }: { matches: Match[] }) {
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {matches.map((m) => <li key={m.id}><MatchCard match={m} /></li>)}
    </ul>
  );
}
