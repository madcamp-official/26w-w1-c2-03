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
