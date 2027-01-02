"use client";

import { useEffect, useState, type FormEvent } from "react";
import Script from "next/script";
import { Badge, buttonClass, Card, Chip, Empty, ErrorText, inputClass, labelClass, Photo, SectionTitle } from "@/components/ui";
import { callApi } from "@/lib/call-api";
import { formatWon, mapLink } from "@/lib/format";
import { CATEGORY, type Category, type Place } from "@/lib/trips/types";
import { getPlaceTrustBadges, type SocialPopularityEvidence } from "@/lib/trips/place-badges";
import { useAction } from "@/lib/use-action";
import { spotBody, useSpots, type Spot } from "@/lib/use-spots";

type PickedPlace = Place & { pickers: { name: string; is_me: boolean }[] };

const CATEGORIES = Object.entries(CATEGORY) as [Category, string][];
const isMine = (place: PickedPlace) => place.pickers.some((picker) => picker.is_me);

export function PlacesBoard({
  tripId,
  places,
  canEdit,
}: {
  tripId: string;
  places: PickedPlace[];
  canEdit: boolean;
}) {
  const api = `/api/trips/${tripId}`;
  const { run, busy, error } = useAction();
  const [category, setCategory] = useState<Category>("sight");
  const [onlyMine, setOnlyMine] = useState(false);
  const spots = useSpots(`${api}/places/recommend`, category, canEdit);
  const saved = places
    .filter((place) => place.category === category && (!onlyMine || isMine(place)))
    .toSorted((a, b) => b.pickers.length - a.pickers.length);
  const fresh = spots.items.filter((spot) => !places.some((place) => place.external_id === spot.external_id));

  const toggle = (place: PickedPlace) =>
    run(() => callApi(isMine(place) ? "DELETE" : "PUT", `${api}/places/${place.id}/pick`));

  // 추천을 고르면 여행에 담고 내 희망 장소로도 표시함
  const addSpot = (spot: Spot) =>
    run(async () => {
      const { id } = await callApi<{ id: string }>("POST", `${api}/places`, { category, ...spotBody(spot) });
      await callApi("PUT", `${api}/places/${id}/pick`);
    });

  function remove(place: PickedPlace) {
    if (!window.confirm(`${place.name}을(를) 목록에서 지울까요? 고른 사람들의 선택도 함께 지워져요.`)) return;
    run(() => callApi("DELETE", `${api}/places/${place.id}`));
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map(([key, name]) => (
          <Chip key={key} on={key === category} onClick={() => setCategory(key)}>
            {name} {places.filter((place) => place.category === key).length || ""}
          </Chip>
        ))}
      </div>
      <ErrorText>{error}</ErrorText>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-8">
          <section className="flex flex-col gap-4">
            <SectionTitle
              side={
                <Chip on={onlyMine} onClick={() => setOnlyMine(!onlyMine)}>
                  내가 고른 곳만
                </Chip>
              }
            >
              우리가 담은 {CATEGORY[category]}
            </SectionTitle>
            {saved.length === 0 && (
              <Empty>
                {onlyMine ? "아직 고른 곳이 없어요." : canEdit ? "아래 추천에서 고르거나 직접 추가해 보세요." : "아직 담은 곳이 없어요."}
              </Empty>
            )}
            <ul className="grid gap-4 sm:grid-cols-2">
              {saved.map((place) => (
                <li key={place.id} className="flex flex-col gap-3 rounded-[20px] border border-line bg-panel backdrop-blur-xl p-4 sm:p-5">
                  <SpotInfo spot={place} />
                  <PlaceSocialLinks tripId={tripId} placeId={place.id} canEdit={canEdit} />
                  {place.description && <p className="text-sm break-words text-sub">{place.description}</p>}
                  {place.cost_per_person !== null && (
                    <p className="text-sm font-medium">1인 {formatWon(place.cost_per_person)}</p>
                  )}
                  <p className="mt-auto text-sm">
                    <b>{place.pickers.length}명이 골랐어요</b>
                    <span className="text-sub">
                      {place.pickers.length > 0 &&
                        ` · ${place.pickers.map((picker) => (picker.is_me ? "나" : picker.name)).join(", ")}`}
                    </span>
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    aria-pressed={isMine(place)}
                    onClick={() => toggle(place)}
                    className={buttonClass(isMine(place) ? "glass" : "accent")}
                  >
                    {isMine(place) ? "선택 취소" : "나도 가고 싶어요"}
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => remove(place)}
                      className="cursor-pointer self-start text-sm text-sub underline"
                    >
                      목록에서 지우기
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {canEdit && (
            <section className="flex flex-col gap-4">
              <SectionTitle side={<span className="text-[13px] text-sub">한국관광공사</span>}>
                근처 추천 {CATEGORY[category]}
              </SectionTitle>
              <ul className="grid gap-4 sm:grid-cols-2">
                {fresh.map((spot) => (
                  <li key={spot.external_id} className="flex flex-col justify-between gap-3 rounded-[20px] border border-line bg-panel backdrop-blur-xl p-4">
                    <SpotInfo spot={spot} />
                    <button type="button" disabled={busy} onClick={() => addSpot(spot)} className={buttonClass("outline")}>
                      담고 선택하기
                    </button>
                  </li>
                ))}
              </ul>
              <MoreSpots spots={spots} empty={fresh.length === 0} />
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {canEdit && <AddPlace tripId={tripId} category={category} />}
          <Card title="내가 고른 곳" side={<Badge>{places.filter(isMine).length}곳</Badge>}>
            {places.some(isMine) ? (
              <ul className="flex flex-col gap-2">
                {places.filter(isMine).map((place) => (
                  <li key={place.id} className="flex justify-between gap-3 border-t border-line pt-2.5 text-[15px] first:border-0 first:pt-0">
                    <span className="min-w-0 break-words">{place.name}</span>
                    <span className="shrink-0 text-sm text-sub">{CATEGORY[place.category]}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-sub">아직 없어요.</p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

export function SpotInfo({ spot }: { spot: Pick<Spot, "name" | "address" | "phone" | "image_url"> & { socialPopularity?: SocialPopularityEvidence | null; social_popularity?: SocialPopularityEvidence | null } }) {
  return (
    <div className="flex gap-3">
      <Photo src={spot.image_url} name={spot.name} className="size-20" />
      <div className="min-w-0">
        <h3 className="font-bold break-words">{spot.name}</h3>
        <PlaceTrustBadges name={spot.name} address={spot.address} socialPopularity={spot.socialPopularity ?? spot.social_popularity} />
        {spot.address && <p className="mt-0.5 text-[13px] break-words text-sub">{spot.address}</p>}
        <a
          href={mapLink(spot.name)}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-block text-[13px] font-medium text-accent underline"
        >
          네이버 지도에서 보기
        </a>
      </div>
    </div>
  );
}

function processInstagramEmbeds() {
  if (typeof window !== "undefined") window.instgrm?.Embeds?.process();
}

declare global {
  interface Window {
    instgrm?: { Embeds?: { process: () => void } };
  }
}

function InstagramPreview({ endpoint, url }: { endpoint: string; url: string }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open && state === "ready") processInstagramEmbeds();
  }, [open, state]);

  async function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    if (state !== "idle") return;

    setState("loading");
    setError("");
    try {
      await callApi<{ url: string; available: boolean }>("GET", endpoint);
      setState("ready");
    } catch (reason) {
      setError((reason as Error).message);
      setState("error");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => void toggle()}
        className="self-start text-xs font-medium text-accent underline"
        aria-expanded={open}
      >
        {open ? "미리보기 접기" : "게시물 미리보기"}
      </button>
      {open && state === "loading" && (
        <p className="text-xs text-sub">공개 게시물인지 확인하고 있어요...</p>
      )}
      {open && state === "error" && (
        <p className="text-xs leading-relaxed text-sub">
          {error || "미리보기를 불러오지 못했어요."} 게시물 링크로 직접 확인할 수 있어요.
        </p>
      )}
      {open && state === "ready" && (
        <>
          <Script
            src="https://www.instagram.com/embed.js"
            strategy="lazyOnload"
            onReady={processInstagramEmbeds}
          />
          <div className="overflow-hidden rounded-[14px] bg-white text-deep">
            <blockquote
              className="instagram-media"
              data-instgrm-permalink={url}
              data-instgrm-version="14"
              style={{
                background: "#fff",
                border: 0,
                borderRadius: "3px",
                boxShadow: "none",
                margin: "0 auto",
                maxWidth: "540px",
                minWidth: 0,
                padding: 0,
                width: "100%",
              }}
            >
              <a href={url} target="_blank" rel="noreferrer">
                Instagram에서 게시물 보기
              </a>
            </blockquote>
          </div>
        </>
      )}
    </div>
  );
}

function PlaceTrustBadges({
  name,
  address,
  socialPopularity,
}: {
  name: string;
  address: string | null;
  socialPopularity?: SocialPopularityEvidence | null;
}) {
  const badges = getPlaceTrustBadges({ name, address, socialPopularity });
  if (badges.length === 0) return null;

  return (
    <div className="mt-1 flex flex-wrap gap-1.5" aria-label="장소 신뢰 배지">
      {badges.map((badge) => (
        <span key={badge.id} className="group relative inline-flex">
          {badge.sourceUrl ? (
            <a
              href={badge.sourceUrl}
              target="_blank"
              rel="noreferrer"
              title={`${badge.issuer} · ${badge.detail}`}
              className="inline-flex items-center rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-deep transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {badge.label}
              <span aria-hidden className="ml-1">↗</span>
            </a>
          ) : (
            <span
              tabIndex={0}
              title={`${badge.issuer} · ${badge.detail}`}
              className="inline-flex cursor-help items-center rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {badge.label}
            </span>
          )}
          <span
            role="tooltip"
            className="pointer-events-none invisible absolute left-0 top-full z-50 mt-2 w-64 rounded-lg border border-white/15 bg-[#111719] px-3 py-2 text-left text-[11px] leading-relaxed text-white opacity-0 shadow-xl transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
          >
            <span className="block font-semibold">{badge.issuer}</span>
            <span className="mt-0.5 block text-white/80">{badge.detail}</span>
          </span>
        </span>
      ))}
    </div>
  );
}

type SocialLink = {
  id: string;
  url: string;
  added_by: string | null;
  created_at: string;
  profile: { name: string } | null;
};

function PlaceSocialLinks({
  tripId,
  placeId,
  canEdit,
}: {
  tripId: string;
  placeId: string;
  canEdit: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [links, setLinks] = useState<SocialLink[] | null>(null);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endpoint = `/api/trips/${tripId}/places/${placeId}/social-links`;

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (!next || links !== null) return;
    setLoading(true);
    setError("");
    try {
      setLinks(await callApi<SocialLink[]>("GET", endpoint));
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!url.trim()) return;
    setBusy(true);
    setError("");
    try {
      const link = await callApi<SocialLink>("POST", endpoint, { url });
      setLinks((before) => [link, ...(before ?? [])]);
      setUrl("");
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(linkId: string) {
    if (!window.confirm("이 인스타그램 링크를 삭제할까요?")) return;
    setBusy(true);
    setError("");
    try {
      await callApi("DELETE", `${endpoint}/${linkId}`);
      setLinks((before) => (before ?? []).filter((link) => link.id !== linkId));
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-[14px] bg-field p-3.5">
      <button
        type="button"
        onClick={() => void toggle()}
        aria-expanded={open}
        className="flex min-h-8 w-full items-center justify-between gap-2 text-left text-sm font-semibold"
      >
        <span>인스타 게시물 공유</span>
        <span className="text-sub">{open ? "접기" : links === null ? "열기 +" : `${links.length}개 보기 +`}</span>
      </button>
      {open && (
        <div className="mt-3 flex flex-col gap-3">
          {loading && <p className="text-xs text-sub">공유 게시물을 불러오는 중...</p>}
          {links?.length === 0 && !loading && <p className="text-xs text-sub">아직 공유된 게시물이 없어요.</p>}
          {links?.map((link) => (
            <div key={link.id} className="flex flex-col gap-2 rounded-[14px] bg-field p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-medium text-accent underline"
                  >
                    Instagram 게시물 보기 ↗
                  </a>
                  <p className="mt-0.5 text-xs text-sub">
                    {link.profile?.name ?? "여행자"} · {new Date(link.created_at).toLocaleDateString("ko-KR")}
                  </p>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void remove(link.id)}
                    className="shrink-0 text-xs text-sub underline disabled:opacity-50"
                  >
                    삭제
                  </button>
                )}
              </div>
              <InstagramPreview
                endpoint={`${endpoint}/${link.id}/embed`}
                url={link.url}
              />
            </div>
          ))}
          {canEdit && (
            <form onSubmit={add} className="flex flex-col gap-2">
              <label className={labelClass}>
                인스타그램 게시물 또는 릴스 URL
                <input
                  type="url"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://www.instagram.com/reel/..."
                  className={inputClass}
                />
              </label>
              <button type="submit" disabled={busy || !url.trim()} className={buttonClass("outline")}>
                {busy ? "저장 중..." : "게시물 링크 공유"}
              </button>
            </form>
          )}
          <ErrorText>{error}</ErrorText>
          <p className="text-[11px] leading-relaxed text-sub">
            게시물 링크만 저장합니다. 비공개이거나 삭제된 게시물은 일행도 볼 수 없을 수 있어요.
          </p>
        </div>
      )}
    </section>
  );
}

// 추천 목록 아래: 불러오는 중, 오류, 더 보기
export function MoreSpots({ spots, empty }: { spots: ReturnType<typeof useSpots>; empty: boolean }) {
  if (spots.loading) return <p className="py-4 text-center text-sub">추천을 불러오는 중...</p>;
  return (
    <div className="flex flex-col gap-3">
      <ErrorText>{spots.error}</ErrorText>
      {empty && !spots.error && <p className="text-center text-sub">더 보여줄 추천이 없어요.</p>}
      {(!spots.ended || spots.error) && (
        <button type="button" onClick={spots.more} className={buttonClass("outline")}>
          {spots.error ? "다시 시도" : "추천 더 보기"}
        </button>
      )}
    </div>
  );
}

function AddPlace({ tripId, category }: { tripId: string; category: Category }) {
  const { run, busy, error } = useAction();

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (name: string) => String(data.get(name)).trim();
    const ok = await run(async () => {
      if (!text("name")) throw new Error("장소 이름을 적어 주세요.");
      const { id } = await callApi<{ id: string }>("POST", `/api/trips/${tripId}/places`, {
        category,
        name: text("name"),
        address: text("address") || null,
        link_url: text("link_url") || null,
        cost_per_person: text("cost") ? Number(text("cost")) : null,
      });
      await callApi("PUT", `/api/trips/${tripId}/places/${id}/pick`);
    });
    if (ok) form.reset();
  }

  return (
    <Card title={`${CATEGORY[category]} 직접 추가`}>
      <form onSubmit={add} className="flex flex-col gap-3">
        <label className={labelClass}>
          이름
          <input name="name" maxLength={100} placeholder="예: 안목해변" className={inputClass} />
        </label>
        <label className={labelClass}>
          주소 (선택)
          <input name="address" maxLength={200} className={inputClass} />
        </label>
        <label className={labelClass}>
          1인 비용 (선택, 원)
          <input name="cost" type="number" min={0} max={10000000} inputMode="numeric" className={inputClass} />
        </label>
        <label className={labelClass}>
          링크 (선택)
          <input name="link_url" type="url" placeholder="https://" className={inputClass} />
        </label>
        <ErrorText>{error}</ErrorText>
        <button type="submit" disabled={busy} className={buttonClass("accent")}>
          {busy ? "추가하는 중..." : "추가하고 선택하기"}
        </button>
        <p className="text-[13px] break-keep text-sub">직접 추가한 곳은 지도 위치를 몰라서 이동시간 계산에서 빠져요.</p>
      </form>
    </Card>
  );
}
