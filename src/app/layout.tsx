import type { Metadata } from "next";
import { Fira_Sans_Condensed, Onest } from "next/font/google";
import "./globals.css";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "latin-ext"],
});

const fira = Fira_Sans_Condensed({
  variable: "--font-fira",
  weight: "800",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Şans çarxı",
  description: "Çarxı fırladın və uduş qazanın.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="az"
      className={`${onest.variable} ${fira.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
