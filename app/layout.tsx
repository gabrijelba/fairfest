import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThirdwebProvider } from "thirdweb/react";
import { AppShell } from "@/components/app-shell";
import { WalletProvider } from "@/components/wallet-provider";
import { themeColor } from "@/lib/brand";
import "./globals.css";

const sans = Geist({
  variable: "--font-app-sans",
  subsets: ["latin", "latin-ext"],
});

const mono = Geist_Mono({
  variable: "--font-app-mono",
  subsets: ["latin", "latin-ext"],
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
  themeColor,
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="hr"
      className={`${sans.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-dvh bg-shell font-sans text-foreground">
        <ThirdwebProvider>
          <WalletProvider>
            <AppShell>{children}</AppShell>
          </WalletProvider>
        </ThirdwebProvider>
      </body>
    </html>
  );
}
