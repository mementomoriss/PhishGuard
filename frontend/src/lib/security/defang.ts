/**
 * Writes a URL so that nothing turns it back into a link: `https://bad.example`
 * becomes `hxxps://bad[.]example`. This is the notation security teams already
 * paste into tickets and search for.
 */
export interface DefangedUrl {
  scheme: string;
  /** `user:password[@]`, a common way to disguise the real host. */
  userInfo: string;
  host: string;
  /** Port, path, query and fragment. */
  rest: string;
  /** True when the host was written with letters outside ASCII and is shown as DNS sees it. */
  isHostConverted: boolean;
  full: string;
}

const URL_SHAPE = /^([a-z][a-z0-9+.-]*):\/\/([^/?#\\]*)([\s\S]*)$/i;
const NESTED_URL = /(https?):\/\/([^/?#&\s\\]+)/gi;
const NON_ASCII = /[^\u0000-\u007F]/u;
const IPV6_HOST = /^\[[\da-f:.]+\]$/i;
/** The longest name DNS allows. */
const MAX_HOST_LENGTH = 253;

function defangScheme(scheme: string): string {
  return scheme.replace(/^http/i, "hxxp");
}

function defangHost(host: string): string {
  return IPV6_HOST.test(host) ? host.replaceAll(":", "[:]") : host.replaceAll(".", "[.]");
}

/**
 * The host in the ASCII form that DNS uses, so lookalike letters show. Null if it
 * has none. Converting takes far longer than the length suggests: a "host" of
 * 100,000 letters would keep the server busy for seconds.
 */
function asciiHost(rawUrl: string, writtenHost: string): string | null {
  if (!NON_ASCII.test(writtenHost) || writtenHost.length > MAX_HOST_LENGTH) return null;
  try {
    return new URL(rawUrl).hostname || null;
  } catch {
    return null;
  }
}

export function defangUrl(rawUrl: string): DefangedUrl {
  const match = URL_SHAPE.exec(rawUrl);
  if (!match) {
    const host = rawUrl.replaceAll(".", "[.]");
    return { scheme: "", userInfo: "", host, rest: "", isHostConverted: false, full: host };
  }

  const [, scheme = "", authority = "", remainder = ""] = match;
  const at = authority.lastIndexOf("@");
  const userInfo = at === -1 ? "" : `${authority.slice(0, at).replaceAll(".", "[.]")}[@]`;
  const hostAndPort = authority.slice(at + 1);
  const [, writtenHost = hostAndPort, port = ""] =
    /^(\[[^\]]*\]|[^:]*)(:\d*)?$/.exec(hostAndPort) ?? [];

  const converted = asciiHost(rawUrl, writtenHost);
  const host = defangHost(converted ?? writtenHost);
  const rest =
    port +
    remainder.replace(
      NESTED_URL,
      (_, innerScheme: string, innerHost: string) =>
        `${defangScheme(innerScheme)}://${innerHost.replaceAll(".", "[.]")}`,
    );
  const safeScheme = `${defangScheme(scheme)}://`;

  return {
    scheme: safeScheme,
    userInfo,
    host,
    rest,
    isHostConverted: converted !== null,
    full: safeScheme + userInfo + host + rest,
  };
}

/** For a bare domain or host name. */
export function defangDomain(domain: string): string {
  return defangHost(asciiHost(`http://${domain}`, domain) ?? domain);
}
