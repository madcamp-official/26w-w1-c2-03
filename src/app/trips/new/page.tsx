import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { Loading } from "@/components/ui";
import { todayInKorea } from "@/lib/date";
import { requirePageUser } from "@/lib/page-user";
import { NewTripForm } from "./new-trip-form";

export const metadata: Metadata = { title: "새 여행 만들기 | 모여" };

export default function NewTripPage() {
  return (
    <Suspense fallback={<Loading />}>
      <NewTrip />
    </Suspense>
  );
}

async function NewTrip() {
  await io(); // 미리 만들어 두지 않고 요청이 올 때마다 새로 그림
  await requirePageUser("/trips/new");
  return (
    <>
      <SiteHeader next="/trips/new" />
      <main className="mx-auto w-full max-w-[680px] px-5 py-6 sm:py-14">
        <h1 className="text-2xl font-bold sm:text-[32px]">새 여행 만들기</h1>
        <p className="mt-2 text-sub">여행명, 날짜, 인원만 정하면 돼요.</p>
        <NewTripForm today={todayInKorea()} />
      </main>
    </>
  );
}
