import { capText, revealAsText } from "@/lib/security/hidden-characters";
import { defangUrl } from "@/lib/security/defang";

interface DefangedUrlProps {
  url: string;
  maxLength?: number;
}

const MAX_USER_INFO = 80;
/** DNS allows 253 characters, and "[.]" makes them more. */
const MAX_HOST = 300;

/** What stands before the host is cut at its end, so the "[@]" stays in view. */
function shortUserInfo(userInfo: string): string {
  const { shown, omitted } = capText(userInfo, MAX_USER_INFO);
  return omitted > 0 ? `${shown}…[@]` : userInfo;
}

/** Of a host, the end says who it belongs to. */
function shortHost(host: string): string {
  return host.length > MAX_HOST ? `…${host.slice(-MAX_HOST)}` : host;
}

/**
 * A URL from an email. Never a link, never requested, and written so that no
 * chat or ticket system turns it into one after copying. The host stands out
 * because it is the part that decides where a link goes.
 */
export function DefangedUrl({ url, maxLength = 400 }: DefangedUrlProps) {
  const parts = defangUrl(revealAsText(url));
  const rest = capText(parts.rest, maxLength);
  return (
    <bdi className="wrap-untrusted lookalikes-apart text-muted" dir="ltr">
      {parts.scheme}
      {shortUserInfo(parts.userInfo)}
      <span className="letters-apart font-semibold text-text">{shortHost(parts.host)}</span>
      {rest.shown}
      {rest.omitted > 0 && "…"}
    </bdi>
  );
}
