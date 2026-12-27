export interface SenderParts {
  name: string | null;
  address: string | null;
  /** An address written inside the name that differs from the real one. */
  addressInName: string | null;
}

/**
 * The lookbehind lets a match start only where a word starts. Without it, a name
 * of 100,000 characters would keep the server busy for seconds.
 */
const ADDRESS = /(?<![^\s<>"'(),;:@[\]])[^\s<>"'(),;:@[\]]+@[^\s<>"'(),;:@[\]]+/;
const NAME_AND_ADDRESS = /^([\s\S]*)<([^<>]*)>$/;

/**
 * Splits a From header into name and address. The name is free text chosen by
 * the sender, so both are always shown: `"it@company.com" <x@other.example>`.
 */
export function parseSender(header: string): SenderParts {
  const text = header.trim();
  const angled = NAME_AND_ADDRESS.exec(text);
  const address = (angled ? angled[2] : ADDRESS.exec(text)?.[0])?.trim() || null;
  const name = unquote(angled ? (angled[1] ?? "") : text.replace(address ?? "", ""));

  const inName = ADDRESS.exec(name)?.[0] ?? null;
  // Several addresses without names are allowed. The header is shown as it is.
  if (!angled && inName) return { name: null, address: text, addressInName: null };

  const differs = inName !== null && inName.toLowerCase() !== address?.toLowerCase();
  return {
    name: name && name !== address ? name : null,
    address,
    addressInName: differs ? inName : null,
  };
}

function unquote(value: string): string {
  const trimmed = value.trim();
  const quoted = /^"([\s\S]*)"$/.exec(trimmed);
  return (quoted ? (quoted[1] ?? "").replace(/\\(.)/g, "$1") : trimmed).trim();
}
