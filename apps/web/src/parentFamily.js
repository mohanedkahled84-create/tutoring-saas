import {renderParentPortalView,parentPortalSnapshot} from './components/ParentPortalView.js?v=9.99.24';
import {saveParentBranding} from './components/ParentPortalLoginView.js?v=9.99.24';
import {portalRequest,portalCache} from './utils/portalSession.js?v=9.99.24';
import {escapeHtml as esc} from './utils/escapeHtml.js?v=9.99.24';

const TOKEN='centrly_family_token_v1',CACHE='centrly_family_snapshot_v1',SELECTED='centrly_family_selected_v1';
const request=(path,body)=>portalRequest('/public/family/'+path,{method:'POST',body});
const digest=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)))).map(n=>n.toString(16).padStart(2,'0')).join('');
export function savedFamilyToken(){try{return localStorage.getItem(TOKEN);}catch{return null;}}
export function parentEntryPath(tenantScope){return '/portal?role=parent'+(tenantScope?'&teacher='+encodeURIComponent(tenantScope):'');}
export function clearFamilyDevice(){for(const storage of [localStorage,sessionStorage])for(const key of [TOKEN,CACHE,SELECTED])storage.removeItem(key);}
export function adoptFamilySession(token){
 if(!/^[A-Za-z0-9_-]{43}$/.test(token || ''))throw Error('تعذر التحقق من جلسة المتابعة');
 clearFamilyDevice();portalCache.clear('parent');portalCache.clear('student');
 for(const storage of [localStorage,sessionStorage]){
  for(const key of ['centrly_portal_token','centrly_student_portal_token','centrly_portal_last_id','centrly_parent_students'])storage.removeItem(key);
  storage.setItem('centrly_portal_role','parent');storage.setItem('centrly_portal_entry_role','parent');
 }
 localStorage.setItem(TOKEN,token);
}
// Keep each teacher's roster separate, using the server-provided tenant ID.
export function familyGroups(students=[]){
 const groups=new Map();
 for(const student of students){
  const key=String(student.tenant_id || student.id);
  if(!groups.has(key))groups.set(key,{key,name:String(student.teacher_name || 'المعلم'),records:[]});
  groups.get(key).records.push(student);
 }
 return [...groups.values()];
}
export function renderFamilySelectors(students,selectedId){
 const groups=familyGroups(students),selected=groups.find(group=>group.records.some(student=>student.id===selectedId));
 if(!selected)return '';
 if(groups.length===1 && students.length===1)return `<section class="pp-card pp-family" aria-label="المدرس الحالي"><strong>المدرس الحالي</strong><span>${esc(selected.name)}</span></section>`;
 return `<section class="pp-card pp-family" aria-label="اختيار المتابعة"><style>.pp-family{gap:16px}.pp-family label{display:grid;gap:8px;font-weight:700}.pp-family select{width:100%;min-width:0;min-height:52px;padding:10px 12px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;color:#0f172a;font:inherit}.pp-family select:focus-visible{outline:3px solid #2563eb;outline-offset:3px}</style>${groups.length>1?`<label for="family-teacher">اختر المدرس<select id="family-teacher" onchange="window.centrlyApp.selectFamilyStudent(this.value)">${groups.map(group=>`<option value="${esc(group.records[0].id)}" ${group===selected?'selected':''}>${esc(group.name)}</option>`).join('')}</select></label>`:''}${selected.records.length>1?`<label for="family-child">تبديل الابن<select id="family-child" onchange="window.centrlyApp.selectFamilyStudent(this.value)">${selected.records.map(student=>`<option value="${esc(student.id)}" ${student.id===selectedId?'selected':''}>${esc(student.name || 'الطالب')}${student.student_code?' · '+esc(student.student_code):''}</option>`).join('')}</select></label>`:''}${groups.length===1 && selected.records.length===1?'<p class="pp-subtitle">متابعة الأبناء</p>':''}</section>`;
}
function snapshot(data){return {students:(data.students || []).map(s=>({id:s.id,tenant_id:s.tenant_id,name:s.name,teacher_name:s.teacher_name,student_code:s.student_code})),selected_id:data.selected_id,initial_data:data.initial_data?parentPortalSnapshot(data.initial_data):null,presentation:data.presentation,expires_at:data.expires_at};}
export function registerFamilyActions(app){
 let revision=0;
 const active=(token,version)=>savedFamilyToken()===token && revision===version;
 const paint=data=>{
  if(!data.initial_data?.student){
   app.getAppEl().innerHTML='<main dir="rtl" style="min-height:100dvh;padding:32px 16px;background:#f6f8fb;color:#0f172a;font:16px/1.8 system-ui"><section style="max-width:440px;margin:10vh auto;padding:24px;border:1px solid #e2e8f0;border-radius:24px;background:white"><h1>متابعة ولي الأمر</h1><p>لا توجد متابعات مرتبطة برقمك حاليًا. تواصل مع المعلم لمراجعة الرقم المسجل.</p><button type="button" style="min-height:48px;min-width:80px;font:inherit;border:1px solid #cbd5e1;border-radius:12px;background:white" onclick="window.centrlyApp.handlePortalLogout()">خروج</button></section></main>';return;
  }
  app._portalPresentation=data.presentation;saveParentBranding(data.presentation);app._familyData=data;
  const focused=document.activeElement?.id;
  app.getAppEl().innerHTML=renderParentPortalView({...data.initial_data,portal_presentation:data.presentation},localStorage.getItem('centrly_portal_parent_tab') || 'attendance');
  const hero=app.getAppEl().querySelector('.pp-hero');hero?.insertAdjacentHTML('beforebegin',renderFamilySelectors(data.students,data.selected_id));
  if(focused)document.getElementById(focused)?.focus({preventScroll:true});
 };
 app.loadFamilyPortal=async function({force=false,studentId=null,arrival=null,retry=true}={}){
  const token=savedFamilyToken(),version=++revision;if(!token)return false;
  this._familyMode=true;window.__centrlyLoaded=true;
  let cached=null,switching=false;
  const previous=this._familyData;
  try{
   const hash=await digest(token);if(!active(token,version))return false;
   const scope=this._familyTenantScope || null;
   let stored=null;try{stored=JSON.parse(localStorage.getItem(CACHE) || 'null');}catch{localStorage.removeItem(CACHE);}
   const sameScope=(stored?.scope || null)===scope;
   const selectedId=studentId || (sameScope?localStorage.getItem(SELECTED):null);
   if(sameScope && stored?.session===hash && Array.isArray(stored.data?.students) && (!scope || stored.data.students.every(s=>s.tenant_id===scope)) && stored.data.initial_data?.student?.id===stored.data.selected_id && Date.now()-stored.savedAt>=0 && Date.now()-stored.savedAt<86400000 && new Date(stored.data.expires_at).getTime()>Date.now() && (!selectedId || stored.data.selected_id===selectedId)){
    cached=stored.data;paint(cached);
   }else if(studentId && previous?.selected_id!==studentId && this.getAppEl().querySelector('.pp-wrap')){
    switching=true;
    const wrap=this.getAppEl().querySelector('.pp-wrap'),chosen=previous.students.find(s=>s.id===studentId);
    for(const child of [...wrap.children])if(!child.matches('.pp-top,.pp-family'))child.remove();
    for(const select of wrap.querySelectorAll('.pp-family select'))select.disabled=true;
    wrap.insertAdjacentHTML('beforeend',`<section class="pp-card" data-parent-switch-pending role="status" aria-busy="true"><strong>جارٍ فتح متابعة ${esc(chosen?.name || 'الابن')}…</strong><div aria-hidden="true" style="display:grid;gap:16px;padding:16px 0"><div style="height:24px;width:65%;background:#e2e8f0;border-radius:6px"></div><div style="height:90px;background:#eef1f5;border-radius:12px"></div><div style="height:90px;background:#eef1f5;border-radius:12px"></div></div></section>`);
   }else window.renderPortalOpening(this.getAppEl());
   // Paint saved data first, then validate membership and refresh quietly.
   const data=arrival || await request('account',{family_token:token,...(selectedId?{student_id:selectedId}:{}),...(scope?{tenant_id:scope}:{})});
   if(!active(token,version))return false;
   if(data.destination){
    const url=new URL(data.destination.origin),base='centerly-eg.com';
    if(url.origin!==data.destination.origin || url.protocol!=='https:' || url.port || !(url.hostname===base || /^[a-z0-9-]+\.centerly-eg\.com$/.test(url.hostname)) || !/^[A-Za-z0-9_-]{43}$/.test(data.destination.ticket))throw Error('تعذر التحقق من وجهة المعلم');
    location.replace(url.origin+'/portal?role=parent#family='+encodeURIComponent(data.destination.ticket));return true;
   }
   const safe=snapshot(data);
   if(scope && safe.students.some(s=>s.tenant_id!==scope))throw Error('تعذر التحقق من متابعة المدرس المطلوبة. افتح رابط المتابعة مجددًا.');
   if(safe.initial_data && (safe.initial_data.student.id!==safe.selected_id || !safe.students.some(s=>s.id===safe.selected_id && s.tenant_id===safe.initial_data.student.tenant_id)))throw Error('تعذر التحقق من المتابعة');
   paint(safe);localStorage.setItem(SELECTED,safe.selected_id || '');
   try{const encoded=JSON.stringify({session:hash,scope,savedAt:Date.now(),data:safe});if(encoded.length<1500000)localStorage.setItem(CACHE,encoded);}catch{}
   history.replaceState(null,'',parentEntryPath(scope));return true;
  }catch(error){
   if(!active(token,version))return false;
   if(error.status===401){clearFamilyDevice();this._familyData=null;this.renderPortalLogin(error.message);return false;}
   if(error.status===403){localStorage.removeItem(CACHE);localStorage.removeItem(SELECTED);this._familyData=null;
    if(retry)return this.loadFamilyPortal({force:true,retry:false});
    this.renderPortalLogin(error.message);return false;
   }
   if(switching && previous){paint(previous);const status=document.getElementById('parent-sync-status');if(status)status.textContent='تعذر تبديل الابن؛ ما زلنا نعرض المتابعة السابقة. حاول مجددًا.';}
   else if(cached){const status=document.getElementById('parent-sync-status');if(status)status.textContent='تعذر الاتصال؛ نعرض آخر بيانات محفوظة. جرّب التحديث.';}
   else this.renderPortalLogin(error.message || 'تعذر فتح متابعة ولي الأمر، حاول مجددًا');return false;
  }
 };
 app.selectFamilyStudent=async function(id){
  if(!this._familyData?.students.some(s=>s.id===id))return false;
  return this.loadFamilyPortal({force:true,studentId:id});
 };
 app.tryParentAccountLogin=async function(identifier,password){
  const phone=String(identifier).replace(/[\s()+.\-]/g,'');
  if(!/^\d{8,15}$/.test(phone))return false;
  let response;
  try{response=await request('login',{phone,password});}
  catch(error){if(error.status===401)return false;throw error;}
  if(window.centrlyApp && window.centrlyApp!==this)return true;
  const previous=savedFamilyToken();
  if(previous)void request('logout',{family_token:previous}).catch(()=>{});
  adoptFamilySession(response.family_token);this._familyMode=true;
  await this.loadFamilyPortal();return true;
 };
 app.loginFamily=async function(phone,password){
  const response=await request('login',{phone,password}),previous=savedFamilyToken();
  if(previous)await request('logout',{family_token:previous});
  adoptFamilySession(response.family_token);return this.loadFamilyPortal();
 };
 app.logoutFamily=function(){
  const token=savedFamilyToken();++revision;clearFamilyDevice();this._familyData=null;
  if(token)void request('logout',{family_token:token}).catch(()=>{
   // Local logout remains immediate; do not silently claim remote revocation offline.
   const alert=document.getElementById('portalLoginAlert');if(alert){alert.hidden=false;alert.textContent='تم الخروج من هذا الجهاز. تعذر إنهاء الجلسة على باقي روابط المعلمين بسبب الاتصال.';}
  });
 };
 window.addEventListener('storage',event=>{
  if(event.key===TOKEN && app._familyData){++revision;localStorage.removeItem(CACHE);app._familyData=null;app.renderPortalLogin('تغيّر متابعة ولي الأمر في نافذة أخرى، سجّل الدخول مجددًا');}
 });
}
export async function redeemFamilyEntry(ticket){
 const arrival=await request('handoff',{ticket});adoptFamilySession(arrival.family_token);return arrival;
}
