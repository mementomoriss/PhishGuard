import { TriangleAlert } from "lucide-react";
import { parseSender } from "@/lib/domain/sender";
import { cx } from "@/lib/cx";
import { t } from "@/lib/texts";
import { UntrustedText } from "./untrusted-text";

interface SenderProps {
  value: string | null;
  /** How the name looks, unless it poses as an address. The address looks like the text around it. */
  nameClassName?: string;
}

/**
 * Name and address together: the name alone is whatever the sender typed. On a phone each
 * has a line of its own, so the address always starts in the same place. A name that is
 * another address gets a sign there, and the real one keeps its brackets.
 */
export function Sender({ value, nameClassName }: SenderProps) {
  if (!value) return <>{t.common.noSender}</>;

  const { name, address, addressInName } = parseSender(value);
  if (!name) return <AddressText value={address ?? value} />;
  const isPosing = addressInName !== null;
  const bracket = isPosing ? undefined : "max-md:hidden";
  return (
    <>
      {isPosing && (
        <>
          <TriangleAlert
            aria-hidden
            className="-mt-0.5 mr-1 inline size-3.5 text-tag md:hidden"
            strokeWidth={2.25}
          />
          <span className="sr-only md:hidden">{t.common.nameIsAddress} </span>
        </>
      )}
      <UntrustedText
        value={name}
        maxLength={120}
        className={isPosing ? "max-md:text-tag-text" : nameClassName}
      />
      {address && (
        <>
          {" "}
          {/* In one piece on the next line: half a domain reads like another domain. */}
          <span
            className={cx(
              "letters-apart inline-block max-w-full max-md:block",
              isPosing && "max-md:text-text",
            )}
          >
            <span className={bracket}>&lt;</span>
            <AddressText value={address} />
            <span className={bracket}>&gt;</span>
          </span>
        </>
      )}
    </>
  );
}

const LONGEST_ADDRESS = 200;

/**
 * If it is very long, its end stays: that says who the address belongs to. On a phone a
 * line ends before the domain rather than in it.
 */
export function AddressText({ value }: { value: string }) {
  const at = value.lastIndexOf("@");
  // One that will be cut stays whole, because the cut counts from the end of all of it.
  if (at < 1 || value.length > LONGEST_ADDRESS) {
    return (
      <UntrustedText
        value={value}
        maxLength={LONGEST_ADDRESS}
        keep="end"
        className="letters-apart"
      />
    );
  }
  return (
    <>
      <UntrustedText value={value.slice(0, at)} className="letters-apart" />
      <wbr className="md:hidden" />
      <UntrustedText value={value.slice(at)} className="letters-apart" />
    </>
  );
}
