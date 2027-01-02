// 선으로 그린 작은 그림들. 뜻은 옆의 글자가 전하므로 화면 낭독기는 건너뜀

const PATHS = {
  home: "M4 11.5 12 4.5l8 7M6 10v9.5h4.5v-5h3v5H18V10",
  check: "m5 12.5 4.5 4.5L19 7.5",
  calendar: "M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4",
  pin: "M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.3 12 21 12 21ZM12 12.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  ticket: "M3.5 7h17v3.200a1.8 1.8 0 0 0 0 3.600V17h-17v-3.200a1.8 1.8 0 0 0 0-3.600zM14.5 7v2M14.5 11v2M14.5 15v2",
  won: "m3.5 6.5 4 11 4.5-11 4.5 11 4-11M3 11h18",
  person: "M12 11.500a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.400ZM5 20c.6-3.7 3.3-5.5 7-5.500s6.4 1.8 7 5.5",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  next: "m9.5 5.5 6.5 6.5-6.5 6.5",
  prev: "M14.5 5.5 8 12l6.5 6.5",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
