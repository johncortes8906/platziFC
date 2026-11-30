import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

export function SectionHeading({ id, title, href, linkLabel }: { id?: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <h2 id={id} className="font-display text-2xl font-bold sm:text-3xl">
        {title}
      </h2>
      {href && linkLabel && (
        <Link href={href} className="group inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">
          {linkLabel}
          <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
