var We=Object.defineProperty;var Je=Object.getOwnPropertyDescriptor;var Qe=Object.getOwnPropertyNames;var Ze=Object.prototype.hasOwnProperty;var we=(e,i,r,s)=>{if(i&&typeof i=="object"||typeof i=="function")for(let n of Qe(i))!Ze.call(e,n)&&n!==r&&We(e,n,{get:()=>i[n],enumerable:!(s=Je(i,n))||s.enumerable});return e},xe=(e,i,r)=>(we(e,i,"default"),r&&we(r,i,"default"));import{localize as F}from"/src/i18n/index.js?v=9.99.49";function ee(e=new Date){let i=Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(e).filter(r=>r.type!=="literal").map(r=>[r.type,r.value]));return{date:`${i.year}-${i.month}-${i.day}`,time:`${i.hour}:${i.minute}`}}function u(e){return e==null?"":String(e).replace(/[&<>"']/g,i=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[i])}var J=(e,i=ee().date)=>/^\d{4}-\d{2}-\d{2}$/.test(String(e.due_date||"").slice(0,10))&&String(e.due_date).slice(0,10)<i,te=e=>!!(e.submitted_at||["pending","approved","rejected","submitted"].includes(e.submission_status));function se(e){return J(e)&&!te(e)?F("لم يتم التسليم","Not submitted"):{approved:F("تمت مراجعة الواجب","Homework reviewed"),pending:F("تم التسليم (قيد المراجعة)","Submitted (under review)"),rejected:F("طلب المعلم إعادة الحل","Resubmission requested"),submitted:F("تم التسليم","Submitted")}[e.submission_status]||(te(e)?F("تم التسليم","Submitted"):F("لم يُسلّم بعد","Not submitted yet"))}import{t as D}from"/src/i18n/index.js?v=9.99.49";import{html as Ge,markup as V}from"/src/i18n/index.js?v=9.99.49";import{renderBasicStudentPortal as Ve}from"/src/components/BasicStudentPortalView.js?v=9.99.49";var R=typeof window<"u"&&window.location.hostname||"",Ye=R==="localhost"||R==="127.0.0.1"||R.startsWith("192.168.")||R.startsWith("10.")||/^172\.(1[6-9]|2\d|3[01])\./.test(R)||R.endsWith(".local"),G=typeof window<"u"&&window.__CENTRLY_API_URL__||(Ye?R&&R!=="localhost"&&R!=="127.0.0.1"?`http://${R}:3000/api`:"http://localhost:3000/api":"https://tutoring-backend-production-c8dd.up.railway.app/api"),Q=null;function _e(e,i=30){if(!e)return!0;try{let r=e.split(".");if(r.length!==3)return!1;let n=r[1].replace(/-/g,"+").replace(/_/g,"/"),t=decodeURIComponent(atob(n).split("").map(c=>"%"+("00"+c.charCodeAt(0).toString(16)).slice(-2)).join("")),o=JSON.parse(t);return o.exp?Date.now()>=o.exp*1e3-i*1e3:!1}catch{return!1}}async function le(e=!1){try{let i=typeof localStorage<"u"?localStorage.getItem("centrly_token"):null;if(!e&&i&&!_e(i,60)){let t=typeof localStorage<"u"?localStorage.getItem("centrly_refresh_token"):null,o=typeof localStorage<"u"?localStorage.getItem("centrly_user"):null,c=null;try{c=o?JSON.parse(o):null}catch{}return{token:i,refresh_token:t,user:c}}let r=typeof localStorage<"u"&&localStorage.getItem("centrly_refresh_token")||typeof sessionStorage<"u"&&sessionStorage.getItem("centrly_refresh_token");if(!r)return null;let s=await fetch(`${G}/auth/refresh`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({refresh_token:r})}),n=await s.json().catch(()=>({}));if(s.ok&&n.token){try{if(typeof localStorage<"u"&&(localStorage.setItem("centrly_token",n.token),n.refresh_token&&localStorage.setItem("centrly_refresh_token",n.refresh_token),localStorage.setItem("centrly_logged_in","1"),n.user)){let t=localStorage.getItem("centrly_user"),o=t?JSON.parse(t):{};localStorage.setItem("centrly_user",JSON.stringify({...o,...n.user}))}if(typeof sessionStorage<"u"&&(sessionStorage.setItem("centrly_token",n.token),n.refresh_token&&sessionStorage.setItem("centrly_refresh_token",n.refresh_token),sessionStorage.setItem("centrly_logged_in","1"),n.user)){let t=sessionStorage.getItem("centrly_user"),o=t?JSON.parse(t):{};sessionStorage.setItem("centrly_user",JSON.stringify({...o,...n.user}))}}catch{}return n}if(s.status===401){let t=String(n?.error?.message||n?.message||n?.error||"").toLowerCase();if(t.includes("invalid_refresh_token")||t.includes("already used")||t.includes("token not found")||t.includes("refresh token revoked"))try{typeof localStorage<"u"&&(localStorage.removeItem("centrly_token"),localStorage.removeItem("centrly_refresh_token")),typeof sessionStorage<"u"&&(sessionStorage.removeItem("centrly_token"),sessionStorage.removeItem("centrly_refresh_token"))}catch{}}return null}catch(i){return console.warn("Silent refresh network exception:",i),null}}async function ve(e=!1){return Q&&!e||(Q=(async()=>{try{return typeof navigator<"u"&&navigator.locks&&navigator.locks.request?await navigator.locks.request("centrly_auth_refresh_lock",{timeout:1e4},async()=>await le(e)).catch(i=>(console.warn("[performSilentRefresh] Web Lock fallback:",i),le(e))):await le(e)}finally{Q=null}})()),Q}async function U(e,i={}){if(typeof window<"u"&&window.__CENTRLY_DELEGATED_REQUEST__)return window.__CENTRLY_DELEGATED_REQUEST__(e,i);let r=i.body;r&&typeof r=="object"&&!(r instanceof FormData)&&!(r instanceof Blob)&&(r=JSON.stringify(r));let s={"Content-Type":"application/json",...i.headers};try{if(!(e.includes("/auth/login")||e.includes("/auth/signup")||e.includes("/auth/verify-email")||e.includes("/auth/forgot-password")||e.includes("/auth/reset-password")||e.startsWith("/public/"))){let t=typeof localStorage<"u"&&localStorage.getItem("centrly_token")||typeof sessionStorage<"u"&&sessionStorage.getItem("centrly_token");if((!t||_e(t,15))&&!i._retry){let o=await ve();o&&o.token&&(t=o.token)}t&&!s.Authorization&&!s.authorization&&(s.Authorization=`Bearer ${t}`)}}catch{}try{let n=await fetch(`${G}${e}`,{credentials:"include",...i,headers:s,body:r}),t=await n.json().catch(()=>({}));if(!n.ok&&(e.startsWith("/quizzes")||e.startsWith("/platform"))&&!i._fallbackAttempted)try{let o=await fetch("/api"+e,{credentials:"same-origin",...i,headers:s,body:r,_fallbackAttempted:!0});if(o.ok){let c=await o.json().catch(()=>null);if(c&&c.success)return c}}catch{}if(!n.ok){if(n.status===401&&!(e.includes("/auth/login")||e.includes("/auth/refresh")||e.includes("/auth/signup")||e.startsWith("/public/"))&&!i._retry){let l=await ve(!0);if(l&&l.token){let d={...s,Authorization:`Bearer ${l.token}`};return await U(e,{...i,headers:d,_retry:!0})}}let o=`Request failed with status ${n.status}`;typeof t.error=="string"?o=t.error:t.error&&typeof t.error=="object"?Array.isArray(t.error.details)&&t.error.details.length>0?o=t.error.details.map(m=>m.message||m.field||JSON.stringify(m)).join(" • "):t.error.message&&(o=t.error.message):t.message&&(o=t.message),n.status===401&&(o.includes("token")||o.includes("UNAUTHORIZED")||o.includes("status 401"))&&(o="انتهت صلاحية الجلسة لأسباب أمنية. يرجى تسجيل الدخول مجدداً.");let c=new Error(o);throw t.error&&typeof t.error=="object"&&(t.error.code&&(c.code=t.error.code),t.error.email&&(c.email=t.error.email)),c.status=n.status,c.data=t,c}return t}catch(n){throw console.error(`API Error [${e}]:`,n),n}}import{registerParentPortalActions as mt}from"/src/parentPortal.js?v=9.99.49";import{html as kt}from"/src/i18n/index.js?v=9.99.49";var Xe="centrly_parent_public_brand_v1";function $e(e){try{localStorage.setItem("centrly_portal_entry_role","parent");let i=e?Object.fromEntries(["display_title","theme_preset","custom_primary_color","subdomain"].filter(r=>typeof e[r]=="string").map(r=>[r,e[r]])):null;localStorage.setItem(Xe,JSON.stringify({origin:location.origin,teacher:new URLSearchParams(location.search).get("teacher")||null,presentation:i}))}catch{}}import{html as _,markup as st}from"/src/i18n/index.js?v=9.99.49";async function ke(e,i,r,s=()=>{}){let n=await e("start",{token:i,material_id:r});if(n.submitted)return{submitted:n.result,definition:n.definition,answers:n.answers||{},materialId:n.material_id};if(!n.attempt_id||!n.definition?.questions?.length||!Number.isFinite(Date.parse(n.expires_at))||!Number.isFinite(Date.parse(n.server_now)))throw new Error("تعذر بدء الامتحان؛ حدّث الصفحة وحاول مجددًا");let t=()=>globalThis.performance.now(),o=t()+Math.max(0,Date.parse(n.expires_at)-Date.parse(n.server_now)),c=n.revision,m=!1,l=null,d=null,f=null,h=!1,a=!1,g=0,$={...n.answers},y={id:n.attempt_id,materialId:n.material_id,definition:{...n.definition,questions:n.definition.questions.map((w,x)=>({...w,id:String(w.id??x)}))},answers:$,remaining:()=>Math.max(0,Math.ceil((o-t())/1e3)),setAnswer(w,x){return h||a||y.remaining()<=0?!1:($[w]=x,m=!0,s("saving"),clearTimeout(f),f=setTimeout(()=>{y.flush().catch(()=>{})},700),!0)},flush(){return h?Promise.reject(new Error("انتهت جلسة الامتحان")):d||(clearTimeout(f),d=(async()=>{for(;(m||l)&&y.remaining()>0;){l||(l={token:i,attempt_id:y.id,answers:JSON.parse(JSON.stringify($)),revision:c},m=!1);try{let w=await e("save",l);if(w.submitted){y.submitted=w.result,l=null,m=!1,a=!0,s("submitted");return}c=w.revision,l=null,g=0,s(m?"saving":"saved")}catch(w){throw s("error",w.message),!h&&!a&&(!w.status||w.status>=500)&&(clearTimeout(f),f=setTimeout(()=>{y.flush().catch(()=>{})},Math.min(3e4,2e3*2**g++))),w}}})().finally(()=>{d=null}),d)},async submit(w={}){if(a=!0,clearTimeout(f),await y.flush(),y.submitted)return y.submitted;let x=await e("submit",{token:i,material_id:y.materialId,answers:{...$},...w});if(x.success!==!0)throw new Error("تعذر تأكيد التسليم؛ حاول مجددًا");return y.submitted=x,y.dispose(),x},dispose(){h=!0,a=!0,clearTimeout(f)}};return y}import{html as Ce}from"/src/i18n/index.js?v=9.99.49";import{html as Se,markup as Ae}from"/src/i18n/index.js?v=9.99.49";function Ke(e,i){return[i,e.student?.tenant_id||"",e.student?.id||""].join(":")}var Ee=e=>JSON.stringify([e.id,e.published_at,e.title,e.body]);function Pe(e){try{return new Set(JSON.parse(localStorage.getItem("centrly_notice_seen:"+e)||"[]"))}catch{return new Set}}var et=e=>e.preferences?.show_announcements===!1?[]:e.announcements||[];function Te(e,i,{button:r=!0}={}){if(e.preferences?.show_announcements===!1)return"";let s=[...et(e)].sort((n,t)=>(Date.parse(t.published_at)||0)-(Date.parse(n.published_at)||0));return`<portal-notifications data-scope="${u(Ke(e,i))}" data-items="${u(JSON.stringify(s))}" ${r?"show-button":""}></portal-notifications>`}globalThis.customElements&&!customElements.get("portal-notifications")&&customElements.define("portal-notifications",class extends HTMLElement{connectedCallback(){if(this.__centrlyLocaleReconnect){delete this.__centrlyLocaleReconnect;return}this.rows=JSON.parse(this.dataset.items||"[]"),this.render()}updateBadge(){let e=Pe(this.dataset.scope),i=this.rows.filter(r=>!e.has(Ee(r))).length;for(let r of document.querySelectorAll("[data-notice-scope]"))if(r.dataset.noticeScope===this.dataset.scope){let s=r.querySelector("[data-notice-count]");s&&(s.textContent=i,s.style.display=i?"":"none")}}render(){let e=this.rows[0];if(!e){this.innerHTML=this.hasAttribute("show-button")?Ae('<button type="button" style="min-height:44px">التنبيهات</button>'):"",this.querySelector("button")?.addEventListener("click",()=>this.open());return}this.innerHTML=Se`<style>portal-notifications{display:block;min-width:0}portal-notifications .pn-banner{background:#eff6ff;border:1px solid #93c5fd;border-inline-start:5px solid #2563eb;padding:16px;border-radius:14px;color:#173765;display:grid;gap:8px;overflow-wrap:anywhere}portal-notifications .pn-banner p{white-space:pre-wrap;margin:0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}portal-notifications button{font:inherit;cursor:pointer;min-height:44px;border:1px solid #93c5fd;background:white;color:#173765;border-radius:10px;padding:8px 12px;width:fit-content}portal-notifications dialog{font:inherit;direction:rtl;box-sizing:border-box;width:min(620px,calc(100vw - 24px));max-height:85dvh;overflow:auto;border:1px solid #cbd5e1;border-radius:18px;padding:20px;color:#0f172a;background:white}portal-notifications dialog::backdrop{background:#0f172a80}portal-notifications article{border-bottom:1px solid #e2e8f0;padding:16px 0}portal-notifications article p{white-space:pre-wrap;line-height:1.8;overflow-wrap:anywhere}portal-notifications button:focus-visible{outline:3px solid #2563eb;outline-offset:2px}</style><aside class="pn-banner" aria-label="آخر إعلان من المعلم"><strong>${u(e.title)}</strong><p>${u(e.body)}</p><button type="button" data-notice-scope="${u(this.dataset.scope)}">عرض التنبيهات <span data-notice-count style="background:#dc2626;color:white;border-radius:20px;padding:1px 6px"></span></button></aside>`,this.querySelector("button").onclick=()=>this.open(),this.updateBadge()}open(){if(this.querySelector("dialog"))return;let e=document.createElement("dialog");e.setAttribute("aria-label","تنبيهات المعلم"),e.innerHTML=Se`<header style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h2 style="font-size:20px;margin:0">تنبيهات المعلم</h2><button type="button" aria-label="إغلاق التنبيهات">إغلاق</button></header>${this.rows.length?"":Ae("<p>لا توجد تنبيهات حاليًا.</p>")}${this.rows.map(i=>`<article><strong>${u(i.title)}</strong><p>${u(i.body)}</p></article>`).join("")}`,this.append(e),e.querySelector("button").onclick=()=>e.close(),e.addEventListener("close",()=>{e.remove(),this.querySelector("button")?.focus()}),e.showModal();try{let i=Pe(this.dataset.scope);for(let r of this.rows)i.add(Ee(r));localStorage.setItem("centrly_notice_seen:"+this.dataset.scope,JSON.stringify([...i].slice(-500)))}catch{}this.updateBadge()}});typeof window<"u"&&(window.openPortalNotifications=e=>{for(let i of document.querySelectorAll("portal-notifications"))if(i.dataset.scope===e.dataset.noticeScope){i.open();return}});function Ie(e={},i="student",{showRank:r=!0,showContact:s=!1,showWelcome:n=!0}={}){let t=e.preferences||{},o=e.summary||{},c=[];n&&t.welcome_message&&c.push(`<section style="white-space:pre-wrap;line-height:1.8;padding:18px">${u(t.welcome_message)}</section>`);let m=(l,d)=>`<section style="border:1px solid var(--centrly-line,#e2e8f0);border-radius:16px;background:var(--centrly-surface,#fff);padding:18px;color:var(--centrly-ink,#0f172a);min-width:0;overflow-wrap:anywhere"><h3 style="font-size:1rem;margin:0 0 .6rem">${l}</h3>${d}</section>`;if(r&&(i==="parent"?t.show_parent_rank===!0:t.show_student_rank!==!1)&&Object.hasOwn(o,"student_rank")&&c.push(m(i==="parent"?"ترتيب ابنك في المجموعة":"ترتيبك في المجموعة",Ce`<p style="margin:0">${Number.isInteger(o.student_rank)&&o.student_rank>0?`المركز ${Number(o.student_rank)} من ${Number(o.group_size)} طالبًا`:"يظهر الترتيب بعد رصد الحضور والدرجات"} · هذا الشهر</p>`)),i==="student"&&t.show_student_leaderboard===!0&&Array.isArray(e.leaderboard?.entries)&&e.leaderboard.entries.length&&c.push(m("أوائل المجموعة هذا الشهر",`<ol style="list-style:none;padding:0;margin:0;display:grid;gap:.6rem">${e.leaderboard.entries.map(l=>`<li style="display:flex;gap:.75rem;align-items:center"><strong style="min-width:32px">${Number(l.position)}</strong><span>${u(l.name)}</span></li>`).join("")}</ol>`)),t.show_upcoming_sessions!==!1&&e.upcoming_sessions?.length&&c.push(m("الحصص القادمة",e.upcoming_sessions.map(l=>`<p style="margin:.5rem 0">${u(l.group_name)} · ${u(l.session_date)} ${l.start_time?"· "+u(String(l.start_time).slice(0,5)):""}</p>`).join(""))),c.unshift(Te(e,i)),s&&t.show_teacher_contact!==!1){let l=String(e.teacher_phone||e.student?.teacher_phone||"").replace(/\D/g,"");/^01\d{9}$/.test(l)&&(l="2"+l),/^\d{10,15}$/.test(l)&&c.push(m("التواصل مع المعلم",Ce`<a href="https://wa.me/${l}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;min-height:44px">تواصل عبر واتساب</a>`))}return c.length?`<div data-portal-home-summary style="display:grid;gap:14px;margin:16px 0">${c.join("")}</div>`:""}function b(e,i=18,r="currentColor",s=""){let n=i,t=r,o=s?`class="${s}"`:"";return{bell:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>`,mail:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>`,sessions:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,calendar:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,dashboard:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>`,center:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M3 21h18"/><path d="M5 21V7l8-4 8 4v14"/><path d="M9 10h2"/><path d="M9 14h2"/><path d="M9 18h2"/><path d="M15 10h2"/><path d="M15 14h2"/><path d="M15 18h2"/></svg>`,groups:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,students:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,cards:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><rect x="2" y="4" width="20" height="16" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="6" y1="15" x2="10" y2="15"/></svg>`,reports:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,risk:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,whatsapp:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,billing:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>`,activity:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,assistants:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 11l-3 3-1.5-1.5"/></svg>`,teachers:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,homework:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,book:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,file:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,add:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,edit:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,delete:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,print:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,printer:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,download:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,search:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,check:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><polyline points="20 6 9 17 4 12"/></svg>`,close:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,refresh:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,send:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,clock:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,note:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`,menu:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,camera:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,barcode:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M3 5v14M6 5v14M9 5v14M12 5v14M15 5v14M18 5v14M21 5v14"/></svg>`,info:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,gear:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,eye:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="13" r="3"/></svg>`,eyeOff:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`,lock:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,unlock:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>`,materials:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><line x1="9" y1="7" x2="16" y2="7"/><line x1="9" y1="11" x2="14" y2="11"/></svg>`,video:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>`,link:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,upload:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,plus:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,copy:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,lightbulb:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><line x1="9" y1="18" x2="15" y2="18"/><line x1="10" y1="22" x2="14" y2="22"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14"/></svg>`,gradCap:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 2 3 3 6 3s6-1 6-3v-5"/></svg>`,alertTriangle:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,inbox:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>`,chart:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,sun:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,moon:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,chevronDown:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><polyline points="6 9 12 15 18 9"/></svg>`,chevronUp:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><polyline points="18 15 12 9 6 15"/></svg>`,crown:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14v2H5v-2z"/></svg>`,globe:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,archive:`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${o}><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>`,dotSuccess:'<svg width="8" height="8" viewBox="0 0 8 8"><circle cx="4" cy="4" r="4" fill="#10b981"/></svg>',dotWarning:'<svg width="8" height="8" viewBox="0 0 8 8"><circle cx="4" cy="4" r="4" fill="#f59e0b"/></svg>',dotDanger:'<svg width="8" height="8" viewBox="0 0 8 8"><circle cx="4" cy="4" r="4" fill="#ef4444"/></svg>',dotNeutral:'<svg width="8" height="8" viewBox="0 0 8 8"><circle cx="4" cy="4" r="4" fill="#64748b"/></svg>'}[e]||""}var tt=["212222","222122","222221","121223","121322","131222","122213","122312","132212","221213","221312","231212","112232","122132","122231","113222","123122","123221","223211","221132","221231","213212","223112","312131","311222","321122","321221","312212","322112","322211","212123","212321","232121","111323","131123","131321","112313","132113","132311","211313","231113","231311","112133","112331","132131","113123","113321","133121","313121","211331","231131","213113","213311","213131","311123","311321","331121","312113","312311","332111","314111","221411","431111","111224","111422","121124","121421","141122","141221","112214","112412","122114","122411","142112","142211","241211","221114","413111","241112","134111","111242","121142","121241","114212","124112","124211","411212","421112","421211","212141","214121","412121","111143","111341","131141","114113","114311","411113","411311","113141","114131","311141","411131","211412","211214","211232","2331112"];function ze(e){let i=String(e||"").trim();i||(i="0000");let r=[104],s=104;for(let t=0;t<i.length;t++){let o=i.charCodeAt(t)-32,c=o>=0&&o<=94?o:0;r.push(c),s+=c*(t+1)}r.push(s%103),r.push(106);let n="";for(let t of r)n+=tt[t];return{codes:r,patternStr:n,cleanText:i}}function Be(e,i={}){let r=i.height||80,s=i.quietZone!==void 0?i.quietZone:10,n=i.unitWidth||2.5,{patternStr:t}=ze(e),o=[],c=s;for(let l=0;l<t.length;l++){let d=parseInt(t[l],10);l%2===0&&o.push('<rect x="'+(c*n).toFixed(1)+'" y="0" width="'+(d*n).toFixed(1)+'" height="'+r+'" fill="#000000"/>'),c+=d}c+=s;let m=(c*n).toFixed(1);return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+m+" "+r+'" style="width: 100%; max-width: 100%; height: '+r+'px; display: block; shape-rendering: crispEdges;"><rect width="'+m+'" height="'+r+'" fill="#ffffff"/>'+o.join("")+"</svg>"}function de(e){let i=String(e||"").trim();return!i||i==="معلم المادة"||i==="أستاذ المادة"?"معلم المادة":(i=i.replace(/\s*[-–—|]\s*(منظومة|منظر|سنترلي|أكاديمية|سنتر|منصه|منصة).*/i,"").replace(/\s*[-–—|]\s*.*منظومة.*/i,"").trim(),i||e||"معلم المادة")}function ce(e={},i={}){let r=e.student_code||e.code||"—",s=e.name||"طالب",n=(e.group_name||e.group||"").trim(),t=(e.subject_name||e.subject||"").trim();(t.includes("مجموع")||t===n)&&(t="");let o=e.teacher_name||i.teacherName||e.center_name||"معلم المادة",c=de(o),m=Be(r,{height:50,unitWidth:2.2}),l=u(JSON.stringify(e));return`
    <div class="student-attendance-pass" style="direction: rtl; font-family: 'Cairo', system-ui, -apple-system, sans-serif; width: 100%; max-width: 420px; margin: 0 auto; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 16px; padding: 1.25rem 1.25rem 1rem; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05); box-sizing: border-box;">

      <!-- Top Screenshot Banner Note -->
      <div style="background: #fef3c7; border: 1.5px dashed #f59e0b; border-radius: 12px; padding: 0.65rem 0.85rem; margin-bottom: 1.15rem; display: flex; align-items: center; justify-content: center; gap: 0.5rem; text-align: center;">
        <span style="font-size: 1.25rem; flex-shrink: 0;">📸</span>
        <div style="font-size: 0.84rem; font-weight: 800; color: #92400e; line-height: 1.45;">
          احفظ هذه الشاشة (سكرين شوت) للدخول بها إلى الدرس
        </div>
      </div>

      <!-- Student Name -->
      <div style="text-align: center; margin-bottom: 0.75rem;">
        <div style="font-size: 0.75rem; font-weight: 700; color: #64748b; margin-bottom: 0.2rem;">اسم الطالب</div>
        <div style="font-family: 'Cairo', 'Changa', sans-serif; font-size: 1.45rem; font-weight: 900; color: #0f172a; line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
          ${u(s)}
        </div>
      </div>

      <!-- Student Code Badge -->
      <div style="display: flex; justify-content: center; margin-bottom: 1rem;">
        <div style="background: #f1f5f9; border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 0.35rem 1.25rem; display: inline-flex; align-items: center; gap: 0.6rem;">
          <span style="font-size: 0.82rem; font-weight: 700; color: #475569;">كود الطالب:</span>
          <span style="font-family: monospace; font-size: 1.4rem; font-weight: 900; color: #1e3a8a; letter-spacing: 1px;">${u(r)}</span>
        </div>
      </div>

      <!-- High-Contrast Clean Barcode Box -->
      <div style="background: #ffffff; border: 2px solid #0f172a; border-radius: 12px; padding: 0.85rem 0.6rem 0.65rem; margin-bottom: 1rem; display: flex; flex-direction: column; align-items: center; justify-content: center; overflow: hidden;">
        <div style="font-size: 0.72rem; font-weight: 700; color: #64748b; margin-bottom: 0.45rem;">امسح الباركود لتسجيل الحضور</div>
        <div style="width: 100%; display: flex; justify-content: center; overflow: hidden;">
          ${m}
        </div>
      </div>

      <!-- Teacher & Group Info Strip -->
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.6rem 0.85rem; margin-bottom: 1rem; display: flex; justify-content: space-around; align-items: center; font-size: 0.8rem; color: #334155; flex-wrap: wrap; gap: 0.5rem; text-align: center;">
        <div>
          <span style="color: #64748b;">المدرّس:</span>
          <strong style="color: #0f172a; margin-right: 0.25rem;">${u(c)}</strong>
        </div>
        ${t?`
          <div>
            <span style="color: #64748b;">المادة:</span>
            <strong style="color: #0f172a; margin-right: 0.25rem;">${u(t)}</strong>
          </div>
        `:""}
        <div>
          <span style="color: #64748b;">المجموعة:</span>
          <strong style="color: #0f172a; margin-right: 0.25rem;">${u(n||"عامة")}</strong>
        </div>
      </div>

      <!-- Action Buttons (Fullscreen / Download) -->
      <div style="display: flex; gap: 0.5rem; justify-content: center;">
        <button type="button"
          onclick="window.centrlyBarcodeCard && window.centrlyBarcodeCard.openFullscreen ? window.centrlyBarcodeCard.openFullscreen(${l}) : null"
          class="btn btn-secondary btn-sm"
          style="flex: 1; font-weight: 700; font-size: 0.78rem; display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; padding: 0.55rem 0.75rem; border-radius: 8px;">
          ${b("expand",14)}
          <span>تكبير للشاشة</span>
        </button>

        <button type="button"
          onclick="window.centrlyBarcodeCard && window.centrlyBarcodeCard.downloadCardPng ? window.centrlyBarcodeCard.downloadCardPng(${l}) : null"
          class="btn btn-sm"
          style="flex: 1; background-color: #2563eb; color: #ffffff; font-weight: 800; font-size: 0.78rem; border: none; display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; padding: 0.55rem 0.75rem; border-radius: 8px; cursor: pointer;">
          ${b("download",14,"#ffffff")}
          <span>حفظ الباركود (صورة)</span>
        </button>
      </div>

    </div>
  `}function pe(e={},i={}){let r=e.student_code||e.code||"0000",s=e.name||"طالب",n=(e.group_name||e.group||"").trim(),t=(e.subject_name||e.subject||"").trim(),o=e.teacher_name||i.teacherName||e.center_name||"معلم المادة",c=de(o),m="المجموعة",l=n||"المجموعة الدراسية";t&&n&&t!==n?l=`${n} • المادة: ${t}`:t&&!n&&(m="المادة",l=t);let d=document.createElement("canvas"),f=1200,h=757;d.width=f,d.height=h;let a=d.getContext("2d");if(!a)return;a.fillStyle="#172D70",a.fillRect(0,0,f,h),a.strokeStyle="#2949BA",a.lineWidth=8,a.roundRect?(a.beginPath(),a.roundRect(4,4,f-8,h-8,30),a.stroke()):a.strokeRect(4,4,f-8,h-8),a.fillStyle="#2949BA",a.fillRect(0,0,f,140),a.fillStyle="#E7A330",a.fillRect(0,140,f,8),a.direction="rtl",a.textAlign="right",a.font="bold 50px Cairo, Tahoma, sans-serif",a.fillStyle="#ffffff",a.fillText("سنتر",f-60,90);let g=a.measureText("سنتر").width;a.fillStyle="#E7A330",a.fillText("لـ",f-60-g+4,90);let $=a.measureText("لـ").width;a.fillStyle="#ffffff",a.fillText("ي",f-60-g-$+8,90),a.fillStyle="#E7A330",a.fillRect(f-60-80,106,80,5),a.direction="ltr",a.textAlign="left",a.fillStyle="#ffffff",a.font="bold 26px Cairo, Tahoma, sans-serif",a.fillText("بطاقة حضور الطالب",60,75),a.fillStyle="#E8EDFF",a.font="bold 15px monospace",a.fillText("STUDENT ID",60,105),a.direction="rtl",a.textAlign="right",a.fillStyle="#E8EDFF",a.font="bold 20px Cairo, Tahoma, sans-serif",a.fillText("اسم الطالب",f-60,195),a.fillStyle="#ffffff",a.font="bold 42px Cairo, Tahoma, sans-serif",a.fillText(s,f-60,248);let y=60,w=275,x=f-120,S=92;a.fillStyle="#1f3688",a.roundRect?(a.beginPath(),a.roundRect(y,w,x,S,12),a.fill(),a.strokeStyle="#2e4ebd",a.lineWidth=2,a.stroke()):a.fillRect(y,w,x,S),a.direction="rtl",a.textAlign="right",a.font="bold 21px Cairo, Tahoma, sans-serif",a.fillStyle="#E7A330",a.fillText("المدرّس: ",f-90,w+35);let v=a.measureText("المدرّس: ").width;a.fillStyle="#ffffff",a.fillText(c,f-90-v,w+35),a.fillStyle="#E7A330",a.fillText(`${m}: `,f-90,w+72);let E=a.measureText(`${m}: `).width;a.fillStyle="#ffffff",a.fillText(l,f-90-E,w+72);let A=60,P=385,p=f-120,k=265;a.fillStyle="#ffffff",a.roundRect?(a.beginPath(),a.roundRect(A,P,p,k,16),a.fill()):a.fillRect(A,P,p,k),a.direction="rtl",a.textAlign="center",a.fillStyle="#475569",a.font="bold 18px Cairo, Tahoma, sans-serif";let I=A+(p-250)/2;a.fillText("امسح الباركود لتسجيل الحضور",I,P+38);let{patternStr:B}=ze(r),H=150,O=P+55,M=20;for(let j=0;j<B.length;j++)M+=parseInt(B[j],10);let T=p-320,z=Math.min(8,Math.max(3.5,T/M)),Z=M*z,ae=A+40+(T-Z)/2+10*z;a.fillStyle="#000000";let Y=ae;for(let j=0;j<B.length;j++){let q=parseInt(B[j],10)*z;j%2===0&&a.fillRect(Math.round(Y),O,Math.round(q),H),Y+=q}let N=200,ye=k-30,X=A+p-N-15,K=P+15;a.fillStyle="#E7A330",a.roundRect?(a.beginPath(),a.roundRect(X,K,N,ye,12),a.fill()):a.fillRect(X,K,N,ye),a.direction="rtl",a.textAlign="center",a.fillStyle="#0f172a",a.font="bold 20px Cairo, Tahoma, sans-serif",a.fillText("رقم الطالب",X+N/2,K+55),a.direction="ltr",a.fillStyle="#020617",a.font="bold 44px Changa, monospace",a.fillText(r,X+N/2,K+130),a.fillStyle="#122359",a.fillRect(0,h-52,f,52),a.direction="rtl",a.textAlign="center",a.fillStyle="#cbd5e1",a.font="bold 18px Cairo, Tahoma, sans-serif",a.fillText("مخصصة للحضور — استخدمها في بداية كل حصة",f/2,h-20);try{let j=d.toDataURL("image/png"),q=document.createElement("a");q.href=j;let be=s.replace(/[\s\/\\?%*:|"<>]/g,"_");q.download="كارت_حضور_"+be+"_"+r+".png",document.body.appendChild(q),q.click(),document.body.removeChild(q)}catch(j){console.error("Failed to export student card canvas:",j)}}function me(e={}){let i=e.student_code||e.code||"0000",r=e.name||"طالب",s=(e.group_name||e.group||"").trim(),n=(e.subject_name||e.subject||"").trim(),t=e.teacher_name||e.center_name||"معلم المادة",o=de(t),c="المجموعة",m=s||"المجموعة الدراسية";n&&s&&n!==s?m=`${s} • المادة: ${n}`:n&&!s&&(c="المادة",m=n);let l="centrly-barcode-fullscreen-modal",d=document.getElementById(l);d&&d.remove();let f=Be(i,{height:110,unitWidth:3.2}),h=u(JSON.stringify(e)),a=document.createElement("div");a.id=l,a.style.cssText=`
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: rgba(15, 23, 42, 0.96);
    backdrop-filter: blur(8px);
    z-index: 99999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.5rem;
    direction: rtl;
    font-family: 'Cairo', system-ui, sans-serif;
  `,a.innerHTML=`
    <div style="
      background: #172D70;
      border: 2px solid #2949BA;
      border-radius: 1.25rem;
      max-width: 520px;
      width: 100%;
      overflow: hidden;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
      position: relative;
    ">
      <!-- Header Bar -->
      <div style="background-color: #2949BA; padding: 1rem 1.25rem; display: flex; justify-content: space-between; align-items: center; border-bottom: 3.5px solid #E7A330;">
        <div style="font-family: 'Changa', 'Cairo', sans-serif; font-size: 1.5rem; font-weight: 900; color: #ffffff;">
          <span>سنتر</span><span style="color: #E7A330;">لـ</span><span>ي</span>
        </div>
        <button onclick="document.getElementById('${l}').remove()" style="
          background: rgba(255, 255, 255, 0.15);
          border: none;
          border-radius: 50%;
          width: 34px;
          height: 34px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: #ffffff;
        ">
          ${b("close",18,"#ffffff")}
        </button>
      </div>

      <div style="padding: 1.25rem 1.5rem; text-align: center;">
        <h3 style="font-size: 1.4rem; font-weight: 900; color: #ffffff; margin: 0 0 0.35rem 0;">
          ${u(r)}
        </h3>

        <div style="display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.85rem; color: #E8EDFF; margin-bottom: 1.25rem;">
          <div>المعلم: <b style="color: #E7A330;">${u(o)}</b></div>
          <div>${u(c)}: <b style="color: #E7A330;">${u(m)}</b></div>
        </div>

        <!-- High-Contrast Barcode White Panel -->
        <div style="
          background: #ffffff;
          border-radius: 1rem;
          padding: 1.5rem 1rem;
          margin-bottom: 1rem;
        ">
          <div style="width: 100%; overflow: hidden; display: flex; justify-content: center; align-items: center;">
            ${f}
          </div>
          <div style="font-family: 'Changa', monospace; font-size: 1.6rem; font-weight: 900; letter-spacing: 4px; color: #172D70; margin-top: 0.75rem; direction: ltr;">
            ${u(i)}
          </div>
        </div>

        <div style="font-size: 0.82rem; font-weight: 700; color: #4ade80; margin-bottom: 1.25rem;">
          ارفع سطوع شاشة الهاتف لتسهيل المسح الضوئي عند مدخل القاعة
        </div>

        <div style="display: flex; gap: 0.75rem; justify-content: center;">
          <button onclick="window.centrlyBarcodeCard.downloadCardPng(${h})" style="
            background-color: #E7A330;
            color: #0f172a;
            border: none;
            padding: 0.65rem 1.25rem;
            border-radius: 0.65rem;
            font-weight: 800;
            font-family: inherit;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 0.4rem;
          ">
            ${b("download",16,"#0f172a")}
            <span>حفظ الصورة في الهاتف</span>
          </button>

          <button onclick="document.getElementById('${l}').remove()" style="
            background: rgba(255, 255, 255, 0.15);
            color: #ffffff;
            border: 1px solid rgba(255, 255, 255, 0.3);
            padding: 0.65rem 1.25rem;
            border-radius: 0.65rem;
            font-weight: 800;
            font-family: inherit;
            cursor: pointer;
          ">
            إغلاق
          </button>
        </div>
      </div>

      <!-- Footer strip -->
      <div style="background-color: #122359; color: #cbd5e1; font-size: 0.65rem; font-weight: 700; text-align: center; padding: 0.35rem;">
        مخصصة للحضور — استخدمها في بداية كل حصة
      </div>
    </div>
  `,document.body.appendChild(a)}typeof window<"u"&&(window.centrlyBarcodeCard={downloadCardPng:pe,openFullscreen:me,renderAttendancePass:ce});import{html as nt}from"/src/i18n/index.js?v=9.99.49";function Me(){return nt`
    <style>
      @keyframes portalPulseBlue {
        0%, 100% {
          box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.4), 0 4px 16px rgba(37, 99, 235, 0.25) !important;
          outline: 3px solid #2563eb !important;
        }
        50% {
          box-shadow: 0 0 0 10px rgba(37, 99, 235, 0.15), 0 8px 24px rgba(37, 99, 235, 0.35) !important;
          outline: 3.5px solid #1d4ed8 !important;
        }
      }
      .portal-spotlight-target {
        position: relative !important;
        z-index: 99995 !important;
        outline: 3.5px solid #2563eb !important;
        outline-offset: 3px !important;
        border-radius: 10px !important;
        animation: portalPulseBlue 1.8s infinite !important;
        transition: all 0.2s ease-in-out !important;
      }
    </style>

    <!-- Ultra-light non-blurry backdrop: leaves the entire page, buttons, and text 100% sharp and visible -->
    <div id="student-spotlight-backdrop" onclick="window.nextStudentPortalTourStep()" title="اضغط لمتابعة الشرح"
      style="display: none; position: fixed; inset: 0; z-index: 99990; background: rgba(15, 23, 42, 0.08); cursor: pointer; transition: opacity 0.25s ease;">
    </div>

    <!-- Compact Floating Coachmark Card ("خانة صغيرة") -->
    <div id="student-spotlight-popover"
      style="display: none; position: fixed; z-index: 99999; width: min(315px, calc(100vw - 24px)); max-height: calc(100vh - 20px); overflow-y: auto; background: #ffffff; border-radius: 1rem; padding: 1rem; box-shadow: 0 12px 30px rgba(0, 0, 0, 0.2), 0 4px 10px rgba(0, 0, 0, 0.08); border: 2.5px solid #2563eb; direction: rtl; font-family: system-ui, -apple-system, sans-serif; box-sizing: border-box; transition: top 0.2s ease-out, left 0.2s ease-out;">

      <!-- Pointing Arrow (points directly towards target button) -->
      <div id="student-spotlight-arrow" style="position: absolute; width: 0; height: 0;"></div>

      <!-- Header: Step badge, progress dots, and close button -->
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.6rem; gap: 0.5rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <span id="student-spotlight-badge" style="background: #eff6ff; color: #1d4ed8; font-size: 0.76rem; font-weight: 800; padding: 0.2rem 0.55rem; border-radius: 9999px; border: 1px solid #bfdbfe; white-space: nowrap;">
            الخطوة 1 من 5
          </span>
          <div id="student-spotlight-dots" style="display: flex; gap: 4px; align-items: center;"></div>
        </div>
        <button type="button" onclick="window.closeStudentPortalTour(true)"
          style="background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 0.4rem; padding: 0.2rem 0.5rem; font-size: 0.74rem; font-weight: 700; color: #64748b; cursor: pointer; display: flex; align-items: center; gap: 0.25rem;"
          onmouseover="this.style.color='#0f172a'; this.style.borderColor='#cbd5e1'" onmouseout="this.style.color='#64748b'; this.style.borderColor='#e2e8f0'">
          <span>تخطي</span>
          ${b("close",11,"#64748b")}
        </button>
      </div>

      <!-- Title & Explanation (Clean, elderly-friendly Arabic typography) -->
      <div style="margin-bottom: 0.85rem;">
        <h4 id="student-spotlight-title" style="font-size: 1.05rem; font-weight: 900; color: #0f172a; margin: 0 0 0.4rem 0; line-height: 1.35; display: flex; align-items: center; gap: 0.4rem;">
          عنوان الزر
        </h4>
        <p id="student-spotlight-desc" style="font-size: 0.88rem; color: #334155; line-height: 1.6; margin: 0; font-weight: 500;">
          شرح الزر وكيفية استخدامه...
        </p>
      </div>

      <!-- Footer Navigation Buttons -->
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; padding-top: 0.65rem; border-top: 1px solid #f1f5f9;">
        <button type="button" id="student-spotlight-prev-btn" onclick="window.prevStudentPortalTourStep()"
          style="display: none; background: #f8fafc; border: 1px solid #cbd5e1; color: #475569; padding: 0.45rem 0.85rem; border-radius: 0.55rem; font-size: 0.8rem; font-weight: 700; cursor: pointer;">
          السابق
        </button>
        <button type="button" id="student-spotlight-next-btn" onclick="window.nextStudentPortalTourStep()"
          style="width: 100%; background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); color: #ffffff; border: none; padding: 0.55rem 1rem; border-radius: 0.65rem; font-size: 0.85rem; font-weight: 800; cursor: pointer; box-shadow: 0 4px 10px rgba(37, 99, 235, 0.25); display: flex; align-items: center; justify-content: center; gap: 0.35rem;">
          <span>التالي</span>
          <span>←</span>
        </button>
      </div>

    </div>
  `}function W(e,i,r,s,n="student"){if(!e||!i||!r)return;let t=window.innerHeight,o=window.innerWidth;try{e.scrollIntoView({behavior:"smooth",block:"center",inline:"center"})}catch{try{e.scrollIntoView(!0)}catch{}}setTimeout(()=>{let c=e.getBoundingClientRect(),m=Math.min(315,o-24);i.style.display="block",i.style.width=m+"px",i.style.transform="none";let l=i.offsetHeight||190,d=12,f=t-c.bottom,h=c.top,a=0,g=!0;f>=l+d+10?(a=c.bottom+d,g=!0):h>=l+d+10?(a=c.top-l-d,g=!1):f>=h?(a=t-l-12,g=!0):(a=12,g=!1);let $=10,y=Math.max($,t-l-10);a=Math.max($,Math.min(a,y));let w=c.left+c.width/2-m/2,x=10,S=Math.max(x,o-m-10);w=Math.max(x,Math.min(w,S)),i.style.top=a+"px",i.style.left=w+"px";let E=Math.max(16,Math.min(c.left+c.width/2,o-16))-w-9;E=Math.max(16,Math.min(E,m-34)),g?r.style.cssText=`
        position: absolute;
        top: -9px;
        left: ${E}px;
        width: 0;
        height: 0;
        border-left: 9px solid transparent;
        border-right: 9px solid transparent;
        border-bottom: 9px solid ${s};
        display: block;
      `:r.style.cssText=`
        position: absolute;
        bottom: -9px;
        left: ${E}px;
        width: 0;
        height: 0;
        border-left: 9px solid transparent;
        border-right: 9px solid transparent;
        border-top: 9px solid ${s};
        display: block;
      `},100)}function je(e,i,r="#2563eb"){let s="";for(let n=0;n<e;n++){let t=n===i;s+=`<span style="display:inline-block; width:${t?"12px":"5px"}; height:5px; border-radius:9999px; background:${t?r:"#cbd5e1"}; transition:all 0.2s ease;"></span>`}return s}if(typeof window<"u"){let i=function(l){let d=[];l&&d.push(String(l).trim().toLowerCase()),typeof window<"u"&&window._centrlyCurrentStudentId&&d.push(String(window._centrlyCurrentStudentId).trim().toLowerCase()),typeof window<"u"&&window._centrlyCurrentParentId&&d.push(String(window._centrlyCurrentParentId).trim().toLowerCase());try{if(typeof localStorage<"u"){let f=localStorage.getItem("centrly_portal_last_id");f&&d.push(String(f).trim().toLowerCase())}}catch{}return Array.from(new Set(d.filter(Boolean)))},r=function(l){try{if(typeof localStorage>"u")return!1;if(localStorage.getItem("centrly_tour_v6_student_completed")==="true")return!0;for(let d of l)if(localStorage.getItem(`centrly_tour_seen_student_${d}`)==="true")return!0}catch{}return!1},s=function(l){try{if(typeof localStorage>"u")return;localStorage.setItem("centrly_tour_v6_student_completed","true");for(let d of l)localStorage.setItem(`centrly_tour_seen_student_${d}`,"true")}catch{}},t=function(l){let d=[];l&&d.push(String(l).trim().toLowerCase()),typeof window<"u"&&window._centrlyCurrentParentId&&d.push(String(window._centrlyCurrentParentId).trim().toLowerCase()),typeof window<"u"&&window._centrlyCurrentStudentId&&d.push(String(window._centrlyCurrentStudentId).trim().toLowerCase());try{if(typeof localStorage<"u"){let f=localStorage.getItem("centrly_portal_last_id");f&&d.push(String(f).trim().toLowerCase())}}catch{}return Array.from(new Set(d.filter(Boolean)))},o=function(l){try{if(typeof localStorage>"u")return!1;if(localStorage.getItem("centrly_tour_v6_parent_completed")==="true")return!0;for(let d of l)if(localStorage.getItem(`centrly_tour_seen_parent_${d}`)==="true")return!0}catch{}return!1},c=function(l){try{if(typeof localStorage>"u")return;localStorage.setItem("centrly_tour_v6_parent_completed","true");for(let d of l)localStorage.setItem(`centrly_tour_seen_parent_${d}`,"true")}catch{}};window._studentSpotlightIndex=0,window._studentActiveSpotlightEl=null;let e=[{tab:"materials",getTarget:()=>document.getElementById("student-tab-btn-materials"),badge:"الخطوة 1 من 5",getTitle:()=>"📁 زر المذكرات والواجبات",getDesc:()=>"ده الزرار الأساسي للمذكرات والواجب؛ اضغط عليه في أي وقت لفتح ملازم الحصص وملخصات الدروس والـ PDF وتحميلها على جهازك ومذاكرتها.",nextLabel:"التالي: زر رفع الواجب ←"},{tab:"materials",getTarget:()=>document.querySelector('[id^="hw-upload-btn-"]')||document.getElementById("student-active-homeworks-section")||document.getElementById("student-study-materials-section"),badge:"الخطوة 2 من 5",getTitle:()=>"📝 زر رفع حل الواجب",getDesc:()=>"بعد ما تحل الواجب المطلوب في كشكولك وتصوره بكاميرا الموبايل، اضغط على زرار رفع الواجب هنا لرفع صور أو PDF الحل للمعلم عشان يراجعه ويحطلك درجتك فوراً!",nextLabel:"التالي: زر درجات الامتحانات ←"},{tab:"quizzes",getTarget:()=>document.getElementById("student-tab-btn-quizzes"),badge:"الخطوة 3 من 5",getTitle:()=>"📊 زر درجات الكويزات والامتحانات",getDesc:()=>"اضغط على هذا الزر لمتابعة كشف درجاتك في كل كويز وامتحان شهري في السنتر، والنسبة المئوية، وملاحظات وتوجيهات المعلم لمستواك.",nextLabel:"التالي: زر الحضور والغياب ←"},{tab:"attendance",getTarget:()=>document.getElementById("student-tab-btn-attendance"),badge:"الخطوة 4 من 5",getTitle:()=>"📅 زر سجل الحضور والغياب",getDesc:()=>"اضغط على هذا الزر لمتابعة سجل كامل بكل الحصص التي حضرتها وتواريخها، ونسبة التزامك بالحصص وتنبيهات الغياب أولاً بأول.",nextLabel:"التالي: زر باركود السنتر ←"},{tab:"card",getTarget:()=>document.getElementById("student-tab-btn-card"),badge:"الخطوة 5 من 5",getTitle:()=>"🎫 زر باركود الحضور عند باب السنتر",getDesc:()=>"أول ما توصل باب السنتر، اضغط هنا لفتح كارتك وفيه الباركود الخاص بيك عشان المشرف يمسحه بالاسكانر في ثانية واحدة ويسجل حضورك تلقائياً!",nextLabel:"✨ فهمت تماماً، ابدأ الآن!"}];window.renderStudentSpotlightStep=function(l){if(l<0&&(l=0),l>=e.length){window.closeStudentPortalTour(!0);return}window._studentSpotlightIndex=l;let d=e[l];d.tab&&window.switchStudentPortalTab&&window.switchStudentPortalTab(d.tab),window._studentActiveSpotlightEl&&(window._studentActiveSpotlightEl.classList.remove("portal-spotlight-target"),window._studentActiveSpotlightEl=null),setTimeout(()=>{requestAnimationFrame(()=>{let f=d.getTarget(),h=document.getElementById("student-spotlight-backdrop"),a=document.getElementById("student-spotlight-popover"),g=document.getElementById("student-spotlight-arrow");if(!h||!a||!g)return;h.style.display="block",a.style.display="block";let $=typeof d.getTitle=="function"?d.getTitle():d.title,y=typeof d.getDesc=="function"?d.getDesc():d.desc;document.getElementById("student-spotlight-badge").textContent=d.badge;let w=document.getElementById("student-spotlight-dots");w&&(w.innerHTML=je(e.length,l,"#2563eb")),document.getElementById("student-spotlight-title").innerHTML=$,document.getElementById("student-spotlight-desc").innerHTML=y;let x=document.getElementById("student-spotlight-prev-btn");x&&(x.style.display=l>0?"block":"none");let S=document.getElementById("student-spotlight-next-btn");S&&(S.innerHTML=`<span>${d.nextLabel}</span>`,l===e.length-1?(S.style.background="linear-gradient(135deg, #059669 0%, #10b981 100%)",S.style.boxShadow="0 4px 12px rgba(16, 185, 129, 0.3)"):(S.style.background="linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)",S.style.boxShadow="0 4px 10px rgba(37, 99, 235, 0.25)")),f?(f.classList.add("portal-spotlight-target"),window._studentActiveSpotlightEl=f,W(f,a,g,"#2563eb","student")):(a.style.top="50%",a.style.left="50%",a.style.transform="translate(-50%, -50%)",g.style.display="none")})},120)},window.openStudentPortalTour=function(l=!1,d=null){let f=i(d);!l&&r(f)||(s(f),window.renderStudentSpotlightStep(0))},window.nextStudentPortalTourStep=function(){window._studentSpotlightIndex<e.length-1?window.renderStudentSpotlightStep(window._studentSpotlightIndex+1):window.closeStudentPortalTour(!0)},window.prevStudentPortalTourStep=function(){window._studentSpotlightIndex>0&&window.renderStudentSpotlightStep(window._studentSpotlightIndex-1)},window.closeStudentPortalTour=function(l=!0){window._studentActiveSpotlightEl&&(window._studentActiveSpotlightEl.classList.remove("portal-spotlight-target"),window._studentActiveSpotlightEl=null);let d=document.getElementById("student-spotlight-backdrop"),f=document.getElementById("student-spotlight-popover");if(d&&(d.style.display="none"),f&&(f.style.display="none"),l){let h=i();s(h)}},window._parentSpotlightIndex=0,window._parentActiveSpotlightEl=null;let n=[{tab:"attendance",getTarget:()=>document.getElementById("tab-btn-attendance"),badge:"الخطوة 1 من 4",getTitle:()=>"📅 زر متابعة الحضور والغياب",getDesc:()=>"اضغط على هذا الزر لمتابعة حضور ابنكم اللحظي؛ فور مسح الباركود عند باب السنتر يتسجل حضوره هنا بالساعة والتاريخ أو تنبيه الغياب.",nextLabel:"التالي: زر درجات الامتحانات ←"},{tab:"quizzes",getTarget:()=>document.getElementById("tab-btn-quizzes"),badge:"الخطوة 2 من 4",getTitle:()=>"📊 زر درجات الكويزات والامتحانات",getDesc:()=>"اضغط على هذا الزر لمتابعة تقرير دوري بدرجات الطالب في كل كويز مع النسبة المئوية وملاحظات وتوجيهات المعلم لمتابعة مستواه الدراسي.",nextLabel:"التالي: زر متابعة الواجبات ←"},{tab:"homework",getTarget:()=>document.getElementById("tab-btn-homework"),badge:"الخطوة 3 من 4",getTitle:()=>"📝 زر متابعة الواجبات المنزلية",getDesc:()=>"اضغط على هذا الزر لمعرفة مدى التزام الطالب بتسليم الواجبات في مواعيدها المحددة مع قراءة ملاحظات وتصحيح المعلم على الحل.",nextLabel:"التالي: زر تحديث الصفحة ←"},{tab:"attendance",getTarget:()=>document.getElementById("parent-refresh-data-btn"),badge:"الخطوة 4 من 4",getTitle:()=>"🔄 زر تحديث البيانات اللحظي",getDesc:()=>"يمكنكم في أي لحظة الضغط على هذا الزر في الأعلى لتحديث وعرض أي بيانات وتقارير جديدة تلقائياً فوراً دون الحاجة لتسجيل الخروج.",nextLabel:"✨ فهمت تماماً، ابدأ الآن!"}];window.renderParentSpotlightStep=function(l){if(l<0&&(l=0),l>=n.length){window.closeParentPortalTour(!0);return}window._parentSpotlightIndex=l;let d=n[l];d.tab&&window.switchParentPortalTab&&window.switchParentPortalTab(d.tab),window._parentActiveSpotlightEl&&(window._parentActiveSpotlightEl.classList.remove("portal-spotlight-target-emerald"),window._parentActiveSpotlightEl=null),setTimeout(()=>{requestAnimationFrame(()=>{let f=d.getTarget(),h=document.getElementById("parent-spotlight-backdrop"),a=document.getElementById("parent-spotlight-popover"),g=document.getElementById("parent-spotlight-arrow");if(!h||!a||!g)return;h.style.display="block",a.style.display="block";let $=typeof d.getTitle=="function"?d.getTitle():d.title,y=typeof d.getDesc=="function"?d.getDesc():d.desc;document.getElementById("parent-spotlight-badge").textContent=d.badge;let w=document.getElementById("parent-spotlight-dots");w&&(w.innerHTML=je(n.length,l,"#059669")),document.getElementById("parent-spotlight-title").innerHTML=$,document.getElementById("parent-spotlight-desc").innerHTML=y;let x=document.getElementById("parent-spotlight-prev-btn");x&&(x.style.display=l>0?"block":"none");let S=document.getElementById("parent-spotlight-next-btn");S&&(S.innerHTML=`<span>${d.nextLabel}</span>`,l===n.length-1?(S.style.background="linear-gradient(135deg, #059669 0%, #10b981 100%)",S.style.boxShadow="0 4px 12px rgba(16, 185, 129, 0.3)"):(S.style.background="linear-gradient(135deg, #059669 0%, #10b981 100%)",S.style.boxShadow="0 4px 10px rgba(16, 185, 129, 0.25)")),f?(f.classList.add("portal-spotlight-target-emerald"),window._parentActiveSpotlightEl=f,W(f,a,g,"#059669","parent")):(a.style.top="50%",a.style.left="50%",a.style.transform="translate(-50%, -50%)",g.style.display="none")})},120)},window.openParentPortalTour=function(l=!1,d=null){let f=t(d);!l&&o(f)||(c(f),window.renderParentSpotlightStep(0))},window.nextParentPortalTourStep=function(){window._parentSpotlightIndex<n.length-1?window.renderParentSpotlightStep(window._parentSpotlightIndex+1):window.closeParentPortalTour(!0)},window.prevParentPortalTourStep=function(){window._parentSpotlightIndex>0&&window.renderParentSpotlightStep(window._parentSpotlightIndex-1)},window.closeParentPortalTour=function(l=!0){window._parentActiveSpotlightEl&&(window._parentActiveSpotlightEl.classList.remove("portal-spotlight-target-emerald"),window._parentActiveSpotlightEl=null);let d=document.getElementById("parent-spotlight-backdrop"),f=document.getElementById("parent-spotlight-popover");if(d&&(d.style.display="none"),f&&(f.style.display="none"),l){let h=t();c(h)}},window.addEventListener("resize",()=>{if(window._studentActiveSpotlightEl&&document.getElementById("student-spotlight-popover")?.style.display==="block"){let l=document.getElementById("student-spotlight-popover"),d=document.getElementById("student-spotlight-arrow");W(window._studentActiveSpotlightEl,l,d,"#2563eb","student")}if(window._parentActiveSpotlightEl&&document.getElementById("parent-spotlight-popover")?.style.display==="block"){let l=document.getElementById("parent-spotlight-popover"),d=document.getElementById("parent-spotlight-arrow");W(window._parentActiveSpotlightEl,l,d,"#059669","parent")}});let m=null;window.addEventListener("scroll",()=>{m||(m=setTimeout(()=>{if(m=null,window._studentActiveSpotlightEl&&document.getElementById("student-spotlight-popover")?.style.display==="block"){let l=document.getElementById("student-spotlight-popover"),d=document.getElementById("student-spotlight-arrow");W(window._studentActiveSpotlightEl,l,d,"#2563eb","student")}if(window._parentActiveSpotlightEl&&document.getElementById("parent-spotlight-popover")?.style.display==="block"){let l=document.getElementById("parent-spotlight-popover"),d=document.getElementById("parent-spotlight-arrow");W(window._parentActiveSpotlightEl,l,d,"#059669","parent")}},100))},{passive:!0}),window.addEventListener("keydown",function(l){let d=document.getElementById("student-spotlight-popover")?.style.display==="block",f=document.getElementById("parent-spotlight-popover")?.style.display==="block";!d&&!f||(l.key==="Escape"?(d&&window.closeStudentPortalTour(!0),f&&window.closeParentPortalTour(!0)):l.key==="ArrowRight"||l.key==="Enter"?(d&&window.nextStudentPortalTourStep(),f&&window.nextParentPortalTourStep()):l.key==="ArrowLeft"&&(d&&window.prevStudentPortalTourStep(),f&&window.prevParentPortalTourStep()))})}import{t as wn}from"/src/i18n/index.js?v=9.99.49";import{html as rt,t as vn,formatLocale as $n}from"/src/i18n/index.js?v=9.99.49";import{markup as dn}from"/src/i18n/index.js?v=9.99.49";var C={};xe(C,Ft);import*as Ft from"/src/i18n/index.js?v=9.99.49";import{t as Zt}from"/src/i18n/index.js?v=9.99.49";import{html as Xt,markup as Kt}from"/src/i18n/index.js?v=9.99.49";var Le=[{months:1,discount:0},{months:6,discount:15},{months:12,discount:25}],Re=e=>(e/100).toLocaleString((0,C.localize)("ar-EG","en-EG"),{maximumFractionDigits:2})+(0,C.localize)(" ج.م"," EGP");function Ne(e,i){return{basic_v1:35e3,pro_v1:1e5,max_v1:125e3}[i]||{24900:35e3,79900:1e5,99900:125e3}[e]||Math.round(e*1.2)}function it(e,i=1,r){let s=Le.find(t=>t.months===Number(i));if(!s)throw new Error("Invalid billing cycle");let n=e*s.months;return{before:Number(i)===1?Ne(e,r):n,total:Math.round(n*(100-s.discount)/100),...s}}function qe(e,i=1,r){let s=it(Number(e),Number(i),r);return`<s aria-label="${(0,C.localize)("السعر القياسي","Standard price")}" style="font-size:1rem;color:var(--centrly-muted,#64748b)">${Re(s.before)}</s><strong style="font-size:2rem">${Re(s.total)} <small style="font-size:.8rem">${s.months===1?(0,C.localize)("/ ٣٠ يومًا","/ 30 days"):s.months===6?(0,C.localize)("/ ٦ شهور","/ 6 months"):(0,C.localize)("/ سنة","/ year")}</small></strong>${s.discount?`<span>${(0,C.localize)("خصم","Save")} ${s.discount}% ${(0,C.localize)("من إجمالي السعر الشهري الحالي","on the current monthly total")}</span>`:""}`}typeof window<"u"&&(window.selectBillingCycle=function(e,i){let r=e.closest("section");if(Le.some(s=>s.months===i)){r.dataset.billingCycle=String(i);for(let s of r.querySelectorAll("[data-cycle]"))s.setAttribute("aria-pressed",String(Number(s.dataset.cycle)===i));for(let s of r.querySelectorAll("[data-monthly-price]"))s.innerHTML=qe(s.dataset.monthlyPrice,i,s.dataset.planId)}});function ot(e=""){if(!e||typeof e!="string")return null;let i=/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/,r=e.trim().match(i);return r&&r[2]&&r[2].length===11?r[2]:null}function at(e,i,r=""){let s=ot(e);if(!s){alert("رابط الفيديو غير صالح أو ليس رابط يوتيوب");return}let n=document.getElementById("centrlyVideoPlayerModal");n&&n.remove();let t=document.createElement("div");t.id="centrlyVideoPlayerModal",t.style.cssText=`
    position: fixed; inset: 0; z-index: 999999;
    background: rgba(10, 15, 30, 0.92);
    backdrop-filter: blur(8px);
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    padding: 1rem;
    direction: rtl;
    font-family: system-ui, -apple-system, sans-serif;
  `;let o=r||"منصة سنترلي التعليمية • مشاهدة مؤمنة",c=null,m="طالب";if(r){let y=r.match(/كود:\s*([a-zA-Z0-9_-]+)/);y&&(c=y[1].trim());let w=r.split("•")[0]?.trim();w&&(m=w)}if(!c&&typeof window<"u"&&window._centrlyCurrentStudent&&(c=window._centrlyCurrentStudent.student_code||window._centrlyCurrentStudent.code||null,m=window._centrlyCurrentStudent.name||m),!c)try{let y=JSON.parse(localStorage.getItem("centrly_current_student")||"{}");c=y.student_code||y.code||null,y.name&&(m=y.name)}catch{}let l=typeof window<"u"&&window.__teacherSubdomain||"mr-omar",d=(y="watching")=>{if(!c)return;let w={student_code:String(c).trim(),student_name:m||"طالب",material_title:i||"فيديو حل واجب الباب الرابع",status:y,watched_at:new Date().toISOString()};try{let x=JSON.parse(localStorage.getItem("centrly_video_tracking_map")||"{}");x[c]?.status==="watched"&&y==="watching"?w.status="watched":(x[c]={status:y,studentName:m,updatedAt:w.watched_at},localStorage.setItem("centrly_video_tracking_map",JSON.stringify(x)),window.dispatchEvent(new CustomEvent("centrly_tracking_updated",{detail:x})))}catch{}try{fetch(`${G}/platform/public/${encodeURIComponent(l)}/video-view`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({student_code:w.student_code,student_name:w.student_name,material_title:w.material_title,progress_percent:w.status==="watched"?100:0,status:w.status==="watched"?"completed":"watching"}),keepalive:!0}).catch(()=>{})}catch{}};c&&d("watching"),t.innerHTML=rt`
    <div style="width: 100%; max-width: 900px; display: flex; flex-direction: column; gap: 0.75rem;">
      <!-- Header -->
      <div style="display: flex; justify-content: space-between; align-items: center; color: #fff;">
        <div style="display: flex; align-items: center; gap: 0.5rem; overflow: hidden;">
          <span style="display: flex; align-items: center; color: #38bdf8;">${b("video",20,"#38bdf8")}</span>
          <h3 style="margin: 0; font-size: 1.05rem; font-weight: 800; color: #f8fafc; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
            ${u(i||"مشاهدة الفيديو")}
          </h3>
        </div>
        <button id="closeCentrlyVideoModal" style="background: rgba(255,255,255,0.15); border: none; color: #fff; width: 34px; height: 34px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 1.1rem; transition: background 0.2s;">
          ${b("close",18,"#ffffff")}
        </button>
      </div>

      <!-- Video Container with Watermark -->
      <div style="position: relative; width: 100%; aspect-ratio: 16/9; background: #000; border-radius: 0.75rem; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.6); border: 1px solid rgba(255,255,255,0.1);">
        <iframe
          id="centrlyVideoIframe" src="https://www.youtube.com/embed/${encodeURIComponent(s)}?enablejsapi=1&autoplay=1&rel=0&modestbranding=1"
          title="${u(i||"Video")}"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
          style="width: 100%; height: 100%; border: none;">
        </iframe>

        <!-- Anti-piracy Floating / Drifting Watermark -->
        <div id="centrlyFloatingWatermark" style="position: absolute; pointer-events: none; user-select: none; z-index: 10; color: rgba(255, 255, 255, 0.45); font-size: 0.85rem; font-weight: 800; background: rgba(0, 0, 0, 0.35); padding: 4px 10px; border-radius: 6px; letter-spacing: 0.5px; text-shadow: 0 1px 2px rgba(0,0,0,0.8); transition: top 3s ease-in-out, left 3s ease-in-out;">
          ${u(o)}
        </div>
      </div>

      <!-- Video Actions & Watermark Security Note Footer -->
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; font-size: 0.75rem; color: #94a3b8; padding: 0.25rem 0.5rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <button id="markCentrlyVideoCompletedBtn" type="button"
            style="background: #059669; color: #ffffff; border: none; padding: 0.45rem 1rem; border-radius: 0.5rem; font-size: 0.8rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 0.4rem; box-shadow: 0 2px 4px rgba(5,150,105,0.3); transition: all 0.2s;">
            ${b("check",14,"#ffffff")}
            <span id="markCentrlyVideoCompletedText">تمت المشاهدة</span>
          </button>
          <span id="centrlyWatchLiveStatus" style="font-size: 0.75rem; color: #38bdf8; font-weight: 700;">
            تم توثيق المشاهدة في قاعدة بيانات المعلم
          </span>
        </div>
        <span>هذا المحتوى محمي بحقوق النشر ومسجل باسم الطالب لمنع التداول غير المصرح به.</span>
      </div>
    </div>
  `,document.body.appendChild(t);let f=t.querySelector("#markCentrlyVideoCompletedBtn");f&&(f.onclick=()=>{d("watched"),f.style.background="#10b981";let y=t.querySelector("#markCentrlyVideoCompletedText");y&&(y.textContent="تمت المشاهدة بنجاح");let w=t.querySelector("#centrlyWatchLiveStatus");w&&(w.textContent="تم توثيق إتمام المشاهدة بنجاح (شاهد ✔)",w.style.color="#34d399")});let h=y=>{try{let w=typeof y.data=="string"?JSON.parse(y.data):y.data;if(w&&w.event==="onStateChange"){if(w.info===1)d("watching");else if(w.info===0){d("watched"),f&&(f.style.background="#10b981");let x=t.querySelector("#markCentrlyVideoCompletedText");x&&(x.textContent="تمت المشاهدة واكتملت");let S=t.querySelector("#centrlyWatchLiveStatus");S&&(S.textContent="عاش يا بطل! تم إنهاء مشاهدة الفيديو بنجاح (شاهد ✔)",S.style.color="#34d399")}}}catch{}};window.addEventListener("message",h);let a=()=>{window.removeEventListener("message",h),t.remove()},g=t.querySelector("#closeCentrlyVideoModal");g&&(g.onclick=a),t.onclick=y=>{y.target===t&&a()};let $=t.querySelector("#centrlyFloatingWatermark");if($){let y=()=>{if(!document.body.contains(t))return;let x=Math.floor(Math.random()*70+10),S=Math.floor(Math.random()*60+10);$.style.top=x+"%",$.style.left=S+"%"};y();let w=setInterval(()=>{document.body.contains(t)?y():clearInterval(w)},4500)}}typeof window<"u"&&(window.centrlyPlayVideoWithWatermark=at);function He(e){if(!e||typeof e!="string")return"";let i=e.trim();return i.includes("/storage/v1/object/sign/homework-submissions/")?i.replace("/storage/v1/object/sign/homework-submissions/","/storage/v1/object/public/homework-submissions/").split("?")[0]:i}function De(e,i={},r=[],s=[]){let n=e.type==="pdf",t=e.type==="video",o=He(e.url),c=t&&e.book_name==="approved_homework",m=!0,l="واجب مطلوب",d=!1;if(c){let a=[];try{if(e.questions){let v=JSON.parse(e.questions);Array.isArray(v.allowed_student_ids)&&(a=v.allowed_student_ids),v.homework_title&&(l=v.homework_title)}}catch{}let g=i.id||"",$=i.student_code||"",y=!!(g&&a.includes(g)||$&&a.includes($)),w=e.pages;if(w&&l==="واجب مطلوب"){let v=r.find(E=>E.id===w);v&&(l=v.title)}let x=s.some(v=>v.id===w);d=!!r.find(v=>v.id===w&&v.submission_status==="pending"),m=y||x}let f=`${i.name||"طالب"} • كود: ${i.student_code||i.code||"-"} • ${i.student_phone||i.phone||i.parent_phone||""}`;if(c&&!m)return _`
      <div style="padding: 1rem; border-radius: 0.75rem; background: #fffbeb; border: 1.5px dashed #f59e0b; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
        <div style="flex: 1; min-width: 180px;">
          <div style="margin-bottom: 0.3rem; display: flex; align-items: center; gap: 0.4rem;">
            <span style="font-size: 0.7rem; font-weight: 800; padding: 0.15rem 0.5rem; border-radius: 0.3rem; background: #fef3c7; color: #b45309; border: 1px solid #fde68a; display: inline-flex; align-items: center; gap: 0.25rem;">
              ${b("lock",12,"#b45309")}
              <span>فيديو مقفل (مشروط باعتماد واجب)</span>
            </span>
          </div>
          <h4 style="font-size: 0.95rem; font-weight: 800; color: #0f172a; margin: 0 0 0.3rem 0;">
            ${u(e.title)}
          </h4>
          <div style="font-size: 0.8rem; color: #92400e; display: flex; align-items: center; gap: 0.35rem; line-height: 1.4;">
            ${b("info",14,"#b45309")}
            <span>
              ${d?_`تم تسليم الواجب (<strong>${u(l)}</strong>) وهو قيد مراجعة واعتماد المعلم لفتح الفيديو تلقائياً فور الاعتماد.`:_`يتطلب فتح ومشاهدة الفيديو <strong>اعتماد تسليم واجب: "${u(l)}"</strong> أولاً من المعلم.`}
            </span>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap;">
          <button type="button" onclick="window.centrlyPlayVideoWithWatermark ? window.centrlyPlayVideoWithWatermark('${u(o)}', '${u(e.title)}', '${u(f)}') : window.open('${u(o)}', '_blank')"
            style="display: inline-flex; align-items: center; gap: 0.35rem; background: #2563eb; color: #ffffff; padding: 0.45rem 0.85rem; border-radius: 0.5rem; border: none; font-size: 0.8rem; font-weight: 800; cursor: pointer; box-shadow: 0 1px 3px rgba(37,99,235,0.25);">
            ${b("video",13,"#ffffff")}
            <span>مشاهدة الفيديو</span>
          </button>
          ${d?_`
            <span style="display: inline-flex; align-items: center; gap: 0.35rem; background: #fef3c7; color: #b45309; padding: 0.45rem 0.75rem; border-radius: 0.5rem; font-size: 0.76rem; font-weight: 800; border: 1px solid #fde68a;">
              ${b("clock",13,"#b45309")}
              <span>الواجب قيد الاعتماد</span>
            </span>
          `:_`
            <button type="button" onclick="window.scrollToHomework && window.scrollToHomework('${u(e.pages||"")}')"
              style="display: inline-flex; align-items: center; gap: 0.35rem; background: #f59e0b; color: #ffffff; padding: 0.45rem 0.75rem; border-radius: 0.5rem; border: none; font-size: 0.76rem; font-weight: 800; cursor: pointer;">
              ${b("homework",13,"#ffffff")}
              <span>تسليم الواجب</span>
            </button>
          `}
        </div>
      </div>
    `;let h=n?`<span style="display: inline-flex; align-items: center; gap: 0.25rem;">${b("file",12,"#1d4ed8")} PDF</span>`:t?_`<span style="display: inline-flex; align-items: center; gap: 0.25rem;">${b("video",12,"#1d4ed8")} فيديو شرح</span>`:_`<span style="display: inline-flex; align-items: center; gap: 0.25rem;">${b("link",12,"#1d4ed8")} رابط</span>`;return`
    <div style="padding: 0.9rem 1rem; border-radius: 0.75rem; background: ${c?"#f0fdf4":"#f8fafc"}; border: 1px solid ${c?"#bbf7d0":"#e2e8f0"}; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
      <div style="flex: 1; min-width: 180px;">
        <div style="margin-bottom: 0.25rem; display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
          <span style="font-size: 0.7rem; font-weight: 800; padding: 0.15rem 0.45rem; border-radius: 0.3rem; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe;">
            ${h}
          </span>
          ${c?_`
            <span style="font-size: 0.7rem; font-weight: 800; padding: 0.15rem 0.45rem; border-radius: 0.3rem; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; display: inline-flex; align-items: center; gap: 0.2rem;">
              ${b("check",11,"#047857")}
              <span>تم فتح الفيديو (الواجب معتمد)</span>
            </span>
          `:""}
        </div>
        <h4 style="font-size: 0.92rem; font-weight: 800; color: #0f172a; margin: 0;">
          ${u(e.title)}
        </h4>
        ${e.description?`
          <p style="font-size: 0.78rem; color: #64748b; margin: 0.25rem 0 0 0; line-height: 1.4;">
            ${u(e.description)}
          </p>
        `:""}
      </div>

      ${!o||o==="#"?"":t?_`
            <div>
              <button type="button" onclick="window.centrlyPlayVideoWithWatermark ? window.centrlyPlayVideoWithWatermark('${u(o)}', '${u(e.title)}', '${u(f)}') : window.open('${u(o)}', '_blank')"
                style="display: inline-flex; align-items: center; gap: 0.35rem; background: #2563eb; color: #ffffff; padding: 0.45rem 0.85rem; border-radius: 0.5rem; border: none; font-size: 0.8rem; font-weight: 800; cursor: pointer; box-shadow: 0 1px 3px rgba(37,99,235,0.25);">
                ${b("video",13,"#ffffff")}
                <span>مشاهدة الفيديو</span>
              </button>
            </div>
          `:`
          <div>
            <a href="${u(o)}" target="_blank" rel="noopener noreferrer"
              style="display: inline-flex; align-items: center; gap: 0.35rem; background: #1d4ed8; color: #ffffff; padding: 0.45rem 0.85rem; border-radius: 0.5rem; text-decoration: none; font-size: 0.8rem; font-weight: 800; box-shadow: 0 1px 3px rgba(29,78,216,0.2);">
              ${b(n?"download":"link",13,"#ffffff")}
              <span>${n?"تحميل / فتح المذكرة":"فتح الرابط"}</span>
            </a>
          </div>
        `}
    </div>
  `}function ne(e={},i="dashboard"){if(e.error||!e.student)return _`
      <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background-color: #f8fafc; padding: 1.5rem; font-family: system-ui, -apple-system, sans-serif; direction: rtl;">
        <div style="max-width: 480px; width: 100%; background: #fff; border-radius: 1rem; padding: 2.5rem; box-shadow: 0 4px 15px rgba(0,0,0,0.05); border: 1px solid #e2e8f0; text-align: center;">
          <div style="display: flex; justify-content: center; margin-bottom: 0.75rem;">${b("lock",48,"#ef4444")}</div>
          <h2 style="font-size: 1.3rem; font-weight: 800; color: #ef4444; margin: 0 0 0.5rem 0;">رابط الطالب غير صالح أو منتهي الصلاحية</h2>
          <p style="font-size: 0.9rem; color: #64748b; margin: 0 0 1.5rem 0; line-height: 1.6;">
            ${u(e.error||"تعذر تحميل بيانات الطالب. يرجى التأكد من فتح الرابط الصحيح المرسل لك أو مراجعة معلمك.")}
          </p>
          <div style="font-size: 0.75rem; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 1rem;">
            منظومة سنترلي التعليمية | Centrly Student Portal
          </div>
        </div>
      </div>
    `;let r=e.student,s=(r.id||r.student_code||r.code||r.student_phone||"").toString().trim();if(typeof window<"u"&&(window._centrlyCurrentStudent=r,s)){window._centrlyCurrentStudentId=s;try{localStorage.setItem("centrly_current_student",JSON.stringify({id:r.id,student_code:r.student_code||r.code||s,name:r.name}))}catch{}}let n=e.summary||{total_sessions:0,attended_count:0,absent_count:0,attendance_rate:"0%",homework_done_count:0,homework_total_count:0,total_quizzes:0,quiz_average_percentage:"—"},t=e.sessions||[],o=e.quizzes||[],c=e.materials||[],m=c.filter(p=>p.type==="online_quiz"||p.questions&&!p.is_homework),l=c.filter(p=>p.is_homework),d=c.filter(p=>p.type==="video"),f=c.filter(p=>!p.is_homework&&p.type!=="online_quiz"&&p.type!=="video"),h=l.filter(p=>p.submission_status==="approved");if(typeof window<"u"){window.__portalMaterials=c;let p="";try{let k=localStorage.getItem("centrly_portal_token")?localStorage:sessionStorage,I=k.getItem("centrly_portal_role");(!I||I==="student")&&(p=k.getItem("centrly_portal_token")||"")}catch{}window.__portalToken=e.token||(typeof location<"u"?new URLSearchParams(location.search).get("token"):"")||p}let a=r.teacher_phone||e.teacher_phone||r.contact_phone||e.contact_phone||"",g=a?a.replace(/[^\d+]/g,""):"";g.startsWith("+")?g=g.substring(1):g.startsWith("01")&&(g="2"+g);let $=r.teacher_name||"المعلم",y=encodeURIComponent(`السلام عليكم يا ${$}، أنا الطالب ${r.name}${r.student_code?` (كود: ${r.student_code})`:""}${r.group_name?` - مجموعة ${r.group_name}`:""}، وعندي استفسار بخصوص المادة.`),w=g?`https://wa.me/${g}?text=${y}`:null,x=new Date,S=p=>{if(p.can_submit===!1||p.submission_status==="approved")return!0;if(p.can_submit===!0||p.submission_status==="rejected"||p.submission_status==="pending")return!1;if(p.due_date)try{let k=new Date(p.due_date);if(!isNaN(k.getTime())&&(k.setHours(23,59,59,999),k.getTime()<x.getTime()))return!0}catch{}return!1},v=l.filter(p=>!S(p)),E=l.filter(p=>S(p)),A=[...v].sort((p,k)=>{let I=p.submission_status==="rejected",B=k.submission_status==="rejected";return I&&!B?-1:!I&&B?1:p.due_date&&k.due_date?new Date(p.due_date)-new Date(k.due_date):0}),P=[...E].sort((p,k)=>{let I=p.submitted_at||p.due_date||p.created_at||"";return(k.submitted_at||k.due_date||k.created_at||"").localeCompare(I)});return _`
    <div style="box-sizing: border-box; min-height: 100dvh; background-color: #f6f8fb; color: #0f172a; padding: 16px 16px max(24px, env(safe-area-inset-bottom)); font: 16px/1.7 system-ui, -apple-system, sans-serif; direction: rtl;">
      <div style="max-width: 780px; margin: auto; display: flex; flex-direction: column; gap: 18px;">

        <!-- Modern Minimal Portal Header -->
        <header style="display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
          <div style="font-weight: 800; font-size: 15px; line-height: 1.45;">
            <span style="color: #1d4ed8;">سـ</span> سنترلي<br>
            <small style="color: #475569; font-size: 13px; font-weight: 500;">بوابة الطالب · ${u($)}</small>
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
            <button type="button" onclick="window.openStudentPortalTour ? window.openStudentPortalTour(true) : null"
              style="font: inherit; min-height: 44px; padding: 8px 14px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff; color: #0f172a; font-size: 13px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;" title="شرح أقسام المنصة">
              ${b("lightbulb",15,"#1d4ed8")}
              <span>شرح المنصة</span>
            </button>
            <button type="button" onclick="window.centrlyApp && window.centrlyApp.reloadStudentPortal ? window.centrlyApp.reloadStudentPortal() : window.location.reload()"
              style="font: inherit; min-height: 44px; padding: 8px 14px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff; color: #0f172a; font-size: 13px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
              ${b("refresh",15,"currentColor")}
              <span>تحديث</span>
            </button>
            <button type="button" onclick="window.centrlyApp && window.centrlyApp.handlePortalLogout ? window.centrlyApp.handlePortalLogout() : (window.location.href='/portal')"
              style="font: inherit; min-height: 44px; padding: 8px 14px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff; color: #0f172a; font-size: 13px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;" title="تسجيل الخروج">
              ${b("logout",15,"currentColor")}
              <span>خروج</span>
            </button>
          </div>
        </header>

        <!-- Clean White Hero Card (matches Centerly portal system) -->
        <section style="background: #ffffff; border: 1px solid #e2e8f0; border-top: 4px solid #1d4ed8; border-radius: 22px; padding: 24px; display: grid; gap: 10px; box-shadow: 0 4px 20px rgba(15, 23, 42, 0.03); text-align: start;">
          <p style="margin: 0; color: #475569; font-size: 14px;">متابعتك الدراسية في مكان واحد</p>
          <h1 style="margin: 0; font-size: 26px; line-height: 1.45; font-weight: 800; color: #0f172a;">
            أهلاً بك يا ${u(r.name)}
          </h1>
          <p style="margin: 0; color: #475569; font-size: 15px;">
            ${u($)}${r.subject_name?` · ${u(r.subject_name)}`:""}
          </p>
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
            <span style="color: #475569; font-size: 15px;">${u(r.group_name||"")}</span>
            ${r.student_code?_`<small style="color: #475569; font-size: 13px;">كود الطالب <b style="direction: ltr; unicode-bidi: isolate; color: #0f172a;">${u(r.student_code)}</b></small>`:""}
          </div>
        </section>

        ${Ie(e)}
        <!-- Teacher Direct WhatsApp Contact Card -->
        ${w?_`
          <section style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 18px; padding: 18px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
            <div style="display: flex; align-items: center; gap: 12px;">
              <div style="width: 40px; height: 40px; border-radius: 12px; background: #f0fdf4; border: 1px solid #bbf7d0; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                ${b("whatsapp",20,"#16a34a")}
              </div>
              <div style="text-align: right;">
                <div style="font-weight: 800; font-size: 15px; color: #0f172a;">
                  تواصل مباشر مع ${u($)}
                </div>
                <div style="font-size: 13px; color: #475569; margin-top: 2px;">
                  ${r.subject_name?`${u(r.subject_name)} · `:""}لأي استفسار في المنهج أو بخصوص الواجب والامتحانات
                </div>
              </div>
            </div>
            <a href="${w}" target="_blank" rel="noopener noreferrer"
              style="min-height: 44px; padding: 8px 16px; border: 1px solid #bbf7d0; border-radius: 14px; background: #f0fdf4; color: #166534; text-decoration: none; font-size: 14px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0;">
              ${b("whatsapp",15,"#16a34a")}
              <span>مراسلة واتساب</span>
            </a>
          </section>
        `:""}

        <!-- Navigation Bar (Dashboard, Materials, Exams, Videos, Attendance, Barcode) -->
        <nav style="display: flex; gap: 6px; background: #e9eef5; padding: 6px; border-radius: 18px; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none;">
          <button type="button" onclick="window.switchStudentPortalTab ? window.switchStudentPortalTab('dashboard') : null" id="student-tab-btn-dashboard"
            style="font: inherit; min-height: 46px; padding: 8px 12px; border: none; border-radius: 13px; font-weight: 700; font-size: 14px; cursor: pointer; transition: all 0.2s; display: inline-flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap; flex: 1; min-width: 110px; background: ${i==="dashboard"?"#ffffff":"transparent"}; color: ${i==="dashboard"?"#0f172a":"#475569"}; box-shadow: ${i==="dashboard"?"0 2px 6px rgba(15,23,42,0.08)":"none"};">
            ${b("dashboard",14,"currentColor")}
            <span>الرئيسية والمهام</span>
          </button>

          <button type="button" onclick="window.switchStudentPortalTab ? window.switchStudentPortalTab('materials') : null" id="student-tab-btn-materials"
            style="font: inherit; min-height: 46px; padding: 8px 12px; border: none; border-radius: 13px; font-weight: 700; font-size: 14px; cursor: pointer; transition: all 0.2s; display: inline-flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap; flex: 1; min-width: 110px; background: ${i==="materials"?"#ffffff":"transparent"}; color: ${i==="materials"?"#0f172a":"#475569"}; box-shadow: ${i==="materials"?"0 2px 6px rgba(15,23,42,0.08)":"none"};">
            ${b("homework",14,"currentColor")}
            <span>الواجبات والمذكرات ${v.length>0?`(${v.length})`:""}</span>
          </button>

          <button type="button" onclick="window.switchStudentPortalTab ? window.switchStudentPortalTab('exams') : null" id="student-tab-btn-exams"
            style="font: inherit; min-height: 46px; padding: 8px 12px; border: none; border-radius: 13px; font-weight: 700; font-size: 14px; cursor: pointer; transition: all 0.2s; display: inline-flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap; flex: 1; min-width: 100px; background: ${i==="exams"?"#ffffff":"transparent"}; color: ${i==="exams"?"#0f172a":"#475569"}; box-shadow: ${i==="exams"?"0 2px 6px rgba(15,23,42,0.08)":"none"};">
            ${b("chart",14,"currentColor")}
            <span>الامتحانات ${m.length>0?`(${m.length})`:""}</span>
          </button>

          <button type="button" onclick="window.switchStudentPortalTab ? window.switchStudentPortalTab('videos') : null" id="student-tab-btn-videos"
            style="font: inherit; min-height: 46px; padding: 8px 12px; border: none; border-radius: 13px; font-weight: 700; font-size: 14px; cursor: pointer; transition: all 0.2s; display: inline-flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap; flex: 1; min-width: 110px; background: ${i==="videos"?"#ffffff":"transparent"}; color: ${i==="videos"?"#0f172a":"#475569"}; box-shadow: ${i==="videos"?"0 2px 6px rgba(15,23,42,0.08)":"none"};">
            ${b("video",14,"currentColor")}
            <span>فيديوهات الشرح ${d.length>0?`(${d.length})`:""}</span>
          </button>

          <button type="button" onclick="window.switchStudentPortalTab ? window.switchStudentPortalTab('attendance') : null" id="student-tab-btn-attendance"
            style="font: inherit; min-height: 46px; padding: 8px 12px; border: none; border-radius: 13px; font-weight: 700; font-size: 14px; cursor: pointer; transition: all 0.2s; display: inline-flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap; flex: 1; min-width: 110px; background: ${i==="attendance"?"#ffffff":"transparent"}; color: ${i==="attendance"?"#0f172a":"#475569"}; box-shadow: ${i==="attendance"?"0 2px 6px rgba(15,23,42,0.08)":"none"};">
            ${b("calendar",14,"currentColor")}
            <span>الحضور والغياب</span>
          </button>

          <button type="button" onclick="window.switchStudentPortalTab ? window.switchStudentPortalTab('card') : null" id="student-tab-btn-card"
            style="font: inherit; min-height: 46px; padding: 8px 12px; border: none; border-radius: 13px; font-weight: 700; font-size: 14px; cursor: pointer; transition: all 0.2s; display: inline-flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap; flex: 1; min-width: 110px; background: ${i==="card"?"#ffffff":"transparent"}; color: ${i==="card"?"#0f172a":"#475569"}; box-shadow: ${i==="card"?"0 2px 6px rgba(15,23,42,0.08)":"none"};">
            ${b("barcode",14,"currentColor")}
            <span>باركود الحضور</span>
          </button>
        </nav>

        <!-- ================= TAB 1: DASHBOARD (الرئيسية والمهام) ================= -->
        <div id="student-tab-content-dashboard" style="display: ${i==="dashboard"?"flex":"none"}; flex-direction: column; gap: 1rem;">

          <!-- 3 Summary KPIs -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px;">
            <div style="background: #ffffff; padding: 18px; border-radius: 18px; border: 1px solid #e2e8f0; display: grid; gap: 6px; text-align: start;">
              <div style="font-size: 14px; color: #475569;">نسبة الحضور</div>
              <div style="font-size: 24px; font-weight: 800; color: #0f172a;">
                ${u(n.attendance_rate??"لا توجد بيانات")}
              </div>
              <div style="font-size: 13px; color: #475569;">
                ${u(n.attended_count||0)} حاضر / ${u(n.total_sessions||0)} حصة
              </div>
            </div>

            <div style="background: #ffffff; padding: 18px; border-radius: 18px; border: 1px solid #e2e8f0; display: grid; gap: 6px; text-align: start;">
              <div style="font-size: 14px; color: #475569;">متوسط الكويزات</div>
              <div style="font-size: 24px; font-weight: 800; color: #0f172a;">
                ${u(n.quiz_average_percentage||"—")}
              </div>
              <div style="font-size: 13px; color: #475569;">
                ${o.length>0?`${o.length} كويز مرصود`:"لا توجد كويزات"}
              </div>
            </div>

            <div style="background: #ffffff; padding: 18px; border-radius: 18px; border: 1px solid #e2e8f0; display: grid; gap: 6px; text-align: start;">
              <div style="font-size: 14px; color: #475569;">الواجبات المسلّمة</div>
              <div style="font-size: 24px; font-weight: 800; color: #0f172a;">
                ${h.length} <span style="font-size: 15px; font-weight: 600; color: #475569;">/ ${l.length}</span>
              </div>
              <div style="font-size: 13px; color: #475569;">
                ${v.length>0?`${v.length} مطلوب للتسليم`:"كافة الواجبات معتمدة"}
              </div>
            </div>
          </div>

          <!-- To-Do Action Items Section -->
          <div style="background: #ffffff; border-radius: 1rem; padding: 1.25rem; box-shadow: 0 2px 8px rgba(0,0,0,0.04); border: 1px solid #e2e8f0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 0.65rem;">
              <h2 style="font-size: 1rem; font-weight: 800; color: #0f172a; margin: 0; display: flex; align-items: center; gap: 0.4rem;">
                ${b("homework",18,"#1e3a8a")}
                <span>المهام المطلوب متابعتها وإنجازها</span>
              </h2>
              <span style="font-size: 0.75rem; color: #64748b; font-weight: 700;">
                ${v.length+m.length} مهام معلقة
              </span>
            </div>

            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              ${v.length>0?_`
                <div style="padding: 0.85rem 1rem; border-radius: 0.75rem; background: #fffbeb; border: 1px solid #fef3c7; border-right: 4px solid #f59e0b; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
                  <div>
                    <span style="font-size: 0.7rem; font-weight: 800; color: #b45309; background: #fef3c7; padding: 0.15rem 0.45rem; border-radius: 0.3rem;">واجب مطلوب للتسليم</span>
                    <h4 style="font-size: 0.92rem; font-weight: 800; color: #0f172a; margin: 0.25rem 0 0 0;">${u(v[0].title)}</h4>
                    ${v[0].due_date?_`<div style="font-size: 0.75rem; color: #92400e; margin-top: 0.15rem;">ينتهي: ${u(v[0].due_date)}</div>`:""}
                  </div>
                  <button type="button" onclick="window.switchStudentPortalTab('materials')" class="btn btn-sm btn-primary" style="font-weight: 800; font-size: 0.8rem; padding: 0.45rem 0.9rem; border-radius: 0.5rem;">
                    تسليم الواجب الآن
                  </button>
                </div>
              `:""}

              ${m.length>0?_`
                <div style="padding: 0.85rem 1rem; border-radius: 0.75rem; background: #eff6ff; border: 1px solid #dbeafe; border-right: 4px solid #2563eb; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
                  <div>
                    <span style="font-size: 0.7rem; font-weight: 800; color: #1d4ed8; background: #dbeafe; padding: 0.15rem 0.45rem; border-radius: 0.3rem;">امتحان أونلاين متاح</span>
                    <h4 style="font-size: 0.92rem; font-weight: 800; color: #0f172a; margin: 0.25rem 0 0 0;">${u(m[0].title)}</h4>
                    <div style="font-size: 0.75rem; color: #1e40af; margin-top: 0.15rem;">بيئة مؤمنة • تصحيح واعتماد مباشر</div>
                  </div>
                  <button type="button" onclick="window.switchStudentPortalTab('exams')" class="btn btn-sm" style="background: #1e3a8a; color: #fff; font-weight: 800; font-size: 0.8rem; padding: 0.45rem 0.9rem; border-radius: 0.5rem; border: none; cursor: pointer;">
                    دخول الامتحان
                  </button>
                </div>
              `:""}

              ${d.length>0?_`
                <div style="padding: 0.85rem 1rem; border-radius: 0.75rem; background: #f5f3ff; border: 1px solid #ede9fe; border-right: 4px solid #7c3aed; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
                  <div>
                    <span style="font-size: 0.7rem; font-weight: 800; color: #6d28d9; background: #ede9fe; padding: 0.15rem 0.45rem; border-radius: 0.3rem;">فيديو شرح متاح</span>
                    <h4 style="font-size: 0.92rem; font-weight: 800; color: #0f172a; margin: 0.25rem 0 0 0;">${u(d[0].title)}</h4>
                    <div style="font-size: 0.75rem; color: #5b21b6; margin-top: 0.15rem;">شرح أفكار المنهج وحلول التمارين</div>
                  </div>
                  <button type="button" onclick="window.switchStudentPortalTab('videos')" class="btn btn-sm" style="background: #7c3aed; color: #fff; font-weight: 800; font-size: 0.8rem; padding: 0.45rem 0.9rem; border-radius: 0.5rem; border: none; cursor: pointer;">
                    مشاهدة الفيديو
                  </button>
                </div>
              `:""}

              <!-- Class schedule card -->
              <div style="padding: 0.85rem 1rem; border-radius: 0.75rem; background: #f8fafc; border: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
                <div>
                  <div style="font-weight: 800; font-size: 0.9rem; color: #0f172a;">
                    ${u(r.group_name||"مجموعة السنتر")}
                  </div>
                  <div style="font-size: 0.78rem; color: #64748b; margin-top: 0.15rem;">
                    احرص على إحضار كشكول الواجب والملزمة وإظهار باركود الحضور عند بوابة السنتر.
                  </div>
                </div>
                <button type="button" onclick="window.switchStudentPortalTab('card')" style="background: #ffffff; border: 1px solid #cbd5e1; color: #1e293b; padding: 0.45rem 0.85rem; border-radius: 0.5rem; font-size: 0.8rem; font-weight: 800; cursor: pointer;">
                  عرض الباركود
                </button>
              </div>

            </div>
          </div>

        </div>

        <!-- ================= TAB 1: MATERIALS & HOMEWORK (TOP OF PAGE) ================= -->
        <div id="student-tab-content-materials" style="display: ${i==="materials"?"flex":"none"}; flex-direction: column; gap: 1rem;">

          <!-- Homework & Materials KPI Summary -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.75rem;">
            <div style="background: #fff; padding: 1rem 0.85rem; border-radius: 0.85rem; border: 1px solid #e2e8f0; text-align: center; box-shadow: 0 1px 4px rgba(0,0,0,0.02);">
              <div style="font-size: 0.75rem; font-weight: 700; color: #64748b;">الواجبات المطلوبة</div>
              <div style="font-size: 1.6rem; font-weight: 900; color: ${v.length>0?"#b45309":"#059669"}; margin-top: 0.2rem;">
                ${v.length}
              </div>
              <div style="font-size: 0.725rem; color: #64748b; margin-top: 0.2rem;">
                ${v.length>0?"واجب بحاجة لحلك وتسليمه":"لا توجد واجبات مطلوبة حالياً"}
              </div>
            </div>

            <div style="background: #fff; padding: 1rem 0.85rem; border-radius: 0.85rem; border: 1px solid #e2e8f0; text-align: center; box-shadow: 0 1px 4px rgba(0,0,0,0.02);">
              <div style="font-size: 0.75rem; font-weight: 700; color: #059669; display: flex; align-items: center; justify-content: center; gap: 0.3rem;">
                ${b("check",13,"#059669")}
                <span>الواجبات المسلّمة</span>
              </div>
              <div style="font-size: 1.6rem; font-weight: 900; color: #059669; margin-top: 0.2rem;">
                ${h.length} <span style="font-size: 0.85rem; font-weight: 700; color: #64748b;">/ ${l.length}</span>
              </div>
              <div style="font-size: 0.725rem; color: #059669; font-weight: 700; margin-top: 0.2rem;">
                ${l.length>0&&h.length===l.length?"تم تسليم كافة الواجبات بنجاح":`تم تسليم ${h.length} واجب بنجاح`}
              </div>
            </div>

            <div style="background: #fff; padding: 1rem 0.85rem; border-radius: 0.85rem; border: 1px solid #e2e8f0; text-align: center; box-shadow: 0 1px 4px rgba(0,0,0,0.02);">
              <div style="font-size: 0.75rem; font-weight: 700; color: #64748b;">المذكرات والشروحات</div>
              <div style="font-size: 1.6rem; font-weight: 900; color: #8b5cf6; margin-top: 0.2rem;">
                ${f.length}
              </div>
              <div style="font-size: 0.725rem; color: #64748b; margin-top: 0.2rem;">
                ملف متاح للتحميل
              </div>
            </div>
          </div>

          <!-- Free PDF Helper & Conversion Guide Accordion (Collapsible) -->
          <div id="student-pdf-helper-card" style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 0.85rem; overflow: hidden; box-shadow: 0 1px 4px rgba(16, 185, 129, 0.05);">
            <button type="button" onclick="window.togglePdfHelper ? window.togglePdfHelper() : null"
              style="width: 100%; display: flex; justify-content: space-between; align-items: center; padding: 0.85rem 1.1rem; background: #f0fdf4; border: none; cursor: pointer; text-align: right; transition: background 0.2s;"
              onmouseover="this.style.background='#dcfce7'" onmouseout="this.style.background='#f0fdf4'">
              <div style="display: flex; align-items: center; gap: 0.5rem; flex: 1;">
                <div style="color: #166534; display: flex; align-items: center;">${b("lightbulb",20,"#166534")}</div>
                <div>
                  <span style="font-size: 0.88rem; font-weight: 800; color: #166534; display: block;">
                    مش عارف تحوّل صور حل الكشكول إلى ملف PDF؟
                  </span>
                  <span style="font-size: 0.73rem; color: #15803d; font-weight: 600;">
                    (اضغط هنا لمعرفة طريقة التحويل المجانية في ثوانٍ)
                  </span>
                </div>
              </div>
              <div id="pdf-helper-arrow" style="color: #166534; transition: transform 0.25s ease; display: flex; align-items: center;">
                ${b("chevronDown",18,"#166534")}
              </div>
            </button>

            <!-- Collapsible Content (Closed by default) -->
            <div id="pdf-helper-content" style="display: none; padding: 0.75rem 1.1rem 1rem 1.1rem; border-top: 1px dashed #bbf7d0; background: #ffffff;">
              <p style="font-size: 0.8rem; color: #15803d; margin: 0 0 0.5rem 0; line-height: 1.5; font-weight: 600;">
                إذا قمت بتصوير صفحات حلك بكاميرا الهاتف، يمكنك دمجها في ملف PDF واحد مجاناً وبدون أي برامج مدفوعة:
              </p>
              <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 0.6rem; padding: 0.65rem 0.85rem; font-size: 0.8rem; color: #1e293b; line-height: 1.8;">
                <b>1.</b> افتح أداة:
                <a href="https://www.ilovepdf.com/jpg_to_pdf" target="_blank" rel="noopener noreferrer"
                  style="color: #1d4ed8; font-weight: 800; text-decoration: underline; margin: 0 0.25rem;">
                  موقع iLovePDF المجاني (تحويل صور JPG إلى PDF)
                </a>
                أو استخدم خيار "طباعة كـ PDF" من هاتفك.<br>
                <b>2.</b> اختر صور صفحات حل الواجب بالترتيب من ألبوم الصور.<br>
                <b>3.</b> اضغط <b>"تحويل إلى PDF"</b> ثم حمّل الملف الناتج على جهازك.<br>
                <b>4.</b> ارجع هنا واضغط زر <b>"رفع حل الواجب (PDF أو صورة)"</b> أدناه لإرساله لمعلمك مباشرة!
              </div>
            </div>
          </div>

          <!-- Active Homeworks Section (Required & In Progress) -->
          <div id="student-active-homeworks-section" style="background: #fff; border-radius: 1rem; padding: 1.25rem; box-shadow: 0 2px 8px rgba(0,0,0,0.04); border: 1px solid #e2e8f0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
              <div>
                <h2 style="font-size: 1.05rem; font-weight: 800; color: #0f172a; margin: 0; display: flex; align-items: center; gap: 0.4rem;">
                  ${b("homework",18,"var(--centrly-blue-700)")}
                  <span>الواجبات المطلوبة حالياً</span>
                </h2>
                <p style="font-size: 0.75rem; color: #64748b; margin: 0.2rem 0 0 0;">
                  قم بحل الأسئلة وارفع إجابتك قبل انتهاء الموعد
                </p>
              </div>
              <span class="badge ${A.length>0?"badge-amber":"badge-green"}" style="font-weight: 700; font-size: 0.8rem; padding: 0.3rem 0.65rem;">
                ${A.length>0?`${A.length} واجب مطلوب`:"لا توجد واجبات متأخرة"}
              </span>
            </div>

            <div style="display: flex; flex-direction: column; gap: 1rem;">
              ${A.length>0?A.map(p=>{let k=p.type==="pdf",I=p.type==="video",B=k?`<span style="display: inline-flex; align-items: center; gap: 0.25rem;">${b("file",12,"#1d4ed8")} PDF</span>`:I?_`<span style="display: inline-flex; align-items: center; gap: 0.25rem;">${b("video",12,"#1d4ed8")} فيديو</span>`:_`<span style="display: inline-flex; align-items: center; gap: 0.25rem;">${b("link",12,"#1d4ed8")} رابط</span>`,H=p.submission_status||"unsubmitted",O=J(p),M=H==="pending",T=H==="rejected",z=O&&!te(p),Z=T||z?"#fffafa":"#f8fafc",ae=T||z?"#fca5a5":"#e2e8f0",Y=z?`<span role="status" style="color:#9f1239;background:#fff1f2;border:1px solid #fecaca;border-radius:8px;padding:6px 10px;font-weight:800">${u(se(p))}</span>`:T?_`<span style="font-size: 0.72rem; font-weight: 800; padding: 0.2rem 0.55rem; border-radius: 0.35rem; background: #fef2f2; color: #dc2626; border: 1px solid #fca5a5; display: inline-flex; align-items: center; gap: 0.25rem;">${b("alertTriangle",12,"#dc2626")} <span>مطلوب إعادة التسليم</span></span>`:M?_`<span style="font-size: 0.72rem; font-weight: 800; padding: 0.2rem 0.55rem; border-radius: 0.35rem; background: #fffbeb; color: #d97706; border: 1px solid #fde68a; display: inline-flex; align-items: center; gap: 0.25rem;">${b("clock",12,"#d97706")} <span>تم الرفع (قيد مراجعة المعلم)</span></span>`:_`<span style="font-size: 0.72rem; font-weight: 800; padding: 0.2rem 0.55rem; border-radius: 0.35rem; background: #fef3c7; color: #b45309; border: 1px solid #fde68a; display: inline-flex; align-items: center; gap: 0.25rem;">${b("homework",12,"#b45309")} <span>واجب منزلي مطلوب</span></span>`;return _`
                  <div id="hw-card-${u(p.id)}" style="padding: 1.1rem; border-radius: 0.85rem; background: ${Z}; border: 1px solid ${ae}; display: flex; flex-direction: column; gap: 0.65rem;">

                    <!-- Top row: Title and Tags -->
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem;">
                      <div style="flex: 1;">
                        <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; margin-bottom: 0.35rem;">
                          <span style="font-size: 0.72rem; font-weight: 800; padding: 0.2rem 0.5rem; border-radius: 0.35rem; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe;">
                            ${B}
                          </span>
                          ${Y}
                        </div>
                        <h3 style="font-size: 1rem; font-weight: 800; color: #0f172a; margin: 0;">
                          ${u(p.title)}
                        </h3>

                        ${p.book_name||p.pages||p.questions?_`
                          <!-- Prominent Textbook Questions Box -->
                          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 0.65rem; padding: 0.75rem 0.85rem; margin-top: 0.5rem;">
                            <div style="display: flex; align-items: center; gap: 0.35rem; font-weight: 800; color: #1e40af; font-size: 0.85rem; margin-bottom: 0.45rem;">
                              ${b("book",15,"#1e40af")}
                              <span>المطلوب حله من الكتاب / الملزمة:</span>
                            </div>
                            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.5rem; font-size: 0.825rem;">
                              <div style="background: #ffffff; padding: 0.45rem 0.65rem; border-radius: 0.45rem; border: 1px solid #dbeafe;">
                                <span style="color: #64748b; font-size: 0.72rem; display: block; font-weight: 600;">الكتاب / الملزمة:</span>
                                <span style="font-weight: 800; color: #1e3a8a;">${u(p.book_name||"الكتاب المدرسي")}</span>
                              </div>
                              <div style="background: #ffffff; padding: 0.45rem 0.65rem; border-radius: 0.45rem; border: 1px solid #dbeafe;">
                                <span style="color: #64748b; font-size: 0.72rem; display: block; font-weight: 600;">الصفحات المطلوبة:</span>
                                <span style="font-weight: 800; color: #1e3a8a;">${u(p.pages||"—")}</span>
                              </div>
                              <div style="background: #ffffff; padding: 0.45rem 0.65rem; border-radius: 0.45rem; border: 1px solid #dbeafe;">
                                <span style="color: #64748b; font-size: 0.72rem; display: block; font-weight: 600;">أرقام الأسئلة:</span>
                                <span style="font-weight: 800; color: #b45309;">${u(p.questions||"—")}</span>
                              </div>
                            </div>
                          </div>
                        `:""}

                        ${p.description?_`
                          <div style="font-size: 0.85rem; color: #1e293b; margin: 0.5rem 0 0 0; line-height: 1.6; background: #f8fafc; padding: 0.65rem 0.85rem; border-radius: 0.5rem; border: 1px solid #e2e8f0; border-right: 3px solid #2563eb;">
                            <div style="font-weight: 800; color: #1e40af; font-size: 0.825rem; margin-bottom: 0.25rem;">وصف الواجب والمطلوب حله:</div>
                            <div style="white-space: pre-wrap; color: #334155;">${u(p.description)}</div>
                          </div>
                        `:""}

                        ${(()=>{let N=He(p.url);return N&&N!=="#"?_`
                            <div style="margin-top: 0.6rem;">
                              <a href="${u(N)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm"
                                style="display: inline-flex; align-items: center; gap: 0.4rem; background: #2563eb; color: #ffffff; font-weight: 800; text-decoration: none; padding: 0.45rem 0.85rem; border-radius: 0.5rem; font-size: 0.825rem; box-shadow: 0 2px 4px rgba(37,99,235,0.2);">
                                ${b(k?"file":I?"video":"link",14,"#ffffff")}
                                <span>فتح / تحميل ملف الواجب المرفق (PDF / الرابط)</span>
                              </a>
                            </div>
                          `:""})()}
                      </div>
                    </div>

                    <!-- Due date if homework -->
                    ${p.due_date?_`
                      <div style="font-size: 0.775rem; color: #b45309; background: #fffbeb; padding: 0.4rem 0.7rem; border-radius: 0.4rem; border: 1px solid #fef3c7; display: flex; align-items: center; gap: 0.4rem;">
                        ${b("clock",13,"#b45309")}
                        <span>آخر موعد لتسليم الواجب: <b>${u(p.due_date)}</b></span>
                      </div>
                    `:""}

                    <!-- Homework Submission Box with Upload Button & Teacher Notes -->
                    <div style="background: #ffffff; border: 1px solid ${T?"#fca5a5":"#e2e8f0"}; border-radius: 0.65rem; padding: 0.85rem; margin-top: 0.2rem;">
                      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.5rem;">
                        <div style="font-size: 0.825rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 0.35rem;">
                          ${b("upload",14,"#0f172a")}
                          <span>حالة تسليمك للواجب:</span>
                        </div>

                        <div>
                          ${M?_`
                            <span style="font-size: 0.75rem; font-weight: 800; background: #fffbeb; color: #d97706; border: 1px solid #fde68a; padding: 0.25rem 0.65rem; border-radius: 0.4rem; display: inline-flex; align-items: center; gap: 0.25rem;">
                              ${b("clock",13,"#d97706")}
                              <span>تم الرفع (قيد مراجعة المعلم)</span>
                            </span>
                          `:T?_`
                            <span style="font-size: 0.75rem; font-weight: 800; background: #fef2f2; color: #dc2626; border: 1px solid #fca5a5; padding: 0.25rem 0.65rem; border-radius: 0.4rem; display: inline-flex; align-items: center; gap: 0.25rem;">
                              ${b("alertTriangle",13,"#dc2626")}
                              <span>المعلم طلب إعادة التسليم</span>
                            </span>
                          `:_`
                            <span style="font-size: 0.75rem; font-weight: 800; background: #f1f5f9; color: #64748b; border: 1px solid #cbd5e1; padding: 0.25rem 0.65rem; border-radius: 0.4rem; display: inline-flex; align-items: center; gap: 0.25rem;">
                              <span>لم يُسلّم بعد</span>
                            </span>
                          `}
                        </div>
                      </div>

                      ${T?_`
                        <div style="font-size: 0.825rem; background: #fff7ed; border-right: 3px solid #ea580c; border: 1px solid #fed7aa; padding: 0.55rem 0.75rem; border-radius: 0.4rem; color: #9a3412; margin-bottom: 0.65rem;">
                          <div style="font-weight: 800; display: flex; align-items: center; gap: 0.35rem; margin-bottom: 0.2rem;">
                            ${b("alertTriangle",14,"#ea580c")}
                            <span>توجيه وملاحظة المعلم لإعادة الحل:</span>
                          </div>
                          <div>${u(p.teacher_feedback||"يرجى إعادة حل الواجب وتصحيحه ورفع الحل من جديد.")}</div>
                        </div>
                      `:p.teacher_feedback?_`
                        <div style="font-size: 0.8rem; background: #fff7ed; border-right: 3px solid #ea580c; padding: 0.45rem 0.65rem; border-radius: 0.35rem; color: #9a3412; margin-bottom: 0.6rem;">
                          <b>ملاحظة المعلم:</b> ${u(p.teacher_feedback)}
                        </div>
                      `:""}

                      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.4rem;">
                        ${p.submission_url?`
                          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                            ${/\.(jpg|jpeg|png|webp|heic|bmp)($|\?)/i.test(p.submission_url)?_`
                              <a href="${u(p.submission_url)}" target="_blank" rel="noopener noreferrer" title="اضغط لتكبير صورة الواجب">
                                <img src="${u(p.submission_url)}" alt="صورة الواجب" style="width: 38px; height: 38px; object-fit: cover; border-radius: 6px; border: 1px solid #cbd5e1; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                              </a>
                            `:""}
                            <a href="${u(p.submission_url)}" target="_blank" rel="noopener noreferrer"
                              style="font-size: 0.8rem; color: #2563eb; font-weight: 700; text-decoration: underline; display: inline-flex; align-items: center; gap: 0.25rem;">
                              ${b("file",14,"#2563eb")}
                              <span>${/\.(jpg|jpeg|png|webp|heic|bmp)($|\?)/i.test(p.submission_url)?"معاينة صورة الواجب":"معاينة ملفك المرفوع"} (${u(p.submitted_at?p.submitted_at.slice(0,10):"مرفوع")}) ↗</span>
                            </a>
                          </div>
                        `:_`
                          <span style="font-size: 0.75rem; color: #94a3b8;">ارفع الحل بصيغة PDF أو صورة واضحة (الحد الأقصى 25MB)</span>
                        `}

                        <!-- File Upload Trigger (PDF or Images) -->
                        ${p.can_submit===!1||O?`<p role="status" style="color:#9f1239;background:#fff1f2;padding:12px;border-radius:10px">${u(se(p))} · ${uiText("انتهى موعد التسليم")}</p>`:`<div>
                          <input type="file" id="hw-file-input-${u(p.id)}" accept="application/pdf,image/*,.pdf,.jpg,.jpeg,.png,.webp,.heic" style="display: none;"
                            onchange="window.centrlyApp && window.centrlyApp.handleStudentHomeworkUpload ? window.centrlyApp.handleStudentHomeworkUpload('${u(p.id)}', this.files[0]) : null">

                          <button type="button" onclick="document.getElementById('hw-file-input-${u(p.id)}').click()" id="hw-upload-btn-${u(p.id)}"
                            style="background: ${T?"#dc2626":"#059669"}; color: #ffffff; border: 1px solid ${T?"#b91c1c":"#059669"}; padding: 0.45rem 0.95rem; border-radius: 0.5rem; font-size: 0.825rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 0.35rem; transition: all 0.2s; box-shadow: 0 2px 6px ${T?"rgba(220,38,38,0.3)":"rgba(5,150,105,0.25)"};">
                            ${b("upload",14,"#ffffff")}
                            <span>${T?"رفع حل الواجب الجديد (إعادة التسليم)":M?"تعديل / رفع نسخة أحدث":"رفع حل الواجب (PDF أو صورة)"}</span>
                          </button>
                        </div>`}
                      </div>

                    </div>

                    <!-- Notebook Instructions -->
                    <div style="display: flex; align-items: center; gap: 0.4rem; font-size: 0.78rem; color: #1e40af; background: #eff6ff; padding: 0.45rem 0.75rem; border-radius: 0.45rem; border: 1px solid #bfdbfe; margin-top: 0.25rem;">
                      ${b("edit",14,"#1e40af")}
                      <span><b>طريقة التسليم:</b> قم بحل الأسئلة في كشكولك بخط واضح، ثم صوّر الصفحات بكاميرا الموبايل وارفع الصورة أو ملف الـ PDF عبر زر الرفع أعلاه مباشرة.</span>
                    </div>

                  </div>
                `}).join(""):_`
                <div style="text-align: center; padding: 1.75rem 1rem; color: #166534; font-size: 0.88rem; background: #f0fdf4; border-radius: 0.75rem; border: 1px dashed #86efac;">
                  <div style="display: flex; justify-content: center; margin-bottom: 0.4rem; color: #166534;">${b("check",32,"#166534")}</div>
                  <b>رائع جداً! لا توجد واجبات مطلوبة منك حالياً.</b><br>
                  <span style="font-size: 0.78rem; color: #15803d;">كافة واجباتك منجزة، أو لم يقم المعلم بنشر واجبات جديدة بعد.</span>
                </div>
              `}
            </div>
          </div>

          ${f.length>0?_`
            <!-- Study Materials & Lecture Notes Section -->
            <div id="student-study-materials-section" style="background: #fff; border-radius: 1rem; padding: 1.25rem; box-shadow: 0 2px 8px rgba(0,0,0,0.04); border: 1px solid #e2e8f0;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
                <div>
                  <h2 style="font-size: 1.05rem; font-weight: 800; color: #0f172a; margin: 0; display: flex; align-items: center; gap: 0.4rem;">
                    ${b("materials",18,"#8b5cf6")}
                    <span>المذكرات والملازم الدراسية</span>
                  </h2>
                  <p style="font-size: 0.75rem; color: #64748b; margin: 0.2rem 0 0 0;">
                    تحميل المذكرات والشروحات الخاصة بمجموعتك
                  </p>
                </div>
                <span class="badge badge-blue" style="font-weight: 700;">${f.length} ملف متاح</span>
              </div>

              <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                ${f.map(p=>De(p,r,l,h)).join("")}
              </div>
            </div>
          `:""}

          <!-- Finished Homeworks (Bottom Archive - Compact Single Row as requested) -->
          <div style="background: #fff; border-radius: 1rem; padding: 1.25rem; box-shadow: 0 2px 8px rgba(0,0,0,0.04); border: 1px solid #e2e8f0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 0.65rem; flex-wrap: wrap; gap: 0.5rem;">
              <div>
                <h3 style="font-size: 0.95rem; font-weight: 800; color: #334155; margin: 0; display: flex; align-items: center; gap: 0.4rem;">
                  ${b("check",16,"#059669")}
                  <span>سجل الواجبات السابقة والمنتهية</span>
                </h3>
                <p style="font-size: 0.73rem; color: #64748b; margin: 0.15rem 0 0 0;">
                  أرشيف الواجبات المكتملة أو التي انتهى موعد تسليمها
                </p>
              </div>
              <span style="font-size: 0.75rem; font-weight: 700; color: #64748b; background: #f1f5f9; padding: 0.2rem 0.55rem; border-radius: 0.4rem; border: 1px solid #cbd5e1;">
                ${P.length} واجب منتهي
              </span>
            </div>

            <div style="display: flex; flex-direction: column; gap: 0.5rem;">
              ${P.length>0?P.map(p=>{let k=p.submission_status==="approved";return _`
                  <div style="background: ${k?"#fbfdfc":"#fefefe"}; border: 1px solid ${k?"#bbf7d0":"#fecaca"}; border-radius: 0.6rem; padding: 0.55rem 0.85rem; display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap;">

                    <!-- Homework Title & Date (Single Row) -->
                    <div style="display: flex; align-items: center; gap: 0.5rem; flex: 1; min-width: 170px;">
                      <span style="color: ${k?"#10b981":"#ef4444"}; display: flex; align-items: center;">
                        ${b(k?"check":"close",15,k?"#10b981":"#ef4444")}
                      </span>
                      <span style="font-size: 0.85rem; font-weight: 800; color: #1e293b;">
                        ${u(p.title)}
                      </span>
                      ${p.due_date?`
                        <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 500;">
                          (${u(p.due_date)})
                        </span>
                      `:""}
                    </div>

                    <!-- Compact Status Badge: تم تسليمه / لم يتم تسليمه -->
                    <div style="display: flex; align-items: center; gap: 0.45rem;">
                      ${k?_`
                        <span style="font-size: 0.75rem; font-weight: 800; color: #059669; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 0.2rem 0.55rem; border-radius: 0.4rem; display: inline-flex; align-items: center; gap: 0.25rem;">
                          ${b("check",12,"#059669")}
                          <span>تم تسليمه</span>
                        </span>
                        ${p.submission_url?_`
                          <a href="${u(p.submission_url)}" target="_blank" rel="noopener noreferrer"
                            style="font-size: 0.75rem; color: #2563eb; font-weight: 700; text-decoration: underline; display: inline-flex; align-items: center; gap: 0.2rem; padding: 0.15rem 0.35rem;">
                            ${b("file",12,"#2563eb")}
                            <span>معاينة حلك</span>
                          </a>
                        `:""}
                      `:_`
                        <span style="font-size: 0.75rem; font-weight: 800; color: #dc2626; background: #fef2f2; border: 1px solid #fca5a5; padding: 0.2rem 0.55rem; border-radius: 0.4rem; display: inline-flex; align-items: center; gap: 0.25rem;">
                          ${b("close",12,"#dc2626")}
                          <span>لم يتم تسليمه</span>
                        </span>
                      `}
                    </div>

                  </div>
                `}).join(""):_`
                <div style="text-align: center; padding: 1rem; color: #94a3b8; font-size: 0.8rem; background: #f8fafc; border-radius: 0.5rem; border: 1px dashed #e2e8f0;">
                  لا توجد واجبات سابقة مسجلة حتى الآن.
                </div>
              `}
            </div>
          </div>

        </div>

        <!-- ================= TAB 3: EXAMS (الامتحانات) ================= -->
        <div id="student-tab-content-exams" style="display: ${i==="exams"?"flex":"none"}; flex-direction: column; gap: 1rem;">

          <!-- Quiz KPI Summary -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.75rem;">
            <div style="background: #fff; padding: 1.1rem 0.85rem; border-radius: 0.85rem; border: 1px solid #e2e8f0; text-align: center; box-shadow: 0 1px 4px rgba(0,0,0,0.02);">
              <div style="font-size: 0.75rem; font-weight: 700; color: #64748b;">معدل درجاتك</div>
              <div style="font-size: 1.6rem; font-weight: 900; color: #1d4ed8; margin-top: 0.2rem;">
                ${u(n.quiz_average_percentage||"—")}
              </div>
              <div style="font-size: 0.725rem; color: #64748b; margin-top: 0.2rem;">
                متوسط أدائك في الكويزات
              </div>
            </div>

            <div style="background: #fff; padding: 1.1rem 0.85rem; border-radius: 0.85rem; border: 1px solid #e2e8f0; text-align: center; box-shadow: 0 1px 4px rgba(0,0,0,0.02);">
              <div style="font-size: 0.75rem; font-weight: 700; color: #64748b;">الكويزات المرصودة</div>
              <div style="font-size: 1.6rem; font-weight: 900; color: #059669; margin-top: 0.2rem;">
                ${u(n.total_quizzes||o.length)}
              </div>
              <div style="font-size: 0.725rem; color: #64748b; margin-top: 0.2rem;">
                اختبار تم تصحيحه
              </div>
            </div>
          </div>

          <!-- Active Online Quizzes Section -->
          ${m.length>0?_`
            <div style="background: #ffffff; border-radius: 1rem; padding: 1.25rem; box-shadow: 0 2px 8px rgba(0,0,0,0.04); border: 2px solid #3b82f6;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 0.65rem;">
                <div>
                  <h2 style="font-size: 1.05rem; font-weight: 800; color: #1e3a8a; margin: 0; display: flex; align-items: center; gap: 0.4rem;">
                    ${b("edit",18,"#2563eb")}
                    <span>امتحانات تفاعلية أونلاين متاحة لك الآن</span>
                  </h2>
                  <p style="font-size: 0.75rem; color: #64748b; margin: 0.2rem 0 0 0;">
                    اختبر مستواك، الأسئلة تظهر سؤالاً بسؤال مع تايمر للوقت
                  </p>
                </div>
                <span class="badge badge-blue" style="font-weight: 800;">${m.length} امتحان متاح</span>
              </div>

              <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                ${m.map(p=>{let k={};try{k=typeof p.questions=="string"?JSON.parse(p.questions):p.questions||{}}catch{}let I=k.question_count||k.questions?.length||0,B=k.time_limit_minutes||20,H=ee(),O=H.date,M=H.time,T=!0,z="";return k.available_date&&k.available_date!==O?k.available_date>O?(T=!1,z=`متاح بتاريخ ${k.available_date}`):(T=!1,z="انتهت فترة الامتحان"):k.start_time&&M<k.start_time?(T=!1,z=`يبدأ الساعة ${k.start_time}`):k.end_time&&M>k.end_time&&(T=!1,z="انتهى وقت الامتحان"),_`
                    <div style="background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 0.75rem; padding: 1rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem;">
                      <div>
                        <div style="font-weight: 900; font-size: 0.95rem; color: #0f172a;">${u(p.title)}</div>
                        <div style="font-size: 0.78rem; color: #64748b; margin-top: 0.25rem; display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                          <span>${u(k.subject||"الفيزياء")}</span>
                          <span>•</span>
                          <span>${I} أسئلة</span>
                          <span>•</span>
                          <span>المدة: ${B} دقيقة</span>
                          ${k.start_time&&k.end_time?_`<span>• (من ${k.start_time} إلى ${k.end_time})</span>`:""}
                        </div>
                      </div>

                      <div>
                        ${p.submission_status==="approved"?_`
                          <span style="background: #ecfdf5; color: #059669; font-weight: 800; font-size: 0.8rem; padding: 0.35rem 0.75rem; border-radius: 0.5rem; border: 1px solid #a7f3d0; display: inline-flex; align-items: center; gap: 0.25rem;">
                            ${b("check",14,"#059669")}
                            <span>تم الحل والتصحيح بنجاح</span>
                          </span>
                        `:p.submission_status==="needs_grading"?_`
                          <span style="background: #fffbeb; color: #d97706; font-weight: 800; font-size: 0.8rem; padding: 0.35rem 0.75rem; border-radius: 0.5rem; border: 1px solid #fde68a; display: inline-flex; align-items: center; gap: 0.25rem;">
                            ${b("clock",14,"#d97706")}
                            <span>تم التسليم (قيد تصحيح المقالي بالعين)</span>
                          </span>
                        `:T?_`
                          <button
                            type="button"
                            class="btn btn-primary"
                            style="font-weight: 800; font-size: 0.85rem; padding: 0.5rem 1.1rem; border-radius: 0.6rem; display: inline-flex; align-items: center; gap: 0.4rem; box-shadow: 0 2px 8px rgba(37,99,235,0.25);"
                            onclick="window.startStudentOnlineExam('${u(p.id)}')"
                          >
                            <span>بدء الامتحان الآن</span>
                            <span>←</span>
                          </button>
                        `:`
                          <span style="background: #fef2f2; color: #b91c1c; font-weight: 800; font-size: 0.8rem; padding: 0.35rem 0.75rem; border-radius: 0.5rem; border: 1px solid #fecaca; display: inline-flex; align-items: center; gap: 0.25rem;">
                            ${b("clock",14,"#b91c1c")}
                            <span>${u(z)}</span>
                          </span>
                        `}
                      </div>
                    </div>
                  `}).join("")}
              </div>
            </div>
          `:""}

          <!-- Quizzes List -->
          <div style="background: #fff; border-radius: 1rem; padding: 1.25rem; box-shadow: 0 2px 8px rgba(0,0,0,0.04); border: 1px solid #e2e8f0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 0.75rem;">
              <h2 style="font-size: 1rem; font-weight: 800; color: #0f172a; margin: 0; display: flex; align-items: center; gap: 0.4rem;">
                ${b("chart",18,"var(--centrly-blue-700)")}
                <span>سجل درجات الكويزات الدورية</span>
              </h2>
              <span class="badge badge-blue" style="font-weight: 700;">${o.length} كويز</span>
            </div>

            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              ${o.length>0?o.map(p=>{let k=p.percentage>=85?"#059669":p.percentage>=65?"#d97706":"#dc2626",I=p.percentage>=85?"#ecfdf5":p.percentage>=65?"#fffbeb":"#fef2f2";return`
                  <div style="padding: 1rem; border-radius: 0.75rem; background: #f8fafc; border: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 0.5rem;">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
                      <div>
                        <div style="font-weight: 800; font-size: 0.95rem; color: #0f172a;">${u(p.title)}</div>
                        ${p.date?_`<div style="font-size: 0.75rem; color: #64748b; margin-top: 0.15rem;">تاريخ الكويز: ${u(p.date)}</div>`:""}
                      </div>

                      <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <span style="font-size: 0.75rem; font-weight: 800; color: ${k}; background: ${I}; padding: 0.2rem 0.55rem; border-radius: 0.4rem;">
                          ${u(p.tier)}
                        </span>
                        <span style="font-size: 1.1rem; font-weight: 900; color: #1d4ed8; font-family: monospace; background: #eff6ff; padding: 0.25rem 0.65rem; border-radius: 0.4rem; border: 1px solid #bfdbfe;">
                          ${u(p.score)} / ${u(p.max_score)}
                        </span>
                      </div>
                    </div>

                    <!-- Visual Progress Bar -->
                    <div style="width: 100%; height: 6px; background: #e2e8f0; border-radius: 9999px; overflow: hidden; margin-top: 0.25rem;">
                      <div style="width: ${Math.min(100,Math.max(0,p.percentage))}%; height: 100%; background: ${k}; border-radius: 9999px;"></div>
                    </div>

                    ${p.note?_`
                      <div style="font-size: 0.8rem; background: #fff; padding: 0.4rem 0.65rem; border-radius: 0.4rem; border-right: 3px solid #1d4ed8; color: #334155; margin-top: 0.25rem;">
                        <b>ملاحظة المعلم:</b> ${u(p.note)}
                      </div>
                    `:""}
                  </div>
                `}).join(""):_`
                <div style="text-align: center; padding: 2rem 1rem; color: #64748b; font-size: 0.85rem; background: #f8fafc; border-radius: 0.75rem; border: 1px dashed #cbd5e1;">
                  لم يتم رصد درجات كويزات حتى الآن. ستظهر نتائجك هنا فور تصحيح المعلم للكويز مباشرة.
                </div>
              `}
            </div>
          </div>

        </div>

        <!-- ================= TAB 4: VIDEOS (فيديوهات الشرح) ================= -->
        <div id="student-tab-content-videos" style="display: ${i==="videos"?"flex":"none"}; flex-direction: column; gap: 1rem;">

          <div style="background: #fff; border-radius: 1rem; padding: 1.25rem; box-shadow: 0 2px 8px rgba(0,0,0,0.04); border: 1px solid #e2e8f0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
              <div>
                <h2 style="font-size: 1.05rem; font-weight: 800; color: #0f172a; margin: 0; display: flex; align-items: center; gap: 0.4rem;">
                  ${b("video",18,"#7c3aed")}
                  <span>فيديوهات الشرح والمراجعة</span>
                </h2>
                <p style="font-size: 0.75rem; color: #64748b; margin: 0.2rem 0 0 0;">
                  شروحات مسجلة وحلول التمارين مؤمنة بعلامة مائية لبياناتك الشخصية
                </p>
              </div>
              <span class="badge" style="background: #f5f3ff; color: #7c3aed; border: 1px solid #ede9fe; font-weight: 800;">
                ${d.length} فيديو متاح
              </span>
            </div>

            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              ${d.length>0?d.map(p=>De(p,r,l,h)).join(""):_`
                <div style="text-align: center; padding: 2rem 1rem; color: #64748b; font-size: 0.85rem; background: #f8fafc; border-radius: 0.75rem; border: 1px dashed #cbd5e1;">
                  لا توجد فيديوهات شرح منشورة لمجموعتك حالياً.
                </div>
              `}
            </div>
          </div>

        </div>

        <!-- ================= TAB 5: ATTENDANCE HISTORY (الحضور والغياب) ================= -->
        <div id="student-tab-content-attendance" style="display: ${i==="attendance"?"flex":"none"}; flex-direction: column; gap: 1rem;">

          <!-- Attendance KPI Summary -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.75rem;">
            <div style="background: #fff; padding: 1.1rem 0.85rem; border-radius: 0.85rem; border: 1px solid #e2e8f0; text-align: center; box-shadow: 0 1px 4px rgba(0,0,0,0.02);">
              <div style="font-size: 0.75rem; font-weight: 700; color: #64748b;">نسبة التزامك</div>
              <div style="font-size: 1.6rem; font-weight: 900; color: #10b981; margin-top: 0.2rem;">
                ${u(n.attendance_rate)}
              </div>
              <div style="font-size: 0.725rem; color: #64748b; margin-top: 0.2rem;">
                ${u(n.attended_count)} حاضر / ${u(n.total_sessions)} حصة
              </div>
            </div>

            <div style="background: #fff; padding: 1.1rem 0.85rem; border-radius: 0.85rem; border: 1px solid #e2e8f0; text-align: center; box-shadow: 0 1px 4px rgba(0,0,0,0.02);">
              <div style="font-size: 0.75rem; font-weight: 700; color: #64748b;">مرات الغياب</div>
              <div style="font-size: 1.6rem; font-weight: 900; color: ${n.absent_count>1?"#ef4444":"#64748b"}; margin-top: 0.2rem;">
                ${u(n.absent_count)}
              </div>
              <div style="font-size: 0.725rem; color: #64748b; margin-top: 0.2rem;">
                ${n.absent_count===0?"التزام ممتاز بالحضور":"تنبيه: احرص على عدم تفويت الحصص"}
              </div>
            </div>
          </div>

          <!-- Attendance Records -->
          <div style="background: #fff; border-radius: 1rem; padding: 1.25rem; box-shadow: 0 2px 8px rgba(0,0,0,0.04); border: 1px solid #e2e8f0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 0.75rem;">
              <h2 style="font-size: 1rem; font-weight: 800; color: #0f172a; margin: 0; display: flex; align-items: center; gap: 0.4rem;">
                ${b("calendar",18,"var(--centrly-blue-700)")}
                <span>سجل حضور الحصص</span>
              </h2>
              <span class="badge badge-blue" style="font-weight: 700;">${t.length} حصة</span>
            </div>

            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              ${t.length>0?t.map(p=>_`
                <div style="padding: 0.85rem; border-radius: 0.75rem; background: #f8fafc; border: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 0.4rem;">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div style="font-weight: 700; font-size: 0.9rem; color: #0f172a;">
                      حصة رقم ${u(p.session_number)} • ${u(p.session_date)}
                    </div>
                    <span class="badge ${p.attended?"badge-success":"badge-danger"}">
                      ${p.attended?"حاضر":"غائب"}
                    </span>
                  </div>

                  ${p.comment?_`
                    <div style="font-size: 0.8rem; background: #fff; padding: 0.4rem 0.65rem; border-radius: 0.4rem; border-right: 3px solid #1d4ed8; color: #0f172a; margin-top: 0.25rem;">
                      <span><b>ملاحظة المعلم:</b> ${u(p.comment)}</span>
                    </div>
                  `:""}
                </div>
              `).join(""):_`
                <div style="text-align: center; padding: 2rem 1rem; color: #64748b; font-size: 0.85rem; background: #f8fafc; border-radius: 0.75rem; border: 1px dashed #cbd5e1;">
                  لا توجد حصص مسجلة حتى الآن.
                </div>
              `}
            </div>
          </div>

        </div>

        <!-- ================= TAB 6: STUDENT ATTENDANCE BARCODE PASS ================= -->
        <div id="student-tab-content-card" style="display: ${i==="card"?"flex":"none"}; flex-direction: column; gap: 0.85rem; align-items: center; width: 100%;">
          <div style="width: 100%; max-width: 420px;">
            ${ce(r)}
          </div>
        </div>

        <!-- Student Portal Security & Integrity Note -->
        <div style="text-align: center; padding: 1rem 0; font-size: 0.75rem; color: #94a3b8; line-height: 1.6;">
          رابطك الشخصي لمتابعة دراستك • تتحدث البيانات والدرجات تلقائياً<br>
          بوابة الطالب الرسمية — ${u($)}
        </div>

        <!-- Walkthrough Onboarding Tour Modal -->
        ${Me()}

      </div>
    </div>
  `}typeof window<"u"&&(window.switchStudentPortalTab=function(e){try{typeof localStorage<"u"&&localStorage.setItem("centrly_portal_student_tab",e),typeof sessionStorage<"u"&&sessionStorage.setItem("centrly_portal_student_tab",e)}catch{}["dashboard","materials","exams","videos","attendance","card"].forEach(r=>{let s=document.getElementById("student-tab-content-"+r),n=document.getElementById("student-tab-btn-"+r);s&&(s.style.display=r===e?"flex":"none"),n&&(n.style.background=r===e?"#ffffff":"transparent",n.style.color=r===e?"#0f172a":"#475569",n.style.boxShadow=r===e?"0 2px 6px rgba(15,23,42,0.08)":"none")})},window.scrollToHomework=function(e){window.switchStudentPortalTab&&window.switchStudentPortalTab("materials");let i=e?document.getElementById("hw-card-"+e):null;if(i)i.scrollIntoView({behavior:"smooth",block:"center"}),i.style.outline="2px solid #f59e0b",setTimeout(()=>{i.style.outline="none"},2500);else{let r=document.getElementById("student-tab-content-materials");r&&r.scrollIntoView({behavior:"smooth"})}},window.togglePdfHelper=function(){let e=document.getElementById("pdf-helper-content"),i=document.getElementById("pdf-helper-arrow");if(!e)return;e.style.display==="none"||!e.style.display?(e.style.display="block",i&&(i.style.transform="rotate(180deg)")):(e.style.display="none",i&&(i.style.transform="rotate(0deg)"))},window.startStudentOnlineExam=async function(e){if(window.__examOpening)return;window.__examOpening=!0;let r=(window.__portalMaterials||[]).find(c=>c.id===e);if(!r){window.__examOpening=!1;return}let s;try{let c=window.__portalToken||new URLSearchParams(location.search).get("token");s=await ke((m,l)=>U("/public/quizzes/"+m,{method:"POST",body:l}),c,e,(m,l)=>{if(window.__currentExam?.attempt!==s)return;let d=document.getElementById("examSaveStatus");d&&(d.textContent=m==="saved"?"إجاباتك محفوظة":m==="saving"?"جار حفظ إجاباتك…":m==="submitted"?"تم تسليم المحاولة":l||"تعذر الحفظ؛ حافظ على اتصال الإنترنت")})}catch(c){alert(c.message);return}finally{window.__examOpening=!1}if(s.submitted){alert(s.submitted.message||"هذا الامتحان مسلّم بالفعل");return}window.__currentExam?.attempt?.dispose(),window.__currentExam?.timerInterval&&clearInterval(window.__currentExam.timerInterval);let n=s.definition,t=n.questions;window.__currentExam={materialId:s.materialId,title:r.title,subject:n.subject||"",timeLimitMinutes:n.time_limit_minutes||20,questions:t,currentIndex:0,answers:s.answers,timeRemaining:s.remaining(),timerInterval:null,attempt:s};let o=document.getElementById("studentExamModalOverlay");o||(o=document.createElement("div"),o.id="studentExamModalOverlay",o.style.cssText=`
        position: fixed; inset: 0; z-index: 999999;
        background: rgba(15, 23, 42, 0.8);
        backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center;
        padding: 1rem; overflow-y: auto; font-family: 'Cairo', sans-serif;
      `,document.body.appendChild(o)),window.__currentExam.timerInterval&&clearInterval(window.__currentExam.timerInterval),window.__currentExam.timerInterval=setInterval(()=>{window.__currentExam.timeRemaining=window.__currentExam.attempt.remaining();let c=document.getElementById("examTimerCountdown");if(c){let m=Math.max(0,Math.floor(window.__currentExam.timeRemaining/60)),l=Math.max(0,window.__currentExam.timeRemaining%60);c.textContent=`${m.toString().padStart(2,"0")}:${l.toString().padStart(2,"0")}`,window.__currentExam.timeRemaining<120&&(c.style.color="#ef4444",c.style.fontWeight="900")}window.__currentExam.timeRemaining<=0&&(clearInterval(window.__currentExam.timerInterval),alert("انتهى وقت الامتحان المخصص! سيتم تسليم إجاباتك تلقائياً الآن."),window.submitStudentOnlineExam(!0))},1e3),window.renderStudentExamRunner()},window.renderStudentExamRunner=function(){let e=window.__currentExam,i=document.getElementById("studentExamModalOverlay");if(!e||!i)return;let r=e.questions[e.currentIndex],s=e.questions.length,n=r.type!=="essay",t=e.answers[r.id],o=Math.floor(e.timeRemaining/60),c=e.timeRemaining%60,m=`${o.toString().padStart(2,"0")}:${c.toString().padStart(2,"0")}`;i.innerHTML=_`
      <div style="display:grid;gap:.75rem;width:100%;max-width:680px;margin:auto">
      ${e.submissionFailed?st('<div dir="rtl" role="alert" style="background:#fff7ed;color:#9a3412;padding:1rem;border-radius:12px">لم يتأكد التسليم. إجاباتك باقية ومثبتة هنا.<button class="btn btn-primary" style="min-height:44px;margin:.5rem" onclick="window.submitStudentOnlineExam(true)">إعادة محاولة التسليم</button></div>'):""}
      <div dir="rtl" style="background: #ffffff; border-radius: 16px; max-width: 680px; width: 100%; box-shadow: 0 25px 50px rgba(0,0,0,0.3); overflow: hidden; border: 1px solid #e2e8f0; margin: auto; display: flex; flex-direction: column;">

        <!-- Header Strip -->
        <div style="background: #1e3a8a; color: #ffffff; padding: 1rem 1.25rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem;">
          <div>
            <div style="font-weight: 900; font-size: 1.1rem;">${u(e.title)}</div>
            <div style="font-size: 0.78rem; color: #93c5fd; margin-top: 0.15rem;">مادة ${u(e.subject)} • سؤال ${e.currentIndex+1} من ${s}</div>
          </div>

          <!-- Timer Clock Badge -->
          <div style="background: #0f172a; padding: 0.4rem 0.85rem; border-radius: 30px; display: flex; align-items: center; gap: 0.45rem; border: 1.5px solid #3b82f6;">
            <span style="font-size: 0.8rem; color: #94a3b8;">الوقت المتبقي:</span>
            <span id="examTimerCountdown" style="font-family: monospace; font-size: 1.15rem; font-weight: 900; color: #38bdf8;">
              ${m}
            </span>
          </div>
        </div>

        <p id="examSaveStatus" role="status" style="margin:.5rem 1.25rem;font-size:.8rem">إجاباتك تتحفظ أثناء الحل. حافظ على اتصال الإنترنت.</p>
        <!-- Question Body Card -->
        <div style="padding: 1.5rem; flex: 1;">

          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.85rem; gap: 0.5rem;">
            <div style="font-size: 1.1rem; font-weight: 800; color: #0f172a; line-height: 1.6;">
              <span style="color: #2563eb; font-weight: 900;">(${e.currentIndex+1})</span>
              ${u(r.text||"")}
            </div>
            <span style="background: #eff6ff; color: #1e40af; font-size: 0.78rem; font-weight: 800; padding: 3px 8px; border-radius: 6px; white-space: nowrap;">
              [${r.points||1} درجات]
            </span>
          </div>

          ${r.image_url?_`
            <div style="text-align: center; margin: 1rem 0;">
              <img src="${u(r.image_url)}" alt="صورة المسألة" style="max-height: 220px; max-width: 100%; border-radius: 8px; border: 1px solid #cbd5e1; box-shadow: 0 2px 6px rgba(0,0,0,0.08);" />
            </div>
          `:""}

          <!-- MCQ Options or Essay Area -->
          ${n?`
            <div style="display: flex; flex-direction: column; gap: 0.65rem; margin-top: 1.25rem;">
              ${["أ","ب","ج","د"].map((l,d)=>{let f=Number(t)===d,h=r.choices?.[d]||"";return`
                  <div
                    onclick="window.selectExamChoice(${d})"
                    style="display: flex; align-items: center; gap: 0.75rem; padding: 0.85rem 1rem; border-radius: 10px; border: 2px solid ${f?"#2563eb":"#e2e8f0"}; background: ${f?"#eff6ff":"#ffffff"}; cursor: pointer; transition: all 0.15s ease;"
                  >
                    <span style="width: 28px; height: 28px; border-radius: 50%; border: 2px solid ${f?"#2563eb":"#94a3b8"}; background: ${f?"#2563eb":"#fff"}; color: ${f?"#fff":"#64748b"}; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 0.85rem;">
                      ${l}
                    </span>
                    <span style="font-weight: 700; font-size: 0.95rem; color: ${f?"#1e40af":"#1e293b"}; flex: 1;">
                      ${u(h)}
                    </span>
                  </div>
                `}).join("")}
            </div>
          `:_`
            <div style="margin-top: 1rem;">
              <label style="font-weight: 800; font-size: 0.85rem; color: #1e293b; margin-bottom: 0.35rem; display: block;">
                اكتب إجابتك المقالية بالتفصيل هنا:
              </label>
              <textarea
                rows="4"
                class="form-input"
                placeholder="اكتب خطوات الحل أو الإجابة النموذجية الخاصة بك..."
                style="width: 100%; font-size: 0.95rem; line-height: 1.6; border: 2px solid #cbd5e1; border-radius: 8px; padding: 0.75rem;"
                oninput="window.setExamEssayAnswer(this.value)"
              >${u(t||"")}</textarea>
            </div>
          `}

        </div>

        <!-- Question Navigation Dots Strip -->
        <div style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 0.75rem 1.25rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem;">

          <div style="display: flex; gap: 0.35rem; flex-wrap: wrap;">
            ${e.questions.map((l,d)=>{let f=d===e.currentIndex,h=e.answers[l.id]!==void 0&&e.answers[l.id]!=="";return`
                <button
                  type="button"
                  onclick="window.goToExamQuestion(${d})"
                  style="width: 28px; height: 28px; border-radius: 6px; font-weight: 800; font-size: 0.78rem; border: 1.5px solid ${f?"#1e3a8a":h?"#10b981":"#cbd5e1"}; background: ${f?"#1e3a8a":h?"#dcfce7":"#ffffff"}; color: ${f?"#ffffff":h?"#15803d":"#64748b"}; cursor: pointer;"
                >
                  ${d+1}
                </button>
              `}).join("")}
          </div>

          <div style="display: flex; gap: 0.5rem; align-items: center;">
            <button
              type="button"
              class="btn btn-secondary"
              style="padding: 0.45rem 0.85rem; font-size: 0.85rem; font-weight: 700;"
              onclick="window.prevExamQuestion()"
              ${e.currentIndex===0?'disabled style="opacity: 0.5;"':""}
            >
              السابق
            </button>

            ${e.currentIndex<s-1?_`
              <button
                type="button"
                class="btn btn-primary"
                style="padding: 0.45rem 1rem; font-size: 0.85rem; font-weight: 800;"
                onclick="window.nextExamQuestion()"
              >
                التالي
              </button>
            `:_`
              <button
                type="button"
                class="btn"
                style="background: #059669; color: #fff; border: none; padding: 0.45rem 1.25rem; font-size: 0.88rem; font-weight: 900; border-radius: 8px; cursor: pointer; box-shadow: 0 2px 8px rgba(5,150,105,0.3);"
                onclick="window.submitStudentOnlineExam(false)"
              >
                تسليم الامتحان
              </button>
            `}
          </div>

        </div>

      </div></div>
    `,e.submissionFailed&&(i.querySelectorAll("textarea").forEach(l=>l.readOnly=!0),i.querySelectorAll("[onclick*=selectExamChoice]").forEach(l=>l.style.pointerEvents="none"))},window.selectExamChoice=function(e){let i=window.__currentExam;if(!i)return;let r=i.questions[i.currentIndex];i.attempt.setAnswer(r.id,e)&&window.renderStudentExamRunner()},window.setExamEssayAnswer=function(e){let i=window.__currentExam;if(!i)return;let r=i.questions[i.currentIndex];i.attempt.setAnswer(r.id,e)},window.nextExamQuestion=function(){let e=window.__currentExam;!e||e.currentIndex>=e.questions.length-1||(e.currentIndex++,window.renderStudentExamRunner())},window.prevExamQuestion=function(){let e=window.__currentExam;!e||e.currentIndex<=0||(e.currentIndex--,window.renderStudentExamRunner())},window.goToExamQuestion=function(e){let i=window.__currentExam;!i||e<0||e>=i.questions.length||(i.currentIndex=e,window.renderStudentExamRunner())},window.submitStudentOnlineExam=async function(e){let i=window.__currentExam;if(!i||i.submitting)return;if(!e){let s=Object.keys(i.answers).filter(t=>i.answers[t]!==void 0&&i.answers[t]!=="").length,n=i.questions.length;if(s<n){if(!confirm(`لقد قمت بالإجابة على (${s}) من أصل (${n}) أسئلة. هل أنت متأكد من رغبتك في تسليم الامتحان الآن؟`))return}else if(!confirm("هل أنت متأكد من تسليم إجاباتك وإنهاء الامتحان؟"))return}i.submitting=!0,i.timerInterval&&clearInterval(i.timerInterval);let r=window.__portalToken||(typeof location<"u"?new URLSearchParams(location.search).get("token"):"");try{let s=await i.attempt.submit(),n=document.getElementById("studentExamModalOverlay");s?.success?n&&(n.innerHTML=_`
            <div dir="rtl" style="background: #ffffff; border-radius: 16px; max-width: 480px; width: 100%; padding: 2rem; text-align: center; box-shadow: 0 25px 50px rgba(0,0,0,0.3); border: 1px solid #e2e8f0; margin: auto;">
              <div style="display: flex; justify-content: center; margin-bottom: 0.75rem; color: #059669;">
                <div style="background: #ecfdf5; border: 2px solid #a7f3d0; border-radius: 50%; width: 64px; height: 64px; display: flex; align-items: center; justify-content: center;">
                  ${b("check",36,"#059669")}
                </div>
              </div>
              <h2 style="font-size: 1.3rem; font-weight: 900; color: #1e3a8a; margin: 0 0 0.5rem 0;">
                ${s.is_graded?"تم تصحيح امتحانك بنجاح!":"تم تسليم الامتحان بنجاح!"}
              </h2>
              <p style="font-size: 0.9rem; color: #475569; line-height: 1.6; margin-bottom: 1.25rem;">
                ${u(s.message||"أحسنت صنعاً")}
              </p>
              ${s.is_graded?_`
                <div style="background: #f0fdf4; border: 2px solid #86efac; border-radius: 10px; padding: 1rem; margin-bottom: 1.25rem;">
                  <span style="font-size: 0.85rem; font-weight: 800; color: #166534; display: block;">درجتك المحققة</span>
                  <span style="font-size: 2rem; font-weight: 900; color: #166534;">${s.score} / ${s.max_score}</span>
                </div>
              `:""}
              <button
                type="button"
                class="btn btn-primary"
                style="font-weight: 800; padding: 0.6rem 1.8rem; border-radius: 8px;"
                onclick="window.location.reload()"
              >
                العودة لبوابة المتابعة
              </button>
            </div>
          `):alert(s?.error?.message||"حدث خطأ أثناء تسليم الامتحان")}catch(s){i.submissionFailed=!0,window.renderStudentExamRunner(),alert(s?.message||"تعذر إرسال الإجابات، يرجى التحقق من اتصال الإنترنت")}finally{i.submitting=!1}});function ue(e){return!e&&e!==0?"":String(e).replace(/[٠-٩]/g,i=>String(i.charCodeAt(0)-1632)).replace(/[۰-۹]/g,i=>String(i.charCodeAt(0)-1776)).trim()}function Oe(e){return/^(?:[a-z0-9-]+\.)?centerly-eg\.com$/.test(e)||/^(?:[a-z0-9-]+\.)?centrly\.app$/.test(e)}function lt(e){try{let i=new URL(e);return i.origin===e&&i.protocol==="https:"&&!i.port&&Oe(i.hostname)}catch{return!1}}async function Fe(e,i,r,s,n=window.location,t=null){if(!Oe(n.hostname))return!1;let o=typeof window<"u"?window.__centrlyPortalArrival:null,c=t||(o?.token===i&&o.role===r&&o.origin===n.origin?o:await s("/public/portal/destination",{method:"POST",body:{token:i,role:r}}));if(o===c&&(window.__centrlyPortalArrival=null),!lt(c?.origin))throw new Error("تعذر تحديد وجهة المتابعة");if(e._portalPresentation=c.presentation||null,c.origin!==n.origin){if(!/^[A-Za-z0-9_-]{43}$/.test(c.ticket||""))throw new Error("تعذر تجهيز الانتقال الآمن");let m=r==="student"&&c.presentation?"/dashboard":"/portal-entry";return n.replace(`${c.origin}${m}#handoff=${encodeURIComponent(c.ticket)}`),!0}return r==="student"&&c.presentation?(n.replace("/dashboard"),!0):!1}var fe="centrly_portal_snapshot_v2:";async function dt(e,i){let r=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(i+":"+e));return Array.from(new Uint8Array(r),s=>s.toString(16).padStart(2,"0")).join("")}function ge(e,i){try{let r=atob(e.replace(/-/g,"+").replace(/_/g,"/")).split(":");return r.length===4&&/^\d+$/.test(r[2])&&Number(r[2])*1e3<=i}catch{return!1}}var ie=e=>JSON.parse(JSON.stringify(e));function he(e,i){try{let r=atob(e.replace(/-/g,"+").replace(/_/g,"/")).split(":");if(r.length===4&&/^\d+$/.test(r[2])&&/^[a-f0-9]{64}$/i.test(r[3]))return i?.student?.id===r[1]&&i.student.tenant_id===r[0]}catch{}return!0}function ct({storage:e,clock:i=Date.now,hash:r=dt}={}){try{for(let a of e?[e]:[globalThis.localStorage,globalThis.sessionStorage])for(let g of["student","parent"])a?.removeItem("centrly_portal_snapshot_v1:"+g)}catch{}let s=new Map,n=new Map,t=a=>n.get(a)||0,o=()=>Object.assign(new Error("تغيرت البيانات أثناء التحديث"),{code:"PORTAL_CACHE_INVALIDATED"}),c=()=>{if(e)return e;try{if(!globalThis.localStorage.getItem("centrly_portal_token")&&globalThis.sessionStorage?.getItem("centrly_portal_token"))return globalThis.sessionStorage}catch{}return globalThis.localStorage};function m(a,g){try{let $=c().getItem("centrly_portal_token"),y=c().getItem("centrly_portal_role");return c().getItem("centrly_explicit_logout")!=="1"&&$===a&&(!y||y===g)}catch{return!0}}function l(a="student"){n.set(a,t(a)+1);try{c().removeItem(fe+a)}catch{}}async function d(a,g="student"){let $=t(g);if(!a||!m(a,g)||ge(a,i()))return null;try{let y=JSON.parse(c().getItem(fe+g)||"null");if(!y||y.version!==2||y.role!==g||!Number.isFinite(y.savedAt)||y.session!==await r(a,g))return null;let w=i()-y.savedAt;if($!==t(g)||!m(a,g)||w<0||w>864e5||!y.data?.student?.id||!y.data.student.tenant_id||!he(a,y.data))return null;let x=ie(y.data),S=g==="student"&&typeof x.features?.teaching_platform!="boolean"||x.announcements?.length>0||x.preferences?.show_student_rank===!0||x.preferences?.show_parent_rank===!0||x.preferences?.show_student_leaderboard===!0;if(delete x.leaderboard,delete x.announcements,x.summary)for(let v of["student_rank","group_size","rank_period"])delete x.summary[v];if(x.preferences&&(x.preferences={...x.preferences,show_student_rank:!1,show_parent_rank:!1,show_student_leaderboard:!1}),w>1800*1e3)for(let v of x.materials||[])String(v.submission_url||"").includes("/object/sign/")&&(v.submission_url=null);return{data:x,savedAt:y.savedAt,fresh:w<12e4&&!S}}catch{return null}}async function f(a,g,$="student",{savedAt:y=i(),generation:w=t($)}={}){if(!(!g?.student?.id||!g.student.tenant_id||!he(a,g)||!m(a,$)||ge(a,i()))&&!(!Number.isFinite(y)||y>i()||i()-y>864e5))try{let x=ie(g);for(let E of x.materials||[])if(["online_quiz","paper_quiz","paper_exam"].includes(E.type)){let A=E.questions;try{typeof A=="string"&&(A=JSON.parse(A))}catch{A={}}let P={};for(let p of["id","subject","quiz_number","legacy_quiz_ref","exam_mode","available_date","available_time","available_until","start_time","end_time","duration_minutes","time_limit_minutes","is_draft","is_archived","status","question_count","max_score"])A?.[p]!==void 0&&(P[p]=A[p]);P.questions=[],E.questions=P}let S={version:2,role:$,session:await r(a,$),savedAt:y,data:x};if(w!==t($)||!m(a,$))return;let v=JSON.stringify(S);v.length<=15e5&&c().setItem(fe+$,v)}catch{}}async function h(a,{role:g="student",request:$,onData:y=()=>{},force:w=!1}={}){let x=t(g);if(!m(a,g))throw Object.assign(new Error("تغير الحساب، افتح الصفحة مجددًا"),{code:"PORTAL_SESSION_CHANGED"});if(ge(a,i()))throw l(g),Object.assign(new Error("انتهت صلاحية الجلسة، سجّل الدخول مجددًا"),{status:401});let S=await d(a,g);if(x!==t(g))throw o();if(S&&y(ie(S.data),{cached:!0,savedAt:S.savedAt}),S?.fresh&&!w)return{data:S.data,cached:!0,savedAt:S.savedAt};let v;try{v=await r(a,g)}catch{v="memory-only:"+g+":"+a}v+=":"+x;let E=s.get(v);E||(E=(async()=>{let A=await $("/public/parent-portal?token="+encodeURIComponent(a));if(x!==t(g))throw o();if(!m(a,g))throw Object.assign(new Error("تغير الحساب، افتح الصفحة مجددًا"),{code:"PORTAL_SESSION_CHANGED"});if(!A?.student?.id||!he(a,A))throw new Error("تعذر التحقق من بيانات الحساب");return await f(a,A,g,{generation:x}),A})(),s.set(v,E),E.finally(()=>{s.get(v)===E&&s.delete(v)}).catch(()=>{}));try{let A=await E;if(x!==t(g))throw o();if(!m(a,g))throw Object.assign(new Error("تغير الحساب، افتح الصفحة مجددًا"),{code:"PORTAL_SESSION_CHANGED"});return y(ie(A),{cached:!1,savedAt:i()}),{data:A,cached:!1,savedAt:i()}}catch(A){if(!m(a,g))throw Object.assign(new Error("تغير الحساب، افتح الصفحة مجددًا"),{code:"PORTAL_SESSION_CHANGED"});if(A.status===401||A.status===403)throw m(a,g)&&l(g),A;if(A.code==="PORTAL_SESSION_CHANGED"||A.code==="PORTAL_CACHE_INVALIDATED")throw A;if(S&&m(a,g))return{data:S.data,cached:!0,stale:!0,savedAt:S.savedAt,error:A};throw A}}return{read:d,write:f,load:h,clear:l}}var L=ct();var pt="https://tutoring-backend-production-c8dd.up.railway.app/api";async function re(e,i={}){let r=new AbortController,s=setTimeout(()=>r.abort(),3e4),n=i.body&&(e.startsWith("/public/family/")||["/public/portal/destination","/public/portal/handoff"].includes(e));try{let t=await fetch(pt+e,{method:i.method||"GET",signal:r.signal,cache:"no-store",...i.body?{headers:{"Content-Type":n?"application/x-www-form-urlencoded;charset=UTF-8":"application/json"},body:n?new URLSearchParams(i.body).toString():JSON.stringify(i.body)}:{}}),o=await t.json();if(!t.ok){let c=new Error(o.error?.message||"تعذر تحميل البيانات، حاول مجددًا");throw c.status=t.status,c}return o}catch(t){throw t.name==="AbortError"?new Error("الاتصال استغرق وقتًا طويلًا. تحقق من الإنترنت وحاول مجددًا."):t instanceof TypeError?new Error("تعذر الاتصال. تحقق من الإنترنت وحاول مجددًا."):t}finally{clearTimeout(s)}}function ut(e){let i=e.getAppEl();i&&window.renderPortalOpening(i)}function oe(e,i,r){let s=e.getAppEl();if(!s)return;let n=s.querySelector("#basic-sync-status");if(n){n.textContent=r?"تعذر التحديث؛ بياناتك المحفوظة متاحة":"";return}let t=s.querySelector("#portalCacheStatus");t||(t=document.createElement("div"),t.id="portalCacheStatus",t.setAttribute("role","status"),t.className="portal-sync",t.style.cssText="justify-content:flex-end;padding:8px 20px",t.innerHTML=V('<span aria-live="polite"></span><button type="button" aria-label="تحديث بياناتك"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 6.1A8 8 0 0 1 19.6 10M4.4 14A8 8 0 0 0 17.9 17.9"/></svg></button>'),t.querySelector("button").addEventListener("click",async c=>{c.currentTarget.disabled=!0;try{await e.reloadStudentPortal()}finally{t.isConnected&&(t.querySelector("button").disabled=!1)}}),s.prepend(t));let o=new Date(i).toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"});t.querySelector("button").title="تحديث بياناتك • البيانات المحفوظة "+o,t.querySelector("span").textContent=r?"تعذر التحديث؛ بياناتك المحفوظة متاحة":""}function ft(e="",i=""){let r=i,s="student";if(typeof window<"u"){s="student";let o=new URLSearchParams(window.location.search);r||(r=o.get("phone")||o.get("user")||o.get("identifier")||"");let c=o.get("role");(c==="parent"||c==="student"||window.__teacherSubdomain)&&(s="student")}let n=s==="student",t=e?`<div id="portalLoginAlert" style="padding: 0.75rem 1rem; border-radius: 0.65rem; margin-bottom: 1.25rem; font-size: 0.85rem; font-weight: 600; background-color: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; display: flex; align-items: center; gap: 0.5rem;">
        ${b("alert",18,"#b91c1c")}
        <span>${u(e)}</span>
       </div>`:'<div id="portalLoginAlert" style="display: none; padding: 0.75rem 1rem; border-radius: 0.65rem; margin-bottom: 1.25rem; font-size: 0.85rem; font-weight: 600; background-color: #fef2f2; color: #b91c1c; border: 1px solid #fecaca;"></div>';return Ge`
    <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background-color: #f8fafc; padding: 1.5rem; font-family: 'Cairo', system-ui, -apple-system, sans-serif; direction: rtl;">
      <div style="max-width: 440px; width: 100%; background: #ffffff; border-radius: 1.25rem; padding: 2.25rem 2rem; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.03); border: 1px solid #e2e8f0; position: relative;">

        <!-- Back Link -->
        <div style="margin-bottom: 1.25rem; text-align: right;">
          <button type="button" onclick="window.centrlyApp && window.centrlyApp.renderLanding ? window.centrlyApp.renderLanding() : (window.location.href='/')"
            style="background: none; border: none; color: #1d4ed8; cursor: pointer; font-size: 0.825rem; font-weight: 700; font-family: inherit; display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.3rem 0.5rem; border-radius: 6px;"
            onmouseover="this.style.backgroundColor='#eff6ff'"
            onmouseout="this.style.backgroundColor='transparent'">
            <span>← العودة للصفحة الرئيسية</span>
          </button>
        </div>

        <!-- Header -->
        <div style="text-align: center; margin-bottom: 1.5rem;">
          <div style="margin: 0 auto 0.75rem; width: 56px; height: 56px; background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); border-radius: 1rem; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 20px rgba(37, 99, 235, 0.25); color: #fff; font-size: 1.5rem; font-weight: 900;">
            سـ
          </div>
          <h1 id="portalHeadingText" style="font-size: 1.35rem; font-weight: 800; margin: 0 0 0.35rem 0; color: #0f172a;">
            ${typeof window<"u"&&window.__teacherSubdomain==="mr-omar"?"منصة مستر عمر المحمدي — بوابة الطالب":n?"بوابة الطالب":"بوابة ولي الأمر"}
          </h1>
          <p id="portalSubheadingText" style="font-size: 0.85rem; color: #64748b; margin: 0; line-height: 1.5;">
            ${n?"سجّل دخولك لتحميل المذكرات، تسليم الواجبات، ومتابعة درجاتك":"سجّل دخولك لمتابعة الحضور والغياب، الدرجات، والواجبات"}
          </p>
        </div>

        ${t}

        <!-- Login Form -->
        <form id="portalLoginForm" onsubmit="window.centrlyApp && window.centrlyApp.handlePortalLogin ? window.centrlyApp.handlePortalLogin(event) : event.preventDefault()">

          <input type="hidden" id="portalRole" name="role" value="${n?"student":"parent"}">

          <div style="margin-bottom: 1.15rem;">
            <label id="portalIdentifierLabel" for="portalIdentifier" style="display: block; font-size: 0.85rem; font-weight: 700; color: #334155; margin-bottom: 0.4rem;">
              ${n?"رقم هاتف الطالب أو كود الطالب":"رقم هاتف ولي الأمر أو كود الطالب"}
            </label>
            <div style="position: relative;">
              <input
                type="text"
                id="portalIdentifier"
                name="identifier"
                class="form-input"
                value="${u(r)}"
                placeholder="010xxxxxxxx أو كود الطالب"
                required
                dir="ltr"
                autocapitalize="none"
                autocorrect="off"
                spellcheck="false"
                autocomplete="username"
                style="width: 100%; box-sizing: border-box; padding: 0.75rem 0.9rem; border: 1.5px solid #cbd5e1; border-radius: 0.65rem; font-size: 0.95rem; font-family: inherit; outline: none; transition: border-color 0.2s;"
                onfocus="this.style.borderColor='#2563eb'"
                onblur="this.style.borderColor='#cbd5e1'"
              >
            </div>
            <span id="portalIdentifierHelp" style="display: block; font-size: 0.75rem; color: #94a3b8; margin-top: 0.3rem;">
              ${n?"اكتب رقم هاتفك المسجل لدى المعلم أو كودك الشخصي":"اكتب رقم هاتف ولي الأمر أو كود الطالب"}
            </span>
          </div>

          <div style="margin-bottom: 1.15rem;">
            <label for="portalPassword" style="display: block; font-size: 0.85rem; font-weight: 700; color: #334155; margin-bottom: 0.4rem;">
              كلمة المرور
            </label>
            <div style="position: relative; display: flex; align-items: center;">
              <input
                type="password"
                id="portalPassword"
                name="password"
                class="form-input"
                placeholder="••••••"
                required
                dir="ltr"
                style="width: 100%; display: block; box-sizing: border-box; padding-top: 0.75rem; padding-bottom: 0.75rem; padding-right: 0.9rem; padding-left: 2.85rem !important; border: 1.5px solid #cbd5e1; border-radius: 0.65rem; font-size: 0.95rem; font-family: inherit; letter-spacing: 2px; outline: none; transition: border-color 0.2s;"
                onfocus="this.style.borderColor='#2563eb'"
                onblur="this.style.borderColor='#cbd5e1'"
                autocapitalize="none"
                autocorrect="off"
                spellcheck="false"
                autocomplete="current-password"
              >
              <button
                type="button"
                class="password-toggle-btn"
                onclick="window.centrlyApp ? (window.centrlyApp.togglePasswordVisibility ? window.centrlyApp.togglePasswordVisibility('portalPassword', this, event) : window.centrlyApp.togglePortalPasswordVisibility(this, event)) : null"
                onmousedown="event.preventDefault()"
                title="إظهار/إخفاء كلمة المرور"
                aria-label="إظهار/إخفاء كلمة المرور"
                style="position: absolute !important; left: 8px !important; top: 0 !important; bottom: 0 !important; margin: auto 0 !important; width: 32px !important; height: 32px !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; z-index: 10 !important; transform: none !important; padding: 0 !important;"
              >
                ${b("eye",18)}
              </button>
            </div>
          </div>

          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.5rem;">
            <label style="display: inline-flex; align-items: center; gap: 0.45rem; cursor: pointer; font-size: 0.825rem; color: #475569; font-weight: 600; user-select: none;">
              <input type="checkbox" id="portalRememberMe" checked style="width: 16px; height: 16px; accent-color: #2563eb; cursor: pointer;">
              <span>تذكر بيانات الدخول على هذا الجهاز</span>
            </label>
          </div>

          <button
            type="submit"
            id="portalSubmitBtn"
            onclick="window.centrlyApp && window.centrlyApp.handlePortalLogin ? window.centrlyApp.handlePortalLogin(event) : null"
            style="width: 100%; padding: 0.85rem; border: none; border-radius: 0.75rem; background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); color: #ffffff; font-size: 0.95rem; font-weight: 800; font-family: inherit; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.5rem; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.25); transition: opacity 0.2s;"
            onmouseover="this.style.opacity='0.95'"
            onmouseout="this.style.opacity='1'"
          >
            <span id="portalSubmitBtnText">${n?"دخول بوابة الطالب":"دخول بوابة ولي الأمر"}</span>
            <span id="portalSubmitSpinner" class="centrly-spinner" style="display: none; width: 14px; height: 14px; border-width: 2px; border-color: rgba(255,255,255,0.4); border-top-color: #fff;"></span>
          </button>
        </form>

        <!-- Informational Callout -->
        <div style="margin-top: 1.5rem; background: #f1f5f9; border-radius: 0.75rem; padding: 0.9rem; border: 1px dashed #cbd5e1; font-size: 0.775rem; color: #475569; line-height: 1.6;">
          <div style="display: flex; align-items: flex-start; gap: 0.4rem; margin-bottom: 0.35rem;">
            ${b("info",16,"#2563eb")}
            <span style="font-weight: 700; color: #1e293b;">أين تجد كلمة المرور؟</span>
          </div>
          <div>
            تم إرسال كلمة المرور المكونة من 6 أرقام مع رابط البوابة في رسالة الواتساب الترحيبية. في حال فقدانها، يمكنك مراجعة المعلم أو إدارة السنتر لتزويدك بها.
          </div>
        </div>

        <div style="font-size: 0.75rem; color: #94a3b8; text-align: center; margin-top: 1.5rem; border-top: 1px solid #f1f5f9; padding-top: 1rem;">
          منظومة سنترلي التعليمية | Centrly Platform
        </div>
      </div>
    </div>
  `}function Ue(e){mt(e),e.loadStudentPortal=async function(r,s={}){window.__centrlyLoaded=!0,this._studentPortalToken=r;try{typeof localStorage<"u"&&r&&(localStorage.setItem("centrly_portal_token",r),localStorage.setItem("centrly_portal_role","student")),typeof sessionStorage<"u"&&r&&(sessionStorage.setItem("centrly_portal_token",r),sessionStorage.setItem("centrly_portal_role","student")),window.history&&window.history.replaceState&&(window.location.pathname!=="/portal"||window.location.search||window.location.hash)&&window.history.replaceState(null,"","/student")}catch{}let n=t=>{let o=t.features?.teaching_platform!==!0;Array.isArray(t.materials)||(t.materials=[]),Array.isArray(t.quizzes)||(t.quizzes=[]),t.materials.filter(m=>!o&&m.type==="online_quiz").forEach(m=>{let l={};try{l=typeof m.questions=="string"?JSON.parse(m.questions):m.questions||{}}catch{}let d=Array.isArray(l.questions)?l.questions:[],f=Number(l.quiz_number)||1,h=d.reduce((g,$)=>g+Number($.points||1),0)||10;t.quizzes.some(g=>g.id===m.id||Number(g.quiz_number)===f)||t.quizzes.push({id:m.id,title:m.title||`كويز ${f}`,quiz_number:f,max_score:h,quiz_date:l.available_date||m.created_date||"",questions:d})});let c=this.getAppEl();if(c){this._studentHomeworkById=new Map((t.materials||[]).map(d=>[d.id,d]));let m=typeof localStorage<"u"&&localStorage.getItem("centrly_portal_student_tab")||typeof sessionStorage<"u"&&sessionStorage.getItem("centrly_portal_student_tab")||"dashboard";c.innerHTML=o?Ve(t,m):ne(t,m),this._renderLocale=()=>{let d=localStorage.getItem("centrly_portal_student_tab")||m;c.innerHTML=o?Ve(t,d):ne(t,d)};let l=t&&t.student&&(t.student.id||t.student.student_code||t.student.code||t.student.student_phone)?String(t.student.id||t.student.student_code||t.student.code||t.student.student_phone).trim():"";if(typeof window<"u"&&l){if(window._centrlyCurrentStudentId=l,t&&t.student){window._centrlyCurrentStudent=t.student;try{localStorage.setItem("centrly_current_student",JSON.stringify({id:t.student.id,student_code:t.student.student_code||t.student.code||l,name:t.student.name,student_phone:t.student.student_phone||t.student.phone}))}catch{}}try{localStorage.setItem("centrly_portal_last_id",l)}catch{}}setTimeout(()=>{!o&&typeof window<"u"&&window.openStudentPortalTour&&window.openStudentPortalTour(!1,l)},500)}};try{if(await Fe(this,r,"student",re))return;let t=await L.read(r,"student");t?(n(t.data),oe(this,t.savedAt,!1)):ut(this);let o=await L.load(r,{request:re,force:s.force===!0,onData:(c,m)=>{(!m.cached||!t)&&n(c),oe(this,m.savedAt,!1)}});return oe(this,o.savedAt,!!o.error),!o.error}catch(t){if(t?.code==="PORTAL_CACHE_INVALIDATED")return!1;if(t?.code==="PORTAL_SESSION_CHANGED")return this.renderPortalLogin("تغيّرت جلسة المتابعة. سجّل الدخول مجددًا."),!1;let o=t?.message||"";if((t?.status===401||t?.status===403||o.includes("غير صالح")||o.includes("منتهي")||o.includes("UNAUTHORIZED"))&&!o.includes("Failed to fetch")&&!o.includes("NetworkError")&&!o.includes("Failed to execute")){L.clear("student");try{localStorage.removeItem("centrly_portal_token"),localStorage.removeItem("centrly_portal_role"),sessionStorage.removeItem("centrly_portal_token"),sessionStorage.removeItem("centrly_portal_role")}catch{}this.renderPortalLogin("انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً");return}let m=await L.read(r,"student");if(m)return n(m.data),oe(this,m.savedAt,!0),!1;let l=this.getAppEl();l&&(l.innerHTML=ne({error:o||"تعذر تحميل بيانات بوابة الطالب. يرجى التحقق من صحة الرابط."}))}},e.reloadStudentPortal=async function(){this._studentPortalToken?await this.loadStudentPortal(this._studentPortalToken,{force:!0})&&this.showToast(D("تم تحديث بيانات الطالب بنجاح!"),"success"):window.location.reload()},e.renderPortalLogin=function(r=""){this._renderLocale=null,this._studentHomeworkById=null,window.__centrlyLoaded=!0,this.currentRoute="portal";let s=this.getAppEl();s&&(s.innerHTML=ft(r)),window.history?.replaceState&&(window.location.pathname!=="/portal"||window.location.search||window.location.hash)&&window.history.replaceState(null,"","/student")},e.switchPortalLoginRole=function(i){location.assign(i==="parent"?"/parent":"/student")},e.togglePortalPasswordVisibility=function(r,s){this.togglePasswordVisibility("portalPassword",r,s)},e.handlePortalLogin=async function(r){r&&r.preventDefault&&r.preventDefault();let s=document.getElementById("portalIdentifier"),n=document.getElementById("portalPassword"),t=document.getElementById("portalRememberMe"),o=document.getElementById("portalSubmitBtn"),c=document.getElementById("portalSubmitSpinner"),m=document.getElementById("portalLoginAlert"),l=document.getElementById("portalRole");try{let d=s?ue(s.value).trim():"",f=n?ue(n.value).trim():"",h="student",a=t?t.checked:!0;if(!d||!f){m&&(m.hidden=!1,m.style.display="block",m.textContent="يرجى كتابة رقم الهاتف أو كود الطالب وكلمة المرور");return}o&&(o.disabled=!0),c&&(c.style.display="inline"),m&&(m.style.display="none");let g=await re("/public/portal/login",{method:"POST",body:{identifier:d,password:f,role:h}});if(window.centrlyApp&&window.centrlyApp!==this||!s?.isConnected||l?.value!==h)return;if(g&&g.success&&g.token){let $=h==="student"||h==="parent"?h:g.role||"parent";try{localStorage.removeItem("centrly_explicit_logout"),(localStorage.getItem("centrly_portal_token")!==g.token||localStorage.getItem("centrly_portal_role")!==$)&&(L.clear("student"),L.clear("parent")),localStorage.setItem("centrly_portal_token",g.token),localStorage.setItem("centrly_portal_role",$),sessionStorage.setItem("centrly_portal_token",g.token),sessionStorage.setItem("centrly_portal_role",$),$==="parent"&&g.students&&g.students.length>1?(localStorage.setItem("centrly_parent_students",JSON.stringify(g.students)),sessionStorage.setItem("centrly_parent_students",JSON.stringify(g.students))):$==="student"&&(localStorage.removeItem("centrly_parent_students"),sessionStorage.removeItem("centrly_parent_students"))}catch{}this.showToast(D("مرحباً بك! تم تسجيل الدخول بنجاح"),"success");try{window.history&&window.history.replaceState&&window.history.replaceState(null,"","/portal?role="+$)}catch{}$==="student"?await this.loadStudentPortal(g.token):await this.loadParentPortal(g.token)}else throw new Error(g?.error?.message||"تعذر تسجيل الدخول. يرجى التأكد من البيانات.")}catch(d){console.error("Portal login error:",d);let f=d?.message||"تعذر تسجيل الدخول. يرجى التأكد من البيانات.";m?(m.hidden=!1,m.style.display="block",m.textContent=f):this.renderPortalLogin(f)}finally{o&&(o.disabled=!1),c&&(c.style.display="none")}},e.handlePortalLogout=function(){let r=localStorage.getItem("centrly_portal_role");r==="parent"&&$e(this._portalPresentation),localStorage.setItem("centrly_portal_entry_role",r||"parent"),L.clear("student"),L.clear("parent");try{localStorage.removeItem("centrly_portal_token"),localStorage.removeItem("centrly_portal_role"),localStorage.removeItem("centrly_parent_students"),sessionStorage.removeItem("centrly_portal_token"),sessionStorage.removeItem("centrly_portal_role"),sessionStorage.removeItem("centrly_student_portal_token"),sessionStorage.removeItem("centrly_parent_students")}catch{}this._parentPortalToken=null,this._parentPortalRenderedToken=null,this._studentPortalToken=null,this.showToast(D("تم تسجيل الخروج بنجاح"),"info"),this.renderPortalLogin()},e.switchParentChild=async function(r){try{let s=localStorage.getItem("centrly_parent_students");if(!s)return;let t=JSON.parse(s).find(o=>o.id===r);t&&t.token&&await this.loadParentPortal(t.token,{force:!0})}catch(s){console.error("switchParentChild error:",s)}},e.downloadStudentCardPng=function(r){pe(r)},e.openFullscreenBarcode=function(r){me(r)},e.compressImageFile=async function(r,s=1600,n=.72){return new Promise(t=>{if(!(r&&r.type&&r.type.startsWith("image/")||r&&r.name&&/\.(jpg|jpeg|png|webp|bmp|heic)$/i.test(r.name))){t(null);return}let c=new FileReader;c.onerror=()=>t(null),c.onload=m=>{let l=new Image;l.onerror=()=>t(null),l.onload=()=>{try{let{width:d,height:f}=l;(d>s||f>s)&&(d>f?(f=Math.round(f*s/d),d=s):(d=Math.round(d*s/f),f=s));let h=document.createElement("canvas");h.width=d,h.height=f;let a=h.getContext("2d");if(!a){t(null);return}a.drawImage(l,0,0,d,f);let g=h.toDataURL("image/jpeg",n),$=Math.round(g.length*3/4);$>800*1024&&(g=h.toDataURL("image/jpeg",.55),$=Math.round(g.length*3/4)),t({data:g,size:$,name:(r.name||"homework").replace(/\.[^/.]+$/,"")+".jpg"})}catch{t(null)}},l.src=m.target.result},c.readAsDataURL(r)})},e.handleStudentHomeworkUpload=async function(r,s){if(!s)return;let n=document.getElementById(`hw-file-input-${r}`),t=()=>{n&&(n.value="")},o=s.type&&s.type.includes("pdf")||s.name&&s.name.toLowerCase().endsWith(".pdf"),c=s.type&&s.type.startsWith("image/")||s.name&&/\.(jpg|jpeg|png|webp|heic|bmp)$/i.test(s.name);if(!o&&!c){t(),this.showToast(D("يرجى رفع ملف الواجب بصيغة PDF أو صورة واضحة (JPG / PNG / WEBP)."),"warning");return}if(s.size>25*1024*1024){t(),this.showToast(D("حجم الملف يتجاوز الحد الأقصى المسموح به (25 ميجابايت). يرجى ضغط الملف أو تقليل دقة الصور."),"warning");return}let m=this._studentPortalToken||this._parentPortalToken||(typeof localStorage<"u"?localStorage.getItem("centrly_portal_token"):null)||(typeof sessionStorage<"u"?sessionStorage.getItem("centrly_portal_token"):null)||new URLSearchParams(window.location.search).get("token")||(typeof sessionStorage<"u"?sessionStorage.getItem("centrly_student_portal_token"):null)||"";if(!m){t(),this.showToast(D("تعذر التحقق من رمز الطالب أو ولي الأمر. يرجى إعادة فتح الرابط والمحاولة مرة أخرى."),"danger");return}if(J(this._studentHomeworkById?.get(r)||{})){this.showToast(D("انتهى موعد التسليم"),"warning"),await this.loadStudentPortal(m,{force:!0});return}let l=this._studentPortalToken||this._parentPortalToken,d=()=>!l||l===(this._studentPortalToken||this._parentPortalToken),f=m+":"+r;if(this._homeworkUploads||(this._homeworkUploads=new Set),this._homeworkUploads.has(f))return;this._homeworkUploads.add(f);let h=document.getElementById(`hw-upload-btn-${r}`),a=h?h.innerHTML:"";h&&(h.disabled=!0,h.innerHTML=V("<span>جارٍ معالجة الملف...</span>"));try{let g=null,$=s.name,y=s.size;if(c){h&&(h.innerHTML=V("<span>جارٍ تجهيز وضغط الصورة للرفع السريع...</span>"));let x=await this.compressImageFile(s,1280,.68);x&&x.data&&(g=x.data,$=x.name,y=x.size)}if(g||(h&&(h.innerHTML=V("<span>جارٍ قراءة الملف...</span>")),g=await new Promise((x,S)=>{let v=new FileReader;v.onload=E=>x(E.target.result),v.onerror=()=>S(new Error("تعذر قراءة الملف من جهازك")),v.readAsDataURL(s)})),h&&(h.innerHTML=V("<span>جارٍ بدء الرفع (0%)...</span>")),await new Promise((x,S)=>{let v=new XMLHttpRequest;v.open("POST",`${G}/public/homework/submit`),v.setRequestHeader("Content-Type","application/json");let E=(y/(1024*1024)).toFixed(1);v.upload.onprogress=P=>{if(P.lengthComputable&&h){let p=Math.min(99,Math.round(P.loaded/P.total*100)),k=(P.loaded/(1024*1024)).toFixed(1);h.innerHTML=Ge`<span>جارٍ الرفع (${p}% • ${k}/${E} ميجا)...</span>`}},v.upload.onload=()=>{h&&(h.innerHTML=V("<span>تم الرفع 100%! جارٍ حفظ وتأكيد الواجب في السحابة...</span>"))},v.onload=()=>{h&&(h.innerHTML=V("<span>جارٍ معالجة وحفظ الواجب في السحابة...</span>"));let P={};try{P=JSON.parse(v.responseText)}catch{}if(v.status>=200&&v.status<300)x(P);else{let p=P?.error?.message||`فشل حفظ الواجب (${v.status})`;S(new Error(p))}},v.onerror=()=>S(new Error("انقطع الاتصال بالإنترنت أثناء الرفع. يرجى التأكد من استقرار الشبكة والمحاولة مجدداً")),v.ontimeout=()=>S(new Error(`استغرق رفع الملف (${E} ميجا) وقتاً طويلاً بسبب بطء سرعة الرفع لديك. يرجى الاتصال بشبكة أسرع أو تقليل حجم الملف والمحاولة مرة أخرى`));let A=Math.min(9e5,Math.max(36e4,Math.round(y/(25*1024)*1e3)+12e4));v.timeout=A,v.send(JSON.stringify({token:m,material_id:r,file_data:g,file_name:$,file_size:y}))}),!d())return;this.showToast(D("تم رفع حل الواجب بنجاح وإرساله لمعلمك للمراجعة."),"success"),t(),((typeof localStorage<"u"?localStorage.getItem("centrly_portal_role"):null)||(this._parentPortalToken?"parent":"student"))==="parent"&&this.loadParentPortal?await this.loadParentPortal(m):await this.loadStudentPortal(m,{force:!0})}catch(g){if(!d())return;console.error("Homework upload error:",g),this.showToast(`فشل رفع الواجب: ${g.message||"حدث خطأ في الاتصال"}`,"danger"),t(),h&&(h.disabled=!1,h.innerHTML=a)}finally{this._homeworkUploads.delete(f)}}}async function fi(){let e={getAppEl:()=>document.getElementById("app"),renderLanding:()=>location.assign("/"),showToast(t){document.getElementById("student-portal-toast")?.remove();let o=document.createElement("div");o.id="student-portal-toast",o.setAttribute("role","status"),o.textContent=t,o.style.cssText="position:fixed;bottom:20px;inset-inline:20px;margin:auto;max-width:440px;padding:12px 16px;background:#172d70;color:#fff;border-radius:12px;z-index:10000;text-align:center",document.body.append(o),setTimeout(()=>o.remove(),4e3)},togglePasswordVisibility(t,o,c){c?.preventDefault();let m=document.getElementById(t);if(!m)return;let l=m.type==="password";m.type=l?"text":"password",o?.setAttribute("aria-pressed",String(l)),o?.setAttribute("aria-label",l?"إخفاء كلمة المرور":"إظهار كلمة المرور")}};Ue(e),window.centrlyApp=e,window.switchPortalLoginRole=t=>e.switchPortalLoginRole(t),window.togglePasswordVisibility=(...t)=>e.togglePasswordVisibility(...t);let i=new URLSearchParams(location.search),r=window.__centrlyPortalArrival,s=localStorage.getItem("centrly_portal_role")||sessionStorage.getItem("centrly_portal_role");if((i.get("role")==="student"||i.get("portal")==="student"||r?.role==="student"||s==="student")&&localStorage.setItem("centrly_portal_entry_role","student"),r?.role==="student"&&r.origin===location.origin)return await e.loadStudentPortal(r.token),e;let n=i.get("token")||s==="student"&&(localStorage.getItem("centrly_portal_token")||sessionStorage.getItem("centrly_portal_token"));return n?await e.loadStudentPortal(n):e.renderPortalLogin(),e}export{fi as mountStudentPortal};
