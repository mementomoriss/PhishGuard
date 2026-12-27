/**
 * Makes invisible characters visible.
 *
 * Text from an email can contain characters that change how it reads without
 * being seen: U+202E turns "exe.pdf" around, and a zero-width space hides a
 * difference between two addresses. They are shown as labels such as "U+202E"
 * instead of being removed, because their presence is a finding in itself.
 */
export type TextSegment = { type: "text"; value: string } | { type: "hidden"; codePoint: string };

/** U+2800 is a braille pattern without dots: a character that shows as nothing. */
const INVISIBLE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}\u2800]/u;
const WHITESPACE_CONTROL = /[\t\n\v\f\r\u0085\u2028\u2029]+/gu;

const ZERO_WIDTH_NON_JOINER = "\u200C";
const ZERO_WIDTH_JOINER = "\u200D";
const EMOJI_PRESENTATION = "\uFE0F";
const KEYCAP = "\u20E3";
const PICTOGRAPH = /\p{Extended_Pictographic}/u;
const EMOJI_TAIL = /[\p{Emoji_Modifier}\uFE0F]/u;
const LETTER_OR_MARK = /[\p{L}\p{M}]/u;
/** Scripts in which a joiner is never needed, so one there is suspicious. */
const ALPHABET_WITHOUT_JOINERS = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}]/u;

function belongsToEmoji(characters: string[], index: number): boolean {
  const previous = characters[index - 1] ?? "";
  const next = characters[index + 1] ?? "";
  if (characters[index] === EMOJI_PRESENTATION) return PICTOGRAPH.test(previous) || next === KEYCAP;
  if (characters[index] !== ZERO_WIDTH_JOINER) return false;
  const joinsFrom = PICTOGRAPH.test(previous) || EMOJI_TAIL.test(previous);
  return joinsFrom && PICTOGRAPH.test(next);
}

/** Persian and the Indic scripts spell words with joiners. */
function belongsToSpelling(characters: string[], index: number): boolean {
  const character = characters[index];
  if (character !== ZERO_WIDTH_NON_JOINER && character !== ZERO_WIDTH_JOINER) return false;
  return [characters[index - 1] ?? "", characters[index + 1] ?? ""].every(
    (neighbour) => LETTER_OR_MARK.test(neighbour) && !ALPHABET_WITHOUT_JOINERS.test(neighbour),
  );
}

function codePointLabel(character: string): string {
  const value = character.codePointAt(0) ?? 0;
  return `U+${value.toString(16).toUpperCase().padStart(4, "0")}`;
}

export function revealHiddenCharacters(value: string): TextSegment[] {
  // Folded headers contain line breaks; on one line they read as a space.
  const characters = Array.from(value.replace(WHITESPACE_CONTROL, " "));
  const segments: TextSegment[] = [];
  let visible = "";

  characters.forEach((character, index) => {
    const isHidden =
      INVISIBLE.test(character) &&
      !belongsToEmoji(characters, index) &&
      !belongsToSpelling(characters, index);

    if (!isHidden) {
      visible += character;
      return;
    }
    if (visible) segments.push({ type: "text", value: visible });
    visible = "";
    segments.push({ type: "hidden", codePoint: codePointLabel(character) });
  });

  if (visible) segments.push({ type: "text", value: visible });
  return segments;
}

/** The same as plain text, for copying and for accessible names. */
export function revealAsText(value: string): string {
  return revealHiddenCharacters(value)
    .map((segment) => (segment.type === "text" ? segment.value : `[${segment.codePoint}]`))
    .join("");
}

/** Below this, saying what was cut would take more room than showing it. */
const SHORTEST_CUT = 40;

/** Cuts very long text and reports how much was left out. */
export function capText(
  value: string,
  maxLength: number,
  keep: "start" | "end" = "start",
): { shown: string; omitted: number } {
  const characters = Array.from(value);
  if (characters.length <= maxLength + SHORTEST_CUT) return { shown: value, omitted: 0 };
  const kept = keep === "start" ? characters.slice(0, maxLength) : characters.slice(-maxLength);
  return { shown: kept.join(""), omitted: characters.length - maxLength };
}
