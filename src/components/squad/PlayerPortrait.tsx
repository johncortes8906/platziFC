import Image from "next/image";
import { PlatziIsotype } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";

/** Foto del jugador o, mientras no haya fotos, un retrato de marca con el dorsal. */
export function PlayerPortrait({ src, name, number, className, sizes }: { src: string | null; name: string; number: number; className?: string; sizes?: string }) {
  return (
    <div className={cn("relative aspect-[4/5] overflow-hidden bg-gradient-to-b from-surface-high to-primary-container", className)}>
      {src ? (
        <Image src={src} alt={`Retrato de ${name}`} fill sizes={sizes ?? "(min-width: 1024px) 25vw, 50vw"} className="object-cover object-top" />
      ) : (
        <div className="absolute inset-0" aria-hidden="true">
          <PlatziIsotype className="absolute top-1/2 left-1/2 h-3/4 -translate-x-1/2 -translate-y-1/2 text-primary/10" />
          <span className="absolute top-3 right-4 font-display text-7xl leading-none font-extrabold text-transparent [-webkit-text-stroke:2px_var(--primary)]">
            {number}
          </span>
        </div>
      )}
    </div>
  );
}
