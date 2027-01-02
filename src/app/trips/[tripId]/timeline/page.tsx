import type { Metadata } from "next";
import Link from "next/link";
import { TripScreen, type TripContext } from "@/components/trip-screen";
import { buttonClass, Empty } from "@/components/ui";
import { addDays, todayInKorea, tripDays } from "@/lib/date";
import { loadPlaces, loadSelectedItinerary, loadStays } from "@/lib/trips/load";
import { Timeline } from "./timeline";

export const metadata: Metadata = { title: "타임라인 | 모여" };

export default function TimelinePage(props: PageProps<"/trips/[tripId]/timeline">) {
  return (
    <TripScreen page={props} tab="/timeline">
      {(context) => <Content {...context} />}
    </TripScreen>
  );
}

async function Content({ supabase, trip, base, canEdit }: TripContext) {
  const plan = await loadSelectedItinerary(supabase, trip);
  if (!plan) {
    return (
      <Empty>
        <p className="text-lg font-bold text-ink">아직 확정한 일정이 없어요</p>
        <p className="mt-2 mb-5">계획 5단계에서 일정을 확정하면 날짜별로 보여드려요.</p>
        <Link href={`${base}/plan?step=5`} className={buttonClass("accent")}>
          일정 정하러 가기
        </Link>
      </Empty>
    );
  }
  const [places, stays] = await Promise.all([loadPlaces(supabase, trip), loadStays(supabase, trip)]);
  const dates = Array.from({ length: tripDays(trip.start_date, trip.end_date) }, (_, index) =>
    addDays(trip.start_date, index),
  );
  const today = dates.indexOf(todayInKorea());
  return (
    <Timeline
      key={plan.id}
      tripId={trip.id}
      plan={plan}
      places={places}
      stays={stays}
      dates={dates}
      startDay={Math.max(today, 0) + 1}
      canEdit={canEdit}
    />
  );
}
