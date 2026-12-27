/** The page of one email. Its type lets the compiler check it against the routes. */
export const analysisHref = (id: number) => `/analysis/${id}` as const;
