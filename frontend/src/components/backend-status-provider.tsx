"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { useAnalysisState } from "@/features/analysis/analysis-store";
import { requestBackendState, type BackendState } from "@/lib/api/client";

export type Status = BackendState | "checking";

const ONLINE_INTERVAL_MS = 30_000;
const OFFLINE_INTERVAL_MS = 10_000;

const StatusContext = createContext<Status>("checking");
const CheckContext = createContext<() => void>(() => undefined);

export const useBackendStatus = () => use(StatusContext);

/** Asks at once instead of at the next interval. */
export const useBackendCheck = () => use(CheckContext);

/**
 * Asks now and then whether the backend answers. It stops while the tab is
 * hidden, and during an analysis: the backend handles one request at a time
 * then, so a check would time out and report a healthy server as offline.
 */
export function BackendStatusProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("checking");
  const [round, checkNow] = useReducer((count: number) => count + 1, 0);
  const lastStatus = useRef<Status>("checking");
  const isPaused = useAnalysisState().job.status === "running";

  useEffect(() => {
    if (isPaused) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function check() {
      clearTimeout(timer);
      if (document.hidden) return;
      const next = await requestBackendState(controller.signal).catch(() => "offline" as const);
      if (controller.signal.aborted) return;

      const cameBack = next === "online" && lastStatus.current === "offline";
      lastStatus.current = next;
      setStatus(next);
      // Pages rendered while the backend was away can now show data.
      if (cameBack) router.refresh();
      timer = setTimeout(check, next === "online" ? ONLINE_INTERVAL_MS : OFFLINE_INTERVAL_MS);
    }

    void check();
    document.addEventListener("visibilitychange", check);
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [isPaused, round, router]);

  return (
    <CheckContext value={checkNow}>
      <StatusContext value={status}>{children}</StatusContext>
    </CheckContext>
  );
}

/**
 * Part of every connection error on a page. The status may still be half a
 * minute old then, and would say "connected" next to it.
 */
export function RecheckBackend() {
  const isBelievedOnline = useBackendStatus() === "online";
  const checkNow = useBackendCheck();
  useEffect(() => {
    if (isBelievedOnline) checkNow();
  }, [isBelievedOnline, checkNow]);
  return null;
}
