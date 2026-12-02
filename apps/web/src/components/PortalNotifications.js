import {html,markup} from '../i18n/index.js?v=9.99.62';
import {escapeHtml as e} from '../utils/escapeHtml.js?v=9.99.62';

export function notificationScope(data,role){return [role,data.student?.tenant_id || '',data.student?.id || ''].join(':');}
const version=row=>JSON.stringify([row.id,row.published_at,row.title,row.body]);
function seen(scope){try{return new Set(JSON.parse(localStorage.getItem('centrly_notice_seen:'+scope) || '[]'));}catch{return new Set();}}
const items=data=>data.preferences?.show_announcements===false?[]:(data.announcements || []);
export function unreadNotifications(data,role){const read=seen(notificationScope(data,role));return items(data).filter(row=>!read.has(version(row))).length;}
export function renderPortalNotificationButton(data,role,classes='pp-button'){
 const count=unreadNotifications(data,role),scope=notificationScope(data,role);
 return html`<button ${classes==='bs-tool'?'id="basic-tool-alerts"':''} type="button" class="${e(classes)}" data-notice-scope="${e(scope)}" onclick="window.openPortalNotifications(this)" aria-haspopup="dialog">التنبيهات <span data-notice-count style="${count?'':'display:none;'}background:#dc2626;color:white;border-radius:20px;padding:1px 6px;font-size:11px" aria-label="تنبيهات غير مقروءة">${count}</span></button>`;
}
export function renderPortalNotifications(data,role,{button=true}={}){
 if(data.preferences?.show_announcements===false)return '';
 const rows=[...items(data)].sort((a,b)=>(Date.parse(b.published_at) || 0)-(Date.parse(a.published_at) || 0));
 return `<portal-notifications data-scope="${e(notificationScope(data,role))}" data-items="${e(JSON.stringify(rows))}" ${button?'show-button':''}></portal-notifications>`;
}
if(globalThis.customElements && !customElements.get('portal-notifications'))customElements.define('portal-notifications',class extends HTMLElement{
 connectedCallback(){if(this.__centrlyLocaleReconnect){delete this.__centrlyLocaleReconnect;return;}this.rows=JSON.parse(this.dataset.items || '[]');this.render();}
 updateBadge(){const read=seen(this.dataset.scope),count=this.rows.filter(row=>!read.has(version(row))).length;for(const button of document.querySelectorAll('[data-notice-scope]'))if(button.dataset.noticeScope===this.dataset.scope){const badge=button.querySelector('[data-notice-count]');if(badge){badge.textContent=count;badge.style.display=count?'':'none';}}}
 render(){
  const row=this.rows[0];if(!row){this.innerHTML=this.hasAttribute('show-button')?markup('<button type="button" style="min-height:44px">التنبيهات</button>'):'';this.querySelector('button')?.addEventListener('click',()=>this.open());return;}
  this.innerHTML=html`<style>portal-notifications{display:block;min-width:0}portal-notifications .pn-banner{background:#eff6ff;border:1px solid #93c5fd;border-inline-start:5px solid #2563eb;padding:16px;border-radius:14px;color:#173765;display:grid;gap:8px;overflow-wrap:anywhere}portal-notifications .pn-banner p{white-space:pre-wrap;margin:0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}portal-notifications button{font:inherit;cursor:pointer;min-height:44px;border:1px solid #93c5fd;background:white;color:#173765;border-radius:10px;padding:8px 12px;width:fit-content}portal-notifications dialog{font:inherit;direction:rtl;box-sizing:border-box;width:min(620px,calc(100vw - 24px));max-height:85dvh;overflow:auto;border:1px solid #cbd5e1;border-radius:18px;padding:20px;color:#0f172a;background:white}portal-notifications dialog::backdrop{background:#0f172a80}portal-notifications article{border-bottom:1px solid #e2e8f0;padding:16px 0}portal-notifications article p{white-space:pre-wrap;line-height:1.8;overflow-wrap:anywhere}portal-notifications button:focus-visible{outline:3px solid #2563eb;outline-offset:2px}</style><aside class="pn-banner" aria-label="آخر إعلان من المعلم"><strong>${e(row.title)}</strong><p>${e(row.body)}</p><button type="button" data-notice-scope="${e(this.dataset.scope)}">عرض التنبيهات <span data-notice-count style="background:#dc2626;color:white;border-radius:20px;padding:1px 6px"></span></button></aside>`;
  this.querySelector('button').onclick=()=>this.open();this.updateBadge();
 }
 open(){
  if(this.querySelector('dialog'))return;
  const dialog=document.createElement('dialog');dialog.setAttribute('aria-label','تنبيهات المعلم');dialog.innerHTML=html`<header style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h2 style="font-size:20px;margin:0">تنبيهات المعلم</h2><button type="button" aria-label="إغلاق التنبيهات">إغلاق</button></header>${!this.rows.length?markup('<p>لا توجد تنبيهات حاليًا.</p>'):''}${this.rows.map(row=>`<article><strong>${e(row.title)}</strong><p>${e(row.body)}</p></article>`).join('')}`;this.append(dialog);
  dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{dialog.remove();this.querySelector('button')?.focus();});dialog.showModal();
  try{const read=seen(this.dataset.scope);for(const row of this.rows)read.add(version(row));localStorage.setItem('centrly_notice_seen:'+this.dataset.scope,JSON.stringify([...read].slice(-500)));}catch{}this.updateBadge();
 }
});
if(typeof window!=='undefined')window.openPortalNotifications=button=>{for(const view of document.querySelectorAll('portal-notifications'))if(view.dataset.scope===button.dataset.noticeScope){view.open();return;}};
