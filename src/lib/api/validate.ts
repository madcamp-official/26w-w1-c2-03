import { badRequest } from "./http";

// 요청으로 들어온 값을 확인하는 작은 도구들

export type Json = Record<string, unknown>;
type Check<T> = (value: unknown, name: string) => T;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && UUID.test(value);

// 요청 본문(JSON)을 읽음. 본문이 없어도 되는 API는 optional = true
export async function readBody(request: Request, optional = false): Promise<Json> {
  const text = await request.text();
  if (!text && optional) return {};
  try {
    const body = JSON.parse(text);
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch {
    // 아래에서 한꺼번에 처리
  }
  throw badRequest("요청 본문은 JSON 객체여야 해요");
}

export const str =
  (max: number): Check<string> =>
  (value, name) => {
    if (typeof value !== "string") throw badRequest(`${name}은(는) 글자여야 해요`);
    const text = value.trim();
    if (!text || text.length > max) throw badRequest(`${name}은(는) 1~${max}자로 적어 주세요`);
    return text;
  };

export const int =
  (min: number, max: number): Check<number> =>
  (value, name) => {
    if (!Number.isInteger(value) || (value as number) < min || (value as number) > max) {
      throw badRequest(`${name}은(는) ${min}~${max} 사이의 정수여야 해요`);
    }
    return value as number;
  };

const num =
  (min: number, max: number): Check<number> =>
  (value, name) => {
    if (typeof value !== "number" || !(value >= min && value <= max)) {
      throw badRequest(`${name} 값을 확인해 주세요`);
    }
    return value;
  };
export const lat = num(-90, 90);
export const lng = num(-180, 180);
export const won = int(0, 1_000_000_000);

export const bool: Check<boolean> = (value, name) => {
  if (typeof value !== "boolean") throw badRequest(`${name}은(는) true 또는 false여야 해요`);
  return value;
};

export const oneOf =
  <T extends string>(...allowed: T[]): Check<T> =>
  (value, name) => {
    if (!allowed.includes(value as T)) {
      throw badRequest(`${name}은(는) ${allowed.join(", ")} 중 하나여야 해요`);
    }
    return value as T;
  };

export const uuid: Check<string> = (value, name) => {
  if (!isUuid(value)) throw badRequest(`${name}은(는) id여야 해요`);
  return value;
};

// 2027-02-01. 2월 30일처럼 없는 날짜는 막음
export const date: Check<string> = (value, name) => {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value)) return value;
  }
  throw badRequest(`${name}은(는) 2027-02-01처럼 적어 주세요`);
};

export const time: Check<string> = (value, name) => {
  if (typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value)) return value;
  throw badRequest(`${name}은(는) 09:30처럼 적어 주세요`);
};

// 2027-02-01T09:00:00+09:00. 시간대가 없으면 몇 시인지 헷갈리므로 막음
export const datetime: Check<string> = (value, name) => {
  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(value) &&
    !Number.isNaN(Date.parse(value))
  ) {
    return value;
  }
  throw badRequest(`${name}은(는) 2027-02-01T09:00:00+09:00처럼 적어 주세요`);
};

export const url: Check<string> = (value, name) => {
  const text = str(1000)(value, name);
  if (!/^https?:\/\//i.test(text) || !URL.canParse(text)) {
    throw badRequest(`${name}은(는) http로 시작하는 주소여야 해요`);
  }
  return text;
};

export const strList =
  (maxItems: number, maxLength: number): Check<string[]> =>
  (value, name) => {
    if (!Array.isArray(value) || value.length > maxItems) {
      throw badRequest(`${name}은(는) ${maxItems}개 이하의 목록이어야 해요`);
    }
    return value.map((item) => str(maxLength)(item, name));
  };

// 비우기(null)를 허용
export const nullable =
  <T>(check: Check<T>): Check<T | null> =>
  (value, name) =>
    value === null ? null : check(value, name);

type Shape = Record<string, Check<unknown>>;
type Values<S extends Shape> = { [K in keyof S]: ReturnType<S[K]> };

// 정해진 칸만 골라 확인함. 모르는 칸은 무시하고, required에 적은 칸은 꼭 있어야 함
export function pick<S extends Shape, R extends keyof S = never>(
  body: Json,
  shape: S,
  required: R[] = [],
): Partial<Values<S>> & Pick<Values<S>, R> {
  const result: Json = {};
  for (const name of Object.keys(shape)) {
    if (body[name] !== undefined) result[name] = shape[name](body[name], name);
    else if (required.includes(name as R)) throw badRequest(`${name}이(가) 필요해요`);
  }
  return result as Partial<Values<S>> & Pick<Values<S>, R>;
}

// 수정(PATCH)용: 바꿀 값이 하나는 있어야 하고, 고칠 수 없는 칸을 보내면 거절함
export function pickChanges<S extends Shape>(body: Json, shape: S) {
  const unknown = Object.keys(body).filter((name) => !(name in shape));
  if (unknown.length > 0) throw badRequest(`고칠 수 없는 값이에요: ${unknown.join(", ").slice(0, 100)}`);
  const changes = pick(body, shape);
  if (Object.keys(changes).length === 0) throw badRequest("바꿀 값이 없어요");
  return changes;
}
