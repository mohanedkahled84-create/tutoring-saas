import {renderPortalNotifications,renderPortalNotificationButton} from './PortalNotifications.js?v=9.99.63';
import {homeworkStatus,homeworkExpired} from './HomeworkSubmissionUI.js?v=9.99.63';
import {html,markup,t,message,getLocale,formatLocale,renderLanguageButton} from '../i18n/index.js?v=9.99.63';
import { escapeHtml as esc } from '../utils/escapeHtml.js?v=9.99.63';
import {renderPortalWelcome} from './PortalHomeSummary.js?v=9.99.63';
import { getIcon } from '../utils/icons.js?v=9.99.63';

// Keep only the fields needed by a read-only parent dashboard in the device cache.
export function parentPortalSnapshot(data) {
  const pick = (value, fields) => Object.fromEntries(fields.filter(key => value?.[key] !== undefined).map(key => [key,value[key]]));
  const list = (value, fields) => (Array.isArray(value) ? value : []).filter(Boolean).map(row => pick(row,fields));
  return {
    student:pick(data.student,['id','tenant_id','name','student_code','group_name','teacher_name','subject_name','teacher_phone','contact_phone']),
    summary:pick(data.summary,['total_sessions','attended_count','absent_count','attendance_rate','quiz_average_percentage']),
    teacher_phone:data.teacher_phone, contact_phone:data.contact_phone,
    preferences:data.preferences,
    announcements:list(data.announcements,['id','title','body','published_at','expires_at']),
    upcoming_sessions:list(data.upcoming_sessions,['id','session_date','start_time','end_time','group_name','is_extra','extra_topic']),
    sessions:list(data.sessions,['session_number','session_date','attended','homework_status','comment']),
    quizzes:list(data.quizzes,['title','score','max_score','date','tier','note']),
    materials:list((data.materials || []).filter(h => h && (h.is_homework || h.type === 'homework')),['title','type','is_homework','submission_status','submitted_at','due_date']),
  };
}

// Date-only deadlines mean the end of that Cairo calendar day, not UTC midnight.
export function parentHomeworkTiming(homework) {
  if (!homework.submitted_at || !homework.due_date) return '';
  const submitted = new Date(homework.submitted_at);
  if (!Number.isFinite(submitted.getTime())) return '';
  const due = String(homework.due_date);
  if (/^\d{4}-\d{2}-\d{2}$/.test(due)) {
    const parsed = new Date(due + 'T00:00:00Z');
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0,10) !== due) return '';
    const day = new Intl.DateTimeFormat('en-CA', {timeZone:'Africa/Cairo', year:'numeric', month:'2-digit', day:'2-digit'}).format(submitted);
    return day > due ? 'متأخر' : 'في الموعد';
  }
  // A timestamp without a timezone cannot support a reliable lateness judgement.
  if (!/(Z|[+-]\d{2}:?\d{2})$/i.test(due)) return '';
  const deadline = new Date(due);
  return Number.isFinite(deadline.getTime()) ? (submitted > deadline ? 'متأخر' : 'في الموعد') : '';
}
const dateLabel = value => {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return value;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString(formatLocale(), {timeZone:'Africa/Cairo', dateStyle:'medium', timeStyle:'short'}) : '';
};
const submitted = h => Boolean(h.submitted_at || ['approved','pending','rejected','submitted'].includes(h.submission_status));
const empty = text => `<p class="pp-empty">${esc(t(text))}</p>`;
const pill = (text, tone='') => `<span class="pp-pill ${tone}">${esc(t(text))}</span>`;
const metric = (label, value, detail='') => `<div class="pp-metric"><span>${esc(t(label))}</span><strong>${esc(value ?? '—')}</strong>${detail ? `<small>${esc(t(detail))}</small>` : ''}</div>`;

export function renderParentPortalView(data = {}, activeTab = 'dashboard') {
  if (data.error || !data.student) return html`<main dir="rtl" style="max-width:440px;margin:12vh auto;padding:24px;font:16px/1.8 system-ui;color:#0f172a"><h1 style="font-size:22px">${!data.error || /غير صالح|منتهي/.test(data.error) ? 'رابط غير صالح أو منتهي الصلاحية' : 'تعذر فتح المتابعة'}</h1><p>${esc(data.error || 'تأكد من رابط المتابعة الخاص بك.')}</p><button style="min-height:48px;padding:8px 20px" onclick="location.reload()">إعادة المحاولة</button></main>`;
  const s = data.student, summary = data.summary || {}, presentation = data.portal_presentation;
  const sessions = Array.isArray(data.sessions) ? data.sessions : [];
  const quizzes = Array.isArray(data.quizzes) ? data.quizzes : [];
  const homework = (Array.isArray(data.materials) ? data.materials : []).filter(h => h.is_homework || h.type === 'homework');
  const completed = homework.filter(submitted).length;
  const palettes = {navy:'#0f172a',slate:'#0f172a',emerald:'#065f46',red:'#991b1b',purple:'#581c87'};
  const color = /^#[0-9a-f]{6}$/i.test(presentation?.custom_primary_color || '') ? presentation.custom_primary_color : palettes[presentation?.theme_preset] || '#0f172a';
  // Color is decorative; foreground contrast never depends on an arbitrary teacher color.
  const phone = String(s.teacher_phone || data.teacher_phone || s.contact_phone || data.contact_phone || '').replace(/\D/g,'');
  const contact = /^01\d{9}$/.test(phone) ? '2'+phone : phone;
  const tab = ['dashboard','attendance','quizzes','homework'].includes(activeTab) ? activeTab : activeTab === 'materials' ? 'homework' : 'dashboard';
  const tabs = [['dashboard','الرئيسية','dashboard'],['attendance','الحضور','calendar'],['quizzes','الدرجات','reports'],['homework','الواجبات','homework']];
  const nextClass=data.preferences?.show_upcoming_sessions===false?null:(data.upcoming_sessions || [])[0];
  let siblingSwitcherHtml = '';
  try {
    const rawSiblings = (typeof localStorage !== 'undefined' ? localStorage.getItem('centrly_parent_students') : null) || (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('centrly_parent_students') : null);
    if (rawSiblings) {
      const siblingsList = JSON.parse(rawSiblings);
      if (Array.isArray(siblingsList) && siblingsList.length > 1) {
        siblingSwitcherHtml = html`<section class="pp-card pp-sibling-switcher" aria-label="اختيار الطالب" style="padding:14px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:#fff;border:1px solid var(--line);border-radius:18px;box-shadow:0 2px 10px #0f172a04"><div style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700;color:var(--ink)"><span>متابعة الأبناء (${siblingsList.length}):</span></div><div style="display:flex;gap:8px;flex-wrap:wrap">${siblingsList.map(item=>`<button type="button" class="pp-button" style="min-height:38px;padding:6px 14px;font-size:13px;border-radius:12px;font-weight:${item.id===s.id?'700':'500'};background:${item.id===s.id?'#0f172a':'#f8fafc'};color:${item.id===s.id?'#fff':'#0f172a'};border:1px solid ${item.id===s.id?'#0f172a':'#cbd5e1'}" onclick="window.centrlyApp && window.centrlyApp.switchParentChild ? window.centrlyApp.switchParentChild('${esc(item.id)}') : null">${esc(item.name)}${item.code?` (${esc(item.code)})`:''}</button>`).join('')}</div></section>`;
      }
    }
  } catch (_) {}
  return html`<style>
    .pp{--ink:#0f172a;--muted:#475569;--line:#e2e8f0;box-sizing:border-box;min-height:100dvh;background:#f6f8fb;color:var(--ink);font-family:inherit;font-size:16px;line-height:1.7;padding:16px 16px max(24px,env(safe-area-inset-bottom));direction:rtl}
    .pp *{box-sizing:border-box}.pp-wrap{max-width:780px;margin:auto;display:grid;gap:20px}.pp h1,.pp h2,.pp h3,.pp p{margin:0}.pp h1{font-size:26px;line-height:1.5}.pp h2{font-size:19px}.pp h3{font-size:16px}.pp small{font-size:13px;color:var(--muted)}.pp p,.pp h1,.pp h2,.pp h3,.pp span{overflow-wrap:anywhere}
    .pp-top,.pp-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.pp-brand{font-size:15px;font-weight:800}.pp-mark{color:#1d4ed8}.pp-actions{display:flex;gap:8px;flex-wrap:wrap;max-width:100%}.pp button,.pp a{font:inherit;touch-action:manipulation}.pp-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;min-width:48px;padding:10px 14px;border:1px solid var(--line);border-radius:14px;background:white;color:var(--ink);text-decoration:none;cursor:pointer}.pp button:disabled{opacity:.6;cursor:wait}.pp button:focus-visible,.pp a:focus-visible{outline:3px solid #2563eb;outline-offset:3px}.pp button:active,.pp a:active{background:#e2e8f0}
    .pp-hero{position:relative;background:white;border:1px solid var(--line);border-top:4px solid ${color};border-radius:22px;padding:24px;display:grid;gap:10px;box-shadow:0 4px 20px #0f172a04}.pp-eyebrow{color:var(--muted);font-size:14px}.pp-subtitle{color:var(--muted);font-size:15px}.pp-code{direction:ltr;unicode-bidi:isolate}.pp-sync{font-size:14px;color:var(--muted)}.pp-sync:empty{display:none}
    .pp-summary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.pp-metric{border:1px solid var(--line);border-radius:18px;background:white;padding:18px;display:grid;gap:5px;min-width:0}.pp-metric>span{font-size:14px;color:var(--muted)}.pp-metric strong{font-size:26px;line-height:1.4;font-variant-numeric:tabular-nums}.pp-nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;background:#e9eef5;padding:6px;border-radius:18px;scroll-margin:16px}.pp-nav button{border:0;min-height:48px;padding:10px 4px;background:transparent;border-radius:13px;color:#475569;font-weight:700;cursor:pointer}.pp-nav button[aria-selected=true]{background:white;color:#0f172a;box-shadow:0 2px 6px #0f172a0a}
    .pp-panel{display:flex;flex-direction:column;gap:14px;min-width:0}.pp-panel[hidden]{display:none}.pp-card{padding:20px;background:white;border:1px solid var(--line);border-radius:18px;display:grid;gap:10px;min-width:0}.pp-pill{display:inline-block;width:fit-content;font-size:13px;font-weight:700;border-radius:9px;padding:4px 10px;background:#f1f5f9;color:#334155}.pp-pill.good{background:#edf7f1;color:#166534}.pp-pill.attention{background:#fff7ed;color:#9a3412}.pp-note{font-size:15px;color:var(--muted);padding-top:8px;border-top:1px solid #f1f5f9}.pp-empty{padding:32px 20px;border:1px dashed #cbd5e1;border-radius:18px;color:var(--muted);text-align:center;background:white}.pp-footer{display:grid;gap:12px;padding:8px 0;text-align:center;color:var(--muted);font-size:13px}.pp-contact{width:auto;font-size:13px!important;padding:10px 12px}
    @media(max-width:540px){.pp-actions{width:100%}.pp-contact{flex:1;min-width:0}}
    @media(min-width:700px){.pp{padding:28px}.pp-summary{grid-template-columns:repeat(4,minmax(0,1fr))}.pp-hero{padding:28px}}@media(prefers-reduced-motion:reduce){.pp *{scroll-behavior:auto}}
    .pp-wrap{gap:14px}.pp-hero{padding:18px;border-radius:16px;gap:6px}.pp h1{font-size:22px}.pp-top{gap:10px}.pp-brand{font-size:13px}.pp-actions{gap:6px}.pp-actions .pp-button{min-height:44px;padding:7px 10px;font-size:12px;border-radius:10px}.pp-metric{padding:14px;border-radius:14px}.pp-metric>span{font-size:12px}.pp-metric strong{font-size:24px}.pp-summary{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.pp-metric small{font-size:11px}.pp-nav{grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid var(--line);background:white}.pp-nav button{display:flex;align-items:center;justify-content:center;gap:8px;min-width:0}.pp-nav button[aria-selected=true]{background:#eef2f7}.pp-nav svg{flex-shrink:0}.pp-more{padding:12px 16px;background:white;border:1px solid var(--line);border-radius:12px;font-size:13px}.pp-more summary{cursor:pointer;min-height:36px}.pp:not([data-active-tab=dashboard]) portal-notifications .pn-banner{display:none}.pp-next{padding:14px}.pp-next p,.pp-next small{font-size:13px}
    @media(max-width:699px){.pp{padding-bottom:calc(100px + env(safe-area-inset-bottom))}.pp-wrap{gap:12px}.pp-hero{padding:16px}.pp-nav{position:fixed;z-index:40;bottom:0;inset-inline:0;border-radius:16px 16px 0 0;box-shadow:0 -4px 20px #0f172a0a;padding:6px 8px max(6px,env(safe-area-inset-bottom));gap:4px}.pp-nav button{flex-direction:column;gap:3px;font-size:11px;min-height:54px;padding:6px 2px}.pp-actions{width:auto}.pp-contact{flex:none}.pp-actions .pp-contact{font-size:11px}.pp-metric{padding:12px 8px}.pp-metric strong{font-size:22px}.pp-metric>span{font-size:11px}}

    /* The compact overview is exclusive to Home; the other tabs retain their layout. */
    .pp-home-overview{display:contents}
    .pp[data-active-tab=dashboard]{direction:${getLocale()==='en'?'ltr':'rtl'}}
    .pp[data-active-tab=dashboard] .pp-home-overview{display:grid;gap:10px;background:#fff;border:1px solid var(--line);border-radius:20px;padding:20px;min-width:0}
    .pp[data-active-tab=dashboard] .pp-home-overview .pp-hero{border:0;border-radius:0;padding:0;box-shadow:none;gap:5px;background:transparent}
    .pp[data-active-tab=dashboard] .pp-hero .pp-eyebrow{display:none}
    .pp[data-active-tab=dashboard] .pp-home-overview .pp-family{background:transparent;border:0;padding:0;box-shadow:none;gap:6px;border-radius:0}
    .pp[data-active-tab=dashboard] .pp-family>strong,.pp[data-active-tab=dashboard] .pp-family:not(:has(select)){display:none}
    .pp[data-active-tab=dashboard] .pp-family label{gap:4px;font-size:12px;font-weight:500;color:var(--muted)}
    .pp[data-active-tab=dashboard] .pp-family select{min-height:48px;padding:6px 12px;font-size:20px;font-weight:800;border-color:#e2e8f0;background:#f8fafc}
    .pp[data-active-tab=dashboard] .pp-home-overview:has(#family-child) #pp-student{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
    .pp[data-active-tab=dashboard] .pp-home-overview:has(#family-child) .pp-row small:has(.pp-code){display:none}
    .pp[data-active-tab=dashboard] .pp-hero .pp-subtitle{font-size:13px}
    .pp[data-active-tab=dashboard] [data-portal-welcome]{font-size:13px;color:var(--muted);padding-top:10px!important;margin-top:4px!important;line-height:1.8}
    .pp[data-active-tab=dashboard] .pp-top{padding:0 2px 4px}
    .pp[data-active-tab=dashboard] .pp-actions{align-items:center;gap:4px}
    .pp[data-active-tab=dashboard] .pp-actions .pp-button{border-color:transparent;background:transparent;font-size:12px;color:var(--muted);border-radius:10px}
    .pp[data-active-tab=dashboard] .pp-actions .pp-contact{background:#0f172a;color:#fff;padding-inline:14px;margin-inline:6px}
    .pp[data-active-tab=dashboard] .pp-actions .pp-contact:active{background:#334155}
    .pp[data-active-tab=dashboard] .pp-actions .locale-button{box-shadow:none;min-height:44px}
    @media(max-width:699px){
      .pp[data-active-tab=dashboard] .pp-home-overview{padding:16px;border-radius:16px}
      .pp[data-active-tab=dashboard] .pp-top{gap:8px}
      .pp[data-active-tab=dashboard] .pp-actions{width:100%;display:grid;grid-template-columns:1fr auto auto;gap:4px}
      .pp[data-active-tab=dashboard] .pp-actions .locale-button{grid-column:1;grid-row:2;justify-self:start}
      .pp[data-active-tab=dashboard] .pp-actions [data-notice-scope]{grid-column:3;grid-row:1}
      .pp[data-active-tab=dashboard] .pp-actions .pp-contact{grid-column:1 / 3;grid-row:1;justify-self:stretch;margin-inline:0}
      .pp[data-active-tab=dashboard] .pp-actions #parent-refresh-data-btn{grid-column:2;grid-row:2}
      .pp[data-active-tab=dashboard] .pp-actions>button:last-child{grid-column:3;grid-row:2}
      .pp[data-active-tab=dashboard] .pp-family select{font-size:18px}
    }
  </style><main class="pp" data-active-tab="${tab}" aria-label="متابعة ولي الأمر"><div class="pp-wrap">
    <header class="pp-top"><span class="pp-brand"><span class="pp-mark">سـ</span> ${esc(presentation?.display_title || t('سنترلي'))}<br><small>متابعة ولي الأمر</small></span><div class="pp-actions">${renderLanguageButton()}${renderPortalNotificationButton(data,'parent')}${data.preferences?.show_teacher_contact!==false && /^\d{10,15}$/.test(contact)?html`<a class="pp-button pp-contact" href="https://wa.me/${contact}" target="_blank" rel="noopener noreferrer">التواصل مع المعلم ${getIcon('whatsapp',18,'currentColor')}</a>`:''}<button class="pp-button" id="parent-refresh-data-btn" type="button" aria-label="تحديث بيانات المتابعة" title="تحديث بيانات المتابعة" onclick="window.centrlyApp.reloadParentPortal()">${getIcon('refresh',20,'currentColor')}</button><button class="pp-button" type="button" onclick="window.centrlyApp.handlePortalLogout()">خروج</button></div></header>
    <div class="pp-home-overview">${siblingSwitcherHtml}
    <section class="pp-hero" aria-labelledby="pp-student"><p class="pp-eyebrow">متابعة ابنك، في مكان واحد</p><h1 id="pp-student">${esc(s.name)}</h1><p class="pp-subtitle">${esc(s.teacher_name || presentation?.display_title || 'متابعة الطالب')}${s.subject_name ? ` · ${esc(s.subject_name)}` : ''}</p><div class="pp-row"><span class="pp-subtitle">${esc(s.group_name || '')}</span>${s.student_code ? html`<small>كود الطالب <b class="pp-code">${esc(s.student_code)}</b></small>` : ''}</div>${renderPortalWelcome(data)}<p id="parent-sync-status" class="pp-sync" role="status" aria-live="polite"></p></section></div>
    ${renderPortalNotifications(data,'parent',{button:false})}
    <section class="pp-panel" id="tab-content-dashboard" role="tabpanel" aria-labelledby="tab-btn-dashboard" ${tab==='dashboard'?'':'hidden'}><section class="pp-summary" aria-label="ملخص المتابعة">${metric('الحضور',summary.total_sessions ? summary.attendance_rate : '—',summary.total_sessions ? message`${summary.attended_count ?? 0} من ${summary.total_sessions} حصص` : 'لا توجد حصص مسجلة')}${metric('واجبات تم تسليمها',`${completed} / ${homework.length}`)}${metric('متوسط الدرجات',quizzes.length ? summary.quiz_average_percentage ?? '—' : '—')}</section>
    ${nextClass?html`<article class="pp-card pp-next"><div class="pp-row"><strong>الحصة القادمة</strong>${getIcon('calendar',18)}</div><p>${esc(nextClass.group_name || s.group_name || '')}</p><small><bdi>${esc(dateLabel(nextClass.session_date))} ${esc(nextClass.start_time || '')}</bdi></small></article>`:''}
    ${data.preferences?.show_parent_rank===true && summary.student_rank?html`<details class="pp-more"><summary>ترتيب ابنك في المجموعة</summary><p>${message`المركز ${Number(summary.student_rank)} من ${Number(summary.group_size) || '—'}`}</p></details>`:''}</section>
    <nav class="pp-nav" role="tablist" aria-label="أقسام المتابعة" onkeydown="window.parentPortalTabKey(event)">${tabs.map(([id,label,icon])=>`<button type="button" role="tab" id="tab-btn-${id}" aria-controls="tab-content-${id}" aria-selected="${id===tab}" tabindex="${id===tab?'0':'-1'}" onclick="window.switchParentPortalTab('${id}')">${getIcon(icon,20)}<span>${t(label)}</span></button>`).join('')}</nav>
    <section class="pp-panel" id="tab-content-attendance" role="tabpanel" aria-labelledby="tab-btn-attendance" ${tab==='attendance'?'':'hidden'}><h2>سجل الحضور</h2>${sessions.length ? sessions.map(s=>html`<article class="pp-card"><div class="pp-row"><h3>حصة ${esc(s.session_number ?? '')}</h3>${pill(s.attended?'حاضر':'غائب',s.attended?'good':'attention')}</div><small>${esc(dateLabel(s.session_date))}</small>${s.attended && ['done','partial','missing'].includes(s.homework_status)?html`<p class="pp-subtitle">الواجب: ${t(s.homework_status==='done'?'تم التسليم بالكامل':s.homework_status==='partial'?'تسليم جزئي':'لم يُسلّم')}</p>`:''}${s.comment?html`<p class="pp-note">ملاحظة المعلم: ${esc(s.comment)}</p>`:''}</article>`).join(''):empty('لا توجد حصص مسجلة حتى الآن.')}</section>
    <section class="pp-panel" id="tab-content-quizzes" role="tabpanel" aria-labelledby="tab-btn-quizzes" ${tab==='quizzes'?'':'hidden'}><h2>الدرجات والنتائج</h2>${quizzes.length?quizzes.map(q=>`<article class="pp-card"><div class="pp-row"><h3>${esc(q.title)}</h3>${pill(`${q.score ?? '—'} / ${q.max_score ?? '—'}`)}</div>${q.date?`<small>${esc(dateLabel(q.date))}</small>`:''}${q.tier?`<p class="pp-subtitle">${esc(q.tier)}</p>`:''}${q.note?html`<p class="pp-note">ملاحظة المعلم: ${esc(q.note)}</p>`:''}</article>`).join(''):empty('لم تُرصد درجات بعد. ستظهر هنا بعد رصدها من المعلم.')}</section>
    <section class="pp-panel" id="tab-content-homework" role="tabpanel" aria-labelledby="tab-btn-homework" ${tab==='homework'?'':'hidden'}><h2>متابعة تسليم الواجبات</h2><p class="pp-subtitle">حالة التسليم وموعده، بخطوة بسيطة.</p>${homework.length?homework.map(h=>{const done=submitted(h),timing=done?parentHomeworkTiming(h):'';return `<article class="pp-card"><h3>${esc(h.title)}</h3><div class="pp-row">${pill(homeworkStatus(h),done?'good':'attention')}${timing?pill(timing,timing==='متأخر'?'attention':''):''}</div>${h.due_date?html`<p class="pp-subtitle">آخر موعد: ${esc(dateLabel(h.due_date))}</p>`:''}${h.submitted_at?html`<p class="pp-subtitle">وقت التسليم: ${esc(dateLabel(h.submitted_at))}</p>`:''}${h.submission_status==='rejected'?markup('<p class="pp-note">طلب المعلم إعادة التسليم.</p>'):''}</article>`;}).join(''):empty('لا توجد واجبات مطلوبة حتى الآن.')}</section>
    <footer class="pp-footer"><span>متابعة أبسط، وخطوة أقرب لابنك · سنترلي</span></footer>
  </div></main>`;
}

if (typeof window !== 'undefined') {
  window.switchParentPortalTab = function(name) {
    const target = name === 'materials' ? 'homework' : name;
    if (!['dashboard','attendance','quizzes','homework'].includes(target)) return;
    try { localStorage.setItem('centrly_portal_parent_tab',target); sessionStorage.setItem('centrly_portal_parent_tab',target); } catch {}
    document.querySelector('.pp')?.setAttribute('data-active-tab',target);
    for (const tab of ['dashboard','attendance','quizzes','homework']) {
      const panel = document.getElementById('tab-content-'+tab), button = document.getElementById('tab-btn-'+tab);
      if (panel) panel.hidden = tab !== target;
      if (button) { button.setAttribute('aria-selected',String(tab===target)); button.tabIndex=tab===target?0:-1; }
    }
  };
  window.parentPortalTabKey = function(event) {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    const tabs = ['dashboard','attendance','quizzes','homework'], index = tabs.findIndex(id=>event.target.id==='tab-btn-'+id);
    if (index<0) return;
    event.preventDefault();
    const next = event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowLeft'?1:tabs.length-1))%tabs.length;
    window.switchParentPortalTab(tabs[next]); document.getElementById('tab-btn-'+tabs[next])?.focus();
  };
}
