import React from "react";
import "./globals.css";

// Removed explicit Metadata type to fix module '"next"' has no exported member 'Metadata' error.
// Next.js recognizes the exported 'metadata' object by its name for App Router configurations.
export const metadata = {
  title: "MQTT Pro Explorer",
  description: "A professional MQTT web client built with Next.js",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-[#f8f9fa] text-slate-900">
        {children}
      </body>
    </html>
  );
}
