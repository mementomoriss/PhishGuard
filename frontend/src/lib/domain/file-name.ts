/** Keeps the real extension apart, so "invoice.pdf.exe" cannot pass for a PDF. */
export function splitFileName(name: string): { base: string; extension: string } {
  const dot = name.lastIndexOf(".");
  if (dot <= 0 || dot === name.length - 1) return { base: name, extension: "" };
  return { base: name.slice(0, dot), extension: name.slice(dot) };
}
