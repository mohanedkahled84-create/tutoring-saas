import {html} from '../i18n/index.js?v=9.99.58';
import {renderPortalNotifications} from './PortalNotifications.js?v=9.99.58';
import {escapeHtml as e} from '../utils/escapeHtml.js?v=9.99.58';
export function renderPortalWelcome(data={}) {
 const text=data.preferences?.welcome_message;
 return text?`<p data-portal-welcome style="white-space:pre-wrap;line-height:1.8;overflow-wrap:anywhere;min-width:0;flex-basis:100%;margin:0;padding-top:12px;border-top:1px solid var(--centrly-line,#e2e8f0)">${e(text)}</p>`:'';
}
export function renderPortalHomeSummary(data={},role='student',{showRank=true,showContact=false,showWelcome=true}={}){
 const prefs=data.preferences || {},summary=data.summary || {},sections=[];
 if(showWelcome && prefs.welcome_message)sections.push(`<section style="white-space:pre-wrap;line-height:1.8;padding:18px">${e(prefs.welcome_message)}</section>`);
 const card=(title,content)=>`<section style="border:1px solid var(--centrly-line,#e2e8f0);border-radius:16px;background:var(--centrly-surface,#fff);padding:18px;color:var(--centrly-ink,#0f172a);min-width:0;overflow-wrap:anywhere"><h3 style="font-size:1rem;margin:0 0 .6rem">${title}</h3>${content}</section>`;

 if(showRank && (role==='parent'?prefs.show_parent_rank===true:prefs.show_student_rank!==false) && Object.hasOwn(summary,'student_rank'))sections.push(card(role==='parent'?'ترتيب ابنك في المجموعة':'ترتيبك في المجموعة',html`<p style="margin:0">${Number.isInteger(summary.student_rank) && summary.student_rank>0?`المركز ${Number(summary.student_rank)} من ${Number(summary.group_size)} طالبًا`:'يظهر الترتيب بعد رصد الحضور والدرجات'} · هذا الشهر</p>`));
 if(role==='student' && prefs.show_student_leaderboard===true && Array.isArray(data.leaderboard?.entries) && data.leaderboard.entries.length)sections.push(card('أوائل المجموعة هذا الشهر',`<ol style="list-style:none;padding:0;margin:0;display:grid;gap:.6rem">${data.leaderboard.entries.map(row=>`<li style="display:flex;gap:.75rem;align-items:center"><strong style="min-width:32px">${Number(row.position)}</strong><span>${e(row.name)}</span></li>`).join('')}</ol>`));
 if(prefs.show_upcoming_sessions!==false && data.upcoming_sessions?.length)sections.push(card('الحصص القادمة',data.upcoming_sessions.map(row=>`<p style="margin:.5rem 0">${e(row.group_name)} · ${e(row.session_date)} ${row.start_time?'· '+e(String(row.start_time).slice(0,5)):''}</p>`).join('')));
 sections.unshift(renderPortalNotifications(data,role));
 if(showContact && prefs.show_teacher_contact!==false){let phone=String(data.teacher_phone || data.student?.teacher_phone || '').replace(/\D/g,'');if(/^01\d{9}$/.test(phone))phone='2'+phone;if(/^\d{10,15}$/.test(phone))sections.push(card('التواصل مع المعلم',html`<a href="https://wa.me/${phone}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;min-height:44px">تواصل عبر واتساب</a>`));}
 return sections.length?`<div data-portal-home-summary style="display:grid;gap:14px;margin:16px 0">${sections.join('')}</div>`:'';
}
