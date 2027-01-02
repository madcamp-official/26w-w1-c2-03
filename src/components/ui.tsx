import type { ReactNode } from "react";
import { initialOf } from "@/lib/format";

// 여러 화면에서 함께 쓰는 작은 부품들

const BUTTON = {
  accent: "bg-accent text-white",
  ink: "bg-ink text-white",
  outline: "border border-line bg-white text-ink",
};

// 버튼과 버튼처럼 생긴 링크에 쓰는 모양
export const buttonClass = (kind: keyof typeof BUTTON, extra = "") =>
  `inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-5 py-2.5 text-center text-[15px] font-bold disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON[kind]} ${extra}`;

export const inputClass =
  "min-h-12 w-full rounded-lg border border-line bg-white px-3.5 text-base text-ink placeholder:text-sub sm:text-[15px]";

const BADGE = {
  accent: "bg-accent-soft text-accent",
  ink: "bg-ink text-white",
  plain: "bg-fill text-sub",
  warn: "bg-warn-soft text-warn",
};

export function Badge({ kind = "accent", children }: { kind?: keyof typeof BADGE; children: ReactNode }) {
  return (
    <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-bold ${BADGE[kind]}`}>{children}</span>
  );
}

export function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fill text-[13px] font-bold text-ink"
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

// 내용을 보여줄 수 없을 때의 안내
export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[640px] px-5 py-14 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <div className="mt-3 text-sub">{children}</div>
    </main>
  );
}

export const Loading = () => <p className="px-5 py-14 text-center text-sub">불러오는 중...</p>;

export const labelClass = "flex flex-col gap-1.5 text-[13px] font-medium text-sub";

export function Card({ title, side, tone = "line", children }: { title?: string; side?: ReactNode; tone?: "line" | "accent" | "soft"; children: ReactNode }) {
  const color = { line: "border border-line", accent: "bg-accent-soft", soft: "bg-soft" }[tone];
  return (
    <section className={`flex min-w-0 flex-col gap-3 rounded-xl p-5 ${color}`}>
      {title && <SectionTitle side={side}>{title}</SectionTitle>}
      {children}
    </section>
  );
}

export function SectionTitle({ side, children }: { side?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-xl font-bold">{children}</h2>
      {side}
    </div>
  );
}

// 이름과 값이 한 줄에 있는 목록
export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="flex flex-col gap-2.5">
      {rows.map(([name, value]) => (
        <div key={name} className="flex items-baseline justify-between gap-4">
          <dt className="shrink-0 text-sm text-sub">{name}</dt>
          <dd className="min-w-0 text-right text-[15px] font-medium break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl bg-soft px-5 py-10 text-center break-keep text-sub">{children}</div>;
}

// 여러 개 중 고르는 둥근 버튼
export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-9 cursor-pointer rounded-full border px-3.5 text-sm font-medium ${
        on ? "border-ink bg-ink text-white" : "border-line bg-white text-sub"
      }`}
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
    <img src={src} alt="" loading="lazy" className={`shrink-0 rounded-lg bg-fill object-cover ${className}`} />
  ) : (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-lg bg-accent-soft text-2xl font-bold text-accent ${className}`}
    >
      {Array.from(name)[0]}
    </span>
  );
}
