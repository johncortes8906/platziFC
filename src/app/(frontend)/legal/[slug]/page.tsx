import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/common/Container";
import { PageHeader } from "@/components/common/PageHeader";
import { RichText } from "@/components/common/RichText";
import { es } from "@/i18n/es";
import { formatDate } from "@/lib/format";
import { getPage, getPagesBySection } from "@/modules/content/queries";

export async function generateStaticParams() {
  return (await getPagesBySection("legal")).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/legal/[slug]">): Promise<Metadata> {
  const page = await getPage("legal", (await params).slug);
  return page ? { title: page.title, robots: { index: true, follow: true } } : {};
}

export default async function LegalPage({ params }: PageProps<"/legal/[slug]">) {
  const page = await getPage("legal", (await params).slug);
  if (!page) notFound();
  return (
    <>
      <PageHeader eyebrow="Legal" title={page.title} lead={`Última actualización: ${formatDate(page.published_at)}`} />
      <Container className="mt-10 max-w-3xl">
        <p role="note" className="mb-8 rounded-xl border border-brand-yellow/50 bg-brand-yellow/10 px-4 py-3 text-sm text-brand-yellow">
          {es.legal.pending}
        </p>
        <RichText doc={page.content} />
      </Container>
    </>
  );
}
