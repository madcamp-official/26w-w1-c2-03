import { ApiError } from "@/lib/api/http";
import { addDays, todayInKorea } from "@/lib/date";
import type { Region } from "@/lib/geo/regions";
import { callDataGoKr, readField } from "./datagokr";
import { remember } from "./request";

// 국토교통부 TAGO 시간표: 기차, 고속버스, 시외버스
// 역·터미널 사이의 시간만 알 수 있음. 남은 좌석과 예매는 안 되어 예매 사이트로 연결함

export type TransitKind = "train" | "express_bus" | "intercity_bus";

export type TransitOption = {
  kind: TransitKind;
  name: string; // KTX, 우등 등
  from: string;
  to: string;
  depart_at: string;
  arrive_at: string;
  duration_minutes: number;
  fare: number | null; // 어른 편도 요금
};

// 교통수단 하나의 시간표
export type Timetable = {
  kind: TransitKind;
  timetable_date: string;
  // 여행 날짜의 시간표가 아직 없어서 가까운 날의 것으로 대신 보여주는 경우 true
  is_reference: boolean;
  options: TransitOption[];
  booking: { name: string; url: string };
  failed: boolean; // 조회에 실패했거나 확인할 수 없음 (options가 비어 있어도 "없음"이 아니라 "모름")
};

export const BOOKING_LINKS: Record<TransitKind, { name: string; url: string }> = {
  train: { name: "코레일", url: "https://www.korail.com" },
  express_bus: { name: "고속버스 통합예매", url: "https://www.kobus.co.kr" },
  intercity_bus: { name: "시외버스 통합예매", url: "https://txbus.t-money.co.kr" },
};

type Stop = { id: string; name: string };

const SOURCES: Record<
  TransitKind,
  { label: string; list: string; depParam: string; arrParam: string; grade: string; fare: string }
> = {
  train: {
    label: "기차 시간표",
    list: "1613000/TrainInfo/GetStrtpntAlocFndTrainInfo",
    depParam: "depPlaceId", arrParam: "arrPlaceId", grade: "traingradename", fare: "adultcharge",
  },
  express_bus: {
    label: "고속버스 시간표",
    list: "1613000/ExpBusInfo/GetStrtpntAlocFndExpbusInfo",
    depParam: "depTerminalId", arrParam: "arrTerminalId", grade: "gradeNm", fare: "charge",
  },
  intercity_bus: {
    label: "시외버스 시간표",
    // Suberbs는 오타가 아니라 TAGO의 실제 이름
    list: "1613000/SuburbsBusInfo/GetStrtpntAlocFndSuberbsBusInfo",
    depParam: "depTerminalId", arrParam: "arrTerminalId", grade: "gradeNm", fare: "charge",
  },
};

const DAY = 24 * 60;
const plain = (name: string) => name.replace(/\(.*?\)|\s|역$/g, "");

// 전국 기차역 목록. 시·도별로만 주기 때문에 모두 불러와 하루 동안 기억함
const allStations = () =>
  remember("tago:stations", DAY, async () => {
    const { label } = SOURCES.train;
    const cities = await callDataGoKr(label, "1613000/TrainInfo/GetCtyCodeList", { _type: "json" });
    const lists = await Promise.all(
      cities.map((city) =>
        callDataGoKr(label, "1613000/TrainInfo/GetCtyAcctoTrainSttnList", {
          _type: "json",
          cityCode: readField(city, "citycode"),
          numOfRows: 300,
          pageNo: 1,
        }),
      ),
    );
    return lists.flat().map((row): Stop => ({
      id: readField(row, "nodeid"),
      name: readField(row, "nodename"),
    }));
  });

const toStop = (row: Parameters<typeof readField>[0]): Stop => ({
  id: readField(row, "terminalId"),
  name: readField(row, "terminalNm"),
});

const findExpressTerminals = (word: string) =>
  remember(`tago:terminal:${word}`, DAY, async () => {
    const rows = await callDataGoKr(
      SOURCES.express_bus.label,
      "1613000/ExpBusInfo/GetExpBusTrminlList",
      { _type: "json", terminalNm: word, numOfRows: 50, pageNo: 1 },
    );
    return rows
      .map(toStop)
      .filter((stop) => stop.name.startsWith(word))
      .sort((a, b) => a.name.length - b.name.length); // "강릉"을 "강릉원주대"보다 먼저
  });

// 동서울은 시간표는 나오지만 터미널 목록에는 빠져 있어서 직접 적음 (2027-01-02 확인)
const EAST_SEOUL: Stop = { id: "NAI0511601", name: "동서울" };

// 시외버스 터미널 전체 목록(2천여 곳). 한 번에 천 개씩 받아 하루 동안 기억함
const allIntercityTerminals = () =>
  remember("tago:intercity", DAY, async () => {
    const stops = [EAST_SEOUL];
    for (let pageNo = 1; pageNo <= 10; pageNo++) {
      const rows = await callDataGoKr(
        SOURCES.intercity_bus.label,
        "1613000/SuburbsBusInfo/GetSuberbsBusTrminlList",
        { _type: "json", numOfRows: 1000, pageNo },
      );
      stops.push(...rows.map(toStop));
      if (rows.length < 1000) break;
    }
    return stops;
  });

// 이 지역에서 타고 내릴 역·터미널. 출발지에 "용산역"처럼 역 이름을 적었으면 그 역만
async function findStops(kind: TransitKind, place: { name: string; region: Region }, limit: number) {
  if (kind === "train") {
    const stations = await allStations();
    const byName = (name: string) => stations.find((stop) => plain(stop.name) === plain(name));
    const written = place.name.match(/([가-힣A-Za-z]+)역(?![가-힣])/)?.[1];
    const exact = written && byName(written);
    if (exact) return [exact];
    return place.region.train.map(byName).filter((stop) => stop !== undefined).slice(0, limit);
  }
  if (kind === "intercity_bus") {
    if (place.region.intercity.length === 0) return [];
    const terminals = await allIntercityTerminals();
    const stop = terminals.find(({ name }) => place.region.intercity.includes(name));
    return stop ? [stop] : [];
  }
  const found = await Promise.all(place.region.bus.map(findExpressTerminals));
  return found.flatMap((stops) => stops.slice(0, place.region.bus.length > 1 ? 1 : 2)).slice(0, limit);
}

// 202702010930 또는 20270201093000 -> 2027-02-01T09:30:00+09:00
function parseTime(value: string) {
  const match = value.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?$/);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  return `${year}-${month}-${day}T${hour}:${minute}:00+09:00`;
}

const loadDay = (kind: TransitKind, from: Stop, to: Stop, date: string) =>
  remember(`tago:${kind}:${from.id}:${to.id}:${date}`, 30, async () => {
    const source = SOURCES[kind];
    const rows = await callDataGoKr(source.label, source.list, {
      _type: "json",
      [source.depParam]: from.id,
      [source.arrParam]: to.id,
      depPlandTime: date.replaceAll("-", ""),
      numOfRows: 200,
      pageNo: 1,
    });
    return rows.flatMap((row): TransitOption[] => {
      const departAt = parseTime(readField(row, "depPlandTime"));
      const arriveAt = parseTime(readField(row, "arrPlandTime"));
      if (!departAt || !arriveAt) return [];
      const minutes = Math.round((Date.parse(arriveAt) - Date.parse(departAt)) / 60_000);
      if (minutes <= 0) return [];
      return [
        {
          kind,
          name: readField(row, source.grade),
          from: from.name,
          to: to.name,
          depart_at: departAt,
          arrive_at: arriveAt,
          duration_minutes: minutes,
          fare: Number(readField(row, source.fare)) || null, // 요금을 모르면 0으로 옴
        },
      ];
    });
  });

type Place = { name: string; region: Region };

async function loadKind(kind: TransitKind, from: Place, to: Place, date: string) {
  const [starts, ends] = await Promise.all([findStops(kind, from, 4), findStops(kind, to, 2)]);
  const lists = await Promise.all(
    starts.flatMap((start) => ends.map((end) => loadDay(kind, start, end, date))),
  );
  return lists.flat();
}

// 여행 날짜의 시간표. 며칠 뒤까지만 나오기 때문에, 없으면 내일 시간표로 대신함
async function loadTimetable(kind: TransitKind, from: Place, to: Place, date: string) {
  const today = todayInKorea();
  if (date >= today) {
    const options = await loadKind(kind, from, to, date);
    if (options.length > 0) return { options, timetable_date: date, is_reference: false };
  }
  const nearby = addDays(today, 1);
  return {
    options: date === nearby ? [] : await loadKind(kind, from, to, nearby),
    timetable_date: nearby,
    is_reference: date !== nearby,
  };
}

export async function getTimetables(from: Place, to: Place, date: string): Promise<Timetable[]> {
  const kinds = Object.keys(SOURCES) as TransitKind[];
  const results = await Promise.allSettled(
    kinds.map((kind) => loadTimetable(kind, from, to, date)),
  );
  const failure = results.find((result) => result.status === "rejected");
  const timetables = results.map((result, index): Timetable => {
    const shared = { kind: kinds[index], booking: BOOKING_LINKS[kinds[index]] };
    if (result.status === "rejected") {
      return { ...shared, timetable_date: date, is_reference: false, options: [], failed: true };
    }
    const options = result.value.options.toSorted((a, b) => a.depart_at.localeCompare(b.depart_at));
    // 시외버스는 실제로 다니는데도 TAGO에 없는 노선이 많아서, 0편이면 "없음"이 아니라 "모름"으로 봄
    const unknown =
      shared.kind === "intercity_bus" &&
      options.length === 0 &&
      from.region.intercity.length > 0 &&
      to.region.intercity.length > 0;
    return { ...shared, ...result.value, options, failed: unknown };
  });
  if (timetables.every((table) => table.options.length === 0)) {
    if (failure) throw failure.reason;
    throw new ApiError(
      400,
      "ROUTE_NOT_FOUND",
      `${from.region.name}에서 ${to.region.name}까지 바로 가는 기차나 버스를 찾지 못했어요`,
    );
  }
  return timetables;
}
