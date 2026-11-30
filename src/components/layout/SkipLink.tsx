import { es } from "@/i18n/es";

export function SkipLink() {
  return (
    <a
      href="#contenido"
      className="sr-only z-[100] rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      {es.a11y.skipToContent}
    </a>
  );
}
