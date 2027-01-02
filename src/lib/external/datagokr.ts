import { callExternal, externalError, keyRejected, quotaError, requireKey } from "./request";

// 공공데이터포털(data.go.kr) 공통 호출: 관광공사와 TAGO가 같은 키를 씀

const KEY_NAME = "DATA_GO_KR_SERVICE_KEY";
type Row = Record<string, string | number | undefined>;

// 포털은 "인코딩된 키"와 "디코딩된 키" 두 가지를 줌. 어느 쪽을 넣어도 되게 맞춤
function decodeKey(key: string) {
  if (!/%[0-9a-f]{2}/i.test(key)) return key;
  try {
    return decodeURIComponent(key);
  } catch {
    return key;
  }
}

export async function callDataGoKr(
  service: string,
  path: string,
  params: Record<string, string | number | undefined>,
): Promise<Row[]> {
  const url = new URL(`https://apis.data.go.kr/${path}`);
  url.searchParams.set("serviceKey", decodeKey(requireKey(service, KEY_NAME)));
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined) url.searchParams.set(name, String(value));
  }
  const { status, text } = await callExternal(service, url);

  // 키나 한도 문제는 JSON을 달라고 해도 XML이나 글자로 올 때가 있어서 글자로 먼저 확인
  if (/LIMITED_NUMBER_OF_SERVICE_REQUESTS|quota exceeded/i.test(text) || status === 429) {
    throw quotaError(service);
  }
  if (
    status === 401 ||
    status === 403 ||
    /SERVICE_KEY|SERVICE_ACCESS_DENIED|DEADLINE_HAS_EXPIRED|UNREGISTERED_IP/i.test(text)
  ) {
    throw keyRejected(service, KEY_NAME);
  }

  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw externalError(service, `JSON이 아닌 응답 (HTTP ${status})`);
  }
  const header = json?.response?.header ?? json;
  const code = String(header?.resultCode ?? "");
  if (code === "22") throw quotaError(service);
  if (code === "03") return []; // 데이터 없음
  if (status !== 200 || !/^0+$/.test(code) || !json.response?.body) {
    throw externalError(service, `HTTP ${status}, 결과 코드 ${code || "없음"}`);
  }
  // 결과가 없으면 items가 빈 글자, 하나면 목록이 아닌 객체로 옴
  const item = json.response.body.items?.item;
  return item ? (Array.isArray(item) ? item : [item]) : [];
}

// 서비스마다 칸 이름의 대소문자가 달라서(depPlandTime, depplandtime) 구분 없이 읽음
export function readField(row: Row, name: string) {
  const key = Object.keys(row).find((candidate) => candidate.toLowerCase() === name.toLowerCase());
  const value = key === undefined ? undefined : row[key];
  return value === undefined || value === null ? "" : String(value).trim();
}
