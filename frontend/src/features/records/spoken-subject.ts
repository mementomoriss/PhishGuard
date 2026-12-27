import { capText, revealAsText } from "@/lib/security/hidden-characters";
import { t } from "@/lib/texts";

/** For the name of a button that belongs to one email of many. */
export function spokenSubject(subject: string | null): string {
  return capText(revealAsText(subject ?? t.common.noSubject), 80).shown;
}
