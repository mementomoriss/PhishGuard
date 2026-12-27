import { ChevronDown } from "lucide-react";
import { t } from "@/lib/texts";

/** Where a mail program hides what this page needs. Next to the place that asks for it. */
export function SavingHelp() {
  return (
    <details className="group max-md:hidden">
      <summary className="flex min-h-control w-fit items-center gap-2 rounded-control font-medium">
        {t.analysis.export.title}
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="pt-2">
        <SavingSteps />
      </div>
    </details>
  );
}

export function SavingSteps() {
  const { gmail, outlookWeb, outlookNew, appleMail, note } = t.analysis.export;
  return (
    <>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
        {[gmail, outlookWeb, outlookNew, appleMail].map(({ name, steps }) => (
          <div key={name}>
            <dt className="font-medium max-md:font-semibold">{name}</dt>
            <dd className="text-label text-muted">{steps}</dd>
          </div>
        ))}
      </dl>
      <p className="pt-3 text-label text-muted">{note}</p>
    </>
  );
}
