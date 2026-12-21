"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";
import { X } from "lucide-react";
import { Modal } from "@/components/modal";

const navItems = [
  { label: "Projects", href: "/projects" },
  { label: "Contact", href: "/logs" }
];

export function Header() {
  const pathname = usePathname();
  const [isLogoOpen, setIsLogoOpen] = useState(false);

  const openLogoPreview = useCallback(() => setIsLogoOpen(true), []);
  const closeLogoPreview = useCallback(() => setIsLogoOpen(false), []);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-line/70 bg-paper/80 backdrop-blur-xl">
      <nav
        className="page-gutter flex h-[var(--header-h)] w-full items-center justify-between gap-2"
        aria-label="Primary navigation"
      >
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
          <span className="hidden items-center gap-2.5 sm:flex" aria-hidden="true">
            <span className="size-2 bg-accent" />
            <span className="h-px w-5 bg-line" />
          </span>
          <button
            type="button"
            className="focus-ring relative block size-10 shrink-0 overflow-hidden rounded-full bg-soft ring-1 ring-line-strong/30 transition hover:ring-accent/60"
            aria-label="Open profile picture"
            onClick={openLogoPreview}
          >
            <Image
              src="/uploads/logo.jpeg"
              alt="Miraj Gajera"
              fill
              sizes="40px"
              className="object-cover"
              priority
            />
          </button>
          <Link href="/" className="focus-ring flex min-h-11 items-center whitespace-nowrap">
            <span className="font-mono text-[15px] font-semibold uppercase leading-none tracking-[0.12em] text-ink min-[430px]:hidden">
              Miraj
            </span>
            <span className="hidden font-mono text-[17px] font-semibold uppercase leading-none tracking-[0.12em] text-ink min-[430px]:inline">
              Miraj Gajera
            </span>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`focus-ring relative inline-flex min-h-11 items-center px-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition sm:px-3 sm:text-xs sm:tracking-[0.14em] ${
                  isActive ? "font-medium text-ink" : "text-ink-muted hover:text-ink"
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute bottom-1.5 left-1.5 right-1.5 h-px origin-left bg-accent transition-transform duration-300 sm:left-3 sm:right-3 ${
                    isActive ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </Link>
            );
          })}
        </div>
      </nav>

      <Modal
        open={isLogoOpen}
        onClose={closeLogoPreview}
        labelledBy="profile-preview-title"
        describedBy="profile-preview-description"
        panelClassName="relative w-full max-w-[420px] rounded-[18px] border border-line bg-surface p-3 shadow-panel"
      >
        <div className="relative aspect-square overflow-hidden rounded-[12px] bg-soft">
          <Image
            src="/uploads/logo.jpeg"
            alt="Miraj Gajera profile picture"
            fill
            sizes="(min-width: 640px) 396px, calc(100vw - 64px)"
            className="object-cover"
            priority
          />
        </div>
        <span id="profile-preview-title" className="sr-only">
          Profile picture preview
        </span>
        <span id="profile-preview-description" className="sr-only">
          Press Escape or use the close button to close this preview.
        </span>
        <button
          type="button"
          className="focus-ring absolute right-5 top-5 grid size-11 place-items-center rounded-full border border-line bg-surface/95 text-ink shadow-sm transition hover:border-accent hover:text-accent"
          aria-label="Close profile picture"
          onClick={closeLogoPreview}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </Modal>
    </header>
  );
}
