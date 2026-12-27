import { CircleCheck, OctagonMinus, TriangleAlert, type LucideIcon } from "lucide-react";
import type { Decision } from "@/lib/domain/decision";

/**
 * A decision always has its own outline as well as its own colour: a circle, a
 * triangle, an octagon. The shapes stay apart in greyscale.
 */
export const DECISION_ICONS: Record<Decision, LucideIcon> = {
  DELIVER: CircleCheck,
  TAG: TriangleAlert,
  QUARANTINE: OctagonMinus,
};

export const DECISION_MARK: Record<Decision, string> = {
  DELIVER: "text-deliver",
  TAG: "text-tag",
  QUARANTINE: "text-quarantine",
};

export const DECISION_FILL: Record<Decision, string> = {
  DELIVER: "fill-deliver",
  TAG: "fill-tag",
  QUARANTINE: "fill-quarantine",
};

export const DECISION_STROKE: Record<Decision, string> = {
  DELIVER: "stroke-deliver",
  TAG: "stroke-tag",
  QUARANTINE: "stroke-quarantine",
};

export const DECISION_TEXT: Record<Decision, string> = {
  DELIVER: "text-deliver-text",
  TAG: "text-tag-text",
  QUARANTINE: "text-quarantine-text",
};

export const DECISION_TINT: Record<Decision, string> = {
  DELIVER: "bg-deliver-tint",
  TAG: "bg-tag-tint",
  QUARANTINE: "bg-quarantine-tint",
};
