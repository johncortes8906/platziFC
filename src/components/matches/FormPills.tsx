import { es } from "@/i18n/es";
import { cn } from "@/lib/utils";
import type { FormResult } from "@/modules/types";

const TONE: Record<FormResult, string> = {
  W: "bg-win text-primary-foreground",
  D: "bg-draw text-background",
  L: "bg-loss text-background",
};
const SHORT: Record<FormResult, string> = { W: "G", D: "E", L: "P" };

export function FormPills({ form, className }: { form: FormResult[]; className?: string }) {
  return (
    <ol className={cn("flex gap-1", className)} aria-label={form.map((r) => es.formResult[r]).join(", ")}>
      {form.map((r, i) => (
        <li key={i} aria-hidden="true" className={cn("grid size-5 place-items-center rounded-sm font-mono text-[0.65rem] font-bold", TONE[r])}>
          {SHORT[r]}
        </li>
      ))}
    </ol>
  );
}
