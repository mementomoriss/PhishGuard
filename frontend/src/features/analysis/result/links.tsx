"use client";

import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { DefangedUrl } from "@/components/ui/defanged-url";
import { SectionHeader } from "@/components/ui/section-header";
import { Cell, HeadCell, Row, RowHeadCell, Table, TableHead } from "@/components/ui/table";
import { UntrustedText } from "@/components/ui/untrusted-text";
import { useShowMore } from "@/components/ui/use-show-more";
import { cx } from "@/lib/cx";
import type { Analysis, AnalyzedLink, LinkFinding } from "@/lib/domain/types";
import { format, formatNumber } from "@/lib/format";
import { defangUrl } from "@/lib/security/defang";
import { revealAsText } from "@/lib/security/hidden-characters";
import { t } from "@/lib/texts";
import { VirusTotalOutcome } from "./virus-total-outcome";

const LINKS_PER_STEP = 25;

interface LinksProps {
  links: Analysis["links"];
  virusTotal: Analysis["virusTotal"];
}

export function Links({ links, virusTotal }: LinksProps) {
  const byRisk = [...links].sort((a, b) => b.riskScore - a.riskScore);
  const { visible, remaining, showMore, listRef } = useShowMore(byRisk, LINKS_PER_STEP);
  const hasFindings = links.some((link) => link.findings !== null);
  const checks =
    virusTotal?.requested && new Map(virusTotal.checks.map((check) => [check.url, check]));

  return (
    <section aria-labelledby="links-title" className="phone-section">
      <SectionHeader
        id="links-title"
        title={
          <>
            {t.result.links}{" "}
            <span className="font-normal text-muted tabular-nums">
              {formatNumber(links.length)}
            </span>
          </>
        }
        note={
          links.length > 0 && (
            <>
              {t.result.linksNote}{" "}
              {virusTotal?.requested === false && t.result.virusTotalNotRequested}
            </>
          )
        }
      />
      {links.length === 0 ? (
        <p className="text-muted">{t.result.noLinks}</p>
      ) : (
        <>
          <Table caption={t.result.links}>
            <TableHead>
              <HeadCell>{t.result.link}</HeadCell>
              {hasFindings && (
                <HeadCell className="@max-table-md:hidden">{t.result.findings}</HeadCell>
              )}
              <HeadCell className="whitespace-nowrap @max-table-sm:hidden">
                {t.result.linkScore}
              </HeadCell>
              {checks && (
                <HeadCell className="@max-table-md:hidden">{t.result.virusTotal}</HeadCell>
              )}
              <HeadCell className="w-px pr-1.5 pl-0">
                <span className="sr-only">{t.result.copyLink}</span>
              </HeadCell>
            </TableHead>
            <tbody ref={listRef}>
              {visible.map((link, index) => {
                const safe = defangUrl(revealAsText(link.url));
                const findings = link.findings && <Findings findings={link.findings} />;
                const outcome = checks && <VirusTotalOutcome check={checks.get(link.url)} />;
                return (
                  <Row key={index} className="align-top">
                    <RowHeadCell className={hasFindings ? "@table-md:w-2/5" : undefined}>
                      <DefangedUrl url={link.url} />
                      {safe.isHostConverted && (
                        <p className="pt-1 text-label text-muted">{t.result.nonAsciiHost}</p>
                      )}
                      <dl
                        className={cx(
                          "grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 pt-2 text-label",
                          findings || outcome ? "@table-md:hidden" : "@table-sm:hidden",
                        )}
                      >
                        <dt className="text-muted @table-sm:hidden">{t.result.linkScore}</dt>
                        <dd className="@table-sm:hidden">
                          <LinkScore link={link} />
                        </dd>
                        {findings && (
                          <>
                            <dt className="text-muted">{t.result.findings}</dt>
                            <dd>{findings}</dd>
                          </>
                        )}
                        {outcome && (
                          <>
                            <dt className="text-muted">{t.result.virusTotal}</dt>
                            <dd>{outcome}</dd>
                          </>
                        )}
                      </dl>
                    </RowHeadCell>
                    {findings && (
                      <Cell className="text-label @max-table-md:hidden">{findings}</Cell>
                    )}
                    <Cell className="text-label @max-table-sm:hidden">
                      <LinkScore link={link} />
                    </Cell>
                    {outcome && <Cell className="text-label @max-table-md:hidden">{outcome}</Cell>}
                    <Cell className="w-px pr-1.5 pl-0">
                      <CopyButton value={safe.full} label={t.result.copyLink} />
                    </Cell>
                  </Row>
                );
              })}
            </tbody>
          </Table>
          {remaining > 0 && (
            <Button className="mt-3 max-md:w-full" onClick={showMore}>
              {format(t.common.showMore, { count: Math.min(remaining, LINKS_PER_STEP) })}
            </Button>
          )}
        </>
      )}
    </section>
  );
}

const RISK_TEXT: Record<AnalyzedLink["risk"], string> = {
  high: "font-medium text-quarantine-text",
  medium: "font-medium text-tag-text",
  low: "text-muted",
  invalid: "text-muted",
};

/** The word has the colour, not the number: 45 is high for a link, not for an email. */
function LinkScore({ link }: { link: AnalyzedLink }) {
  return (
    <span className="whitespace-nowrap">
      <span className="font-medium tabular-nums">{link.riskScore}</span>{" "}
      <span className={RISK_TEXT[link.risk]}>{t.linkRisk[link.risk]}</span>
    </span>
  );
}

interface FindingsProps {
  findings: readonly LinkFinding[];
}

function Findings({ findings }: FindingsProps) {
  if (findings.length === 0) return <span className="text-muted">{t.result.noFindings}</span>;
  return (
    <ul className="flex flex-col gap-1">
      {findings.map((finding, index) => (
        <li key={index}>
          {finding.code === "other" ? (
            <UntrustedText value={finding.text} maxLength={200} />
          ) : (
            t.linkFindings[finding.code]
          )}
        </li>
      ))}
    </ul>
  );
}
