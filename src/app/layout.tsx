// src/app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NEXUS — Multi-Agent Assistant",
  description: "AI-powered personal assistant with specialized agents for research, writing, calculations, and scheduling",
  keywords: ["AI", "LangGraph", "Multi-agent", "Assistant", "Groq"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen gradient-mesh antialiased">
        {children}
      </body>
    </html>
  );
}
