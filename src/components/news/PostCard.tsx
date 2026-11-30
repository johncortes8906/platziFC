import Link from "next/link";
import { formatShortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PostSummary } from "@/modules/types";
import { PostCover } from "./PostCover";

export function PostCard({ post, featured = false, priority = false }: { post: PostSummary; featured?: boolean; priority?: boolean }) {
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary/60", featured && "md:col-span-2 md:row-span-2")}>
      <PostCover
        src={post.hero_image_url}
        alt={post.hero_image_alt}
        category={post.category?.name}
        priority={priority}
        className={featured ? "md:aspect-auto md:flex-1" : undefined}
        sizes={featured ? "(min-width: 768px) 66vw, 100vw" : undefined}
      />
      <div className={cn("flex flex-col gap-2 p-5", !featured && "flex-1")}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {post.category && <span className="font-semibold tracking-wider text-primary uppercase">{post.category.name}</span>}
          <time dateTime={post.published_at}>{formatShortDate(post.published_at)}</time>
        </div>
        <h3 className={cn("font-display font-bold text-balance", featured ? "text-2xl sm:text-3xl" : "text-lg")}>
          <Link href={`/noticias/${post.slug}`} className="after:absolute after:inset-0 group-hover:text-primary">
            {post.title}
          </Link>
        </h3>
        {post.excerpt && <p className="line-clamp-3 text-sm text-muted-foreground">{post.excerpt}</p>}
      </div>
    </article>
  );
}
