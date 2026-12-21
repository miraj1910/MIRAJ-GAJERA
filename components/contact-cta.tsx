import { Send } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";

const contactEmail = "mirajgajera1910@gmail.com";
const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${contactEmail}`;

const contactMeta = [
  { label: "Based in", value: "Gujarat, India" },
  { label: "Focus", value: "Web & embedded systems" },
  { label: "Open to", value: "Collaborations & internships" }
];

export function ContactCta() {
  return (
    <section id="contact" className="content-rail page-shell">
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
        className="spotlight-card relative mt-11 overflow-hidden rounded border border-line bg-surface"
      >
        <div
          className="blueprint-grid pointer-events-none absolute inset-0 opacity-60"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-8 p-6 sm:p-10 lg:flex-row lg:items-center lg:justify-between lg:p-12">
          <div className="min-w-0">
            <p className="label-mono text-ink-muted">Email</p>
            <a
              href={`mailto:${contactEmail}`}
              className="focus-ring mt-3 inline-block break-all text-xl font-semibold tracking-[-0.02em] text-ink underline decoration-line-strong/50 decoration-1 underline-offset-[6px] transition hover:text-accent hover:decoration-accent sm:text-2xl"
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
              Open mail app
            </a>
          </div>
        </div>

        <dl className="relative grid border-t border-line sm:grid-cols-3">
          {contactMeta.map((item, index) => (
            <div
              key={item.label}
              className={`px-6 py-5 sm:px-8 sm:py-6 ${
                index > 0 ? "border-t border-line sm:border-l sm:border-t-0" : ""
              }`}
            >
              <dt className="label-mono text-ink-muted">{item.label}</dt>
              <dd className="mt-2 text-[15px] font-medium text-ink">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
