import { Container } from "./Container";

/** Encabezado de página interna: eyebrow + H1 + bajada, con el brillo verde de la marca. */
export function PageHeader({ eyebrow, title, lead, children }: { eyebrow?: string; title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden border-b border-border">
      <div className="glow-primary pointer-events-none absolute inset-0" aria-hidden="true" />
      <Container className="relative py-12 sm:py-16">
        {eyebrow && <p className="mb-3 font-mono text-xs font-medium tracking-[0.2em] text-primary uppercase">{eyebrow}</p>}
        <h1 className="font-display text-4xl font-extrabold sm:text-6xl">{title}</h1>
        {lead && <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{lead}</p>}
        {children}
      </Container>
    </div>
  );
}
