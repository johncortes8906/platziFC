import { AlertBar } from "@/components/layout/AlertBar";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SkipLink } from "@/components/layout/SkipLink";

export default function FrontendLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipLink />
      <AlertBar />
      <Header />
      <main id="contenido" className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  );
}
