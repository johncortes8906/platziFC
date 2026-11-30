import Image from "next/image";
import { PlatziIsotype } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";

/** Imagen de portada; si la noticia no tiene foto, un arte de marca (isotipo sobre degradado). */
export function PostCover({ src, alt, category, priority, className, sizes }: {
  src: string | null;
  alt: string | null;
  category?: string;
  priority?: boolean;
  className?: string;
  sizes?: string;
}) {
  return (
    <div className={cn("relative aspect-[16/9] overflow-hidden bg-primary-container", className)}>
      {src ? (
        <Image src={src} alt={alt ?? ""} fill sizes={sizes ?? "(min-width: 1024px) 33vw, 100vw"} priority={priority} className="object-cover" />
      ) : (
        <div className="absolute inset-0" aria-hidden="true">
          <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_100%_0%,color-mix(in_oklab,var(--primary)_35%,transparent),transparent_60%)]" />
          <PlatziIsotype className="absolute -right-6 -bottom-10 h-[140%] text-primary/15" />
          {category && (
            <span className="absolute bottom-4 left-4 font-display text-3xl font-extrabold text-primary-container-foreground/80">{category}</span>
          )}
        </div>
      )}
    </div>
  );
}
