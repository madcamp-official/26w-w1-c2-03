// .env.local에 적은 Supabase 주소와 공개 키 (둘 다 브라우저에 보여도 되는 값)
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const hasSupabaseEnv = supabaseUrl !== "" && supabaseKey !== "";
