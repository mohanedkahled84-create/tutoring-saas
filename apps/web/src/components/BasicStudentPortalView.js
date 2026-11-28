import './StudentEmailSettings.js?v=9.99.14';
import {escapeHtml as e} from '../utils/escapeHtml.js?v=9.99.14';
import {renderPortalHomeSummary} from './PortalHomeSummary.js?v=9.99.14';
import {renderStudentAttendancePassHtml} from '../utils/studentBarcodeCard.js?v=9.99.14';
import {getIcon} from '../utils/icons.js?v=9.99.14';

const tabs=[['dashboard','الرئيسية','dashboard'],['attendance','الحضور','calendar'],['grades','الدرجات','reports'],['materials','الواجب والمذكرات','students'],['card','بطاقتي','cards']];
const card=(title,body)=>`<article class="bs-card"><h3>${e(title)}</h3>${body}</article>`;
const empty=text=>`<p class="bs-empty">${e(text)}</p>`;
function safeUrl(value){if(typeof value!=='string' || !value.trim())return '';try{const url=new URL(value,typeof location==='undefined'?'https://centerly-eg.com':location.origin);return ['http:','https:'].includes(url.protocol)?url.href:'';}catch{return '';}}
export function renderBasicStudentPortal(data={},activeTab='dashboard'){
 const student=data.student || {},summary=data.summary || {},sessions=Array.isArray(data.sessions)?data.sessions:[],quizzes=Array.isArray(data.quizzes)?data.quizzes:[],materials=(Array.isArray(data.materials)?data.materials:[]).filter(m=>m && !['video','online_quiz'].includes(m.type));
 const tab=tabs.some(([id])=>id===activeTab)?activeTab:'dashboard';
 const homework=materials.filter(m=>m.is_homework || m.type==='homework'),notes=materials.filter(m=>!m.is_homework && m.type!=='homework');
 const metric=(title,value,detail='')=>`<div class="bs-metric"><span>${e(title)}</span><strong>${e(value)}</strong>${detail?`<small>${e(detail)}</small>`:''}</div>`;
 const note=m=>{const url=safeUrl(m.url);return card(m.title || 'مذكرة',`${m.description?`<p>${e(m.description)}</p>`:''}${url?`<a class="bs-button" href="${e(url)}" target="_blank" rel="noopener noreferrer">فتح المحتوى</a>`:''}`)};
 const assignment=m=>card(m.title || 'واجب',`${m.submission_status?`<span class="bs-tag">${e(({approved:'تمت مراجعة الواجب',pending:'قيد المراجعة',rejected:'طلب المعلم إعادة الحل',submitted:'تم التسليم',unsubmitted:'لم يُسلّم بعد'})[m.submission_status] || 'حالة الواجب غير متاحة')}</span>`:''}${m.due_date?`<p>الموعد: ${e(String(m.due_date).slice(0,10))}</p>`:''}${m.book_name?`<p>الكتاب: ${e(m.book_name)}</p>`:''}${m.pages?`<p>الصفحات: ${e(m.pages)}</p>`:''}${m.questions?`<p>الأسئلة: ${e(typeof m.questions==='string'?m.questions:'')}</p>`:''}${m.teacher_feedback?`<p>ملاحظة المعلم: ${e(m.teacher_feedback)}</p>`:''}${safeUrl(m.url)?`<a class="bs-button" href="${e(safeUrl(m.url))}" target="_blank" rel="noopener noreferrer">فتح الواجب</a>`:''}`);
 const phone=String(student.teacher_phone || data.teacher_phone || '').replace(/\D/g,''),contact=/^01\d{9}$/.test(phone)?'2'+phone:phone;
 const contactLink=data.preferences?.show_teacher_contact!==false && /^\d{10,15}$/.test(contact)?`<a class="bs-button" href="https://wa.me/${contact}" target="_blank" rel="noopener noreferrer">${getIcon('whatsapp',18)}التواصل مع المعلم</a>`:'';
 const percent=value=>value===undefined || value===null || value===''?'—':String(value).replace(/%$/, '')+'%';
 return `<style>
 .bs{--bs-ink:#0f172a;--bs-muted:#535b68;--bs-line:#e2e4e8;--bs-soft:#f0f1f3;box-sizing:border-box;min-height:100dvh;background:#f8f9fa;color:var(--bs-ink);font:15px/1.8 'Cairo',Tahoma,Arial,sans-serif;direction:rtl;isolation:isolate}
 .bs *{box-sizing:border-box}
 .bs :is(h1,h2,h3,p){margin:0;overflow-wrap:anywhere}
 .bs h1{font-size:30px;line-height:1.6;font-weight:800}
 .bs h2{font-size:20px}
 .bs h3{font-size:16px}
 .bs svg{flex-shrink:0}
 .bs-top{background:#fff;border-bottom:1px solid var(--bs-line)}
 .bs-header{max-width:1180px;min-height:88px;margin:auto;padding:16px 24px;display:flex;align-items:center;justify-content:space-between;gap:16px}
 .bs-brand{display:flex;align-items:center;gap:12px;font-size:22px;font-weight:800;line-height:1.4}
 .bs-brand img{width:40px;height:40px;object-fit:contain}
 .bs-brand small{display:block;font-size:11px;font-weight:500}
 .bs small,.bs-muted{color:var(--bs-muted)}
 .bs-actions{display:flex;gap:8px}
 .bs-button{font:inherit;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;min-width:46px;padding:9px 16px;border:1px solid var(--bs-line);border-radius:10px;background:#fff;color:var(--bs-ink);text-decoration:none;cursor:pointer;font-weight:700;font-size:13px}
 .bs-button:hover{background:var(--bs-soft)}
 .bs :is(button,a):focus-visible{outline:3px solid #536174;outline-offset:3px}
 .bs-layout{max-width:1180px;margin:32px auto 0;padding:0 24px 36px;display:grid;grid-template-columns:200px minmax(0,1fr);gap:36px}
 .bs-sidebar{align-self:start;position:sticky;top:24px;min-width:0}
 .bs-eyebrow{font-size:12px;font-weight:700;color:var(--bs-muted);margin-bottom:12px}
 .bs-nav{display:grid;gap:6px}
 .bs-nav button{display:flex;align-items:center;gap:10px;font:inherit;font-size:13px;font-weight:700;text-align:right;min-height:48px;padding:12px 14px;border:0;border-radius:10px;background:transparent;color:var(--bs-muted);cursor:pointer}
 .bs-nav button:hover{background:var(--bs-soft)}
 .bs-nav button[aria-selected=true]{background:var(--bs-ink);color:#fff}
 .bs-help{border-top:1px solid var(--bs-line);margin-top:28px;padding-top:20px;color:var(--bs-muted);font-size:12px}
 .bs-help .bs-button{margin-top:12px;width:100%;font-size:12px}
 .bs-content{min-width:0;display:grid;gap:22px;align-content:start}
 .bs-intro p{font-size:13px;margin-top:6px}
 .bs-hero{border:1px solid var(--bs-line);border-radius:16px;background:#fff;padding:20px 24px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
 .bs-student{display:flex;align-items:center;gap:14px;min-width:0}
 .bs-avatar{height:50px;width:50px;border-radius:14px;background:var(--bs-soft);display:grid;place-items:center;font-size:22px;font-weight:800;flex-shrink:0}
 .bs-student h2{font-size:17px}
 .bs-student p{font-size:12px;color:var(--bs-muted);margin-top:3px}
 .bs-code{direction:ltr;unicode-bidi:isolate}
 .bs-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
 .bs-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
 .bs-metric,.bs-card{border:1px solid var(--bs-line);border-radius:16px;background:#fff;padding:20px;display:grid;gap:8px;min-width:0;overflow-wrap:anywhere}
 .bs-metric span{color:var(--bs-muted);font-size:12px;font-weight:700}
 .bs-metric strong{font-size:30px;line-height:1.5;direction:ltr;unicode-bidi:isolate;text-align:right;font-weight:800}
 .bs-metric small{font-size:12px}
 .bs-panel{display:grid;gap:18px;min-width:0;align-content:start;scroll-margin-top:20px}
 .bs-panel[hidden]{display:none}
 .bs-columns{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:18px}
 .bs-section-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}
 .bs-section-head h2{font-size:17px}
 .bs-list-row{border-top:1px solid var(--bs-line);padding-top:14px;margin-top:6px;display:grid;gap:5px}
 .bs-list-row p{font-size:12px;color:var(--bs-muted)}
 .bs-empty{padding:24px;border:1px dashed var(--bs-line);border-radius:12px;background:#fff;text-align:center;color:var(--bs-muted);font-size:13px}
 .bs-tag{font-size:12px;border-radius:7px;padding:4px 10px;background:var(--bs-soft);max-width:100%;overflow-wrap:anywhere;display:inline-block}
 .bs-footer{text-align:center;color:var(--bs-muted);font-size:12px;padding-top:8px}
 .bs-sync{font-size:12px}
 .bs-sync:empty{display:none}
 .bs [data-portal-home-summary]{margin:0!important}
 .bs student-email-settings{margin:0}
 .bs student-email-settings .se-banner{background:var(--bs-soft);border-color:var(--bs-line);color:var(--bs-ink);border-radius:16px}
 .bs student-email-settings .se-btn{background:var(--bs-ink);border-color:var(--bs-ink);box-shadow:none}
 .bs student-email-settings .se-secondary{background:white;color:var(--bs-ink);border-color:var(--bs-line)}
 @media(max-width:1000px){.bs-layout{grid-template-columns:175px minmax(0,1fr);gap:24px}
 .bs-columns{grid-template-columns:1fr}}
 @media(max-width:700px){.bs-header{min-height:76px;padding:14px 16px}
 .bs-brand{font-size:18px;gap:9px}
 .bs-brand img{width:34px;height:34px}
 .bs-actions{gap:6px}
 .bs-actions .bs-button{padding:8px 12px}
 .bs-layout{display:block;margin-top:24px;padding:0 16px calc(104px + env(safe-area-inset-bottom))}
 .bs-sidebar{position:static}
 .bs-sidebar>.bs-eyebrow,.bs-help{display:none}
 .bs-nav{position:fixed;inset-inline:0;bottom:0;z-index:20;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;background:#fff;border-top:1px solid var(--bs-line);padding:8px 5px max(10px,env(safe-area-inset-bottom))}
 .bs-nav button{flex-direction:column;justify-content:center;gap:4px;font-size:10px;line-height:1.5;min-height:54px;min-width:0;padding:6px 2px;text-align:center}
 .bs-nav button[aria-selected=true]{background:var(--bs-soft);color:var(--bs-ink)}
 .bs-content{gap:18px}
 .bs h1{font-size:25px}
 .bs-hero{padding:16px;gap:12px}
 .bs-student{gap:10px}
 .bs-student h2{font-size:15px}
 .bs-student p{font-size:11px}
 .bs-avatar{width:42px;height:42px;font-size:18px}
 .bs-hero>small{margin-inline-start:52px}
 .bs-summary{gap:8px}
 .bs-metric{padding:14px 10px;gap:6px}
 .bs-metric span{font-size:11px}
 .bs-metric strong{font-size:24px}
 .bs-metric small{font-size:11px}
 .bs-card{padding:18px}
 .bs-columns{gap:16px}
 .bs-section-head .bs-button{padding:8px 10px;font-size:11px}
 .bs-tag{font-size:11px}}
 @media(prefers-reduced-motion:reduce){.bs *{scroll-behavior:auto}}
 </style><div class="bs" aria-label="بوابة الطالب">
 <header class="bs-top"><div class="bs-header"><div class="bs-brand"><img src="/favicon.png" alt="" width="40" height="40"><div>سنترلي<small>التعلّم والمتابعة في مكان واحد</small></div></div><div class="bs-actions"><button class="bs-button" type="button" aria-label="تحديث البيانات" onclick="window.centrlyApp.reloadStudentPortal()">${getIcon('refresh',18,'currentColor')}</button><button class="bs-button" type="button" onclick="window.centrlyApp.handlePortalLogout()">خروج</button></div></div></header>
 <div class="bs-layout"><aside class="bs-sidebar"><p class="bs-eyebrow">مساحة الطالب</p><nav class="bs-nav" role="tablist" aria-label="أقسام بوابة الطالب" onkeydown="window.basicStudentTabKey(event)">${tabs.map(([id,label,icon])=>`<button type="button" role="tab" id="basic-tab-${id}" aria-controls="basic-panel-${id}" aria-selected="${id===tab}" tabindex="${id===tab?'0':'-1'}" onclick="window.switchBasicStudentPortalTab('${id}')"><span aria-hidden="true">${getIcon(icon,19)}</span><span>${label}</span></button>`).join('')}</nav><div class="bs-help"><p>عندك سؤال عن متابعتك؟</p>${contactLink || '<p>وسيلة تواصل المعلم غير متاحة حاليًا.</p>'}</div></aside>
 <main class="bs-content"><div class="bs-intro"><p class="bs-eyebrow">متابعتك الدراسية</p><h1>أهلًا، ${e(student.name || 'طالبنا')}</h1><p class="bs-muted">حضورك ودرجاتك وواجباتك، كل التفاصيل قدامك.</p></div>
 <section class="bs-hero" aria-label="بيانات الطالب"><div class="bs-student"><span class="bs-avatar" aria-hidden="true">${e(Array.from(student.name || 'ط')[0])}</span><div><h2>${e(student.name || 'الطالب')}</h2><p>${e(student.teacher_name || 'المعلم')}${student.subject_name?' · '+e(student.subject_name):''}${student.group_name?' · '+e(student.group_name):''}</p></div></div>${student.student_code?`<small>كود الطالب <b class="bs-code">${e(student.student_code)}</b></small>`:''}</section>
 <p id="basic-sync-status" role="status" aria-live="polite" class="bs-muted bs-sync"></p>
 <section class="bs-panel" id="basic-panel-dashboard" role="tabpanel" aria-labelledby="basic-tab-dashboard" ${tab==='dashboard'?'':'hidden'}>
 <div class="bs-summary" aria-label="ملخص متابعتك">${metric('نسبة الحضور',summary.total_sessions?percent(summary.attendance_rate):'—',summary.total_sessions?`${summary.attended_count ?? 0} من ${summary.total_sessions} حصص`:'لا توجد حصص مسجلة')}${metric('متوسط الدرجات',quizzes.length?percent(summary.quiz_average_percentage):'—',quizzes.length?`${quizzes.length} اختبار مسجل`:'لم تُرصد درجات بعد')}${metric('الواجبات',homework.length,homework.length?'واجب متاح للمتابعة':'لا توجد واجبات حاليًا')}</div>
 <div class="bs-columns"><article class="bs-card"><div class="bs-section-head"><h2>آخر الحصص</h2><button class="bs-button" type="button" onclick="window.switchBasicStudentPortalTab('attendance')">كل الحضور</button></div>${sessions.length?sessions.slice(0,3).map(s=>`<div class="bs-list-row"><div class="bs-row"><strong>حصة ${e(s.session_number ?? '')}</strong><span class="bs-tag">${s.attended?'حاضر':'غائب'}</span></div><p>${e(s.session_date || '')}</p></div>`).join(''):empty('سجل حضورك هيظهر هنا بعد أول حصة.')}</article>
 <article class="bs-card"><div class="bs-section-head"><h2>الواجب والمذكرات</h2><button class="bs-button" type="button" onclick="window.switchBasicStudentPortalTab('materials')">عرض الكل</button></div>${materials.length?materials.slice(0,3).map(m=>`<div class="bs-list-row"><strong>${e(m.title || 'محتوى دراسي')}</strong><p>${m.is_homework || m.type==='homework'?'واجب':'مذكرة'}</p></div>`).join(''):empty('أول ما المعلم يضيف واجب أو مذكرة، هتلاقيه هنا.')}</article></div>
 ${renderPortalHomeSummary(data,'student')}
 ${contactLink?`<article class="bs-card"><div class="bs-row"><div><h3>محتاج تسأل المعلم؟</h3><p class="bs-muted">للاستفسار عن الحصص والمتابعة الدراسية.</p></div>${contactLink}</div></article>`:''}
 <student-email-settings prompt></student-email-settings>
 </section>
 <section class="bs-panel" id="basic-panel-attendance" role="tabpanel" aria-labelledby="basic-tab-attendance" ${tab==='attendance'?'':'hidden'}><h2>سجل الحضور</h2>${sessions.length?sessions.map(s=>card('حصة '+(s.session_number ?? ''),`<div class="bs-row"><span class="bs-tag">${s.attended?'حاضر':'غائب'}</span><small>${e(s.session_date || '')}</small></div>${s.attended && s.homework_status?`<p>الواجب: ${e(({done:'تم التسليم بالكامل',partial:'تسليم جزئي',missing:'لم يُسلّم'})[s.homework_status] || '')}</p>`:''}${s.comment?`<p>ملاحظة المعلم: ${e(s.comment)}</p>`:''}`)).join(''):empty('لا توجد حصص مسجلة حتى الآن.')}</section>
 <section class="bs-panel" id="basic-panel-grades" role="tabpanel" aria-labelledby="basic-tab-grades" ${tab==='grades'?'':'hidden'}><h2>الدرجات والنتائج</h2>${quizzes.length?quizzes.map(q=>card(q.title || 'اختبار',`<div class="bs-row"><bdi class="bs-tag" dir="ltr">${e(q.score ?? '—')} / ${e(q.max_score ?? '—')}</bdi><small>${e(q.date || q.quiz_date || '')}</small></div>${q.note?`<p>ملاحظة المعلم: ${e(q.note)}</p>`:''}`)).join(''):empty('لم تُرصد درجات بعد.')}</section>
 <section class="bs-panel" id="basic-panel-materials" role="tabpanel" aria-labelledby="basic-tab-materials" ${tab==='materials'?'':'hidden'}><h2>الواجبات</h2>${homework.length?homework.map(assignment).join(''):empty('لا توجد واجبات حتى الآن.')}<h2>المذكرات</h2>${notes.length?notes.map(note).join(''):empty('لا توجد مذكرات حتى الآن.')}</section>
 <section class="bs-panel" id="basic-panel-card" role="tabpanel" aria-labelledby="basic-tab-card" ${tab==='card'?'':'hidden'}><h2>بطاقة الحضور</h2>${student.student_code || student.code?renderStudentAttendancePassHtml(student):empty('لم يُسجَّل كود حضور للطالب بعد.')}</section>
 <footer class="bs-footer">متابعتك الدراسية · سنترلي</footer>
 </main></div></div>`;
}
if(typeof window!=='undefined'){
 window.switchBasicStudentPortalTab=function(id){if(!tabs.some(([name])=>name===id))return;try{localStorage.setItem('centrly_portal_student_tab',id);sessionStorage.setItem('centrly_portal_student_tab',id);}catch{}for(const [name] of tabs){const panel=document.getElementById('basic-panel-'+name),button=document.getElementById('basic-tab-'+name);if(panel)panel.hidden=name!==id;if(button){button.setAttribute('aria-selected',String(name===id));button.tabIndex=name===id?0:-1;}}document.getElementById('basic-tab-'+id)?.focus({preventScroll:true});};
 window.basicStudentTabKey=function(event){if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;const index=tabs.findIndex(([id])=>event.target.id==='basic-tab-'+id);if(index<0)return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(['ArrowLeft','ArrowDown'].includes(event.key)?1:tabs.length-1))%tabs.length;window.switchBasicStudentPortalTab(tabs[next][0]);document.getElementById('basic-tab-'+tabs[next][0])?.focus();};
}
