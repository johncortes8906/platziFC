import { z } from "zod";

export const CONTACT_CATEGORIES = ["general", "press", "commercial", "members"] as const;

/** Mismo contrato que public.contact_messages (0012). Se valida SIEMPRE en el servidor. */
export const contactSchema = z.object({
  full_name: z.string().trim().min(3, "Escribe tu nombre completo.").max(120),
  email: z.email("Escribe un correo válido.").max(254),
  category: z.enum(CONTACT_CATEGORIES, "Elige un tema."),
  message: z.string().trim().min(10, "El mensaje debe tener al menos 10 caracteres.").max(5000),
  consent: z.literal("on", "Debes autorizar el tratamiento de datos para enviarnos el mensaje."),
});

export type ContactField = keyof z.infer<typeof contactSchema>;

export interface ContactState {
  status: "idle" | "error" | "ok";
  message?: string;
  errors?: Partial<Record<ContactField, string>>;
  values?: Partial<Record<ContactField, string>>;
}
