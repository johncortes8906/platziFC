import Link from "next/link";
import { es } from "@/i18n/es";
import type { Player } from "@/modules/types";
import { PlayerPortrait } from "./PlayerPortrait";

export function PlayerCard({ player }: { player: Player }) {
  const [first, ...rest] = player.full_name.split(" ");
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary/60">
      <PlayerPortrait src={player.portrait_url} name={player.full_name} number={player.shirt_number} />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background via-background/90 to-transparent p-4 pt-12">
        <p className="font-mono text-xs text-primary">
          #{player.shirt_number} · {es.position[player.position]}
        </p>
        <h3 className="font-display text-lg leading-tight font-bold">
          <Link href={`/plantel/${player.slug}`} className="after:absolute after:inset-0 group-hover:text-primary">
            <span className="block text-sm font-medium text-muted-foreground">{first}</span>
            {rest.join(" ")}
          </Link>
        </h3>
      </div>
    </article>
  );
}
