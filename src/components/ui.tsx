import type { ReactNode } from "react";
import { initialOf } from "@/lib/format";

// 여러 화면에서 함께 쓰는 작은 부품들

const BUTTON = {
  accent: "bg-white text-deep hover:bg-accent", // 가장 중요한 버튼
  glass: "border border-line bg-fill text-ink hover:bg-white/25", // 이미 고른 것, 두 번째 버튼
  outline: "border border-line bg-field text-ink hover:bg-white/15",
};

// 버튼과 버튼처럼 생긴 링크에 쓰는 모양
export const buttonClass = (kind: keyof typeof BUTTON, extra = "") =>
  `inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-5 py-2.5 text-center text-[15px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON[kind]} ${extra}`;

export const inputClass =
  "min-h-12 w-full rounded-[14px] border border-line bg-field px-4 text-base text-ink placeholder:text-sub/70 sm:text-[15px]";

const BADGE = {
  accent: "bg-fill text-ink",
  ink: "bg-accent text-deep",
  plain: "bg-fill text-sub",
  warn: "border border-warn/70 text-warn",
};

export function Badge({ kind = "accent", children }: { kind?: keyof typeof BADGE; children: ReactNode }) {
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE[kind]}`}>{children}</span>
  );
}

export function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-fill text-[13px] font-semibold text-ink"
    >
      {initialOf(name)}
    </span>
  );
}

export function ErrorText({ children }: { children: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-sm font-medium text-warn">
      {children}
    </p>
  );
}

// 화면 맨 위 가운데의 큰 제목. children은 그 아래의 버튼
export function PageTitle({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center">
      <h1 className="text-[32px] leading-[1.35] font-bold whitespace-pre-line text-balance sm:text-[50px]">{title}</h1>
      {sub && <p className="mt-3 max-w-[680px] text-[15px] text-pretty sm:text-lg">{sub}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2.5 empty:hidden">{children}</div>}
    </div>
  );
}

// 화면 가운데 본문의 폭
export const wrapClass = "mx-auto w-full max-w-[1352px] px-4 sm:px-5";

// 내용을 보여줄 수 없을 때의 안내
export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[640px] flex-1 px-5 py-14 text-center sm:py-20">
      <h1 className="text-[28px] leading-snug font-bold sm:text-[40px]">{title}</h1>
      <div className="mt-4 text-sub">{children}</div>
    </main>
  );
}

export const Loading = () => <p className="px-5 py-40 text-center text-sub">불러오는 중...</p>;

export const labelClass = "flex flex-col gap-1.5 text-[13px] font-medium text-sub";

// 내용을 담는 반투명한 판
export const panelClass = "rounded-[20px] border border-line bg-panel backdrop-blur-xl";

export function Card({ title, side, children }: { title?: string; side?: ReactNode; children: ReactNode }) {
    return (
    <section className={`flex min-w-0 flex-col gap-3.5 p-5 sm:p-6 ${panelClass}`}>
      {(title || side) && (
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">{title}</h2>
          {side}
        </div>
      )}
      {children}
    </section>
  );
}

export function SectionTitle({ side, children }: { side?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-[23px] leading-snug font-bold sm:text-[28px]">{children}</h2>
      {side}
    </div>
  );
}

// 이름과 값이 한 줄에 있는 목록
export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="flex flex-col gap-2.5">
      {rows.map(([name, value]) => (
        <div key={name} className="flex items-baseline justify-between gap-4 border-t border-line pt-2.5 first:border-0 first:pt-0">
          <dt className="shrink-0 text-sm text-sub">{name}</dt>
          <dd className="min-w-0 text-right text-[15px] font-medium break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className={`px-5 py-12 text-center break-keep text-sub ${panelClass}`}>{children}</div>;
}

// 여러 개 중 고르는 둥근 버튼. 링크에는 모양만 가져다 씀
export const chipClass = (on: boolean) =>
  `inline-flex min-h-9 cursor-pointer items-center rounded-full border px-4 text-sm font-medium transition-colors ${
    on ? "border-white bg-white text-deep" : "border-line bg-panel text-ink hover:bg-white/15"
  }`;

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={chipClass(on)}
    >
      {children}
    </button>
  );
}

// 사진이 없으면 이름 첫 글자를 보여줌
export function Photo({ src, name, className }: { src?: string | null; name: string; className: string }) {
  return src ? (
    // 관광공사 등 여러 주소의 사진이라 next/image 대신 그대로 씀
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" className={`shrink-0 rounded-[14px] bg-fill object-cover ${className}`} />
  ) : (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-[14px] bg-fill text-2xl font-bold text-sub ${className}`}
    >
      {Array.from(name)[0]}
    </span>
  );
}
