"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { RichText } from "@/components/ui/rich-text";
import { WaitingTicks } from "@/components/ui/risk-ticks";
import { UntrustedText } from "@/components/ui/untrusted-text";
import { useFocusOnMount } from "@/components/ui/use-focus-on-mount";
import { cx } from "@/lib/cx";
import { formatElapsed } from "@/lib/format";
import { t } from "@/lib/texts";
import { useAnalysisActions } from "./analysis-store";

const SLOW_AFTER_SECONDS = 10;

function useElapsedSeconds(startedAt: number): number {
  // Not from startedAt: the panel comes back when the user does.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return Math.max(0, Math.floor((now - startedAt) / 1000));
}

interface RunningPanelProps {
  fileName: string;
  startedAt: number;
  /** The panel stays until the page with the result opens. */
  isFinished: boolean;
}

/**
 * The backend reports no progress, so none is shown: only that work goes on, and
 * for how long.
 */
export function RunningPanel({ fileName, startedAt, isFinished }: RunningPanelProps) {
  const { cancel } = useAnalysisActions();
  const elapsed = useElapsedSeconds(startedAt);
  const heading = useFocusOnMount<HTMLHeadingElement>();

  return (
    <section
      aria-labelledby="running-title"
      className="flex min-h-64 lg:max-xl:min-h-68 flex-col items-center justify-center gap-4 rounded-panel border border-line bg-canvas p-6 text-center max-md:gap-5 max-md:border-0 max-md:p-4 max-md:pt-8"
    >
      <WaitingTicks className="h-8 w-auto max-md:h-10" />
      <div className="min-w-0 max-w-full">
        <h2
          id="running-title"
          ref={heading}
          tabIndex={-1}
          className="wrap-untrusted text-section font-semibold max-md:pb-1 max-md:font-bold"
        >
          <RichText
            template={t.analysis.running.title}
            values={{
              name: <UntrustedText value={fileName} maxLength={200} />,
            }}
          />
        </h2>
        <p className="text-muted md:hidden">{t.analysis.running.leave}</p>
        {/* The longer sentence keeps its place from the start, so nothing moves when it comes. */}
        <div className="grid text-muted">
          <p aria-hidden className="invisible col-start-1 row-start-1">
            {t.analysis.running.slow}
          </p>
          <p role="status" className="col-start-1 row-start-1">
            {elapsed >= SLOW_AFTER_SECONDS ? t.analysis.running.slow : t.analysis.running.body}
          </p>
        </div>
      </div>
      <p className="text-label text-muted">
        {t.analysis.running.elapsed}{" "}
        <span
          role="timer"
          className="font-medium text-text tabular-nums max-md:block max-md:text-title max-md:font-bold"
        >
          {formatElapsed(elapsed)}
        </span>
      </p>
      {/* On a phone it stands where the button was that has started the analysis. */}
      <Button
        onClick={cancel}
        className={cx("animate-open max-md:min-h-11 max-md:w-full", isFinished && "invisible")}
      >
        {t.analysis.running.cancel}
      </Button>
    </section>
  );
}
