"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { Icon } from "./icons";

// 좁은 화면에서 모든 메뉴를 펼쳐 보여주는 창
export function MobileMenu({
  title,
  links,
  children,
}: {
  title?: string;
  links: { href: string; name: string; on?: boolean }[];
  children?: ReactNode; // 맨 아래의 내 이름과 로그아웃
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  return (
    <>
      <button
        type="button"
        aria-label="메뉴 열기"
        onClick={() => dialog.current?.showModal()}
        className="flex size-11 cursor-pointer items-center justify-center rounded-full lg:hidden"
      >
        <Icon name="menu" />
      </button>
      <dialog
        ref={dialog}
        aria-label="메뉴"
        className="m-0 h-dvh max-h-none w-full max-w-none bg-night/95 px-4 pt-3 pb-8 text-ink backdrop:bg-night/70"
      >
        <div className="flex h-14 items-center justify-between">
          <p className="min-w-0 truncate text-xl font-bold">{title ?? "MOYEO"}</p>
          <button
            type="button"
            aria-label="메뉴 닫기"
            onClick={close}
            className="flex size-11 cursor-pointer items-center justify-center rounded-full"
          >
            <Icon name="close" />
          </button>
        </div>
        <ul className="mt-2">
          {links.map(({ href, name, on }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={close}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-14 items-center justify-between border-b border-line ${on ? "font-bold" : "font-medium text-sub"}`}
              >
                {name}
                <Icon name="next" className="size-4" />
              </Link>
            </li>
          ))}
        </ul>
        {children && <div className="mt-7">{children}</div>}
      </dialog>
    </>
  );
}
