import { Fragment } from "react";
import { cx } from "@/lib/cx";
import { format } from "@/lib/format";
import { capText, revealHiddenCharacters } from "@/lib/security/hidden-characters";
import { t } from "@/lib/texts";

interface UntrustedTextProps {
  value: string;
  /** Longer text is cut, and the cut is stated. */
  maxLength?: number;
  /** What stays of it. Of an address the end says who it belongs to. */
  keep?: "start" | "end";
  className?: string;
}

/**
 * The only way text from an email reaches the page. It is rendered as text,
 * never as HTML; invisible characters are made visible; and <bdi> keeps
 * right-to-left text from reordering the interface around it.
 */
export function UntrustedText({
  value,
  maxLength = 1000,
  keep = "start",
  className,
}: UntrustedTextProps) {
  const { shown, omitted } = capText(value, maxLength, keep);
  return (
    <>
      <bdi className={cx("wrap-untrusted lookalikes-apart", className)}>
        {omitted > 0 && keep === "end" && "…"}
        {revealHiddenCharacters(shown).map((segment, index) =>
          segment.type === "text" ? (
            <Fragment key={index}>{segment.value}</Fragment>
          ) : (
            <span
              key={index}
              className="mx-0.5 rounded-chip border border-control px-1 text-caption text-muted"
            >
              <span className="sr-only">
                {format(t.common.hiddenCharacter, { code: segment.codePoint })}
              </span>
              <span aria-hidden>{segment.codePoint}</span>
            </span>
          ),
        )}
        {omitted > 0 && keep === "start" && "…"}
      </bdi>
      {omitted > 0 && (
        <span className="ml-1 text-caption text-muted">
          ({format(t.common.omitted, { count: omitted })})
        </span>
      )}
    </>
  );
}
