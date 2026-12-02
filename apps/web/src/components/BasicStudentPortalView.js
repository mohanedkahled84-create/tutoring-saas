import {gradeStyle,homeworkArchived,unreadPortalUpdates,updateAttributes,renderPagedCollection} from './PortalCollections.js?v=9.99.58';
import {renderHomeworkUpload,renderHomeworkPdfHelp,homeworkStatus,homeworkExpired,homeworkWasSubmitted} from './HomeworkSubmissionUI.js?v=9.99.58';
import {html,markup,t,message,getLocale,renderLanguageButton} from '../i18n/index.js?v=9.99.58';
import {renderPortalNotifications,renderPortalNotificationButton} from './PortalNotifications.js?v=9.99.58';
import './StudentEmailSettings.js?v=9.99.58';
import {escapeHtml as e} from '../utils/escapeHtml.js?v=9.99.58';
import {renderStudentAttendancePassHtml} from '../utils/studentBarcodeCard.js?v=9.99.58';
import {getIcon} from '../utils/icons.js?v=9.99.58';
import {renderPortalWelcome} from './PortalHomeSummary.js?v=9.99.58';

const tabs=[['dashboard','الرئيسية','dashboard'],['attendance','الحضور','calendar'],['grades','الدرجات','reports'],['homework','الواجبات','homework'],['materials','المذكرات','students'],['card','بطاقتي','cards']];
const card=(title,body)=>`<article class="bs-card"><h3>${e(title)}</h3>${body}</article>`;
const empty=text=>`<p class="bs-empty">${e(t(text))}</p>`;
function safeUrl(value){if(typeof value!=='string' || !value.trim())return '';try{const url=new URL(value,typeof location==='undefined'?'https://centerly-eg.com':location.origin);return ['http:','https:'].includes(url.protocol)?url.href:'';}catch{return '';}}
export function renderBasicStudentPortal(data={},activeTab='dashboard'){
 const student=data.student || {},summary=data.summary || {},sessions=Array.isArray(data.sessions)?data.sessions:[],quizzes=Array.isArray(data.quizzes)?data.quizzes:[],materials=(Array.isArray(data.materials)?data.materials:[]).filter(m=>m && !['video','online_quiz'].includes(m.type));
 const tab=tabs.some(([id])=>id===activeTab)?activeTab:'dashboard';
 const publishedAt=row=>row.published_at || row.created_at || row.created_date || row.date || row.quiz_date || '';
 const recent=rows=>[...rows].sort((a,b)=>(Date.parse(publishedAt(b)) || 0)-(Date.parse(publishedAt(a)) || 0));
 const homework=recent(materials.filter(m=>m.is_homework || m.type==='homework')),notes=recent(materials.filter(m=>!m.is_homework && m.type!=='homework'));
 const grades=recent(quizzes.filter(q=>q.score!==null && q.score!==undefined));
 const submitted=homework.filter(m=>m.submitted_at || ['submitted','approved','pending'].includes(m.submission_status)).length;
 const latest=unreadPortalUpdates(data,[homework[0]?{row:homework[0],tab:'homework',label:'آخر واجب',icon:'homework'}:null,notes[0]?{row:notes[0],tab:'materials',label:'آخر مذكرة',icon:'students'}:null,grades[0]?{row:grades[0],tab:'grades',label:'آخر درجة',icon:'reports'}:null].filter(Boolean).sort((a,b)=>(Date.parse(publishedAt(b.row)) || 0)-(Date.parse(publishedAt(a.row)) || 0)));
 const prefs=data.preferences || {};
 const announcements=prefs.show_announcements===false?[]:recent(Array.isArray(data.announcements)?data.announcements:[]);
 const upcoming=prefs.show_upcoming_sessions===false?[]:(Array.isArray(data.upcoming_sessions)?data.upcoming_sessions:[]);
 const rankVisible=prefs.show_student_rank!==false && Object.hasOwn(summary,'student_rank');
 const rank=Number.isInteger(summary.student_rank) && summary.student_rank>0?message`المركز ${summary.student_rank} من ${Number(summary.group_size) || '—'}`:'يظهر ترتيبك بعد رصد الحضور والدرجات';
 const tool=(id,label,icon,count='')=>`<button class="bs-tool" type="button" id="basic-tool-${id}" aria-expanded="false" aria-controls="basic-tool-panel-${id}" onclick="window.toggleBasicStudentTool('${id}')">${getIcon(icon,18)}<span>${t(label)}</span>${count?`<b>${e(count)}</b>`:''}</button>`;
 const toolPanel=(id,title,body)=>html`<section class="bs-tool-panel" id="basic-tool-panel-${id}" aria-labelledby="basic-tool-${id}" hidden><div class="bs-row"><h3>${e(t(title))}</h3><button type="button" class="bs-button" aria-label="إغلاق ${e(t(title))}" onclick="window.toggleBasicStudentTool('${id}')">${getIcon('close',16)}</button></div>${body}</section>`;

 const metric=(title,value,detail='')=>`<div class="bs-metric"><span>${e(t(title))}</span><strong>${e(value)}</strong>${detail?`<small>${e(t(detail))}</small>`:''}</div>`;
 const note=m=>{const url=safeUrl(m.url);return card(m.title || 'مذكرة',`${m.description?`<p>${e(m.description)}</p>`:''}${url?html`<a class="bs-button" href="${e(url)}" target="_blank" rel="noopener noreferrer">فتح المحتوى</a>`:''}`)};
 const assignment=m=>card(m.title || t('واجب'),`<p class="bs-tag" style="${m.submission_status==='approved'?'background:#dcfce7;color:#166534;':m.submission_status==='pending'?'background:#eff6ff;color:#1e40af;':''}${homeworkExpired(m)&&!homeworkWasSubmitted(m)?'color:#9f1239;background:#fff1f2':''}">${e(homeworkStatus(m))}</p>${m.due_date?html`<p>الموعد: ${e(String(m.due_date).slice(0,10))}</p>`:''}${m.description?`<p>${e(m.description)}</p>`:''}${m.book_name?html`<p>الكتاب: ${e(m.book_name)}</p>`:''}${m.pages?html`<p>الصفحات: ${e(m.pages)}</p>`:''}${m.questions?html`<p>الأسئلة: ${e(typeof m.questions==='string'?m.questions:'')}</p>`:''}${m.teacher_feedback?html`<p>ملاحظة المعلم: ${e(m.teacher_feedback)}</p>`:''}${safeUrl(m.url)?html`<a class="bs-button" href="${e(safeUrl(m.url))}" target="_blank" rel="noopener noreferrer">فتح الواجب</a>`:''}${renderHomeworkUpload(m)}`);

 const phone=String(student.teacher_phone || data.teacher_phone || '').replace(/\D/g,''),contact=/^01\d{9}$/.test(phone)?'2'+phone:phone;
 const contactLink=data.preferences?.show_teacher_contact!==false && /^\d{10,15}$/.test(contact)?html`<a class="bs-button" href="https://wa.me/${contact}" target="_blank" rel="noopener noreferrer">${getIcon('whatsapp',18)}التواصل مع المعلم</a>`:'';
 const percent=value=>value===undefined || value===null || value===''?'—':String(value).replace(/%$/, '')+'%';
 return html`<style>
 .bs{--bs-ink:#0f172a;--bs-muted:#535b68;--bs-line:#e2e4e8;--bs-soft:#f0f1f3;box-sizing:border-box;min-height:100dvh;background:#f8f9fa;color:var(--bs-ink);font:15px/1.8 'Cairo',Tahoma,Arial,sans-serif;direction:${getLocale()==='en'?'ltr':'rtl'};isolation:isolate}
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
 .bs-nav button{display:flex;align-items:center;gap:10px;font:inherit;font-size:13px;font-weight:700;text-align:start;min-height:48px;padding:12px 14px;border:0;border-radius:10px;background:transparent;color:var(--bs-muted);cursor:pointer}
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
 .bs-metric strong{font-size:30px;line-height:1.5;direction:ltr;unicode-bidi:isolate;text-align:start;font-weight:800}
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
 .bs:not([data-active-tab=dashboard]) portal-notifications .pn-banner{display:none}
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
 .bs-header{min-height:70px;padding-block:12px}.bs-brand small{font-size:11px}.bs-layout{margin-top:22px;gap:28px;grid-template-columns:170px minmax(0,1fr)}.bs-content{gap:16px}.bs-hero{padding:18px 20px}.bs-student h1{font-size:19px;line-height:1.6}.bs-hero-actions{display:flex;align-items:center;gap:14px}.bs-hero-actions small{font-size:11px}.bs-hero-actions .bs-button{font-size:12px;padding:7px 12px}.bs-metric{padding:15px 18px;gap:4px}.bs-metric strong{font-size:27px}.bs-updates{background:#fff;border:1px solid var(--bs-line);border-radius:16px;padding:18px 20px;min-width:0}.bs-updates .bs-section-head{margin-bottom:6px}.bs-updates .bs-section-head p{font-size:11px}.bs-update{width:100%;display:flex;align-items:center;gap:12px;min-height:84px;padding:14px 0;text-align:start;background:none;border:0;border-top:1px solid var(--bs-line);font:inherit;color:inherit;cursor:pointer}.bs-update-icon{display:grid;place-items:center;flex-shrink:0;width:40px;height:40px;background:#f1f5f9;border-radius:12px;color:#334155}.bs-update-copy{line-height:1.45;display:grid;gap:1px;min-width:0;flex:1}.bs-update-copy small,.bs-update-copy time{color:var(--bs-muted);font-size:11px}.bs-update-copy strong{font-size:14px;overflow-wrap:anywhere}.bs-update-open{font-size:12px;color:#475569}.bs-update-score{font-size:14px;font-weight:800;white-space:nowrap}.bs-utilities{min-width:0}.bs-tool-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.bs-tool{position:relative;min-width:0;font:inherit;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:8px 12px;border:1px solid var(--bs-line);border-radius:10px;background:#fff;font-size:12px;color:#475569;text-decoration:none;cursor:pointer}.bs-tool[aria-expanded=true]{border-color:#64748b;color:#0f172a;background:#eef1f5}.bs-tool b{font-size:10px;background:#e8edf3;border-radius:12px;padding:0 6px}.bs-tool-panel{padding:18px;margin-top:12px;border:1px solid var(--bs-line);border-radius:14px;background:white;display:grid;gap:12px;font-size:13px;min-width:0}.bs-tool-panel[hidden]{display:none}.bs-tool-panel h3{font-size:14px}.bs-tool-panel .bs-empty{padding:12px}.bs-tool-panel .bs-button{min-height:44px;padding:7px}.bs-tool-panel .bs-list-row{margin:0;padding-top:10px}.bs-leaderboard{list-style:none;padding:0;margin:0;display:grid;gap:8px;max-height:220px;overflow:auto}.bs-leaderboard li{display:flex;gap:12px}.bs-tool-panel student-email-settings{margin:0}.bs-tool-panel student-email-settings .se-btn{font-size:13px}.bs-tool-panel student-email-settings input{font-size:16px}
 @media(max-width:700px){.bs-header{min-height:64px;padding:10px 16px;flex-wrap:wrap;gap:8px}.bs-actions{margin-inline-start:auto;flex-wrap:wrap}.bs-layout{display:block;margin-top:16px}.bs-content{gap:14px}.bs-hero{padding:14px;gap:10px}.bs-student h1{font-size:17px}.bs-student p{font-size:11px;line-height:1.6}.bs-hero-actions{width:100%;justify-content:space-between;margin-inline-start:52px;gap:8px}.bs-hero-actions .bs-button{min-height:44px;padding:7px 10px}.bs-summary{gap:7px}.bs-metric{padding:12px 8px;gap:3px}.bs-metric span{font-size:10px;line-height:1.5}.bs-metric strong{font-size:23px}.bs-metric small{font-size:10px;line-height:1.5}.bs-updates{padding:14px}.bs-section-head h2{font-size:16px}.bs-update{gap:9px;min-height:76px;padding:12px 0}.bs-update-icon{width:34px;height:34px;border-radius:10px}.bs-update-copy strong{font-size:13px}.bs-update-score{font-size:12px}.bs-tool-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.bs-tool{padding:7px 3px;gap:3px;font-size:10px;flex-direction:column;min-height:54px}.bs-tool svg{width:16px;height:16px}.bs-tool b{position:absolute;top:3px;inset-inline-end:3px;padding:0 4px}#basic-tab-card{display:none}.bs-nav{grid-template-columns:repeat(5,minmax(0,1fr))}.bs-nav button{font-size:10px}.bs-footer{font-size:11px}}
 @media(prefers-reduced-motion:reduce){.bs *{scroll-behavior:auto}}
 </style><div class="bs" data-active-tab="${tab}" aria-label="بوابة الطالب">
 <header class="bs-top"><div class="bs-header"><div class="bs-brand"><img src="/favicon.png" alt="" width="40" height="40"><div>سنترلي<small>بوابة الطالب</small></div></div><div class="bs-actions">${renderLanguageButton()}<button class="bs-button" type="button" aria-label="تحديث البيانات" onclick="window.centrlyApp.reloadStudentPortal()">${getIcon('refresh',18,'currentColor')}</button><button class="bs-button" type="button" onclick="window.centrlyApp.handlePortalLogout()">خروج</button></div></div></header>
 <div class="bs-layout"><aside class="bs-sidebar"><p class="bs-eyebrow">مساحة الطالب</p><nav class="bs-nav" role="tablist" aria-label="أقسام بوابة الطالب" onkeydown="window.basicStudentTabKey(event)">${tabs.map(([id,label,icon])=>`<button type="button" role="tab" id="basic-tab-${id}" aria-controls="basic-panel-${id}" aria-selected="${id===tab}" tabindex="${id===tab?'0':'-1'}" onclick="window.switchBasicStudentPortalTab('${id}')"><span aria-hidden="true">${getIcon(icon,19)}</span><span>${t(label)}</span></button>`).join('')}</nav></aside>
 <main class="bs-content">
 <section class="bs-hero" aria-label="بيانات الطالب"><div class="bs-student"><span class="bs-avatar" aria-hidden="true">${e(Array.from(student.name || 'ط')[0])}</span><div><h1>أهلًا، ${e(student.name || 'طالبنا')}</h1><p>${e(student.teacher_name || 'المعلم')}${student.subject_name?' · '+e(student.subject_name):''}${student.group_name?' · '+e(student.group_name):''}</p></div></div><div class="bs-hero-actions">${student.student_code?html`<small>كودك <b class="bs-code">${e(student.student_code)}</b></small>`:''}<button class="bs-button" id="basic-card-shortcut" type="button" aria-pressed="${tab==='card'}" onclick="window.switchBasicStudentPortalTab('card')">${getIcon('cards',16)}بطاقتي</button></div>${renderPortalWelcome(data)}</section>
 <section class="bs-utilities" aria-label="المتابعة والإعدادات"><div class="bs-tool-row">${rankVisible?tool('rank','ترتيبي','reports'):''}${prefs.show_announcements!==false?renderPortalNotificationButton(data,'student','bs-tool'):''}${contactLink?contactLink.replace('التواصل مع المعلم','المعلم').replace('class="bs-button"',`class="bs-tool" aria-label="${t('التواصل مع المعلم')}"`):''}${tool('email','البريد','mail')}<style>#basic-tool-email[data-needs-attention]::after{content:'';position:absolute;top:4px;inset-inline-end:4px;width:9px;height:9px;border-radius:50%;background:#dc2626;border:2px solid white}</style></div>
 ${rankVisible?toolPanel('rank','ترتيبك في المجموعة',html`<p>${e(t(rank))} <small>· هذا الشهر</small></p>${prefs.show_student_leaderboard===true && data.leaderboard?.entries?.length?`<ol class="bs-leaderboard">${data.leaderboard.entries.map(row=>`<li><b>${Number(row.position)}</b><span>${e(row.name)}</span></li>`).join('')}</ol>`:''}`):''}

 ${toolPanel('email','البريد الإلكتروني','<student-email-settings></student-email-settings>')}
 </section>
 ${renderPortalNotifications(data,'student',{button:false})}
 <p id="basic-sync-status" role="status" aria-live="polite" class="bs-muted bs-sync"></p>
 <section class="bs-panel" id="basic-panel-dashboard" role="tabpanel" aria-labelledby="basic-tab-dashboard" ${tab==='dashboard'?'':'hidden'}>
 ${upcoming.length?html`<section class="bs-updates" data-student-upcoming><h2>الحصص القادمة</h2>${upcoming.slice(0,3).map(row=>`<div class="bs-list-row"><div class="bs-row"><strong>${e(row.extra_topic || row.group_name || '')}</strong>${row.is_extra?html`<span class="bs-tag" style="background:#fff7ed;color:#9a3412">حصة إضافية</span>`:''}</div><bdi>${e(row.session_date)} ${e(row.start_time || '')}</bdi></div>`).join('')}</section>`:''}
 <div class="bs-summary" aria-label="ملخص متابعتك">${metric('نسبة الحضور',summary.total_sessions?percent(summary.attendance_rate):'—',summary.total_sessions?message`${summary.attended_count ?? 0} من ${summary.total_sessions} حصص`:'لا توجد حصص مسجلة')}${metric('متوسط الدرجات',quizzes.length?percent(summary.quiz_average_percentage):'—',quizzes.length?message`${quizzes.length} اختبار مسجل`:'لم تُرصد درجات بعد')}${metric('تسليم الواجب',homework.length?Math.round(submitted/homework.length*100)+'%':'—',homework.length?message`${submitted} من ${homework.length} واجبات`:'لا توجد واجبات')}</div>
 <article class="bs-updates" ${latest.length?'':'hidden'}><div class="bs-section-head"><div><h2>آخر الجديد</h2><p class="bs-muted">آخر إضافة في كل قسم</p></div></div>${latest.length?latest.map(item=>`<button class="bs-update" ${updateAttributes(data,item)} type="button" onclick="window.openBasicStudentUpdate(this,'${item.tab}')"><span class="bs-update-icon" aria-hidden="true">${getIcon(item.icon,20)}</span><span class="bs-update-copy"><small>${e(t(item.label))}</small><strong>${e(item.row.title || (item.tab==='grades'?'اختبار':item.tab==='homework'?'واجب':'مذكرة'))}</strong>${publishedAt(item.row)?`<time datetime="${e(publishedAt(item.row))}">${e(String(publishedAt(item.row)).slice(0,10))}</time>`:''}</span>${item.tab==='grades'?`<bdi class="bs-update-score" style="${gradeStyle(item.row)};padding:4px 8px;border-radius:8px" dir="ltr">${e(item.row.score)} / ${e(item.row.max_score ?? '—')}</bdi>`:markup('<span class="bs-update-open">عرض</span>')}</button>`).join(''):empty('أول ما ينزل واجب أو مذكرة أو درجة، هتلاقي آخر الجديد هنا.')}</article>
 </section>
 <section class="bs-panel" id="basic-panel-attendance" role="tabpanel" aria-labelledby="basic-tab-attendance" ${tab==='attendance'?'':'hidden'}><h2>سجل الحضور</h2>${sessions.length?sessions.map(s=>card(message`حصة ${s.session_number ?? ''}`,`<div class="bs-row"><span class="bs-tag">${t(s.attended?'حاضر':'غائب')}</span><small>${e(s.session_date || '')}</small></div>${s.attended && s.homework_status?html`<p>الواجب: ${e(t(({done:'تم التسليم بالكامل',partial:'تسليم جزئي',missing:'لم يُسلّم'})[s.homework_status] || ''))}</p>`:''}${s.comment?html`<p>ملاحظة المعلم: ${e(s.comment)}</p>`:''}`)).join(''):empty('لا توجد حصص مسجلة حتى الآن.')}</section>
 <section class="bs-panel" id="basic-panel-grades" role="tabpanel" aria-labelledby="basic-tab-grades" ${tab==='grades'?'':'hidden'}><h2>الدرجات والنتائج</h2>${quizzes.length?renderPagedCollection(recent(quizzes).map(q=>card(q.title || 'اختبار',`<div class="bs-row"><bdi class="bs-tag" style="${gradeStyle(q)}" dir="ltr">${e(q.score ?? '—')} / ${e(q.max_score ?? '—')}</bdi><small>${e(q.date || q.quiz_date || '')}</small></div>${q.note?html`<p>ملاحظة المعلم: ${e(q.note)}</p>`:''}`))):empty('لم تُرصد درجات بعد.')}</section>
 <section class="bs-panel" id="basic-panel-homework" role="tabpanel" aria-labelledby="basic-tab-homework" ${tab==='homework'?'':'hidden'}><h2>الواجبات</h2>${renderHomeworkPdfHelp()}${homework.some(m=>!homeworkArchived(m))?renderPagedCollection(homework.filter(m=>!homeworkArchived(m)).map(assignment)):empty('لا توجد واجبات مطلوبة حاليًا.')}${homework.some(homeworkArchived)?html`<details class="bs-card" data-homework-archive><summary style="cursor:pointer;min-height:44px;font-weight:700">التسليمات السابقة (${homework.filter(homeworkArchived).length})</summary>${renderPagedCollection(homework.filter(homeworkArchived).map(assignment))}</details>`:''}</section>
 <section class="bs-panel" id="basic-panel-materials" role="tabpanel" aria-labelledby="basic-tab-materials" ${tab==='materials'?'':'hidden'}><h2>المذكرات</h2>${notes.length?notes.map(note).join(''):empty('لا توجد مذكرات حتى الآن.')}</section>
 <section class="bs-panel" id="basic-panel-card" role="tabpanel" aria-labelledby="basic-tab-card" ${tab==='card'?'':'hidden'}><h2>بطاقة الحضور</h2>${student.student_code || student.code?renderStudentAttendancePassHtml(student):empty('لم يُسجَّل كود حضور للطالب بعد.')}</section>
 <footer class="bs-footer">متابعتك الدراسية · سنترلي</footer>
 </main></div></div>`;
}
if(typeof window!=='undefined'){
 window.switchBasicStudentPortalTab=function(id){if(!tabs.some(([name])=>name===id))return;document.querySelector('.bs')?.setAttribute('data-active-tab',id);try{localStorage.setItem('centrly_portal_student_tab',id);sessionStorage.setItem('centrly_portal_student_tab',id);}catch{}const mobileCard=id==='card' && !document.getElementById('basic-tab-card')?.getClientRects().length;for(const [name] of tabs){const panel=document.getElementById('basic-panel-'+name),button=document.getElementById('basic-tab-'+name);if(panel)panel.hidden=name!==id;if(button){button.setAttribute('aria-selected',String(name===id));button.tabIndex=name===id || (mobileCard && name==='dashboard')?0:-1;}}document.getElementById('basic-tab-'+id)?.focus({preventScroll:true});document.getElementById('basic-card-shortcut')?.setAttribute('aria-pressed',String(id==='card'));};
 window.toggleBasicStudentTool=function(id){const panel=document.getElementById('basic-tool-panel-'+id),button=document.getElementById('basic-tool-'+id);if(!panel || !button)return;const opening=panel.hidden;for(const node of document.querySelectorAll('.bs-tool-panel'))node.hidden=true;for(const control of document.querySelectorAll('.bs-tool[aria-expanded]'))control.setAttribute('aria-expanded','false');panel.hidden=!opening;button.setAttribute('aria-expanded',String(opening));if(!opening)button.focus({preventScroll:true});};
 window.basicStudentTabKey=function(event){if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;const visible=tabs.filter(([id])=>document.getElementById('basic-tab-'+id)?.getClientRects().length);const index=visible.findIndex(([id])=>event.target.id==='basic-tab-'+id);if(index<0)return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?visible.length-1:(index+(['ArrowLeft','ArrowDown'].includes(event.key)?1:visible.length-1))%visible.length;window.switchBasicStudentPortalTab(visible[next][0]);document.getElementById('basic-tab-'+visible[next][0])?.focus();};
}
