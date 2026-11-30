import { Badge } from "@/components/ui/badge";
import { es } from "@/i18n/es";
import { cn } from "@/lib/utils";
import type { MatchStatus } from "@/modules/types";

export function MatchStatusBadge({ status, className }: { status: MatchStatus; className?: string }) {
  const tone: Record<MatchStatus, string> = {
    scheduled: "bg-secondary text-secondary-foreground",
    live: "bg-brand-red text-background animate-pulse",
    finished: "bg-surface-high text-muted-foreground",
    postponed: "bg-brand-yellow text-background",
    suspended: "bg-brand-yellow text-background",
  };
  return <Badge className={cn("font-mono tracking-wide uppercase", tone[status], className)}>{es.matchStatus[status]}</Badge>;
}
