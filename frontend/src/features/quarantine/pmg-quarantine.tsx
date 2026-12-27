import { LocalTime } from "@/components/ui/local-time";
import { SectionHeader } from "@/components/ui/section-header";
import { Cell, HeadCell, Row, Table, TableHead } from "@/components/ui/table";
import { UntrustedText } from "@/components/ui/untrusted-text";
import { getPmgQuarantine } from "@/lib/server/backend";

export async function PmgQuarantine() {
  const list = await getPmgQuarantine();

  return (
    <section aria-labelledby="pmg-baslik" className="mt-10">
      <SectionHeader
        id="pmg-baslik"
        title="PMG karantinası"
        note="Proxmox Mail Gateway'in spam olarak tuttuğu e-postalar. Bu liste salt okunurdur."
      />
      {!list.ok ? (
        <p role="status">
          {list.error.code === "not_configured"
            ? "PMG bağlantısı ayarlanmamış. Sunucuya PHISHGUARD_INTERNAL_API_KEY ve BACKEND_API_URL değerlerini ekleyin."
            : "PMG karantinası alınamadı. PMG sanal makinesinin ve tünelin açık olduğunu kontrol edip sayfayı yenileyin."}
        </p>
      ) : list.data.length === 0 ? (
        <p>PMG karantinasında e-posta yok.</p>
      ) : (
        <Table caption="PMG karantinasındaki e-postalar">
          <TableHead>
            <HeadCell>E-posta</HeadCell>
            <HeadCell>Spam puanı</HeadCell>
            <HeadCell>Tarih</HeadCell>
          </TableHead>
          <tbody>
            {list.data.map((email) => (
              <Row key={`${email.recipient}-${email.id}`}>
                <Cell>
                  <div className="font-semibold">
                    <UntrustedText value={email.subject || "(konu yok)"} maxLength={200} />
                  </div>
                  <div className="text-label text-muted">
                    <UntrustedText value={email.sender || "?"} maxLength={120} keep="end" />
                    {" kimden, alıcı "}
                    <UntrustedText value={email.recipient || "?"} maxLength={120} keep="end" />
                  </div>
                </Cell>
                <Cell className="tabular-nums">{email.risk_score ?? "-"}</Cell>
                <Cell>
                  {email.created_at ? (
                    <LocalTime iso={new Date(email.created_at * 1000).toISOString()} />
                  ) : (
                    "-"
                  )}
                </Cell>
              </Row>
            ))}
          </tbody>
        </Table>
      )}
    </section>
  );
}
