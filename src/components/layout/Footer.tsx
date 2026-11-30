import Link from "next/link";
import { ClubLogo } from "@/components/brand/Logo";
import { es } from "@/i18n/es";
import { getNavigation, getSiteSettings } from "@/modules/club/queries";
import { SocialLinks } from "./SocialLinks";

export async function Footer() {
  const [settings, main, legal] = await Promise.all([
    getSiteSettings(),
    getNavigation("header"),
    getNavigation("legal"),
  ]);
  return (
    <footer className="mt-24 border-t border-border bg-surface-dim">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-4">
          <ClubLogo size="md" />
          <p className="max-w-sm text-muted-foreground">{settings.tagline}</p>
          <SocialLinks social={settings.social} />
        </div>
        <nav aria-label={es.a11y.mainNav}>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            {main.map((item) => (
              <li key={item.url}>
                <Link href={item.url} className="text-muted-foreground hover:text-primary">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <address className="space-y-1 text-sm not-italic text-muted-foreground">
          <p className="font-heading text-base font-semibold text-foreground">{es.footer.contact}</p>
          <p>
            <a href={`mailto:${settings.contact_email}`} className="hover:text-primary">
              {settings.contact_email}
            </a>
          </p>
          {settings.contact_phone && <p>{settings.contact_phone}</p>}
          {settings.address && <p>{settings.address}</p>}
        </address>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:px-6 md:flex-row md:items-center md:justify-between">
          <p>
            © {settings.club_name}. {es.footer.rights} {es.footer.brandNote}
          </p>
          <nav aria-label={es.a11y.legalNav}>
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              {legal.map((item) => (
                <li key={item.url}>
                  <Link href={item.url} className="hover:text-primary">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
