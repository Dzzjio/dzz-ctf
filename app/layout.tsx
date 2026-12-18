import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { AccountMenu } from "@/components/account-menu";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "dzz-ctf", template: "%s | dzz-ctf" },
  description: "Practise Linux privilege escalation on real VMs that run in your browser.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background font-sans text-foreground">
        <div className="mx-auto flex min-h-16 w-full max-w-4xl items-center justify-between gap-4 px-4">
          <nav className="flex flex-wrap items-baseline gap-x-6">
            <Link href="/" className="font-semibold hover:text-accent">
              dzz-ctf
            </Link>
            <Link href="/leaderboard" className="text-sm text-muted hover:text-foreground">
              Leaderboard
            </Link>
          </nav>
          <AccountMenu />
        </div>
        {children}
      </body>
    </html>
  );
}
