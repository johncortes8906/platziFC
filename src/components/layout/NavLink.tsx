"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Enlace de navegación que marca la sección activa (aria-current). */
export function NavLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const section = "/" + href.split("/")[1];
  const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(section + "/") || pathname === section;
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-primary",
        className,
      )}
    >
      {children}
    </Link>
  );
}
