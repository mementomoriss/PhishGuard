"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { t } from "@/lib/texts";
import { ChecksGuide, PhoneGuide, ScaleGuide } from "./analysis-guide";
import { analysisHref } from "./analysis-link";
import { useAnalysisState } from "./analysis-store";
import { RunningPanel } from "./running-panel";
import { SavingHelp } from "./saving-help";
import { SessionList } from "./session-list";
import { UploadForm } from "./upload-form";

export function AnalysisWorkspace({ maxUploadBytes }: { maxUploadBytes: number }) {
  const { job, analyses } = useAnalysisState();
  const router = useRouter();
  const finishedId = job.status === "finished" ? job.id : null;

  // A finished analysis opens its result, but only from this page: someone
  // reading something else is not moved away from it.
  useEffect(() => {
    if (finishedId !== null) router.push(analysisHref(finishedId));
  }, [finishedId, router]);

  return (
    <>
      <PageHeader title={t.analysis.title} description={t.analysis.description} />
      <div className="flex flex-col gap-8 max-md:gap-0">
        <div className="grid gap-8 max-md:pb-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="flex min-w-0 flex-col gap-3">
            {job.status === "running" || job.status === "finished" ? (
              <RunningPanel
                fileName={job.fileName}
                startedAt={job.startedAt}
                isFinished={job.status === "finished"}
              />
            ) : (
              <UploadForm maxUploadBytes={maxUploadBytes} />
            )}
            <p className="max-w-measure text-label text-muted">{t.analysis.privacy}</p>
            <SavingHelp />
          </div>
          <ScaleGuide />
        </div>
        {analyses.length > 0 && <SessionList analyses={analyses} />}
        <ChecksGuide />
        <PhoneGuide />
      </div>
    </>
  );
}
