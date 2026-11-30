import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { buildPages, buildPublishedPosts, categories } from "@/modules/_mock/data";
import type { Category, Page, PageSection, Post, PostSummary } from "@/modules/types";

// TODO(T2.4): posts / categories / pages con el cliente público; RLS ya filtra lo no publicado.

async function publishedPosts(): Promise<Post[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");
  return buildPublishedPosts(Date.now());
}

const toSummary = ({ content, ...p }: Post): PostSummary => p;

export async function getPosts(opts: { category?: string; limit?: number } = {}): Promise<PostSummary[]> {
  let list = (await publishedPosts()).map(toSummary);
  if (opts.category) list = list.filter((p) => p.category?.slug === opts.category);
  return opts.limit ? list.slice(0, opts.limit) : list;
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  return (await publishedPosts()).find((p) => p.slug === slug) ?? null;
}

export async function getPostSlugs(): Promise<string[]> {
  return (await publishedPosts()).map((p) => p.slug);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("posts");
  return categories;
}

async function allPages(): Promise<Page[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("pages");
  return buildPages(Date.now());
}

export async function getPage(section: PageSection, slug: string): Promise<Page | null> {
  return (await allPages()).find((p) => p.section === section && p.slug === slug) ?? null;
}

export async function getPagesBySection(section: PageSection): Promise<Page[]> {
  return (await allPages()).filter((p) => p.section === section);
}
