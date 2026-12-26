import { Fragment, type ReactNode } from "react";

interface RichTextProps {
  /** A sentence from texts.ts, with places such as `{phrases}`. */
  template: string;
  values: Record<string, ReactNode>;
}

/**
 * Puts elements into a sentence of the interface. Values from an email go in as
 * elements, so they are never joined into a string that something could parse.
 */
export function RichText({ template, values }: RichTextProps) {
  return template.split(/(\{\w+\})/).map((part, index) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1];
    return <Fragment key={index}>{name ? values[name] : part}</Fragment>;
  });
}
