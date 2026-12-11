const $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAYS = ['월', '화', '수', '목', '금'];
// api() 는 api.js 에서 제공 (현재 localStorage, 추후 Supabase)
const api = window.api;

// ---- Auth
let mode = 'login';
function openAuth(m) {
  $('#landing').classList.add('hidden'); $('#auth').classList.remove('hidden');
  setMode(m || 'login'); window.scrollTo(0, 0);
}
document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openAuth(b.dataset.open));
document.querySelectorAll('[data-scroll]').forEach(b => b.onclick = () => document.getElementById(b.dataset.scroll).scrollIntoView({ behavior: 'smooth' }));
$('#toHome').onclick = () => { $('#auth').classList.add('hidden'); $('#landing').classList.remove('hidden'); };
document.querySelectorAll('.tab').forEach(b => b.onclick = () => setMode(b.dataset.m));
function setMode(m) {
  mode = m;
  const b = document.querySelector(`.tab[data-m="${m}"]`);
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.reg').forEach(x => x.classList.toggle('hidden', mode !== 'register'));
  $('#authBtn').textContent = mode === 'login' ? '로그인' : '회원가입'; $('#authErr').textContent = '';
  $('#authTitle').textContent = mode === 'login' ? '다시 만나서 반가워요 👋' : '지금 시작해 볼까요? 🚀';
}
$('#authForm').onsubmit = async e => {
  e.preventDefault();
  try {
    const body = { username: $('#a_user').value, password: $('#a_pw').value, name: $('#a_name').value };
    const u = await api(mode === 'login' ? '/api/login' : '/api/register', 'POST', body);
    start(u);
  } catch (err) { $('#authErr').textContent = err.message; }
};
$('#logout').onclick = async () => { await api('/api/logout', 'POST'); location.reload(); };
function start(u) {
  $('#landing').classList.add('hidden'); $('#auth').classList.add('hidden'); $('#app').classList.remove('hidden');
  $('#who').textContent = u.name + '님'; loadAll();
}
api('/api/me').then(start).catch(() => $('#landing').classList.remove('hidden'));

document.querySelectorAll('.nav').forEach(b => b.onclick = () => {
  document.querySelectorAll('.nav').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('hidden', p.id !== 'p_' + b.dataset.p));
});

// ---- Modal helper
function openModal(title, html, onSubmit) {
  $('#mTitle').textContent = title;
  $('#mForm').innerHTML = html + '<div class="row"><button type="button" class="btn ghost" id="mCancel">취소</button><button class="btn">저장</button></div>';
  $('#modal').classList.remove('hidden');
  $('#mCancel').onclick = close;
  $('#mForm').onsubmit = async e => {
    e.preventDefault();
    try { await onSubmit(Object.fromEntries(new FormData(e.target))); close(); loadAll(); }
    catch (err) { alert(err.message); }
  };
}
const close = () => $('#modal').classList.add('hidden');
const loadAll = () => { loadA(); loadT(); loadN(); };

// ---- Assignments
let A = [];
const dday = d => Math.ceil((new Date(d + 'T00:00:00') - new Date().setHours(0, 0, 0, 0)) / 864e5);
async function loadA() {
  A = await api('/api/assignments');
  const left = A.filter(a => !a.done);
  $('#stats').innerHTML = `<div class="stat"><b>${A.length}</b>전체</div><div class="stat"><b>${left.length}</b>진행 중</div><div class="stat"><b>${A.length - left.length}</b>완료</div><div class="stat"><b>${left.filter(a => dday(a.due_date) < 0).length}</b>기한 초과</div>`;
  $('#aList').innerHTML = A.length ? A.map(a => {
    const d = dday(a.due_date);
    const b = a.done ? '' : d < 0 ? `<span class="badge late">D+${-d} 초과</span>` : `<span class="badge ${d <= 2 ? 'soon' : ''}">${d === 0 ? 'D-Day' : 'D-' + d}</span>`;
    return `<div class="item ${a.done ? 'done' : ''}"><input type="checkbox" ${a.done ? 'checked' : ''} onchange="toggleA(${a.id})">
    <div class="body"><div class="t">${esc(a.title)}${a.subject ? `<span class="badge">${esc(a.subject)}</span>` : ''}${b}</div>
    <div class="meta">마감 ${a.due_date}${a.description ? '\n' + esc(a.description) : ''}</div></div>
    <div class="acts"><button class="btn sm ghost" onclick="editA(${a.id})">수정</button><button class="btn sm red" onclick="delA(${a.id})">삭제</button></div></div>`;
  }).join('') : '<div class="empty">등록된 과제가 없습니다.</div>';
}
const aForm = a => `<label>제목*</label><input name="title" required value="${esc(a?.title)}">
<label>과목</label><input name="subject" value="${esc(a?.subject)}">
<label>마감일*</label><input type="date" name="due_date" required value="${a?.due_date || ''}">
<label>설명</label><textarea name="description" rows="3">${esc(a?.description)}</textarea>`;
$('#addA').onclick = () => openModal('과제 등록', aForm(), d => api('/api/assignments', 'POST', d));
window.editA = id => { const a = A.find(x => x.id === id); openModal('과제 수정', aForm(a), d => api('/api/assignments/' + id, 'PUT', { ...d, done: a.done })); };
window.delA = async id => { if (confirm('삭제할까요?')) { await api('/api/assignments/' + id, 'DELETE'); loadA(); } };
window.toggleA = async id => { const a = A.find(x => x.id === id); await api('/api/assignments/' + id, 'PUT', { ...a, done: !a.done }); loadA(); };

// ---- Timetable
let T = [];
async function loadT() {
  T = await api('/api/timetable');
  $('#tGrid').innerHTML = DAYS.map((n, i) => `<div class="col"><h4>${n}요일</h4>` +
    (T.filter(t => t.day === i).map(t => `<div class="cls"><b>${esc(t.subject)}</b><br>${t.start_time}~${t.end_time}${t.room ? '<br>📍' + esc(t.room) : ''}
    <div class="acts"><button class="btn sm ghost" onclick="editT(${t.id})">수정</button><button class="btn sm red" onclick="delT(${t.id})">삭제</button></div></div>`).join('') || '<div class="empty">-</div>') + '</div>').join('');
}
const tForm = t => `<label>과목*</label><input name="subject" required value="${esc(t?.subject)}">
<label>요일</label><select name="day">${DAYS.map((n, i) => `<option value="${i}" ${t?.day === i ? 'selected' : ''}>${n}요일</option>`).join('')}</select>
<label>시작</label><input type="time" name="start_time" required value="${t?.start_time || '09:00'}">
<label>종료</label><input type="time" name="end_time" required value="${t?.end_time || '10:15'}">
<label>강의실</label><input name="room" value="${esc(t?.room)}">`;
$('#addT').onclick = () => openModal('수업 추가', tForm(), d => api('/api/timetable', 'POST', d));
window.editT = id => openModal('수업 수정', tForm(T.find(x => x.id === id)), d => api('/api/timetable/' + id, 'PUT', d));
window.delT = async id => { if (confirm('삭제할까요?')) { await api('/api/timetable/' + id, 'DELETE'); loadT(); } };

// ---- Notices
let N = [];
async function loadN() {
  N = await api('/api/notices');
  $('#nList').innerHTML = N.length ? N.map(n => `<div class="item"><div class="body"><div class="t">${esc(n.title)}</div>
  <div class="meta">${esc(n.author)} · ${n.created_at}</div><div class="meta" style="color:#333">${esc(n.content)}</div></div>
  ${n.mine ? `<div class="acts"><button class="btn sm ghost" onclick="editN(${n.id})">수정</button><button class="btn sm red" onclick="delN(${n.id})">삭제</button></div>` : ''}</div>`).join('')
    : '<div class="empty">공지사항이 없습니다.</div>';
}
const nForm = n => `<label>제목*</label><input name="title" required value="${esc(n?.title)}"><label>내용*</label><textarea name="content" rows="5" required>${esc(n?.content)}</textarea>`;
$('#addN').onclick = () => openModal('공지 작성', nForm(), d => api('/api/notices', 'POST', d));
window.editN = id => openModal('공지 수정', nForm(N.find(x => x.id === id)), d => api('/api/notices/' + id, 'PUT', d));
window.delN = async id => { if (confirm('삭제할까요?')) { await api('/api/notices/' + id, 'DELETE'); loadN(); } };
