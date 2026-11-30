import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { Container } from "@/components/common/Container";
import { RichText } from "@/components/common/RichText";
import { PostCard } from "@/components/news/PostCard";
import { PostCover } from "@/components/news/PostCover";
import { es } from "@/i18n/es";
import { formatDate } from "@/lib/format";
import { getPostBySlug, getPostSlugs, getPosts } from "@/modules/content/queries";

export async function generateStaticParams() {
  return (await getPostSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/noticias/[slug]">): Promise<Metadata> {
  const post = await getPostBySlug((await params).slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt ?? undefined,
    alternates: { canonical: `/noticias/${post.slug}` },
    openGraph: { type: "article", title: post.title, description: post.excerpt ?? undefined, publishedTime: post.published_at },
  };
}

export default async function PostPage({ params }: PageProps<"/noticias/[slug]">) {
  const { slug } = await params;
  const [post, latest] = await Promise.all([getPostBySlug(slug), getPosts({ limit: 4 })]);
  if (!post) notFound();
  const related = latest.filter((p) => p.slug !== slug).slice(0, 3);

  return (
    <article>
      <Container className="max-w-3xl pt-10">
        <Link href="/noticias" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary">
          <ArrowLeftIcon className="size-4" aria-hidden="true" /> {es.news.back}
        </Link>
        <header className="mt-6">
          {post.category && <p className="font-mono text-xs font-semibold tracking-[0.2em] text-primary uppercase">{post.category.name}</p>}
          <h1 className="mt-3 font-display text-4xl leading-tight font-extrabold sm:text-5xl">{post.title}</h1>
          {post.excerpt && <p className="mt-4 text-xl text-muted-foreground">{post.excerpt}</p>}
          <p className="mt-6 text-sm text-muted-foreground">
            {post.author_name && <>{es.news.by} <span className="text-foreground">{post.author_name}</span> · </>}
            <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>
          </p>
        </header>
      </Container>
      <Container className="mt-8 max-w-5xl">
        <PostCover src={post.hero_image_url} alt={post.hero_image_alt} category={post.category?.name} priority className="rounded-3xl" sizes="(min-width: 1024px) 1024px, 100vw" />
      </Container>
      <Container className="mt-10 max-w-3xl">
        <RichText doc={post.content} />
      </Container>
      {related.length > 0 && (
        <Container className="mt-20">
          <h2 className="mb-6 font-display text-2xl font-bold">{es.news.related}</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {related.map((p) => <PostCard key={p.slug} post={p} />)}
          </div>
        </Container>
      )}
    </article>
  );
}
