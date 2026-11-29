
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NEXFIC IoT Platform",
  description: "IoT Infrastructure Management Platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
