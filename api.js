/* 로컬 저장소(localStorage) 기반 임시 API. 서버 때와 같은 URL/메서드 규약을 흉내냅니다.
   차후 Supabase 연동 시 이 파일의 window.api 만 Supabase 호출로 교체하면 됩니다. */
(function () {
  const KEY = 'cp_db', SES = 'cp_session';
  const load = () => JSON.parse(localStorage.getItem(KEY) || '{"seq":0,"users":[],"assignments":[],"timetable":[],"notices":[]}');
  const save = d => localStorage.setItem(KEY, JSON.stringify(d));
  const fail = (m, status = 400) => { const e = new Error(m); e.status = status; throw e; };
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const hash = async t => crypto.subtle
    ? hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('cp:' + t)))
    : 'p:' + t; // https/localhost 가 아닌 환경 대비
  const now = () => new Date().toISOString().slice(0, 16).replace('T', ' ');
  const t = v => (typeof v === 'string' ? v.trim() : '');

  window.api = async function (url, method = 'GET', body = {}) {
    const d = load(), uid = Number(localStorage.getItem(SES)) || null;
    const [, , res, id] = url.split('/');
    const me = d.users.find(u => u.id === uid);
    if (res === 'register') {
      const username = t(body.username), name = t(body.name);
      if (!/^[A-Za-z0-9_]{4,20}$/.test(username)) fail('아이디는 영문/숫자/_ 4~20자입니다.');
      if (!name) fail('이름을 입력하세요.');
      if ((body.password || '').length < 6) fail('비밀번호는 6자 이상이어야 합니다.');
      if (d.users.some(u => u.username === username)) fail('이미 사용 중인 아이디입니다.', 409);
      const u = { id: ++d.seq, username, name, password: await hash(body.password) };
      d.users.push(u); save(d); localStorage.setItem(SES, u.id);
      return { id: u.id, username, name };
    }
    if (res === 'login') {
      const u = d.users.find(x => x.username === t(body.username));
      if (!u || u.password !== await hash(body.password || '')) fail('아이디 또는 비밀번호가 올바르지 않습니다.', 401);
      localStorage.setItem(SES, u.id); return { id: u.id, username: u.username, name: u.name };
    }
    if (res === 'logout') { localStorage.removeItem(SES); return { ok: true }; }
    if (res === 'me') return me ? { id: me.id, username: me.username, name: me.name } : fail('로그인 필요', 401);
    if (!me) fail('로그인이 필요합니다.', 401);

    const list = d[res]; if (!Array.isArray(list) || res === 'users') fail('잘못된 요청', 404);
    if (method === 'GET') {
      let rows = list.filter(r => res === 'notices' || r.user_id === uid);
      if (res === 'assignments') rows.sort((a, b) => a.done - b.done || a.due_date.localeCompare(b.due_date));
      if (res === 'timetable') rows.sort((a, b) => a.day - b.day || a.start_time.localeCompare(b.start_time));
      if (res === 'notices') rows = rows.slice().reverse().map(n => ({ ...n, author: (d.users.find(u => u.id === n.user_id) || {}).name, mine: n.user_id === uid }));
      return rows;
    }
    if (method !== 'DELETE') {
      if (res === 'assignments' && (!t(body.title) || !t(body.due_date))) fail('제목과 마감일은 필수입니다.');
      if (res === 'notices' && (!t(body.title) || !t(body.content))) fail('제목과 내용을 입력하세요.');
      if (res === 'timetable' && (!t(body.subject) || !body.start_time || !body.end_time || body.start_time >= body.end_time)) fail('과목과 올바른 시간(시작<종료)을 입력하세요.');
    }
    const clean = {
      assignments: () => ({ title: t(body.title), subject: t(body.subject), description: t(body.description), due_date: t(body.due_date), done: body.done ? 1 : 0 }),
      timetable: () => ({ subject: t(body.subject), day: Number(body.day), start_time: body.start_time, end_time: body.end_time, room: t(body.room) }),
      notices: () => ({ title: t(body.title), content: t(body.content) }),
    }[res];
    if (method === 'POST') { const r = { id: ++d.seq, user_id: uid, created_at: now(), ...clean() }; if (res === 'assignments') r.done = 0; list.push(r); save(d); return { id: r.id }; }
    const r = list.find(x => x.id === Number(id) && x.user_id === uid);
    if (!r) fail('권한이 없거나 존재하지 않습니다.', 404);
    if (method === 'PUT') Object.assign(r, clean());
    if (method === 'DELETE') list.splice(list.indexOf(r), 1);
    save(d); return { ok: true };
  };
})();
