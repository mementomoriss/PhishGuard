import { ChevronRight, type LucideIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { Decision } from "@/lib/domain/decision";
import { cx } from "@/lib/cx";
import { DECISION_ICONS, DECISION_MARK, DECISION_TEXT, DECISION_TINT } from "./icons";

interface TileContent {
  label: string;
  value: string;
  /** Where the emails are that it counts. */
  href?: Route;
  /** Shows them without loading the page again, if they are on the same one. */
  onOpen?: () => void;
}

/** A decision brings its own colour and icon. */
export type Tile = TileContent & ({ decision: Decision } | { icon: LucideIcon });

interface TilesProps {
  label: string;
  tiles: readonly Tile[];
  note?: string;
}

/** The totals on a phone, two by two. Larger screens have <Figures>. */
export function Tiles({ label, tiles, note }: TilesProps) {
  return (
    <section aria-label={label} className="pb-4 md:hidden">
      <dl className="grid grid-cols-2 gap-2 min-[40rem]:grid-cols-4 tiny:grid-cols-1">
        {tiles.map((tile) => (
          <TileBox key={tile.label} tile={tile} />
        ))}
      </dl>
      {note && <p className="pt-2.5 text-label text-muted">{note}</p>}
    </section>
  );
}

function TileBox({ tile }: { tile: Tile }) {
  const { label, value, href, onOpen } = tile;
  const decision = "decision" in tile ? tile.decision : null;
  const Icon = "decision" in tile ? DECISION_ICONS[tile.decision] : tile.icon;
  return (
    <div
      className={cx(
        "relative flex flex-col-reverse gap-1 rounded-panel p-3 transition has-[a:active]:scale-97",
        decision ? DECISION_TINT[decision] : "bg-selected",
      )}
    >
      <dt className={cx("text-label font-semibold", decision && DECISION_TEXT[decision])}>
        {href ? (
          <Link
            href={href}
            onNavigate={(event) => {
              if (!onOpen) return;
              event.preventDefault();
              onOpen();
            }}
            className="flex items-center gap-0.5 after:absolute after:inset-0 after:rounded-panel focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-text"
          >
            {label}
            <ChevronRight aria-hidden className="size-4 shrink-0" />
          </Link>
        ) : (
          label
        )}
      </dt>
      {/* One line. An icon without room next to a long number is on the second and not seen. */}
      <dd className="flex h-7 flex-wrap items-center justify-between gap-x-2 overflow-hidden">
        <span className="text-figure font-bold">{value}</span>
        <Icon
          aria-hidden
          className={cx("size-5 shrink-0", decision ? DECISION_MARK[decision] : "text-muted")}
        />
      </dd>
    </div>
  );
}
