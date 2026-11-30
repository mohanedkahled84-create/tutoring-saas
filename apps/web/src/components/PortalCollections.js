import {localize as L,message} from '../i18n/index.js?v=9.99.53';
import {escapeHtml as e} from '../utils/escapeHtml.js?v=9.99.53';
export function gradeTone(row){const score=Number(row.score),max=Number(row.max_score);return row.score==null || row.score==='' || !Number.isFinite(score) || !(max>0)?'neutral':score/max>=.85?'excellent':score/max>=.5?'passed':'needs-work';}
export function gradeStyle(row){return {excellent:'background:#dcfce7;color:#166534',passed:'background:#eff6ff;color:#1e40af','needs-work':'background:#fff7ed;color:#9a3412',neutral:'background:#f1f5f9;color:#475569'}[gradeTone(row)];}
export const homeworkArchived=row=>['approved','pending','submitted'].includes(row.submission_status);
const eventScope=data=>['student',data.student?.tenant_id || '',data.student?.id || data.student?.student_code || ''].join(':');
export const updateVersion=(type,row)=>JSON.stringify([type,row.id || row.title,row.published_at || row.created_at || row.created_date || row.date || row.quiz_date || '',row.score,row.max_score,row.submission_status]);
export function unreadPortalUpdates(data,rows){let read=[];try{read=JSON.parse(localStorage.getItem('centrly_updates_seen:'+eventScope(data)) || '[]');}catch{}return rows.filter(item=>!read.includes(updateVersion(item.tab,item.row)));}
export function updateAttributes(data,item){return `data-update-scope="${e(eventScope(data))}" data-update-version="${e(updateVersion(item.tab,item.row))}"`;}
export function renderPagedCollection(rows,{pageSize=8}={}){
 if(!rows.length)return '';
 const count=Math.ceil(rows.length/pageSize);
 return `<div data-portal-pages data-page="0" data-page-size="${pageSize}" style="display:grid;gap:12px;min-width:0"><div data-page-rows style="display:grid;gap:12px">${rows.map((row,index)=>`<div data-page-row ${index>=pageSize?'hidden':''}>${row}</div>`).join('')}</div>${count>1?`<nav aria-label="${L('صفحات النتائج','Result pages')}" style="display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap"><button type="button" class="bs-button" data-page-prev disabled onclick="window.changePortalPage(this,-1)">${L('السابق','Previous')}</button><span data-page-label aria-live="polite">${message`صفحة ${1} من ${count}`}</span><button type="button" class="bs-button" data-page-next onclick="window.changePortalPage(this,1)">${L('التالي','Next')}</button></nav>`:''}</div>`;
}
if(typeof window!=='undefined'){
 window.changePortalPage=function(control,delta){const holder=control.closest('[data-portal-pages]'),rows=[...holder.querySelector('[data-page-rows]').children],size=Number(holder.dataset.pageSize),pages=Math.ceil(rows.length/size),page=Math.max(0,Math.min(pages-1,Number(holder.dataset.page)+delta));holder.dataset.page=page;rows.forEach((row,index)=>row.hidden=index<page*size || index>=(page+1)*size);holder.querySelector('[data-page-prev]').disabled=page===0;holder.querySelector('[data-page-next]').disabled=page===pages-1;holder.querySelector('[data-page-label]').textContent=message`صفحة ${page+1} من ${pages}`;holder.scrollIntoView({block:'start'});};
 window.openBasicStudentUpdate=function(control,tab){try{const key='centrly_updates_seen:'+control.dataset.updateScope,seen=JSON.parse(localStorage.getItem(key) || '[]');localStorage.setItem(key,JSON.stringify([...new Set([...seen,control.dataset.updateVersion])].slice(-300)));}catch{}const panel=control.closest('.bs-updates');control.remove();if(panel && !panel.querySelector('.bs-update'))panel.hidden=true;window.switchBasicStudentPortalTab(tab);};
}
