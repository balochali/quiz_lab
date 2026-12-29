import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/figtree";
import "./globals.css";
import "./theme.css";

export const metadata: Metadata = {
  title: "QuizLab · University assessments",
  description: "Build, share and grade university lab assessments.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
