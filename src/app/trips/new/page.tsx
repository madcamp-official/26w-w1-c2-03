import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { Backdrop } from "@/components/backdrop";
import { SiteHeader } from "@/components/site-header";
import { Loading, PageTitle } from "@/components/ui";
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
      <Backdrop region="속초" />
      <SiteHeader next="/trips/new" />
      <main className="mx-auto w-full max-w-[680px] flex-1 px-4 pt-10 pb-16 sm:pt-14">
        <PageTitle title="누구와 언제 떠날까요?" sub="세 가지만 정하면 바로 친구를 부를 수 있어요." />
        <NewTripForm today={todayInKorea()} />
      </main>
    </>
  );
}
