import type { ReactNode } from "react";

interface SectionHeaderProps {
  id?: string;
  title: ReactNode;
  note?: ReactNode;
  children?: ReactNode;
}

export function SectionHeader({ id, title, note, children }: SectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pb-3">
      <div className="min-w-0">
        <h2 id={id} className="text-section font-semibold max-md:font-bold">
          {title}
        </h2>
        {note && <p className="max-w-measure text-label text-muted">{note}</p>}
      </div>
      {children}
    </div>
  );
}
