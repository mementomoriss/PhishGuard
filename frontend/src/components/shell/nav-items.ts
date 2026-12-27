import {
  LayoutDashboard,
  MailSearch,
  OctagonMinus,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import type { Route } from "next";

interface NavItem {
  id: "dashboard" | "analysis" | "quarantine" | "threats";
  href: Route;
  icon: LucideIcon;
}

/** The pages of the app, in the same order on every screen. */
export const NAV_ITEMS: readonly NavItem[] = [
  { id: "dashboard", href: "/", icon: LayoutDashboard },
  { id: "analysis", href: "/analysis", icon: MailSearch },
  { id: "quarantine", href: "/quarantine", icon: OctagonMinus },
  { id: "threats", href: "/threats", icon: ShieldAlert },
];

/** For a link to the open page. Opening it again would drop its filters as well. */
export function scrollToStart(event: { preventDefault: () => void }) {
  event.preventDefault();
  window.scrollTo(0, 0);
}

/** For `aria-current`. True on a page below the item: one email belongs to Email analysis. */
export function currentState(pathname: string, href: string): "page" | true | undefined {
  if (pathname === href) return "page";
  return (href !== "/" && pathname.startsWith(`${href}/`)) || undefined;
}
