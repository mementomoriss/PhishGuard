/** The address of one page of the quarantine. Period and sorting come along. */
export function quarantineHref(current: URLSearchParams, page: number) {
  const query = new URLSearchParams(current);
  if (page === 1) query.delete("page");
  else query.set("page", String(page));
  return query.size > 0 ? (`/quarantine?${query.toString()}` as const) : "/quarantine";
}
