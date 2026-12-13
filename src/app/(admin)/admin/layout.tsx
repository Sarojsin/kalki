import type { Metadata } from "next";
import { fontClasses } from "../../fonts";
import "../../globals.css";

export const metadata: Metadata = {
  title: "Kalki Store — Admin",
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`h-full antialiased ${fontClasses}`}>
      <body className="h-full bg-gray-50 text-gray-900">{children}</body>
    </html>
  );
}
