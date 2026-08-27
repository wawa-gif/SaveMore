import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "save more | Your money, in focus",
  description: "A calm way to plan for what you want.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}
