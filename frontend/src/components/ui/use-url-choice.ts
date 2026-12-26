import { useSearchParams } from "next/navigation";

/**
 * Keeps a filter or sort order in the address, so it survives opening a result
 * and going back. Only values from `allowed` are accepted. Search text does not
 * belong here: it may contain a name or an address from an email.
 */
export function useUrlChoice<Value extends string>(
  name: string,
  allowed: readonly Value[],
  fallback: Value,
): [Value, (next: Value) => void] {
  const current = useSearchParams().get(name);
  const value = allowed.find((option) => option === current) ?? fallback;

  function setValue(next: Value) {
    const query = new URLSearchParams(window.location.search);
    if (next === fallback) query.delete(name);
    else query.set(name, next);
    const search = query.size > 0 ? `?${query}` : "";
    window.history.replaceState(null, "", window.location.pathname + search);
  }

  return [value, setValue];
}
