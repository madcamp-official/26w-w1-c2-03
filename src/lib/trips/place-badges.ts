// 공식 기관의 선정·등재·지정 자료를 장소 이름과 정확히 대조하는 신뢰 배지 카탈로그
// 임의의 부분 문자열 매칭은 하지 않습니다. 별칭은 출처의 동일 장소임이 확인된 경우만 등록합니다.

export type PlaceTrustBadge = {
  id: string;
  label: string;
  issuer: string;
  detail: string;
  sourceUrl?: string;
  priority: number;
};

/**
 * SNS 배지는 외부 수집 파이프라인이 검증한 공개 게시물 집계가 있을 때만 표시한다.
 * 사용자가 공유한 게시물 URL만으로는 인기 배지를 부여하지 않는다.
 */
export type SocialPopularityEvidence = {
  verified: true;
  score: number; // 지역 해시태그 인기 게시물 표본 안에서 계산한 상대 화제성 점수(0~100)
  postCount: number; // 분석에 실제 사용한 공개 게시물 표본 수
  windowDays: number; // 최근 관측 기간(일)
  measuredAt: string; // ISO 날짜/시각
  avgLikes?: number; // 분석 표본의 게시물당 평균 좋아요 수
  avgComments?: number; // 분석 표본의 게시물당 평균 댓글 수
  sourceUrl?: string | null; // 근거가 되는 공개 Instagram 게시물 또는 해시태그 URL
};

type MatchRule = {
  names: string[];
  badge: PlaceTrustBadge;
  region?: string;
};

const KTO_SOURCE =
  "https://tour.gwangju.go.kr/home/board/B0048.cs?act=read&articleId=7078&data01=&m=343&pageIndex=1&searchCondition=&searchKeyword=";
const UNESCO_SOURCE = "https://whc.unesco.org/en/statesparties/kr/";
const PARK_SOURCE = "https://www.tdss.kr/pub/stat/tourResourceStat03.do";
const MICHELIN_2026_SOURCE =
  "https://guide.michelin.com/kr/ko/article/michelin-guide-ceremony/all-the-stars-michelin-guide-seoul-busan-2026";

const KTO_BADGE: PlaceTrustBadge = {
  id: "kto-100-2025-2026",
  label: "한국관광 100선",
  issuer: "문화체육관광부·한국관광공사",
  detail: "2025–2026 한국관광 100선 선정",
  sourceUrl: KTO_SOURCE,
  priority: 10,
};

const UNESCO_BADGE: PlaceTrustBadge = {
  id: "unesco-world-heritage",
  label: "UNESCO 세계유산",
  issuer: "UNESCO 세계유산위원회",
  detail: "대한민국 세계유산 등재 목록",
  sourceUrl: UNESCO_SOURCE,
  priority: 20,
};

const NATIONAL_HERITAGE_BADGE: PlaceTrustBadge = {
  id: "national-heritage",
  label: "국가유산 지정",
  issuer: "국가유산청",
  detail: "국가유산포털 지정 정보",
  sourceUrl: "https://www.heritage.go.kr/",
  priority: 30,
};

const NATIONAL_PARK_BADGE: PlaceTrustBadge = {
  id: "national-park",
  label: "국립공원",
  issuer: "국립공원공단·국가관광자원개발 통합정보시스템",
  detail: "2026년 국립공원 지정 현황",
  sourceUrl: PARK_SOURCE,
  priority: 40,
};

// 2025–2026 한국관광 100선 전체 목록.
// 복합 관광지는 공식 선정 명칭과 같은 구성 장소만 별칭으로 연결합니다.
const KTO_100: string[][] = [
  ["청와대 앞길 & 서촌마을", "청와대 앞길", "서촌마을"],
  ["5대 고궁", "경복궁", "창덕궁", "창경궁", "덕수궁", "경희궁"],
  ["광화문광장 & 청계광장", "광화문광장", "청계광장"],
  ["홍대 레드로드(홍대문화예술관광특구)", "홍대 레드로드", "홍대문화예술관광특구"],
  ["N서울타워", "남산서울타워", "서울타워"],
  ["성수동 거리 & 서울숲", "성수동 거리", "서울숲"],
  ["한강공원"],
  ["국립중앙박물관"],
  ["서울스카이 & 롯데월드 & 석촌호수", "서울스카이", "롯데월드", "석촌호수"],
  ["임진각 & 파주 DMZ", "임진각", "파주 DMZ"],
  ["교동도", "강화 교동도"],
  ["헤이리 예술마을", "파주 헤이리 예술마을"],
  ["개항장문화지구 - 인천차이나타운(송월동 동화마을)", "개항장문화지구", "인천차이나타운", "송월동 동화마을"],
  ["송도 센트럴파크"],
  ["제부도 & 제부도해상케이블카", "제부도", "제부도 해상케이블카"],
  ["광명동굴"],
  ["서울대공원(서울랜드) & 국립현대미술관 과천 & 국립과천과학관", "서울대공원", "서울랜드", "국립현대미술관 과천", "국립과천과학관"],
  ["수원화성", "수원 화성"],
  ["한국민속촌"],
  ["에버랜드 & 캐리비안베이", "에버랜드", "캐리비안베이"],
  ["두물머리"],
  ["아침고요수목원"],
  ["철원 한탄강 주상절리길(잔도)", "철원 한탄강 주상절리길", "한탄강 주상절리길"],
  ["남이섬"],
  ["뮤지엄산 & 간현관광지(소금산그랜드밸리)", "뮤지엄산", "뮤지엄 산", "간현관광지", "소금산그랜드밸리"],
  ["설악산국립공원", "설악산"],
  ["속초관광수산시장", "속초 관광수산시장"],
  ["원대리 자작나무숲", "인제 원대리 자작나무숲"],
  ["대관령"],
  ["발왕산(천년주목숲길)", "발왕산", "천년주목숲길"],
  ["정동심곡 바다부채길"],
  ["도째비골 스카이밸리 & 해랑전망대", "도째비골 스카이밸리", "해랑전망대"],
  ["무릉계곡 & 무릉별유천지", "무릉계곡", "무릉별유천지"],
  ["울릉도&독도", "울릉도", "독도"],
  ["도담상봉"],
  ["청풍호"],
  ["만천하스카이워크 & 단양강 잔도", "만천하스카이워크", "단양강 잔도"],
  ["보은 법주사 & 속리산테마파크", "법주사", "보은 법주사", "속리산테마파크"],
  ["청남대"],
  ["국립세종수목원"],
  ["장태산자연휴양림"],
  ["독립기념관"],
  ["현충사"],
  ["서산 해미읍성", "해미읍성"],
  ["예당관광지(예당호 출렁다리 & 음악분수, 예당호 모노레일)", "예당관광지", "예당호 출렁다리", "예당호 음악분수", "예당호 모노레일"],
  ["공주 백제유적지(공산성, 공주 무령왕릉과 왕릉원)", "공주 백제유적지", "공산성", "공주 무령왕릉과 왕릉원", "무령왕릉"],
  ["부여 백제유적지(부소산성, 궁남지)", "부여 백제유적지", "부소산성", "궁남지"],
  ["꽃지해수욕장"],
  ["대천해수욕장"],
  ["국립백두대간수목원"],
  ["안동하회마을", "안동 하회마을", "하회마을"],
  ["주왕산국립공원 & 주산지", "주왕산국립공원", "주왕산", "주산지"],
  ["스페이스워크"],
  ["경주 대릉원(동궁과 월지, 첨성대 & 황리단길 & 월정교)", "경주 대릉원", "대릉원", "동궁과 월지", "첨성대", "황리단길", "월정교"],
  ["불국사 & 석굴암", "경주 불국사", "불국사", "경주 석굴암", "석굴암"],
  ["사유원", "대구 사유원"],
  ["팔공산국립공원", "팔공산"],
  ["서문시장 & 동성로", "서문시장", "동성로"],
  ["오성한옥마을"],
  ["반디랜드 & 태권도원", "반디랜드", "태권도원"],
  ["전주한옥마을", "전주 한옥마을"],
  ["마이산도립공원", "마이산"],
  ["변산반도국립공원", "변산반도"],
  ["내장산국립공원", "내장산"],
  ["강천산군립공원", "강천산"],
  ["남원관광단지 & 광한루원", "남원관광단지", "광한루원"],
  ["영남알프스(간월재)", "영남알프스", "간월재"],
  ["태화강국가정원", "태화강 국가정원"],
  ["대왕암공원"],
  ["동의보감촌"],
  ["우포늪"],
  ["통도사"],
  ["하동 쌍계사 & 화개장터", "쌍계사", "화개장터"],
  ["진주성"],
  ["사천바다케이블카 & 아라마루 아쿠아리움", "사천바다케이블카", "아라마루 아쿠아리움"],
  ["디피랑"],
  ["독일마을", "남해 독일마을"],
  ["거제식물원"],
  ["죽녹원 & 관방제림", "죽녹원", "관방제림"],
  ["섬진강기차마을"],
  ["광양 매화마을 & 청매실농원", "광양 매화마을", "청매실농원"],
  ["퍼플섬", "신안 퍼플섬"],
  ["목포근대역사문화공간 & 목포해상케이블카", "목포근대역사문화공간", "목포해상케이블카"],
  ["정남진 편백숲 우드랜드", "정남진 우드랜드", "정남진 편백숲"],
  ["순천만국가정원 & 순천만습지", "순천만국가정원", "순천만습지"],
  ["엑스포해양공원", "여수 엑스포해양공원"],
  ["무등산국립공원", "무등산"],
  ["국립아시아문화전당", "아시아문화전당"],
  ["해동용궁사 & 오시리아관광단지", "해동용궁사", "오시리아관광단지"],
  ["해운대 & 송정해수욕장", "해운대", "송정해수욕장"],
  ["부산엑스더스카이 & 그린레일웨이", "부산엑스더스카이", "그린레일웨이"],
  ["광안리해변 & SUP존", "광안리해변", "광안리", "SUP존"],
  ["태종대유원지", "태종대"],
  ["감천문화마을"],
  ["제주올레길", "제주 올레길"],
  ["한라산국립공원", "한라산"],
  ["머체왓숲길"],
  ["비자림"],
  ["성산일출봉"],
  ["우도"],
];

const UNESCO_PLACES: { names: string[]; title: string; year: string; url: string }[] = [
  { names: ["공주 백제유적지", "공산성", "공주 무령왕릉과 왕릉원", "부여 백제유적지", "부소산성", "정림사지"], title: "백제역사유적지구", year: "2015", url: "https://whc.unesco.org/en/list/1477/" },
  { names: ["창덕궁"], title: "창덕궁", year: "1997", url: "https://whc.unesco.org/en/list/816/" },
  { names: ["가야고분군"], title: "가야고분군", year: "2023", url: "https://whc.unesco.org/en/list/1666/" },
  { names: ["한국의 갯벌", "고창갯벌", "서천갯벌", "신안갯벌", "보성-순천갯벌"], title: "한국의 갯벌", year: "2021·2026", url: "https://whc.unesco.org/en/list/1591/" },
  { names: ["고창 고인돌유적", "화순 고인돌유적", "강화 고인돌유적"], title: "고창·화순·강화 고인돌 유적", year: "2000", url: "https://whc.unesco.org/en/list/977/" },
  { names: ["경주 역사유적지구", "경주 대릉원", "대릉원", "동궁과 월지", "첨성대"], title: "경주역사유적지구", year: "2000", url: "https://whc.unesco.org/en/list/976/" },
  { names: ["해인사", "해인사 장경판전", "장경판전"], title: "해인사 장경판전", year: "1995", url: "https://whc.unesco.org/en/list/737/" },
  { names: ["안동하회마을", "안동 하회마을", "하회마을", "경주 양동마을", "양동마을"], title: "한국의 역사마을: 하회와 양동", year: "2010", url: "https://whc.unesco.org/en/list/1324/" },
  { names: ["수원화성", "수원 화성"], title: "수원 화성", year: "1997", url: "https://whc.unesco.org/en/list/817/" },
  { names: ["한라산국립공원", "한라산", "성산일출봉", "거문오름", "만장굴", "김녕굴", "용천동굴", "벵뒤굴", "당처물동굴"], title: "제주 화산섬과 용암동굴", year: "2007", url: "https://whc.unesco.org/en/list/1264/" },
  { names: ["종묘"], title: "종묘", year: "1995", url: "https://whc.unesco.org/en/list/738/" },
  { names: ["남한산성"], title: "남한산성", year: "2014", url: "https://whc.unesco.org/en/list/1439/" },
  { names: ["반구천의 암각화", "울주 대곡리 반구대 암각화", "반구대 암각화", "천전리 각석"], title: "반구천의 암각화", year: "2025", url: "https://whc.unesco.org/en/statesparties/kr/" },
  { names: ["조선왕릉"], title: "조선왕릉", year: "2009", url: "https://whc.unesco.org/en/list/1319/" },
  { names: ["통도사", "부석사", "봉정사", "법주사", "마곡사", "선암사", "대흥사"], title: "산사, 한국의 산지승원", year: "2018", url: "https://whc.unesco.org/en/list/1562/" },
  { names: ["불국사", "경주 불국사", "석굴암", "경주 석굴암"], title: "석굴암과 불국사", year: "1995", url: "https://whc.unesco.org/en/list/736/" },
  { names: ["도산서원", "병산서원", "옥산서원", "필암서원", "남계서원", "무성서원", "돈암서원"], title: "한국의 서원", year: "2019", url: "https://whc.unesco.org/en/list/1498/" },
];

const NATIONAL_HERITAGE_PLACES: { names: string[]; detail: string; url: string }[] = [
  { names: ["수원화성", "수원 화성"], detail: "사적 제3호 수원 화성", url: "https://my.heritage.go.kr/public/commentary/HtmlPage.do?menuId=04_01&pg=%2Funesco%2FHeritage%2FHeritage_05.jsp" },
  { names: ["창덕궁"], detail: "사적 창덕궁", url: "https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1331101220000&pageNo=1_1_1_1" },
  { names: ["종묘"], detail: "사적 종묘", url: "https://heritage.go.kr/heri/cul/culSelectDetail.do?ccbaAsno=0001250000000&ccbaCpno=1331101250000&ccbaCtcd=11&ccbaKdcd=13&pageNo=1_1_1_0" },
  { names: ["불국사", "경주 불국사"], detail: "사적 경주 불국사", url: "https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1333705020000&pageNo=1_1_2_0" },
  { names: ["수원 화성행궁", "화성행궁"], detail: "사적 수원 화성행궁", url: "https://heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1333104780000&pageNo=1_1_1_0&sngl=Y" },
];

const NATIONAL_PARK_NAMES: string[][] = [
  ["지리산국립공원", "지리산"],
  ["한려해상국립공원", "한려해상"],
  ["경주국립공원", "경주 국립공원"],
  ["계룡산국립공원", "계룡산"],
  // 설악산국립공원 내부의 대표 명소도 국립공원 배지와 연결
  // 설악산국립공원 내부의 확인된 대표 구역·시설 명칭
  ["설악산국립공원", "설악산", "천불동계곡", "금강굴", "설악산국립공원(남설악)", "신흥사(설악산)", "설악산 케이블카"],
  ["한라산국립공원", "한라산"],
  ["속리산국립공원", "속리산"],
  ["내장산국립공원", "내장산"],
  ["가야산국립공원", "가야산"],
  ["덕유산국립공원", "덕유산"],
  ["오대산국립공원", "오대산"],
  ["주왕산국립공원", "주왕산"],
  ["태안해안국립공원", "태안해안"],
  ["다도해해상국립공원", "다도해해상"],
  ["북한산국립공원", "북한산"],
  ["치악산국립공원", "치악산"],
  ["월악산국립공원", "월악산"],
  ["소백산국립공원", "소백산"],
  ["변산반도국립공원", "변산반도"],
  ["월출산국립공원", "월출산"],
  ["무등산국립공원", "무등산"],
  ["태백산국립공원", "태백산"],
  ["팔공산국립공원", "팔공산"],
];


const BLUE_RIBBON_SOURCE = "https://bluer.co.kr/";

// 서울 2027판에서 리본 3개로 확인된 식당. 상호의 확인된 표기만 별칭으로 추가한다.
const BLUE_RIBBON_SEOUL_2027: [name: string, alias?: string][] = [
  ["가겐 by 최준호", "가겐 바이 최준호"],
  ["강민철레스토랑"],
  ["고료리켄", "고료리 켄"],
  ["권숙수"],
  ["기가스"],
  ["다이닝마"],
  ["더그린테이블"],
  ["도림"],
  ["도원S", "도원 S"],
  ["라망시크레", "라망 시크레"],
  ["라미띠에"],
  ["라연"],
  ["레스쁘아"],
  ["모수서울", "모수 서울"],
  ["무오키"],
  ["미토우"],
  ["미피아체"],
  ["밍글스", "Mingles"],
  ["벽제갈비더청담", "벽제갈비 더청담"],
  ["본앤브레드"],
  ["봉래헌"],
  ["비스트로드욘트빌"],
  ["삼원가든"],
  ["세븐스도어", "세븐스 도어"],
  ["소수헌"],
  ["소울다이닝", "소울 다이닝"],
  ["솔밤"],
  ["스시조"],
  ["스와니예"],
  ["아리아께"],
  ["알라프리마", "알라 프리마"],
  ["온지음레스토랑", "온지음 레스토랑"],
  ["이타닉가든"],
  ["정식당"],
  ["제로컴플렉스", "제로 컴플렉스"],
  ["쵸이닷"],
  ["콘티넨탈"],
  ["테이블포포", "테이블 포포"],
  ["팔선"],
  ["한국의집", "한국의 집"],
  ["호빈"],
  ["홍보각"],
];

const BLUE_RIBBON_NATIONWIDE_2026: { name: string; region: string }[] = [
  { name: "모리", region: "부산" },
  { name: "오공공구일일", region: "대구" },
  { name: "팔레트", region: "부산" },
  { name: "화이트크리스마스", region: "청주" },
];

const BLUE_RIBBON_PLACES: {
  names: string[];
  region: string;
  edition: string;
  ribbons: 3;
}[] = [
  ...BLUE_RIBBON_SEOUL_2027.map(([name, alias]) => ({
    names: [name, ...(alias ? [alias] : [])],
    region: "서울",
    edition: "서울의 맛집 2027",
    ribbons: 3 as const,
  })),
  ...BLUE_RIBBON_NATIONWIDE_2026.map((place) => ({
    names: [place.name],
    region: place.region,
    edition: "전국의 맛집 2026",
    ribbons: 3 as const,
  })),
];

const BLUE_RIBBON_BADGE: PlaceTrustBadge = {
  id: "blue-ribbon-survey",
  label: "블루리본 3개",
  issuer: "블루리본서베이",
  detail: "해당 연도 가이드에서 리본 3개를 받은 식당. 블루리본의 최고 등급입니다.",
  sourceUrl: BLUE_RIBBON_SOURCE,
  priority: 52,
};

// 기존 여행지 선택 화면에서 모여가 지역 대표 명소로 큐레이션한 장소.
// 외부 기관의 인증·수상이 아니라 모여 자체 편집 기준임을 툴팁에 명시한다.
const REGIONAL_LANDMARKS: { region: string; names: string[] }[] = [
  { region: "강릉", names: ["경포대", "강릉 경포대"] },
  { region: "속초", names: ["설악산", "설악산국립공원", "설악산국립공원 설악동지구", "설악산 케이블카", "신흥사(설악산)", "금강굴", "천불동계곡"] },
  { region: "양양", names: ["낙산사"] },
  { region: "춘천", names: ["남이섬"] },
  { region: "평창", names: ["대관령"] },
  { region: "정선", names: ["민둥산"] },
  { region: "가평", names: ["아침고요수목원"] },
  { region: "인천", names: ["차이나타운", "인천차이나타운"] },
  { region: "강화", names: ["전등사"] },
  { region: "서울", names: ["경복궁"] },
  { region: "단양", names: ["도담삼봉"] },
  { region: "공주", names: ["공산성"] },
  { region: "부여", names: ["궁남지"] },
  { region: "태안", names: ["꽃지해수욕장", "꽃지 해수욕장"] },
  { region: "보령", names: ["대천해수욕장", "대천 해수욕장"] },
  { region: "대전", names: ["한밭수목원"] },
  { region: "전주", names: ["한옥마을", "전주한옥마을", "전주 한옥마을"] },
  { region: "군산", names: ["선유도"] },
  { region: "담양", names: ["죽녹원"] },
  { region: "여수", names: ["오동도"] },
  { region: "순천", names: ["순천만습지", "순천만 습지"] },
  { region: "목포", names: ["유달산"] },
  { region: "경주", names: ["동궁과 월지"] },
  { region: "안동", names: ["하회마을", "안동하회마을"] },
  { region: "포항", names: ["호미곶"] },
  { region: "대구", names: ["팔공산"] },
  { region: "부산", names: ["광안리", "광안리해수욕장", "광안리해변"] },
  { region: "통영", names: ["동피랑"] },
  { region: "거제", names: ["바람의 언덕", "바람의언덕"] },
  { region: "남해", names: ["다랭이마을", "다랭이 마을"] },
  { region: "제주", names: ["성산일출봉", "성산 일출봉"] },
  { region: "서귀포", names: ["천지연폭포", "천지연 폭포"] },
];

const REGIONAL_LANDMARK_BADGE: PlaceTrustBadge = {
  id: "regional-landmark",
  label: "지역 랜드마크",
  issuer: "모여 큐레이션",
  detail: "모여가 해당 지역을 대표하는 명소로 선정한 장소입니다. 외부 기관의 공식 인증·수상 표시는 아닙니다.",
  priority: 60,
};

const MICHELIN_BADGE = (stars: 1 | 2 | 3): PlaceTrustBadge => ({
  id: `michelin-2026-${stars}-star`,
  label: `미쉐린 ${stars}스타`,
  issuer: "MICHELIN Guide",
  detail: `미쉐린 가이드 서울 & 부산 2026 · ${stars}스타`,
  sourceUrl: MICHELIN_2026_SOURCE,
  priority: 50 - stars,
});

const MICHELIN_2026: { name: string; stars: 1 | 2 | 3; region: "서울" | "부산"; aliases?: string[] }[] = [
  { name: "밍글스", stars: 3, region: "서울", aliases: ["Mingles"] },
  ...["권숙수", "라연", "레스토랑 알렌", "모수", "미토우", "스와니예", "소수헌", "알라 프리마", "에빗", "정식당"].map((name) => ({
    name, stars: 2 as const, region: "서울" as const,
  })),
  ...[
    "가겐 바이 최준호", "강민철 레스토랑", "고료리 켄", "기가스", "기와강", "꼴라쥬", "뛰뚜아멍",
    "라망 시크레", "라미띠에", "레귬", "레스토랑 산", "레스토랑 주은", "무니", "무오키", "비채나",
    "빈호", "세븐스 도어", "소설한남", "소울", "솔밤", "스시 마츠모토", "스시 카네사카",
    "에스콘디도", "온지음", "유 유안", "윤서울", "이스트", "이타닉 가든", "익스퀴진", "제로 컴플렉스", "하쿠시",
  ].map((name) => ({ name, stars: 1 as const, region: "서울" as const })),
  ...["모리", "르도헤", "팔레트", "피오또"].map((name) => ({
    name, stars: 1 as const, region: "부산" as const,
  })),
];

const GREEN_STAR_NAMES = [
  { name: "고사리 익스프레스", region: "서울" as const },
  { name: "기가스", region: "서울" as const },
  { name: "미토우", region: "서울" as const },
  { name: "피오또", region: "부산" as const },
];

const MATCH_RULES: MatchRule[] = [
  ...KTO_100.map((names) => ({ names, badge: KTO_BADGE })),
  ...UNESCO_PLACES.map((place) => ({
    names: place.names,
    badge: { ...UNESCO_BADGE, detail: `유네스코 세계유산 · ${place.title} (${place.year})`, sourceUrl: place.url },
  })),
  ...NATIONAL_HERITAGE_PLACES.map((place) => ({
    names: place.names,
    badge: { ...NATIONAL_HERITAGE_BADGE, detail: place.detail, sourceUrl: place.url },
  })),
  ...NATIONAL_PARK_NAMES.map((names) => ({
    names,
    badge: { ...NATIONAL_PARK_BADGE, detail: `국립공원 지정 · ${names[0]}` },
  })),
  ...BLUE_RIBBON_PLACES.map((place) => ({
    names: place.names,
    region: place.region,
    badge: {
      ...BLUE_RIBBON_BADGE,
      detail: `${place.edition} · 리본 ${place.ribbons}개`,
    },
  })),
  ...REGIONAL_LANDMARKS.map((place) => ({
    names: place.names,
    region: place.region,
    badge: {
      ...REGIONAL_LANDMARK_BADGE,
      detail: `${place.region} 지역 대표 명소로 모여가 큐레이션한 장소입니다. 외부 기관의 공식 인증·수상 표시는 아닙니다.`,
    },
  })),
  ...MICHELIN_2026.map((restaurant) => ({
    names: [restaurant.name, ...(restaurant.aliases ?? [])],
    region: restaurant.region,
    badge: MICHELIN_BADGE(restaurant.stars),
  })),
  ...GREEN_STAR_NAMES.map((restaurant) => ({
    names: [restaurant.name],
    region: restaurant.region,
    badge: {
      id: "michelin-2026-green-star",
      label: "미쉐린 그린 스타",
      issuer: "MICHELIN Guide",
      detail: "미쉐린 가이드 서울 & 부산 2026 · 그린 스타",
      sourceUrl: MICHELIN_2026_SOURCE,
      priority: 55,
    },
  })),
];

const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .toLocaleLowerCase("ko-KR")
    .replace(/[\s·&()（）［］【】,，./_-]/g, "");

function socialPopularityBadge(
  evidence?: SocialPopularityEvidence | null,
): PlaceTrustBadge | null {
  if (!evidence || evidence.verified !== true) return null;
  if (
    !Number.isFinite(evidence.score) || evidence.score < 80 || evidence.score > 100 ||
    !Number.isInteger(evidence.postCount) || evidence.postCount < 5 ||
    !Number.isInteger(evidence.windowDays) || evidence.windowDays < 7 || evidence.windowDays > 30
  ) {
    return null;
  }

  const measuredAt = Date.parse(evidence.measuredAt);
  const age = Date.now() - measuredAt;
  const maxAge = 30 * 24 * 60 * 60 * 1000;
  if (!Number.isFinite(measuredAt) || age < 0 || age > maxAge) return null;

  let sourceUrl: string | undefined;
  if (evidence.sourceUrl && URL.canParse(evidence.sourceUrl)) {
    const url = new URL(evidence.sourceUrl);
    if (url.protocol === "https:" && (url.hostname === "instagram.com" || url.hostname.endsWith(".instagram.com"))) {
      sourceUrl = url.toString();
    }
  }

  return {
    id: "social-popular",
    label: "SNS 인기",
    issuer: "Instagram 공개 게시물 분석",
    detail: `최근 ${evidence.windowDays}일 공개 인기 게시물 ${evidence.postCount}건 분석 · 평균 좋아요 ${Math.round(evidence.avgLikes ?? 0).toLocaleString("ko-KR")} · 평균 댓글 ${Math.round(evidence.avgComments ?? 0).toLocaleString("ko-KR")} (측정 ${new Date(measuredAt).toLocaleDateString("ko-KR")})`,
    sourceUrl,
    priority: 54,
  };
}

export function getPlaceTrustBadges(place: {
  name: string;
  address?: string | null;
  socialPopularity?: SocialPopularityEvidence | null;
}): PlaceTrustBadge[] {
  const name = normalize(place.name);
  const address = place.address ?? "";

  const matched = MATCH_RULES.filter((rule) => {
    if (!rule.names.some((candidate) => normalize(candidate) === name)) return false;
    if (rule.region && address && !address.includes(rule.region)) return false;
    return true;
  });

  const unique = new Map<string, PlaceTrustBadge>();
  const socialBadge = socialPopularityBadge(place.socialPopularity);
  for (const badge of [...matched.map((rule) => rule.badge), ...(socialBadge ? [socialBadge] : [])]) {
    if (!unique.has(badge.id)) unique.set(badge.id, badge);
  }

  return [...unique.values()].sort((a, b) => a.priority - b.priority).slice(0, 4);
}
