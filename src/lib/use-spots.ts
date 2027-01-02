"use client";

import { useEffect, useRef, useState } from "react";
import { callApi } from "./call-api";
import type { SocialPopularityEvidence } from "./trips/place-badges";

// 관광공사 추천 한 곳. 담을 때는 여기서 필요한 칸만 골라 보냄
export type Spot = {
  external_id: string;
  name: string;
  address: string | null;
  phone: string | null;
  lat: number | null;
  lng: number | null;
  image_url: string | null;
  distance_km?: number | null;
  socialPopularity?: SocialPopularityEvidence | null;
};
type List = { items: Spot[]; page: number; loading: boolean; ended: boolean; error: string };
const EMPTY: List = { items: [], page: 0, loading: true, ended: false, error: "" };

// 추천 목록을 불러옴. 한 번 본 분류는 다시 부르지 않고, more()로 다음 10곳을 이어 붙임
export function useSpots(url: string, category?: string, enabled = true) {
  const key = category ?? "all";
  const [lists, setLists] = useState<Record<string, List>>({});
  const started = useRef(new Set<string>());
  const list = lists[key] ?? EMPTY;

  async function load(page: number) {
    const change = (part: Partial<List>) =>
      setLists((before) => ({ ...before, [key]: { ...(before[key] ?? EMPTY), ...part } }));
    try {
      const { items } = await callApi<{ items: Spot[] }>("POST", url, { page, ...(category && { category }) });
      setLists((before) => {
        const old = before[key]?.items ?? [];
        const fresh = items.filter((item) => !old.some(({ external_id }) => external_id === item.external_id));
        return { ...before, [key]: { items: [...old, ...fresh], page, loading: false, ended: items.length < 10, error: "" } };
      });
    } catch (reason) {
      change({ loading: false, error: (reason as Error).message });
    }
  }

  useEffect(() => {
    if (!enabled || started.current.has(key)) return;
    started.current.add(key);
    load(1);
    // 분류가 바뀔 때만 새로 부름
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);

  return {
    ...list,
    more() {
      setLists((before) => ({ ...before, [key]: { ...list, loading: true, error: "" } }));
      load(list.page + 1);
    },
  };
}

export const spotBody = ({ external_id, name, address, phone, lat, lng, image_url }: Spot) => ({
  external_id, name, address, phone, lat, lng, image_url,
});
