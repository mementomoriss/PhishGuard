"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { requestAnalysis, type RecordAction } from "@/lib/api/client";
import type { ApiError } from "@/lib/domain/errors";
import type { Analysis } from "@/lib/domain/types";

/**
 * One finished analysis with everything the API said about it, which is more
 * than the database keeps. Held in memory only, never in browser storage.
 */
export interface SessionAnalysis {
  fileName: string;
  /** When this browser received the result, ISO 8601. */
  analyzedAt: string;
  analysis: Analysis;
}

export type AnalysisJob =
  | { status: "idle" }
  | { status: "running"; fileName: string; startedAt: number }
  /** Until the user opens the result, which has this record id. */
  | { status: "finished"; id: number; fileName: string; startedAt: number }
  | { status: "failed"; error: ApiError; isSeen: boolean };

/** What the upload form holds. Kept here so a failed run does not empty it. */
export interface AnalysisDraft {
  file: File | null;
  checkVirusTotal: boolean;
}

interface State {
  draft: AnalysisDraft;
  job: AnalysisJob;
  /** Newest first. */
  analyses: SessionAnalysis[];
}

type Action =
  | { type: "drafted"; draft: Partial<AnalysisDraft> }
  | { type: "started"; fileName: string; startedAt: number }
  | { type: "finished"; entry: SessionAnalysis; startedAt: number }
  | { type: "failed"; error: ApiError }
  | { type: "result seen"; id: number }
  | { type: "failure seen" }
  | { type: "released"; id: number }
  | { type: "deleted"; id: number };

const INITIAL_STATE: State = {
  draft: { file: null, checkVirusTotal: false },
  job: { status: "idle" },
  analyses: [],
};

const without = (analyses: readonly SessionAnalysis[], id: number) =>
  analyses.filter(({ analysis }) => analysis.id !== id);

/** The result with this id was opened or is gone: nothing points to it any more. */
const withoutResult = (job: AnalysisJob, id: number): AnalysisJob =>
  job.status === "finished" && job.id === id ? { status: "idle" } : job;

function reduce(state: State, action: Action): State {
  switch (action.type) {
    case "drafted":
      return {
        ...state,
        draft: { ...state.draft, ...action.draft },
        // Another file answers the last error. The option does not: the message stands above
        // it, and would pull it away from under the pointer.
        job:
          state.job.status === "failed" && "file" in action.draft ? { status: "idle" } : state.job,
      };
    case "started":
      return {
        ...state,
        job: { status: "running", fileName: action.fileName, startedAt: action.startedAt },
      };
    case "finished": {
      const { fileName, analysis } = action.entry;
      return {
        draft: { ...state.draft, file: null },
        job: { status: "finished", id: analysis.id, fileName, startedAt: action.startedAt },
        analyses: [action.entry, ...without(state.analyses, analysis.id)],
      };
    }
    case "failed":
      return {
        ...state,
        // Whoever cancelled it knows.
        job: { status: "failed", error: action.error, isSeen: action.error.code === "cancelled" },
      };
    case "result seen": {
      const job = withoutResult(state.job, action.id);
      return job === state.job ? state : { ...state, job };
    }
    case "failure seen":
      return state.job.status === "failed"
        ? { ...state, job: { ...state.job, isSeen: true } }
        : state;
    case "released":
      return {
        ...state,
        analyses: state.analyses.map((entry) =>
          entry.analysis.id === action.id
            ? { ...entry, analysis: { ...entry.analysis, decision: "DELIVER" } }
            : entry,
        ),
      };
    case "deleted":
      return {
        ...state,
        analyses: without(state.analyses, action.id),
        job: withoutResult(state.job, action.id),
      };
  }
}

interface AnalysisActions {
  updateDraft: (draft: Partial<AnalysisDraft>) => void;
  start: (file: File, options: { checkVirusTotal: boolean }) => Promise<void>;
  cancel: () => void;
  markResultSeen: (id: number) => void;
  markFailureSeen: () => void;
  /** Keeps the copies in this tab in step with a change to the stored record. */
  recordChanged: (action: RecordAction, id: number) => void;
}

const StateContext = createContext<State | null>(null);
const ActionsContext = createContext<AnalysisActions | null>(null);

const TEXT_FIELD = "input[type='search']";

/**
 * What is dropped next to the upload area, or on any other page, would open in the
 * browser: an email with its links live, or a link itself. Only text may be dropped,
 * and only into a field.
 */
function useDropGuard() {
  useEffect(() => {
    function refuse(event: DragEvent) {
      const { dataTransfer: transfer, defaultPrevented: isAccepted, target } = event;
      const isText = !transfer?.types.includes("Files");
      const isField = target instanceof Element && target.matches(TEXT_FIELD);
      if (isAccepted || (isText && isField)) return;
      event.preventDefault();
      if (transfer) transfer.dropEffect = "none";
    }
    window.addEventListener("dragover", refuse);
    window.addEventListener("drop", refuse);
    return () => {
      window.removeEventListener("dragover", refuse);
      window.removeEventListener("drop", refuse);
    };
  }, []);
}

/**
 * Lives in the root layout, so a running analysis and its results survive moving
 * between pages. They end with the tab.
 */
export function AnalysisProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, dispatch] = useReducer(reduce, INITIAL_STATE);
  const running = useRef<AbortController | null>(null);
  useDropGuard();

  const start = useCallback<AnalysisActions["start"]>(
    async (file, options) => {
      // The ref, unlike state, is already set when a second click arrives.
      if (running.current) return;
      const controller = new AbortController();
      running.current = controller;
      const startedAt = Date.now();
      dispatch({ type: "started", fileName: file.name, startedAt });

      const result = await requestAnalysis(file, { ...options, signal: controller.signal });
      running.current = null;
      if (!result.ok) {
        dispatch({ type: "failed", error: result.error });
        return;
      }

      dispatch({
        type: "finished",
        startedAt,
        entry: {
          fileName: file.name,
          analyzedAt: new Date().toISOString(),
          analysis: result.data,
        },
      });
      // The backend has stored a new email: drop lists that were read before it.
      router.refresh();
    },
    [router],
  );

  const actions = useMemo<AnalysisActions>(
    () => ({
      updateDraft: (draft) => dispatch({ type: "drafted", draft }),
      start,
      cancel: () => running.current?.abort(),
      markResultSeen: (id) => dispatch({ type: "result seen", id }),
      markFailureSeen: () => dispatch({ type: "failure seen" }),
      recordChanged: (action, id) =>
        dispatch({ type: action === "release" ? "released" : "deleted", id }),
    }),
    [start],
  );

  return (
    <ActionsContext value={actions}>
      <StateContext value={state}>{children}</StateContext>
    </ActionsContext>
  );
}

export function useAnalysisState(): State {
  const state = use(StateContext);
  if (!state) throw new Error("useAnalysisState needs an AnalysisProvider above it.");
  return state;
}

export function useAnalysisActions(): AnalysisActions {
  const actions = use(ActionsContext);
  if (!actions) throw new Error("useAnalysisActions needs an AnalysisProvider above it.");
  return actions;
}
