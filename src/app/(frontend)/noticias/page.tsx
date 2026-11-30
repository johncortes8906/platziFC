import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Container } from "@/components/common/Container";
import { PageHeader } from "@/components/common/PageHeader";
import { PostCard } from "@/components/news/PostCard";
import { Skeleton } from "@/components/ui/skeleton";
import { es } from "@/i18n/es";
import { cn } from "@/lib/utils";
import { getCategories, getPosts } from "@/modules/content/queries";

export const metadata: Metadata = { title: es.news.title, description: es.news.lead };

export default function NewsPage({ searchParams }: PageProps<"/noticias">) {
  return (
    <>
      <PageHeader eyebrow="platziFC" title={es.news.title} lead={es.news.lead} />
      <Container className="mt-10">
        <Suspense fallback={<NewsSkeleton />}>
          <NewsList searchParams={searchParams} />
        </Suspense>
      </Container>
    </>
  );
}

async function NewsList({ searchParams }: { searchParams: PageProps<"/noticias">["searchParams"] }) {
  const { categoria } = await searchParams;
  const active = typeof categoria === "string" ? categoria : undefined;
  const [categories, posts] = await Promise.all([getCategories(), getPosts({ category: active })]);
  const chips = [{ name: es.news.all, slug: undefined as string | undefined }, ...categories];

  return (
    <>
      <nav aria-label="Categorías" className="mb-8">
        <ul className="flex flex-wrap gap-2">
          {chips.map((c) => {
            const current = c.slug === active;
            return (
              <li key={c.name}>
                <Link
                  href={c.slug ? `/noticias?categoria=${c.slug}` : "/noticias"}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                    current ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary hover:text-foreground",
                  )}
                >
                  {c.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {posts.length === 0 ? (
        <p className="text-muted-foreground">{es.news.empty}</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p, i) => <PostCard key={p.slug} post={p} priority={i < 3} />)}
        </div>
      )}
    </>
  );
}

function NewsSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-[4/3] rounded-2xl" />)}
    </div>
  );
}
