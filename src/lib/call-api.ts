// 화면("use client")에서 우리 API를 부를 때 사용. 실패하면 사용자에게 보여줄 문구를 담은 Error를 던짐
export async function callApi<T>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("인터넷 연결을 확인하고 다시 시도해 주세요.");
  }
  if (response.status === 401) {
    // 로그인이 풀렸으면 로그인한 뒤 보던 화면으로 돌아오게 함
    goToLogin();
    throw new Error("로그인이 필요해요. 로그인 화면으로 이동할게요.");
  }
  if (response.status === 204) return undefined as T;
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new Error(result?.error?.message ?? "문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.");
  }
  return result.data;
}

function goToLogin() {
  const here = window.location.pathname + window.location.search;
  window.location.assign(loginPath(here));
}

export const loginPath = (next: string) => `/login?next=${encodeURIComponent(next)}`;
