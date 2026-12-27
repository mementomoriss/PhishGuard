"use client";

import { useEffect } from "react";
import { useAnalysisActions } from "./analysis-store";

/**
 * Tells the rest of the app that this result is open. It stands outside the part
 * of the page that waits for the record: whoever goes back meanwhile must find
 * the upload form, not a finished analysis that opens its result again.
 */
export function ResultSeen({ id }: { id: number }) {
  const { markResultSeen } = useAnalysisActions();
  useEffect(() => markResultSeen(id), [id, markResultSeen]);
  return null;
}
