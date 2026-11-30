"use server";

import { es } from "@/i18n/es";
import { contactSchema, type ContactField, type ContactState } from "@/modules/club/contact-schema";

/**
 * TODO(T2.13): Turnstile + rate limit (rpc rate_limit_hit) + insert en contact_messages
 * con el cliente admin. Hoy solo valida con Zod y NO guarda nada.
 */
export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) {
    const errors: ContactState["errors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as ContactField;
      errors[key] ??= issue.message;
    }
    const { consent: _consent, ...values } = raw;
    return { status: "error", message: "Revisa los campos marcados.", errors, values };
  }
  return { status: "ok", message: es.contact.demoNotice };
}
