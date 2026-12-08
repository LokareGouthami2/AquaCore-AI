import type { Metadata } from "next";
import "./globals.css";
import { getTheme } from "@/lib/theme";

// Not using next/font/google here — this dev environment has no outbound
// access to Google Fonts, and next/font/google fails hard (not gracefully)
// when it can't reach fonts.googleapis.com. The design tokens in
// globals.css fall back to the system font stack instead.

export const metadata: Metadata = {
  title: "AquaCore AI",
  description: "Coach-controlled digital athlete development platform",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Read the theme cookie server-side so the right palette is stamped on
  // <html> before first paint — no flash of the wrong theme. See
  // src/lib/theme.ts / src/app/actions/set-theme.ts.
  const theme = await getTheme();

  return (
    <html lang="en" className="h-full antialiased" data-theme={theme}>
      <body className="min-h-full flex flex-col">
        {process.env.PUBLIC_DEMO === "true" && <div className="relative z-10 bg-cyan-950 px-3 py-2 text-center text-xs text-white">Public demo · Fictional data only · Do not enter real athlete or personal information.</div>}
        {children}
      </body>
    </html>
  );
}
