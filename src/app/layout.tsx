import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "NEXUS – Multi-Agent AI Assistant", template: "%s | NEXUS" },
  description: "Production-grade multi-agent AI assistant powered by LangGraph, Groq, and Next.js 15.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{
          __html: `(function(){var t=localStorage.getItem('theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}})()`,
        }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
