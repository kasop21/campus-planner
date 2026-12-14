# CAMPUS FLOW
Your Campus, Your Flow.

## 실행 (Node 20+)
    npm install
    cp .env.example .env.local   # 비워두면 미연결 상태로 실행
    npm run dev
빌드 확인: `npm run build`

## Supabase
새 프로젝트의 SQL Editor에서 `supabase/migrations/0001_init.sql` 실행 후, URL과 anon 키를 `.env.local`에 입력.

설계: `docs/DESIGN.md`
