interface SteadyLabelProps {
  /** What the button says now. */
  children: string;
  /** Everything it can say. The longest of them sets the width. */
  options: readonly string[];
}

/** For a button whose text changes while it works: what stands next to it stays where it is. */
export function SteadyLabel({ children, options }: SteadyLabelProps) {
  return (
    <span className="grid place-items-center">
      {options.map((option) => (
        <span key={option} aria-hidden className="invisible col-start-1 row-start-1">
          {option}
        </span>
      ))}
      <span aria-live="polite" className="col-start-1 row-start-1">
        {children}
      </span>
    </span>
  );
}
