import Link from "next/link";
import { ClubLogo } from "@/components/brand/Logo";
import { es } from "@/i18n/es";
import { getNavigation } from "@/modules/club/queries";
import { MobileNav } from "./MobileNav";
import { NavLink } from "./NavLink";

export async function Header() {
  const items = await getNavigation("header");
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label={es.a11y.home} className="rounded-md">
          <ClubLogo />
        </Link>
        <nav aria-label={es.a11y.mainNav} className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {items.map((item) => (
              <li key={item.url}>
                <NavLink href={item.url}>{item.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <MobileNav items={items.map(({ label, url }) => ({ label, url }))} />
      </div>
    </header>
  );
}
