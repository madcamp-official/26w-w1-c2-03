import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

// 브라우저에서 실행되는 코드("use client")에서 사용
export function createClient() {
  return createBrowserClient(supabaseUrl, supabaseKey);
}
