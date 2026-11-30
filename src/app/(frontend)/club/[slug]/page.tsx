import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/common/Container";
import { PageHeader } from "@/components/common/PageHeader";
import { RichText } from "@/components/common/RichText";
import { cn } from "@/lib/utils";
import { getPage, getPagesBySection } from "@/modules/content/queries";

export async function generateStaticParams() {
  return (await getPagesBySection("club")).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/club/[slug]">): Promise<Metadata> {
  const page = await getPage("club", (await params).slug);
  return page ? { title: page.title } : {};
}

export default async function ClubPage({ params }: PageProps<"/club/[slug]">) {
  const { slug } = await params;
  const [page, siblings] = await Promise.all([getPage("club", slug), getPagesBySection("club")]);
  if (!page) notFound();
  return (
    <>
      <PageHeader eyebrow="El club" title={page.title} />
      <Container className="mt-10 grid gap-10 md:grid-cols-[14rem_1fr]">
        <nav aria-label="Secciones del club">
          <ul className="flex gap-2 overflow-x-auto md:flex-col">
            {siblings.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/club/${p.slug}`}
                  aria-current={p.slug === slug ? "page" : undefined}
                  className={cn("block rounded-lg px-3 py-2 text-sm whitespace-nowrap", p.slug === slug ? "bg-primary-container font-semibold text-primary-container-foreground" : "text-muted-foreground hover:text-foreground")}
                >
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="max-w-3xl"><RichText doc={page.content} /></div>
      </Container>
    </>
  );
}
