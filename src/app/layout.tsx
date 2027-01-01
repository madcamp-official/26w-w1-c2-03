import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "모여",
  description: "AI 그룹 여행 플래너",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
