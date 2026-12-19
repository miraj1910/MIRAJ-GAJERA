import Image from "next/image";
import { SectionHeading } from "@/components/section-heading";

const profileLines = [
  <>
    I&apos;m a developer with an interest in both software and hardware, focused
    on building efficient and practical solutions.
  </>,
  <>
    I work with{" "}
    <span className="rounded-[2px] bg-accent-soft px-1 py-0.5 font-medium text-ink">
      React and Next.js
    </span>{" "}
    to create modern web applications, while also exploring embedded systems,
    C/C++, RTOS concepts, and hardware fundamentals.
  </>,
  <>
    Interested in clean design, performance, and continuously learning how
    software interacts with real-world systems.
  </>
];

const status = [
  ["Role", "L3 Software Student"],
  ["Focus", "Embedded & IoT"],
  ["Uptime", "1+ year learning"],
  ["Base", "Gujarat, India"]
];

export function SystemProfile({
  headingLevel = "h2",
  standalone = false
}: {
  headingLevel?: "h1" | "h2";
  standalone?: boolean;
}) {
  const SubHeading = headingLevel === "h1" ? "h2" : "h3";

  return (
    <section
      id="about"
      className={`content-rail ${
        standalone ? "page-shell" : "section-space pb-20 sm:pb-28"
      }`}
    >
      <SectionHeading
        as={headingLevel}
        index="01"
        label="About"
        title={
          <>
            Simple systems, <span className="text-accent">carefully built.</span>
          </>
        }
        description="A developer working where modern web software meets embedded hardware."
      />

      <div className="mt-11 grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.85fr)]">
        <article
          data-spotlight
          className="spotlight-card surface-card flex flex-col p-6 sm:p-9"
        >
          <div className="flex items-center justify-between gap-4 border-b border-line pb-5">
            <span className="flex items-center gap-2.5 label-mono text-ink-muted">
              <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
              Profile / Miraj Gajera
            </span>
            <span className="label-mono text-ink-muted">01</span>
          </div>

          <div className="mt-7 space-y-6 text-[17px] leading-[1.85] text-ink-soft sm:text-lg">
            {profileLines.map((line, index) => (
              <p key={index}>{line}</p>
            ))}
          </div>

          <div className="mt-9 flex items-center gap-3.5 border-t border-line pt-6">
            <span className="relative block size-10 shrink-0 overflow-hidden rounded-full bg-soft ring-1 ring-line">
              <Image
                src="/uploads/logo.jpeg"
                alt=""
                fill
                sizes="40px"
                className="object-cover"
              />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink">Miraj Gajera</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Developer · Gujarat, India
              </p>
            </div>
          </div>
        </article>

        <div className="flex flex-col gap-6">
          <div data-spotlight className="spotlight-card surface-card p-6 sm:p-7">
            <SubHeading className="label-mono text-ink-muted">
              Current status
            </SubHeading>
            <dl className="mt-5">
              {status.map(([label, value], index) => (
                <div
                  key={label}
                  className={`flex items-baseline justify-between gap-4 py-3.5 ${
                    index > 0 ? "border-t border-line" : "pt-0"
                  } ${index === status.length - 1 ? "pb-0" : ""}`}
                >
                  <dt className="label-mono text-ink-muted">{label}</dt>
                  <dd className="text-right font-mono text-[13px] font-medium text-ink">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div
            data-spotlight
            className="spotlight-card relative overflow-hidden rounded border border-accent/25 bg-accent-soft p-6 sm:p-7"
          >
            <span
              aria-hidden="true"
              className="absolute right-5 top-3 font-serif text-6xl leading-none text-accent/20"
            >
              &rdquo;
            </span>
            <SubHeading className="label-mono text-accent-strong">
              Core philosophy
            </SubHeading>
            <p className="mt-4 text-[17px] font-medium leading-8 text-ink">
              &ldquo;Optimization is not an afterthought; it is the foundation of
              excellence in the hardware world.&rdquo;
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
