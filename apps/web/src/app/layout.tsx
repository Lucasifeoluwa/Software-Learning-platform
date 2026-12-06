import type { Metadata } from "next";
import { TopNav } from "@/components/learn/top-nav";
import { LearnerStateProvider } from "@/lib/use-learner-state";
import "./globals.css";

export const metadata: Metadata = {
  title: "Software Learning Platform",
  description: "Learn TypeScript, Next.js, and NestJS through guided interactive lessons."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#content">
          Skip to content
        </a>
        <LearnerStateProvider>
          <TopNav />
          <div className="page" id="content">
            {children}
          </div>
        </LearnerStateProvider>
      </body>
    </html>
  );
}
