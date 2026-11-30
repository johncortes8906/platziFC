import { cn } from "@/lib/utils";
import { PLATZI_ISOTYPE_PATH, PLATZI_WORDMARK_PATH } from "./platzi-paths";

/** Isotipo oficial de Platzi. Hereda el color con `text-*` (por defecto verde Platzi). */
export function PlatziIsotype({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 23 32"
      className={cn("h-8 w-auto text-primary", className)}
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path fillRule="evenodd" clipRule="evenodd" d={PLATZI_ISOTYPE_PATH} />
    </svg>
  );
}

/**
 * Lockup de platziFC: logo oficial de Platzi (isotipo + wordmark) + "FC".
 * Mientras el club no tenga escudo propio (REQ §10, F0) este es el logotipo del sitio.
 */
export function ClubLogo({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  const h = { sm: "h-6", md: "h-7", lg: "h-12" }[size];
  const fc = { sm: "text-[0.7rem] px-1.5", md: "text-xs px-1.5", lg: "text-lg px-2.5" }[size];
  return (
    <span className={cn("inline-flex items-center gap-2 text-primary", className)}>
      <svg viewBox="0 0 92 32" className={cn(h, "w-auto")} fill="currentColor" aria-hidden="true">
        <path d={PLATZI_WORDMARK_PATH} />
        <path fillRule="evenodd" clipRule="evenodd" d={PLATZI_ISOTYPE_PATH} />
      </svg>
      <span
        className={cn(
          "rounded-md bg-primary py-0.5 font-display leading-none font-extrabold tracking-wide text-primary-foreground",
          fc,
        )}
      >
        FC
      </span>
      <span className="sr-only">platziFC</span>
    </span>
  );
}
