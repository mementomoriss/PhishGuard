"use client";

import { useEffect, useState } from "react";

/** Posta PMG'ye birkaç saniye sonra ulaşır; bu aralıklarla yeniden sorulur (ms). */
const DELAYS = [5_000, 10_000, 15_000, 30_000];

type Status =
  | { state: "checking" | "not_found" | "not_configured" | "error" }
  | { state: "found"; score: number | null };

interface PmgVerdictProps {
  subject: string;
  analyzedAt: string | null;
}

export function PmgVerdict({ subject, analyzedAt }: PmgVerdictProps) {
  const [status, setStatus] = useState<Status>({ state: "checking" });

  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;

    async function ask(attempt: number) {
      let next: Status = { state: "error" };
      try {
        const response = await fetch("/api/pmg-verdict", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subject, analyzedAt }),
        });
        if (response.ok) next = (await response.json()) as Status;
      } catch {
        // Ağ hatası: aşağıda yeniden denenir.
      }
      if (stopped) return;

      const delay = DELAYS[attempt];
      if ((next.state === "not_found" || next.state === "error") && delay !== undefined) {
        setStatus({ state: "checking" });
        timer = window.setTimeout(() => void ask(attempt + 1), delay);
      } else {
        setStatus(next);
      }
    }

    timer = window.setTimeout(() => void ask(1), DELAYS[0]);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [subject, analyzedAt]);

  if (status.state === "not_configured") return null;

  return (
    <section
      aria-labelledby="pmg-karari"
      className="rounded-panel border border-line px-cell py-3"
    >
      <h2 id="pmg-karari" className="text-label text-muted">
        PMG kontrolü (ikinci katman)
      </h2>
      <p role="status" className="font-semibold">
        {status.state === "checking" && "PMG kontrol ediyor…"}
        {status.state === "found" &&
          `PMG karantinaya aldı. Spam puanı: ${status.score ?? "bilinmiyor"}`}
        {status.state === "not_found" && "PMG karantinasında bulunamadı."}
        {status.state === "error" && "PMG'ye ulaşılamadı."}
      </p>
    </section>
  );
}
