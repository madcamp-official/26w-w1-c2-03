import { unstable_rethrow } from "next/navigation";

// 모든 API가 같은 모양으로 답하게 하는 공통 코드
// 성공: { data: ... } / 실패: { error: { code, message } }

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (message: string, code = "VALIDATION_ERROR") =>
  new ApiError(400, code, message);
export const notFound = (message = "찾을 수 없어요", code = "NOT_FOUND") =>
  new ApiError(404, code, message);

export function ok(data: unknown, status = 200) {
  return Response.json({ data }, { status, headers: { "Cache-Control": "private, no-store" } });
}

// 삭제처럼 돌려줄 내용이 없는 성공 (204)
export const noContent = () =>
  new Response(null, { status: 204, headers: { "Cache-Control": "private, no-store" } });

export const conflict = (message: string) => new ApiError(409, "CONFLICT", message);

type Handler<P> = (request: Request, params: P) => Promise<Response>;

// API 함수를 감싸서, 안에서 난 오류를 정해진 모양으로 바꿔 줌
export function api<P = Record<never, string>>(handler: Handler<P>) {
  return async (request: Request, context: { params: Promise<P> }) => {
    try {
      return await handler(request, await context.params);
    } catch (error) {
      unstable_rethrow(error); // Next.js가 내부에서 쓰는 신호는 그대로 넘김
      if (error instanceof ApiError) {
        return Response.json(
          { error: { code: error.code, message: error.message } },
          { status: error.status },
        );
      }
      console.error(error);
      return Response.json(
        { error: { code: "INTERNAL_ERROR", message: "서버에서 오류가 났어요" } },
        { status: 500 },
      );
    }
  };
}

type DbError = { code?: string; message: string };

// DB 함수가 raise exception으로 알려주는 오류
const RAISED: Record<string, [number, string]> = {
  UNAUTHENTICATED: [401, "로그인이 필요해요"],
  INVITE_NOT_FOUND: [404, "초대 링크를 찾을 수 없어요"],
  TRIP_FULL: [409, "정원이 찼어요"],
  FORBIDDEN: [403, "권한이 없어요"],
  INVALID_ROLE: [400, "바꿀 수 없는 권한이에요"],
  ITINERARY_NOT_FOUND: [404, "일정을 찾을 수 없어요"],
};

// Supabase가 돌려준 오류를 API 오류로 바꿈
export function dbError(error: DbError): ApiError {
  if (error.message === "MEMBER_NOT_FOUND") return notFound("구성원을 찾을 수 없어요");
  const raised = RAISED[error.message];
  if (raised) return new ApiError(raised[0], error.message, raised[1]);
  switch (error.code) {
    case "23505":
      return conflict("이미 등록되어 있어요");
    case "23503":
      return badRequest("이 여행에 없는 항목이에요");
    case "23502":
    case "23514":
    case "22P02":
    case "22003":
    case "22007":
    case "22008":
      return badRequest("입력한 값을 확인해 주세요");
    case "42501":
      return new ApiError(403, "FORBIDDEN", "권한이 없어요");
  }
  console.error("DB 오류", error.code, error.message);
  return new ApiError(500, "INTERNAL_ERROR", "저장소에서 오류가 났어요");
}

// Supabase 결과에서 오류를 확인하고 값만 꺼냄
export function unwrap<T>(result: { data: T; error: DbError | null }): NonNullable<T> {
  if (result.error) throw dbError(result.error);
  return result.data as NonNullable<T>;
}
