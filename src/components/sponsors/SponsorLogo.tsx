import { cn } from "@/lib/utils";
import type { Sponsor } from "@/modules/types";

/**
 * Logo del patrocinador. Mientras no existan los archivos (logo_light/dark en `media`)
 * se muestra el nombre como wordmark. Enlace con rel="sponsored" y UTM (T2.11).
 */
export function SponsorLogo({ sponsor, className }: { sponsor: Sponsor; className?: string }) {
  const content = (
    <span className={cn("grid h-20 place-items-center rounded-xl border border-border bg-card px-6 text-center font-display text-base font-bold text-muted-foreground transition-colors", sponsor.url && "hover:border-primary/60 hover:text-foreground", className)}>
      {sponsor.name}
    </span>
  );
  if (!sponsor.url) return content;
  const url = new URL(sponsor.url);
  url.searchParams.set("utm_source", "platzifc");
  return (
    <a href={url.toString()} target="_blank" rel="sponsored noopener" aria-label={`${sponsor.name} (abre en una pestaña nueva)`}>
      {content}
    </a>
  );
}
