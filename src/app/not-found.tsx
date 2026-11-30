import Link from "next/link";
import { ClubLogo, PlatziIsotype } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { es } from "@/i18n/es";

export default function NotFound() {
  return (
    <main id="contenido" className="relative grid flex-1 place-items-center overflow-hidden px-4 py-24 text-center">
      <div className="pitch-lines pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
      <div className="relative flex flex-col items-center">
        <Link href="/" aria-label={es.a11y.home}><ClubLogo /></Link>
        <p className="mt-12 font-mono text-sm tracking-[0.3em] text-primary">404</p>
        <h1 className="mt-3 font-display text-5xl font-extrabold sm:text-7xl">{es.notFound.title}</h1>
        <p className="mt-4 max-w-md text-lg text-muted-foreground">{es.notFound.body}</p>
        <Button asChild size="lg" className="mt-8 h-11 rounded-full px-6 text-base font-semibold">
          <Link href="/">{es.notFound.cta}</Link>
        </Button>
        <PlatziIsotype className="mt-16 h-10 text-primary/40" />
      </div>
    </main>
  );
}
