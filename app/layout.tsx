import type { Metadata } from "next";
import { Noto_Sans_Devanagari, Outfit } from "next/font/google";
import { MarketProvider } from "@/components/market-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-devanagari",
});

export const metadata: Metadata = {
  title: "Gate · Shops and market stalls",
  description:
    "Stall and host websites, built in Gate. Customers order from a stall and pay on delivery. Hosts publish market dates.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${devanagari.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <MarketProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </MarketProvider>
      </body>
    </html>
  );
}
