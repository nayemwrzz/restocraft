import type { Metadata, Viewport } from "next";
import { Archivo, Gloock, Shrikhand } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });
// Only used inside the sample product screens, so they don't hold up the first paint.
const gloock = Gloock({ variable: "--font-serif", subsets: ["latin"], weight: "400", preload: false });
const shrikhand = Shrikhand({ variable: "--font-script", subsets: ["latin"], weight: "400", preload: false });

export const metadata: Metadata = {
  title: "RestoCraft | Custom websites, apps and systems",
  description:
    "RestoCraft is a small team of developers and designers building custom websites, booking and ordering systems, online shops and dashboards.",
};

export const viewport: Viewport = { themeColor: "#0f4f41" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-tone="tour"
      className={`${archivo.variable} ${gloock.variable} ${shrikhand.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Marks that JS is on, so scroll-reveal styles only apply when they can finish. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
