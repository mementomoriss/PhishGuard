import { ChevronDown, Download, Gauge, ListChecks, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { BandLabels, BandScale } from "@/components/ui/risk-ticks";
import { t } from "@/lib/texts";
import { SavingSteps } from "./saving-help";

/** How the backend turns a score into a decision. */
export function ScaleGuide() {
  return (
    <section
      aria-labelledby="scale-title"
      className="max-lg:border-t max-lg:border-line max-lg:pt-6 max-md:hidden"
    >
      <h2 id="scale-title" className="pb-3 text-section font-semibold">
        {t.analysis.scale}
      </h2>
      <Scale />
    </section>
  );
}

function Scale() {
  return (
    <>
      <BandScale />
      <BandLabels />
      <p className="pt-3 text-label text-muted">{t.score.scale}</p>
      <p className="pt-1 text-label text-muted">{t.analysis.scaleNote}</p>
    </>
  );
}

/** What the backend really checks. */
export function ChecksGuide() {
  return (
    <section aria-labelledby="checks-title" className="border-t border-line pt-6 max-md:hidden">
      <h2 id="checks-title" className="pb-3 text-section font-semibold">
        {t.analysis.checks}
      </h2>
      <Checks />
    </section>
  );
}

function Checks() {
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
      {Object.values(t.analysis.checksList).map(({ name, text }) => (
        <div key={name}>
          <dt className="font-medium">{name}</dt>
          <dd className="text-label text-muted">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The same on a phone, together with the help for saving a file: closed, one row for each. */
export function PhoneGuide() {
  return (
    <div className="phone-section pt-0! md:hidden">
      <Topic icon={Download} title={t.analysis.export.title}>
        <p className="pb-3 text-label text-muted">{t.analysis.export.onComputer}</p>
        <SavingSteps />
      </Topic>
      <Topic icon={Gauge} title={t.analysis.scale}>
        <Scale />
      </Topic>
      <Topic icon={ListChecks} title={t.analysis.checks}>
        <Checks />
      </Topic>
    </div>
  );
}

interface TopicProps {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}

function Topic({ icon: Icon, title, children }: TopicProps) {
  return (
    <details className="group phone-edge not-last:border-b not-last:border-line">
      <summary className="flex min-h-14 items-center gap-3 px-gutter py-2.5 font-semibold transition-colors focus-visible:-outline-offset-2 active:bg-selected">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-selected tiny:hidden">
          <Icon aria-hidden className="size-4.5" />
        </span>
        <span className="flex-1">{title}</span>
        <ChevronDown
          aria-hidden
          className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="px-gutter pt-1 pb-4">{children}</div>
    </details>
  );
}
