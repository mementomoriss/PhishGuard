/** PMG karantinaya aldığı postanın konusuna "SPAM:" ekler. */
function plainSubject(subject: string): string {
  return subject.replace(/^(\s*SPAM:)+/i, "").replace(/\s+/g, " ").trim();
}

/** PMG'nin saati ile analiz saati arasında kabul edilen fark, saniye. */
const CLOCK_SLACK = 300;

interface Candidate {
  subject?: string | null;
  created_at?: number | null;
}

/**
 * PMG karantinasındaki aynı konulu en yeni postayı bulur. Analizden önce gelmiş
 * postalar sayılmaz; yoksa eski bir denemenin sonucu gösterilirdi.
 */
export function findInPmg<T extends Candidate>(
  emails: readonly T[],
  subject: string,
  analyzedAt: string | null,
): T | null {
  const wanted = plainSubject(subject);
  if (!wanted) return null;

  const analyzed = analyzedAt ? Date.parse(analyzedAt) / 1000 : Number.NaN;
  const earliest = Number.isNaN(analyzed) ? 0 : analyzed - CLOCK_SLACK;

  let newest: T | null = null;
  for (const email of emails) {
    if (plainSubject(email.subject ?? "") !== wanted) continue;
    const arrived = email.created_at ?? 0;
    if (arrived >= earliest && (!newest || arrived > (newest.created_at ?? 0))) newest = email;
  }
  return newest;
}
