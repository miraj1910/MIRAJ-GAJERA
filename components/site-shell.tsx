"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/header";
import { PointerEffects } from "@/components/pointer-effects";

const footerLinks = [
  { label: "Email", href: "mailto:mirajgajera1910@gmail.com", external: false },
  { label: "GitHub", href: "https://github.com/miraj1910", external: true },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/miraj-gajera-b25888380?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    external: true
  },
  { label: "X", href: "https://x.com/GajeraMira72499", external: true }
];

function Footer() {
  return (
    <footer className="relative z-10 border-t border-line/70 bg-paper/60 backdrop-blur-sm">
      <div className="page-gutter flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="label-mono text-[11px] text-ink-muted">© 2026 Miraj Gajera</p>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-1">
          {footerLinks.map((item) =>
            item.external ? (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="focus-ring inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted transition hover:text-accent"
              >
                {item.label}
              </a>
            ) : (
              <a
                key={item.label}
                href={item.href}
                className="focus-ring inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted transition hover:text-accent"
              >
                {item.label}
              </a>
            )
          )}
        </nav>
      </div>
    </footer>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <>
      <PointerEffects />
      <div id="app-root" className="flex min-h-screen flex-col">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <Header />
        <main
          id="main-content"
          key={pathname}
          className="page-enter relative z-10 flex-1"
        >
          {children}
        </main>
        <Footer />
      </div>
    </>
  );
}
