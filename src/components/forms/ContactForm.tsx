"use client";

import Link from "next/link";
import { useActionState } from "react";
import { sendContactMessage } from "@/app/(frontend)/contacto/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { es } from "@/i18n/es";
import { CONTACT_CATEGORIES, type ContactField, type ContactState } from "@/modules/club/contact-schema";

const initial: ContactState = { status: "idle" };

export function ContactForm({ defaultCategory }: { defaultCategory?: string }) {
  const [state, action, pending] = useActionState(sendContactMessage, initial);
  const t = es.contact;
  const err = (f: ContactField) => state.errors?.[f];
  const describedBy = (f: ContactField) => (err(f) ? `${f}-error` : undefined);

  if (state.status === "ok") {
    return (
      <div role="status" className="rounded-2xl border border-primary/50 bg-primary-container p-6 text-primary-container-foreground">
        <p className="font-display text-xl font-bold text-primary">¡Gracias por escribirnos!</p>
        <p className="mt-2">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="space-y-5" aria-describedby={state.status === "error" ? "form-error" : undefined}>
      {state.status === "error" && (
        <p id="form-error" role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {state.message}
        </p>
      )}
      <Field id="full_name" label={t.name} error={err("full_name")}>
        <Input id="full_name" name="full_name" autoComplete="name" required defaultValue={state.values?.full_name} aria-invalid={!!err("full_name")} aria-describedby={describedBy("full_name")} className="h-11" />
      </Field>
      <Field id="email" label={t.email} error={err("email")}>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} aria-invalid={!!err("email")} aria-describedby={describedBy("email")} className="h-11" />
      </Field>
      <Field id="category" label={t.category} error={err("category")}>
        <select
          id="category"
          name="category"
          defaultValue={state.values?.category ?? defaultCategory ?? "general"}
          aria-invalid={!!err("category")}
          aria-describedby={describedBy("category")}
          className="h-11 w-full rounded-lg border border-input bg-input/30 px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {CONTACT_CATEGORIES.map((c) => <option key={c} value={c}>{t.categories[c]}</option>)}
        </select>
      </Field>
      <Field id="message" label={t.message} error={err("message")}>
        <Textarea id="message" name="message" rows={6} required defaultValue={state.values?.message} aria-invalid={!!err("message")} aria-describedby={describedBy("message")} />
      </Field>
      <div>
        <div className="flex items-start gap-3">
          {/* Checkbox nativo: no premarcado (Ley 1581) y se envía como "on" */}
          <input id="consent" name="consent" type="checkbox" className="mt-1 size-4 accent-[var(--primary)]" aria-invalid={!!err("consent")} aria-describedby={describedBy("consent")} />
          <Label htmlFor="consent" className="text-sm leading-relaxed font-normal text-muted-foreground">
            {t.consent}{" "}
            <Link href="/legal/tratamiento-de-datos" className="text-primary underline underline-offset-4">{t.consentLink}</Link>.
          </Label>
        </div>
        {err("consent") && <p id="consent-error" className="mt-1 text-sm text-destructive">{err("consent")}</p>}
      </div>
      <Button type="submit" size="lg" disabled={pending} className="h-11 w-full rounded-full text-base font-semibold sm:w-auto sm:px-8">
        {pending ? t.sending : t.submit}
      </Button>
      <p className="text-xs text-muted-foreground">{t.demoNotice}</p>
    </form>
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p id={`${id}-error`} className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
