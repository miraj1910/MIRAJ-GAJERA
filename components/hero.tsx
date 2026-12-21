"use client";

import Link from "next/link";
import { useRef } from "react";
import {
  ArrowUpRight,
  Github,
  GraduationCap,
  Linkedin,
  Target,
  Twitter,
  Zap
} from "lucide-react";

const heroStats = [
  { label: "Based in", value: "Gujarat, India", icon: GraduationCap },
  { label: "Focus", value: "Web + embedded systems", icon: Target },
  { label: "Currently", value: "Learning & building", icon: Zap }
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
    <section id="top" className="hero-section page-shell">
      <div className="hero-decor" aria-hidden="true">
        <span className="hero-decor__ring hero-decor__ring--outer" />
        <span className="hero-decor__ring hero-decor__ring--inner" />
        <span className="hero-decor__shape hero-decor__shape--right" />
        <span className="hero-decor__shape hero-decor__shape--left" />
      </div>

      <div className="content-rail hero-content">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16">
          <div className="hero-shift">
            <p
              className="reveal inline-flex items-center gap-2.5 label-mono text-ink-muted"
              style={{ animationDelay: "40ms" }}
            >
              <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
              Software engineer · Embedded systems
            </p>

            <h1
              className="reveal hero-title mt-6"
              style={{ animationDelay: "100ms" }}
            >
              A learner who is <br className="hidden sm:inline" />
              <span className="text-accent">learning</span> with{" "}
              <br className="hidden sm:inline" />
              developing.
            </h1>

            <p
              className="reveal mt-7 max-w-xl text-[17px] leading-8 text-ink-soft sm:text-lg"
              style={{ animationDelay: "180ms" }}
            >
              I&apos;m Miraj Gajera, a learner who is learning web applications and
              embedded systems by developing and studying the existing ones.
            </p>

            <div
              className="reveal mt-9 flex flex-wrap items-center gap-x-5 gap-y-3"
              style={{ animationDelay: "260ms" }}
            >
              <Link href="/projects" className="btn-primary h-12 px-7 text-[12px]">
                See my work
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>

              <span className="hidden h-8 w-px bg-line sm:block" aria-hidden="true" />

              <div className="flex items-center gap-2.5">
                {socialLinks.map(({ label, href, icon: Icon }, index) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className={`focus-ring hero-social grid size-11 place-items-center rounded-full border transition ${
                      index === 0
                        ? "hero-social--primary border-ink bg-ink text-paper"
                        : "border-line bg-surface/90 text-ink"
                    }`}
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
              className="hero-panel spotlight-card mx-auto w-full"
            >
              <div className="hero-panel__head">
                <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ink">
                  <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
                  System map
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                  MG / 01
                </span>
              </div>

              <div className="hero-canvas">
                <div className="hero-layer layer-far absolute inset-0" aria-hidden="true">
                  <div className="chip-orbit chip-orbit-spin" />
                  <div className="chip-orbit chip-orbit-inner" />
                </div>

                <svg
                  className="hero-wires absolute inset-0 h-full w-full"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M36 24 L44 41"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeDasharray="4 5"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d="M64 24 L56 41"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeDasharray="4 5"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d="M36 76 L44 59"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeDasharray="4 5"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d="M64 76 L56 59"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeDasharray="4 5"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>

                <span className="wire-dot" style={{ left: "36%", top: "24%" }} aria-hidden="true" />
                <span className="wire-dot" style={{ left: "64%", top: "24%" }} aria-hidden="true" />
                <span className="wire-dot" style={{ left: "36%", top: "76%" }} aria-hidden="true" />
                <span className="wire-dot" style={{ left: "64%", top: "76%" }} aria-hidden="true" />

                <div className="hero-layer layer-far map-node map-node--tl">
                  <span className="map-node__label">
                    <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                    Embedded
                  </span>
                  <p className="map-node__value">C / C++ · RTOS</p>
                </div>

                <div className="hero-layer layer-mid map-node map-node--tr">
                  <span className="map-node__label">
                    <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                    Web
                  </span>
                  <p className="map-node__value">React · Next.js</p>
                </div>

                <div className="hero-layer layer-mid map-node map-node--bl">
                  <span className="map-node__label">
                    <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                    Currently
                  </span>
                  <p className="map-node__value">Building &amp; learning</p>
                  <div className="mt-2.5 flex gap-1" aria-hidden="true">
                    <span className="h-1 w-6 rounded-full bg-accent" />
                    <span className="h-1 w-3 rounded-full bg-accent/45" />
                    <span className="h-1 w-1.5 rounded-full bg-line-strong/50" />
                  </div>
                </div>

                <div className="hero-layer layer-far map-node map-node--br">
                  <span className="map-node__label">
                    <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                    Performance
                  </span>
                  <p className="map-node__value">Fast by default</p>
                </div>

                <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
                  <div className="hero-layer layer-near">
                    <div className="chip-pins hero-chip">
                      <div className="hero-chip__inner">
                        <span className="font-mono text-[9px] uppercase tracking-[0.28em] text-white/45">
                          Core
                        </span>
                        <span className="mt-0.5 font-mono text-[34px] font-bold leading-none tracking-[-0.06em] text-paper">
                          MG
                        </span>
                        <span className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#9fd6b3]">
                          Systems
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="hero-panel__foot">
                <span>Software</span>
                <span className="h-px flex-1 bg-line" aria-hidden="true" />
                <span>Hardware</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        className="hero-cards page-gutter reveal"
        style={{ animationDelay: "340ms" }}
      >
        <div className="hero-foot">
          <dl className="hero-stats">
            {heroStats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div key={stat.label} className="hero-stat">
                  <span className="hero-stat__icon" aria-hidden="true">
                    <Icon size={24} strokeWidth={1.8} />
                  </span>
                  <div className="hero-stat__text">
                    <dt className="label-mono text-ink-muted">{stat.label}</dt>
                    <dd className="hero-stat__value">{stat.value}</dd>
                  </div>
                </div>
              );
            })}
          </dl>

          <section aria-label="Principle" className="hero-quote">
            <p className="label-mono hidden shrink-0 text-ink-muted sm:block">
              Principle
            </p>
            <blockquote className="hero-quote__text">
              Optimization is not an afterthought;
              <br />
              it is the foundation of excellence
              <br />
              in the hardware world.
            </blockquote>
          </section>
        </div>
      </div>
    </section>
  );
}
