import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { ThirdwebProvider } from "thirdweb/react";
import { AppShell } from "@/components/app-shell";
import { Splash, SplashGate } from "@/components/splash";
import { Toaster } from "@/components/ui/sonner";
import { WalletProvider } from "@/components/wallet-provider";
import "./globals.css";
import "./fairfest-patterns.css";
import "./fairfest-splash.css";

const sans = Inter({
  variable: "--font-app-sans",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "FairFest",
    template: "%s · FairFest",
  },
  description: "Ulaznica, novčanik i sve o festivalu. Samo telefon.",
  applicationName: "FairFest",
  appleWebApp: {
    capable: true,
    title: "FairFest",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#C2410C",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="hr"
      className={`${sans.variable} h-full antialiased`}
      // next-themes sets the "dark" class and SplashGate sets data-splash before hydration.
      suppressHydrationWarning
    >
      <head>
        <meta name="theme-color" content="#C2410C" />
        <SplashGate />
      </head>
      <body className="min-h-dvh bg-shell font-sans text-foreground">
        <Splash />
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
          <ThirdwebProvider>
            <WalletProvider>
              <AppShell>{children}</AppShell>
              <Toaster position="top-center" />
            </WalletProvider>
          </ThirdwebProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
