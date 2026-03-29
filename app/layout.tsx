import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bank App",
  description: "Modern banking dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-zinc-950 text-white">{children}</body>
    </html>
  );
}