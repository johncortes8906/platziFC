"use client";

import { MenuIcon } from "lucide-react";
import { useState } from "react";
import { ClubLogo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { es } from "@/i18n/es";
import { NavLink } from "./NavLink";

export function MobileNav({ items }: { items: { label: string; url: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="lg:hidden" aria-label={es.a11y.openMenu}>
          <MenuIcon className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full max-w-xs bg-background">
        <SheetHeader>
          <SheetTitle>
            <ClubLogo size="sm" />
            <span className="sr-only">{es.a11y.menu}</span>
          </SheetTitle>
        </SheetHeader>
        <nav aria-label={es.a11y.mainNav} className="px-2" onClick={() => setOpen(false)}>
          <ul className="flex flex-col">
            {items.map((item) => (
              <li key={item.url}>
                <NavLink href={item.url} className="block px-3 py-3 font-display text-2xl font-semibold">
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
