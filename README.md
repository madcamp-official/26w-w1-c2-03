# 모여 (MOYEO)

> 여러 사람의 취향과 조건을 모아 국내 여행 일정과 이동 경로를 만들고, 준비부터 경비 정산까지 함께 관리하는 AI 그룹 여행 플래너

현재 기획과 설계를 마치고 개발을 시작하는 단계입니다. (2027-01-01 기준)

---

## 공통과제 I : 웹 기반 프로젝트 (2인 1팀)

**목적:** 공통 과제를 함께 수행하며 웹 개발의 전체 흐름을 빠르게 익히고 협업에 적응하기

**결과물:** 기획부터 배포까지 완료된 웹 서비스와 관련 문서 일체

---

## 팀원

| 이름 | 학교 | GitHub | 역할 |
|---|---|---|---|
| 이현서 |  | [hyunseo-03](https://github.com/hyunseo-03) |  |
| 이강한 |  |  |  |

---

## 기획안

- **주제:** 대한민국 특화 AI 그룹 여행 플래너
- **목적:** 단체 여행의 의견 조율, 일정, 이동, 정산을 한곳에서 해결하기
- **핵심 기능:**
  - 여행지, 장소, 숙소를 투표로 함께 결정
  - AI가 A/B/C 세 가지 일정 제안
  - 각자의 출발지에서 집합 장소까지 경로 안내
- **예상 사용자:** 친구, 연인, 동아리, 가족 단위 여행객
- **팀원별 역할:** 협의 중

### 개발 일정

| 날짜 | 목표 |
|---|---|
| Day 1 (12/31) | 아이디어와 MVP 확정 |
| Day 2 (1/1) | 화면, DB, API 설계 |
| Day 3 (1/2) | 핵심 기능 개발 |
| Day 4 (1/3) | 휴식일 |
| Day 5 (1/4) | 기능 연결, UI 다듬기 |
| Day 6 (1/5) | 배포 테스트, 버그 수정 |
| Day 7 (1/6) | 최종 마감, 시연 리허설 |

---

## 기능 명세서

| 기능 | 설명 | 우선순위 |
|---|---|---|
| 여행 생성 및 초대 | 여행 정보 입력, 구성원 초대 | 필수 |
| 여행지 선정 | 후보 등록, 투표 | 필수 |
| 희망 장소 선택 | 관광지·음식점·액티비티 추천, 직접 추가 | 필수 |
| 숙소 선택 | 숙소 비교, 최종 결정 | 필수 |
| AI 일정 생성 | A/B/C 일정 제안, 수정 | 필수 |
| 이동 경로 | 자가용·대중교통 비교, 경로 안내 | 필수 |
| 예약 안내 | 예약이 필요한 항목 안내 | 필수 |
| 공동 경비 정산 | 결제 내역, 개인별 분담 | 선택 |
| 준비물 체크리스트 | 준비물 추가, 완료 체크 | 선택 |
| 돌발 상황 대응 | 우천, 웨이팅, 일정 지연 시 대안 | 선택 |

---

## IA 및 화면 설계서

### 서비스 구조 (IA)

- [Figma: 트리형 IA](https://www.figma.com/design/r8DCUOIcKO1p0PN2gmSwyW/Untitled?node-id=0-1)
- [Figma: 와이어프레임](https://www.figma.com/design/r8DCUOIcKO1p0PN2gmSwyW/Untitled?node-id=5-2)

로그인 → 내 여행 → 여행 만들기 또는 선택 → 여행 계획 6단계 → 여행 관리

### 페이지별 화면 설계

| 페이지 | 주요 UI 요소 | 사용자 행동 | 비고 |
|---|---|---|---|
| 내 여행 | 새 여행 만들기, 여행 카드 | 여행 생성 또는 선택 | `/dashboard` |
| 초대 참여 | 여행명, 초대자, 날짜, 인원 | 초대 확인 후 참여 | `/invite/[inviteCode]` |
| 여행 계획 | 6단계 진행 표시 | 여행지, 장소, 숙소, 일정, 교통 결정 | `/trips/[tripId]/plan` |
| 타임라인 | 날짜별 일정, 동선 지도 | 일정과 경로 확인 | `/trips/[tripId]/timeline` |
| 여행 관리 | 개요, 여행 정보, 예약, 예산, 정산 탭 | 준비 상황과 비용 확인 | `/trips/[tripId]` 하위 |

---

## DB 스키마

Supabase(PostgreSQL)를 사용합니다. 전체 SQL과 접근 권한(RLS)은 [supabase/migrations](supabase/migrations)에 있습니다.

```mermaid
erDiagram
  profiles ||--o{ trip_members : "여행에 참여"
  trips ||--o{ trip_members : "구성원"
  trips ||--|{ trip_steps : "6단계 상태"
  trips ||--o{ destinations : "여행지 후보"
  trips ||--o{ places : "희망 장소"
  trips ||--o{ accommodations : "숙소 후보"
  trips ||--o{ itineraries : "A/B/C 일정"
  destinations |o--o{ places : "이 지역의 장소"
  destinations |o--o{ accommodations : "이 지역의 숙소"
  trip_members ||--o| destination_votes : "한 표"
  destinations ||--o{ destination_votes : "받은 표"
  trip_members ||--o{ place_picks : "고른 장소"
  places ||--o{ place_picks : "고른 사람"
  trip_members ||--o| accommodation_votes : "한 표"
  accommodations ||--o{ accommodation_votes : "받은 표"
  itineraries ||--o{ itinerary_items : "방문 순서"
  places |o--o{ itinerary_items : "방문할 장소"
  accommodations |o--o{ itinerary_items : "묵을 숙소"
  trip_members ||--o{ member_routes : "이동 경로"
  destinations |o--o{ member_routes : "후보까지 경로"
  trips |o--o| destinations : "확정"
  trips |o--o| accommodations : "확정"
  trips |o--o| itineraries : "확정"

  profiles {
    uuid id PK
  }
  trips {
    uuid id PK
    uuid destination_id FK "확정한 여행지"
    uuid accommodation_id FK "확정한 숙소"
    uuid itinerary_id FK "확정한 일정"
  }
  trip_members {
    uuid trip_id PK, FK
    uuid user_id PK, FK
  }
  trip_steps {
    uuid trip_id PK, FK
    int step PK
  }
  destinations {
    uuid id PK
    uuid trip_id FK
  }
  destination_votes {
    uuid trip_id PK, FK
    uuid user_id PK, FK
    uuid destination_id FK
  }
  places {
    uuid id PK
    uuid trip_id FK
    uuid destination_id FK
  }
  place_picks {
    uuid place_id PK, FK
    uuid user_id PK, FK
    uuid trip_id FK
  }
  accommodations {
    uuid id PK
    uuid trip_id FK
    uuid destination_id FK
  }
  accommodation_votes {
    uuid trip_id PK, FK
    uuid user_id PK, FK
    uuid accommodation_id FK
  }
  itineraries {
    uuid id PK
    uuid trip_id FK
  }
  itinerary_items {
    uuid id PK
    uuid itinerary_id FK
    uuid place_id FK
    uuid accommodation_id FK
  }
  member_routes {
    uuid id PK
    uuid trip_id FK
    uuid user_id FK
    uuid destination_id FK
  }
```

PK는 각 줄의 고유 번호, FK는 다른 표를 가리키는 값입니다.

### 테이블 목록

| 테이블명 | 설명 |
|---|---|
| `profiles` | 사용자 이름, 사진 |
| `trips` | 여행 기본 정보, 확정된 여행지·숙소·일정 |
| `trip_members` | 구성원의 권한, 출발지, 여행 조건 |
| `trip_steps` | 여행 계획 6단계의 진행 상태 |
| `destinations`, `destination_votes` | 여행지 후보와 투표 |
| `places`, `place_picks` | 희망 장소와 구성원별 선택 |
| `accommodations`, `accommodation_votes` | 숙소 후보와 투표 |
| `itineraries`, `itinerary_items` | AI 일정 A/B/C와 방문 순서 |
| `member_routes` | 구성원별 이동시간, 교통비 |

### 주요 테이블 스키마

가장 중심이 되는 두 표의 핵심 컬럼입니다.

```sql
create table trips (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  start_date   date not null,
  end_date     date not null,
  headcount    int  not null,
  invite_code  text not null unique
);

create table trip_members (
  trip_id          uuid references trips (id),
  user_id          uuid references profiles (id),
  role             text not null default 'editor', -- owner, editor, viewer
  departure_place  text,
  primary key (trip_id, user_id)
);
```

---

## API 문서

주요 API이며, 초대 정보 조회를 뺀 모든 요청에 로그인이 필요합니다. 여행 안의 API는 모두 `/api/trips/:id` 아래에 있습니다.

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| GET | `/api/trips` | 내 여행 목록 | filter | 여행 목록 | O |
| POST | `/api/trips` | 여행 만들기 | 여행명, 날짜, 인원 | 여행 id | O |
| PATCH | `/api/trips/:id` | 여행 수정, 후보 확정 | 바꿀 값 | 여행 정보 | O |
| GET | `/api/invites/:code` | 초대 정보 | 없음 | 여행명, 초대자, 날짜, 인원 | X |
| POST | `/api/invites/:code/join` | 초대 참여 | 없음 | 여행 id | O |
| PATCH | `.../members/me` | 내 출발지와 조건 입력 | 출발지, 이동수단, 취향, 예산 | 내 조건 | O |
| POST | `.../destinations` | 여행지 후보 추가 | 이름 | 후보 | O |
| PUT | `.../destination-vote` | 여행지 투표 | 후보 id | 투표 결과 | O |
| POST | `.../places/recommend` | 장소 TOP 10 추천 | 분류 | 장소 10개 | O |
| PUT | `.../places/:placeId/pick` | 희망 장소 선택 | 없음 | 선택 결과 | O |
| PUT | `.../accommodation-vote` | 숙소 투표 | 숙소 id | 투표 결과 | O |
| POST | `.../itineraries/generate` | AI 일정 생성 | 없음 | A/B/C 일정 | O |
| PUT | `.../itineraries/:itineraryId/items` | 일정 편집 | 방문 순서 | 방문 순서 | O |
| POST | `.../routes/calculate` | 이동시간, 교통비 계산 (자동차 / 기차·버스 시간표) | 이동수단, 목적지 | 구성원별 경로 | O |
| GET | `.../reservations` | 예약 필요 항목 | 없음 | 장소, 숙소, 예약 상태 | O |

---

## 배포 결과물

- **서비스 URL:**
- **시연 영상:** (선택)

### 실행 방법

```bash
# 환경 설정
cp .env.example .env.local   # Supabase 주소와 공개 키, 외부 API 키 입력

# 의존성 설치
npm install

# 실행
npm run dev
```

실행한 뒤 `http://localhost:3000/api-check`에서 로그인과 외부 API 키가 되는지 확인할 수 있습니다. (개발용 화면)

### 기술 스택

사용할 예정인 기술입니다.

| 분류 | 사용 기술 |
|---|---|
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui |
| Backend | Next.js Route Handlers |
| Database | Supabase (PostgreSQL) |
| Auth / Storage | Supabase Auth (Kakao, Google 로그인), Supabase Storage |
| AI | Google Gemini API (`gemini-3.5-flash-lite`) |
| Map | Naver Maps API (지도, 자동차 길찾기) |
| 관광 정보 | 한국관광공사 국문 관광정보 서비스 |
| 대중교통 | 국토교통부 TAGO (기차, 고속버스, 시외버스 시간표) |
| Deployment | Vercel |
| 기타 | GitHub, npm |

---

## 회고 문서

> [KPT 방법론 참고](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)

### Keep — 잘 된 점, 다음에도 유지할 것

-
-
-

### Problem — 아쉬웠던 점, 개선이 필요한 것

-
-
-

### Try — 다음번에 시도해볼 것

-
-
-

### 팀원별 소감

**팀원 1:**

> 

**팀원 2:**

> 

---

## 참고 자료

- [SDD(스펙 주도 개발) 이해하기](https://news.hada.io/topic?id=21338)
- [Software Design Document Best Practices](https://www.atlassian.com/work-management/project-management/design-document)
- [IA 정보구조도 작성 방법](https://brunch.co.kr/@nyonyo/7)
- [기획자 화면설계서 작성법](https://brunch.co.kr/@soup/10)
- [Figma 와이어프레임 가이드](https://www.figma.com/ko-kr/resource-library/what-is-wireframing/)
- [무료 Figma 와이어프레임 키트](https://www.figma.com/ko-kr/templates/wireframe-kits/)
- [와이어프레임 실전](https://www.elancer.co.kr/blog/view?seq=164)
- [ERD/DB 설계 총정리](https://inpa.tistory.com/entry/DB-%F0%9F%93%9A-%EB%8D%B0%EC%9D%B4%ED%84%B0-%EB%AA%A8%EB%8D%B8%EB%A7%81-%EA%B0%9C%EB%85%90-ERD-%EB%8B%A4%EC%9D%B4%EC%96%B4%EA%B7%B8%EB%9E%A8)
- [API 명세서 작성 가이드라인](https://velog.io/@sebinChu/BackEnd-API-%EB%AA%85%EC%84%B8%EC%84%9C-%EC%9E%91%EC%84%B1-%EA%B0%80%EC%9D%B4%EB%93%9C-%EB%9D%BC%EC%9D%B8)
- [좋은 README 작성하는 방법](https://velog.io/@sabo/good-readme)
- [단기 프로젝트 회고 KPT 방법론](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)
