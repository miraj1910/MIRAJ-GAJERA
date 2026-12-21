import type { ReactNode } from "react";

type SectionHeadingProps = {
  index: string;
  label: string;
  title: ReactNode;
  description?: ReactNode;
  as?: "h1" | "h2";
};

export function SectionHeading({
  index,
  label,
  title,
  description,
  as: Heading = "h2"
}: SectionHeadingProps) {
  return (
    <header>
      <p className="inline-flex items-center gap-2.5 label-mono text-ink-muted">
        <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
        {label}
        <span className="h-px w-6 bg-line-strong/50" aria-hidden="true" />
        <span className="text-accent">{index}</span>
      </p>
      <Heading className="mt-5 max-w-3xl text-balance text-[clamp(2.25rem,4.6vw,3.8rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-ink">
        {title}
      </Heading>
      {description ? (
        <p className="mt-5 max-w-2xl text-[17px] leading-8 text-ink-soft">
          {description}
        </p>
      ) : null}
    </header>
  );
}
