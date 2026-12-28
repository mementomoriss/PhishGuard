import { LogOut } from "lucide-react";

/** Cloudflare Access oturumunu kapatır; yalnızca alan adı üzerinden çalışır. */
export function SignOut() {
  return (
    <a
      href="/cdn-cgi/access/logout"
      className="flex min-h-control items-center justify-center gap-2 rounded-control px-2.5 font-medium text-muted transition-colors hover:bg-hover hover:text-text"
    >
      <LogOut aria-hidden className="size-4.5 shrink-0" />
      Çıkış yap
    </a>
  );
}
