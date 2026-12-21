import { Handshake, Layers, Mail, MapPin, Send } from "lucide-react";
import { PageDecor } from "@/components/page-decor";
import { SectionHeading } from "@/components/section-heading";

const contactEmail = "mirajgajera1910@gmail.com";
const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${contactEmail}`;

const contactMeta = [
  { label: "Based in", value: "Gujarat, India", icon: MapPin },
  { label: "Focus", value: "Web & embedded systems", icon: Layers },
  { label: "Open to", value: "Collaborations & internships", icon: Handshake }
];

export function ContactCta() {
  return (
    <section id="contact" className="page-section page-shell">
      <PageDecor />

      <div className="page-frame">
        <SectionHeading
          as="h1"
          index="02"
          label="Contact"
          title={
            <>
              Let&apos;s build something that{" "}
              <span className="text-accent">matters.</span>
            </>
          }
          description="Hardware, software, or something in between — tell me what you're working on and I'll get back to you."
        />

        <div
          data-spotlight
          className="spotlight-card relative mt-10 overflow-hidden rounded-[18px] border border-line bg-surface/95 shadow-panel"
        >
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_70%_at_85%_0%,rgba(255,255,255,0.85),transparent_72%),radial-gradient(42%_52%_at_8%_100%,rgba(23,105,61,0.06),transparent_74%)]"
            aria-hidden="true"
          />

          <div className="relative z-[2] flex flex-col gap-8 p-6 sm:p-9 lg:flex-row lg:items-center lg:justify-between lg:p-11">
            <div className="min-w-0">
              <p className="flex w-fit items-center gap-2 label-mono text-accent">
                <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                Email
              </p>
              <a
                href={`mailto:${contactEmail}`}
                className="focus-ring mt-3 block w-fit break-all text-xl font-semibold tracking-[-0.025em] text-ink underline decoration-line-strong/40 decoration-1 underline-offset-[6px] transition hover:text-accent hover:decoration-accent sm:text-2xl"
              >
                {contactEmail}
              </a>
              <p className="mt-3 text-sm leading-6 text-ink-muted">
                Usually replies within 1–2 days.
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
              <a
                href={gmailComposeUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-primary h-12 px-6 text-[13px]"
              >
                <Send size={15} aria-hidden="true" />
                Send a message
              </a>
              <a
                href={`mailto:${contactEmail}`}
                className="btn-secondary h-12 px-6 text-[13px]"
              >
                <Mail size={15} aria-hidden="true" />
                Open mail app
              </a>
            </div>
          </div>

          <dl className="relative z-[2] grid border-t border-line/80 sm:grid-cols-3">
            {contactMeta.map((item, index) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className={`flex items-center gap-3.5 px-6 py-5 sm:px-8 sm:py-6 ${
                    index > 0
                      ? "border-t border-line/80 sm:border-l sm:border-t-0"
                      : ""
                  }`}
                >
                  <span
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft/70 text-accent"
                    aria-hidden="true"
                  >
                    <Icon size={18} strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0">
                    <dt className="label-mono text-ink-muted">{item.label}</dt>
                    <dd className="mt-1 text-[15px] font-medium text-ink">
                      {item.value}
                    </dd>
                  </div>
                </div>
              );
            })}
          </dl>
        </div>
      </div>
    </section>
  );
}
