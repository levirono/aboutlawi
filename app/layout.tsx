import type { Viewport } from "next";
import { Albert_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";
import "./globals.css";

const albertSans = Albert_Sans({ variable: "--font-albert-sans", subsets: ["latin"], display: "swap" });

export const viewport: Viewport = { colorScheme: "light dark" };

/** Document shell only. Site and admin chrome live in their own layouts; metadata comes from the DB. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={cn(albertSans.variable, "scroll-smooth antialiased motion-reduce:scroll-auto")}>
      <body className="flex min-h-dvh flex-col bg-zinc-50 font-sans text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
