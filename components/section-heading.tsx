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
      <div className="flex items-center gap-3">
        <span className="label-mono text-accent">{index}</span>
        <span className="h-px w-8 bg-line-strong/60" aria-hidden="true" />
        <span className="label-mono text-ink-muted">{label}</span>
      </div>
      <Heading className="mt-5 max-w-3xl text-balance text-[clamp(2rem,4.2vw,3.25rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">
        {title}
      </Heading>
      {description ? (
        <p className="mt-5 max-w-2xl text-base leading-8 text-ink-muted sm:text-lg">
          {description}
        </p>
      ) : null}
    </header>
  );
}
