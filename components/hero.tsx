"use client";

import Link from "next/link";
import { useRef } from "react";
import {
  ArrowUpRight,
  Github,
  Linkedin,
  Twitter
} from "lucide-react";

const heroStats = [
  { label: "Based in", value: "Gujarat, India" },
  { label: "Focus", value: "Web + embedded systems" },
  { label: "Currently", value: "Learning & building" }
];

const socialLinks = [
  {
    label: "GitHub",
    href: "https://github.com/miraj1910",
    icon: Github
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/miraj-gajera-b25888380?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    icon: Linkedin
  },
  {
    label: "X",
    href: "https://x.com/GajeraMira72499",
    icon: Twitter
  }
];

export function Hero() {
  const panelRef = useRef<HTMLDivElement>(null);

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || !panelRef.current) return;

    const rect = panelRef.current.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));

    panelRef.current.style.setProperty("--tilt-x", (x * 2 - 1).toFixed(3));
    panelRef.current.style.setProperty("--tilt-y", (y * 2 - 1).toFixed(3));
  }

  function resetTilt() {
    panelRef.current?.style.setProperty("--tilt-x", "0");
    panelRef.current?.style.setProperty("--tilt-y", "0");
  }

  return (
    <section id="top" className="content-rail page-shell">
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16">
        <div>
          <p
            className="reveal inline-flex items-center gap-2.5 label-mono text-ink-muted"
            style={{ animationDelay: "40ms" }}
          >
            <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
            Software engineer · Embedded systems
          </p>

          <h1
            className="reveal mt-6 max-w-[15ch] text-balance text-[clamp(2.6rem,5.5vw,4.35rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-ink"
            style={{ animationDelay: "100ms" }}
          >
            Designing <span className="text-accent">efficient systems</span> for the
            real world.
          </h1>

          <p
            className="reveal mt-7 max-w-xl text-[17px] leading-8 text-ink-soft sm:text-lg"
            style={{ animationDelay: "180ms" }}
          >
            I&apos;m Miraj Gajera, a developer building practical web applications and
            embedded systems — work that is simple, fast, and close to the metal.
          </p>

          <div
            className="reveal mt-9 flex flex-wrap items-center gap-3"
            style={{ animationDelay: "260ms" }}
          >
            <Link href="/projects" className="btn-primary h-12 px-6 text-[13px]">
              See my work
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link href="/about" className="btn-secondary h-12 px-5 text-[13px]">
              About me
            </Link>

            <div className="ml-1 flex items-center gap-2 sm:ml-3">
              {socialLinks.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="focus-ring grid size-11 place-items-center rounded-[3px] border border-line bg-surface/80 text-ink-soft transition hover:border-accent/50 hover:text-accent"
                >
                  <Icon size={18} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div
          className="hero-stage hidden sm:block"
          onPointerMove={handlePointerMove}
          onPointerLeave={resetTilt}
        >
          <div
            ref={panelRef}
            data-spotlight
            className="hero-panel spotlight-card mx-auto w-full max-w-[520px]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3">
              <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
                System map
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                MG / 01
              </span>
            </div>

            <div className="hero-canvas blueprint-grid">
              <div className="hero-layer layer-far absolute inset-0" aria-hidden="true">
                <div className="chip-orbit chip-orbit-spin" />
                <div className="chip-orbit chip-orbit-inner" />
              </div>

              <svg
                className="absolute inset-0 h-full w-full text-line-strong"
                viewBox="0 0 480 360"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M166 72 L202 122"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeDasharray="4 5"
                />
                <path
                  d="M314 72 L278 122"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeDasharray="4 5"
                />
                <path
                  d="M314 292 L278 238"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeDasharray="4 5"
                />
                <circle cx="166" cy="72" r="3" fill="rgb(var(--c-accent))" />
                <circle cx="314" cy="72" r="3" fill="rgb(var(--c-accent))" />
                <circle cx="314" cy="292" r="3" fill="rgb(var(--c-accent))" />
              </svg>

              <div className="hero-layer layer-far absolute left-[3%] top-[10%] w-[31%] rounded-[3px] border border-line bg-surface/95 p-3 shadow-[0_10px_24px_rgba(17,24,19,0.06)]">
                <span className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-accent">
                  <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                  Embedded
                </span>
                <p className="mt-1.5 text-[13px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                  C / C++ · RTOS
                </p>
              </div>

              <div className="hero-layer layer-mid absolute right-[3%] top-[10%] w-[31%] rounded-[3px] border border-line bg-surface/95 p-3 shadow-[0_10px_24px_rgba(17,24,19,0.06)]">
                <span className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-accent">
                  <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                  Web
                </span>
                <p className="mt-1.5 text-[13px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                  React · Next.js
                </p>
              </div>

              <div className="hero-layer layer-mid absolute bottom-[9%] right-[3%] w-[31%] rounded-[3px] border border-line bg-surface/95 p-3 shadow-[0_10px_24px_rgba(17,24,19,0.06)]">
                <span className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-accent">
                  <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                  Performance
                </span>
                <p className="mt-1.5 text-[13px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                  Fast by default
                </p>
              </div>

              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className="hero-layer layer-near">
                  <div className="chip-pins relative h-[122px] w-[122px] rounded-md bg-ink p-1.5 shadow-[0_18px_36px_rgba(17,24,19,0.24)]">
                    <div className="flex h-full w-full flex-col items-center justify-center rounded-[3px] border border-white/10 bg-ink">
                      <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-white/45">
                        Core
                      </span>
                      <span className="mt-0.5 font-mono text-[34px] font-bold leading-none tracking-[-0.06em] text-paper">
                        MG
                      </span>
                      <span className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-[#8ad9a4]">
                        Systems
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="hero-layer layer-far absolute bottom-[9%] left-[4%]">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                  Currently
                </p>
                <p className="mt-1 font-mono text-[12px] font-medium text-ink">
                  Building &amp; learning
                </p>
                <div className="mt-2.5 flex gap-1" aria-hidden="true">
                  <span className="h-1 w-6 rounded-full bg-accent" />
                  <span className="h-1 w-3 rounded-full bg-accent/45" />
                  <span className="h-1 w-1.5 rounded-full bg-line-strong/50" />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 border-t border-line px-4 py-3 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
              <span>Software</span>
              <span className="h-px flex-1 bg-line" aria-hidden="true" />
              <span>Hardware</span>
            </div>
          </div>
        </div>
      </div>

      <dl
        className="reveal mt-14 grid border-y border-line sm:mt-16 sm:grid-cols-3"
        style={{ animationDelay: "340ms" }}
      >
        {heroStats.map((stat, index) => (
          <div
            key={stat.label}
            className={`flex flex-col gap-1.5 py-5 sm:px-6 ${
              index > 0 ? "border-t border-line sm:border-l sm:border-t-0" : "sm:pl-0"
            } ${index === heroStats.length - 1 ? "sm:pr-0" : ""}`}
          >
            <dt className="label-mono text-ink-muted">{stat.label}</dt>
            <dd className="text-base font-medium text-ink sm:text-[17px]">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
