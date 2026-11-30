import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { activeAlert, navigation, siteSettings, sponsors } from "@/modules/_mock/data";
import type { AlertBanner, NavigationItem, SiteSettings, Sponsor } from "@/modules/types";

// TODO(T1.9): leer site_settings / navigation_items con el cliente público (src/lib/supabase/public.ts).

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag("site-settings");
  return siteSettings;
}

export async function getNavigation(location: NavigationItem["location"]): Promise<NavigationItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("site-settings");
  return navigation.filter((n) => n.location === location).sort((a, b) => a.position - b.position);
}

// TODO(T2.12): alert_banners (is_active y vigencia starts_at/ends_at).
export async function getActiveAlert(): Promise<AlertBanner | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("home");
  return activeAlert;
}

// TODO(T2.11): sponsors vigentes (is_active y starts_on/ends_on).
export async function getSponsors(): Promise<Sponsor[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("sponsors");
  return [...sponsors].sort((a, b) => a.position - b.position);
}
