import Image from "next/image";
import { PlatziIsotype } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";
import type { Team } from "@/modules/types";

/** Escudo del equipo. platziFC usa el isotipo de Platzi; rivales sin escudo muestran su sigla. */
export function TeamCrest({ team, size = 48, className }: { team: Team; size?: number; className?: string }) {
  const style = { width: size, height: size };
  if (team.is_own_club) {
    return (
      <span style={style} className={cn("inline-grid shrink-0 place-items-center rounded-full bg-primary-container", className)}>
        <PlatziIsotype className="h-[55%]" />
      </span>
    );
  }
  if (team.crest_url) {
    return <Image src={team.crest_url} alt={`Escudo de ${team.name}`} width={size} height={size} className={cn("shrink-0", className)} />;
  }
  return (
    <span
      style={{ ...style, fontSize: size * 0.28 }}
      className={cn("inline-grid shrink-0 place-items-center rounded-full border border-border bg-surface-high font-mono font-semibold text-muted-foreground", className)}
      aria-hidden="true"
    >
      {team.short_name}
    </span>
  );
}
