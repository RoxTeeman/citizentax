import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FIRS Tax Calculator",
  description:
    "Full-screen FIRS Tax Calculator prototype for BVN lookup, inflow pattern checks, and Zod-validated declarations.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-[#F5EEDB] text-black min-h-screen w-full antialiased">
        {children}
      </body>
    </html>
  );
}