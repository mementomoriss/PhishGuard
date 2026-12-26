import type { Metadata } from "next";
import { AnalysisWorkspace } from "@/features/analysis/analysis-workspace";
import { readServerConfig } from "@/lib/server/config";
import { t } from "@/lib/texts";

export const metadata: Metadata = { title: t.analysis.title };

export default function AnalysisPage() {
  return <AnalysisWorkspace maxUploadBytes={readServerConfig().maxUploadBytes} />;
}
