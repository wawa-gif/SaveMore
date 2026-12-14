import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "save more café | Cozy retro budget & purchase planner",
  description: "A cozy pixel café space to track your allowance and plan purchases locally.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}
