import type { Metadata } from "next";
import { Suspense } from "react";
import { MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";
import { Container } from "@/components/common/Container";
import { PageHeader } from "@/components/common/PageHeader";
import { ContactForm } from "@/components/forms/ContactForm";
import { es } from "@/i18n/es";
import { getSiteSettings } from "@/modules/club/queries";

export const metadata: Metadata = { title: es.contact.title, description: es.contact.lead };

export default async function ContactPage({ searchParams }: PageProps<"/contacto">) {
  const settings = await getSiteSettings();
  return (
    <>
      <PageHeader eyebrow="Hablemos" title={es.contact.title} lead={es.contact.lead} />
      <Container className="mt-12 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <Suspense fallback={<ContactForm />}>
          <FormWithTopic searchParams={searchParams} />
        </Suspense>
        <aside className="space-y-4">
          <InfoRow icon={<MailIcon className="size-5" />} label="Correo">
            <a href={`mailto:${settings.contact_email}`} className="hover:text-primary">{settings.contact_email}</a>
          </InfoRow>
          {settings.contact_phone && <InfoRow icon={<PhoneIcon className="size-5" />} label="Teléfono">{settings.contact_phone}</InfoRow>}
          {settings.address && <InfoRow icon={<MapPinIcon className="size-5" />} label="Dirección">{settings.address}</InfoRow>}
        </aside>
      </Container>
    </>
  );
}

/** ?tema=commercial preselecciona el tema (enlace desde /patrocinadores). */
async function FormWithTopic({ searchParams }: { searchParams: PageProps<"/contacto">["searchParams"] }) {
  const { tema } = await searchParams;
  return <ContactForm defaultCategory={typeof tema === "string" ? tema : undefined} />;
}

function InfoRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-container text-primary" aria-hidden="true">{icon}</span>
      <div>
        <p className="text-xs tracking-wider text-muted-foreground uppercase">{label}</p>
        <p className="mt-1 font-medium">{children}</p>
      </div>
    </div>
  );
}
