import type { SiteSettings } from "@/modules/types";
import { es } from "@/i18n/es";

const LABELS: Record<keyof SiteSettings["social"], string> = {
  instagram: "Instagram",
  x: "X",
  tiktok: "TikTok",
  youtube: "YouTube",
  facebook: "Facebook",
};

export function SocialLinks({ social }: { social: SiteSettings["social"] }) {
  const entries = (Object.keys(LABELS) as (keyof typeof LABELS)[]).filter((k) => social[k]);
  return (
    <ul aria-label={es.a11y.social} className="flex flex-wrap gap-2">
      {entries.map((key) => (
        <li key={key}>
          <a
            href={social[key]}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center rounded-full border border-border px-4 text-sm font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary"
          >
            {LABELS[key]}
          </a>
        </li>
      ))}
    </ul>
  );
}
