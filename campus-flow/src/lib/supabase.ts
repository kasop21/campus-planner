import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
/** 연결 정보가 없으면 null: 호출부는 성공으로 처리하지 않는다 */
export const supabase = url && key ? createClient(url, key) : null
