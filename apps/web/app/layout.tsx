import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LanguageProvider } from "@/components/i18n/language-provider";
import { LanguageToggle } from "@/components/i18n/language-toggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "PonyAgent Arena",
  description: "PonyAgent autonomous prediction arena with live agent intelligence."
};

export default function RootLayout({
  children
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="grid-noise" suppressHydrationWarning>
        <LanguageProvider>
          <div className="fixed bottom-3 right-3 z-[60] md:bottom-5 md:right-5">
            <LanguageToggle />
          </div>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
