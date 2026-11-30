import Link from "next/link";
import { cn } from "@/lib/utils";
import { getActiveAlert } from "@/modules/club/queries";

export async function AlertBar() {
  const alert = await getActiveAlert();
  if (!alert) return null;
  const tone = {
    info: "bg-primary-container text-primary-container-foreground",
    warning: "bg-brand-yellow text-background",
    critical: "bg-brand-red text-background",
  }[alert.level];
  const body = <p className="mx-auto max-w-7xl px-4 py-2 text-center text-sm font-medium sm:px-6">{alert.message}</p>;
  return (
    <div role="status" className={cn(tone)}>
      {alert.url ? <Link href={alert.url} className="block hover:underline">{body}</Link> : body}
    </div>
  );
}
