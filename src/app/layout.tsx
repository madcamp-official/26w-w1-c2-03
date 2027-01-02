import type { Metadata, Viewport } from "next";
import { Noto_Serif_KR } from "next/font/google";
import "./globals.css";

// 사이트 전체의 글꼴. 한글은 파일이 커서 미리 받지 않고, 화면에 나온 글자만큼만 받음
const font = Noto_Serif_KR({
  weight: "variable",
  preload: false,
  variable: "--font-moyeo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "모여",
  description: "떠나고 싶은 대한민국, 함께 정하는 그룹 여행 플래너",
};

export const viewport: Viewport = { themeColor: "#0b1215" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${font.variable} h-full antialiased`}>
      <body className="group flex min-h-full flex-col font-sans">
        {children}
        <footer className="border-t border-line max-lg:group-has-[.trip-tabs]:pb-24">
          <div className="mx-auto flex w-full max-w-[1352px] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-7 sm:px-5">
            <p className="text-lg font-bold">MOYEO</p>
            <p className="text-[13px] text-sub">관광 정보와 사진 한국관광공사, 시간표 국토교통부, 지도 네이버</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
