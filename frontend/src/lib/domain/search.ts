/**
 * Folds text for searching, so that "sifre" finds "Şifre" and "bilgi" finds
 * "BİLGİ". Turkish has four letters where English has two (I, ı, İ, i), and
 * lower-casing alone gives different results in each language.
 *
 * Accents are taken away twice: first those that stand alone, because putting
 * thousands of them in order takes seconds, then those split off their letters.
 */
export function foldForSearch(text: string): string {
  return text
    .replace(/[İIı]/g, "i")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "");
}

export function matchesSearch(query: string, ...fields: (string | null)[]): boolean {
  const needle = foldForSearch(query.trim());
  return needle === "" || fields.some((field) => field && foldForSearch(field).includes(needle));
}
