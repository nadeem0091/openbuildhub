import type { ReactNode } from "react";

/**
 * Page transition. A template re-mounts on every navigation, so the CSS
 * animation (.page-enter in globals.css: 220 ms fade + 6px rise) replays for
 * each new page. It is pure CSS on purpose: the page is visible in the server
 * HTML even before JavaScript loads, which matters on slow phones.
 * Reduced-motion users get no animation (global rule in globals.css).
 */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
