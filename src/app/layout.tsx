import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { AuthErrorBanner } from "@/components/auth/AuthErrorBanner";
import { PlayerAuthProvider } from "@/components/auth/PlayerAuthProvider";
import { FyugoExitGuardProvider } from "@/components/fyugos/FyugoExitGuard";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getAllFyugos } from "@/data/fyugos";
import { resolveSiteBaseUrl } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: resolveSiteBaseUrl(),
  title: {
    default: "FYUniverse | Explore Interactive Fyugos on FYUni",
    template: "%s — FYUni",
  },
  description:
    "Explore FYUniverse through FYUni: discover interactive Fyugos, play logic and strategy challenges, and enjoy new digital experiences.",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "FYUniverse | Explore Interactive Fyugos on FYUni",
    description:
      "Explore FYUniverse through FYUni: discover interactive Fyugos, play logic and strategy challenges, and enjoy new digital experiences.",
    siteName: "FYUni",
    type: "website",
    url: "/",
  },
  twitter: {
    card: "summary",
    title: "FYUniverse | Explore Interactive Fyugos on FYUni",
    description:
      "Explore FYUniverse through FYUni: discover interactive Fyugos, play logic and strategy challenges, and enjoy new digital experiences.",
  },
};

const THEME_INIT_SCRIPT = `
(() => {
  try {
    const stored = window.localStorage.getItem("yvs-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (stored === "dark" || (!stored && prefersDark)) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  } catch {}
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  const fyugos = getAllFyugos();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="flex min-h-screen flex-col antialiased">
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[var(--radius)] focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
        >
          Skip to main content
        </a>
        <PlayerAuthProvider>
          <FyugoExitGuardProvider>
            <SiteHeader />
            <AuthErrorBanner />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <SiteFooter fyugos={fyugos} />
          </FyugoExitGuardProvider>
        </PlayerAuthProvider>
      </body>
    </html>
  );
}
