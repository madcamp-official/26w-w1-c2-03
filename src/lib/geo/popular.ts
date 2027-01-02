import { distanceKm, findRegion, REGIONS } from "./regions";

// AI 없이도 여행지를 추천하기 위한 목록. 이름은 regions.ts에 있는 것과 같아야 함
const POPULAR: Record<string, string> = {
  강릉: "바다와 커피 거리", 속초: "설악산과 시장 먹거리", 양양: "서핑과 해변", 춘천: "호수와 닭갈비",
  평창: "고원과 숲길", 정선: "레일바이크와 오일장", 가평: "강가 펜션과 수상 레저", 인천: "개항장 거리와 섬",
  강화: "역사 유적과 갯벌", 단양: "패러글라이딩과 도담삼봉", 공주: "백제 유적과 밤 먹거리", 부여: "백제 역사와 궁남지",
  태안: "해변과 노을", 보령: "대천 해수욕장", 대전: "빵집 투어와 과학관", 전주: "한옥마을과 먹거리",
  군산: "근대 거리와 짬뽕", 담양: "대나무 숲", 여수: "밤바다와 해산물", 순천: "순천만 습지와 정원",
  목포: "케이블카와 항구 먹거리", 경주: "신라 유적과 황리단길", 안동: "하회마을과 찜닭", 포항: "호미곶과 과메기",
  대구: "근대 골목과 막창", 부산: "해운대와 시장 먹거리", 통영: "케이블카와 섬", 거제: "바람의 언덕과 바다",
  남해: "다랭이 마을과 독일마을", 제주: "오름과 바다", 서귀포: "폭포와 올레길",
};

export const POPULAR_NAMES = Object.keys(POPULAR);

export type RegionIdea = { name: string; description: string; average_km: number | null; max_km: number | null };

// 구성원 출발지에서 직선거리가 한 사람에게 몰리지 않는 순서로 정리
export function suggestRegions(departures: string[], exclude: string[]): RegionIdea[] {
  const origins = departures.flatMap((place) => findRegion(place) ?? []);
  return Object.entries(POPULAR)
    .flatMap(([name, description]): RegionIdea[] => {
      const region = REGIONS.find((candidate) => candidate.name === name);
      if (!region || exclude.includes(name)) return [];
      const distances = origins.map((origin) => distanceKm(origin, region));
      // 누군가 사는 곳 바로 옆은 여행지로 권하지 않음
      if (distances.some((km) => km < 30)) return [];
      if (distances.length === 0) return [{ name, description, average_km: null, max_km: null }];
      const average = distances.reduce((sum, km) => sum + km, 0) / distances.length;
      return [{ name, description, average_km: Math.round(average), max_km: Math.round(Math.max(...distances)) }];
    })
    .sort((a, b) => (a.max_km ?? 0) - (b.max_km ?? 0));
}
