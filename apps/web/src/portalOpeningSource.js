import { renderBrandLoader } from './components/BrandLoader.js?v=9.99.63';
// Paint the original cap before downloading the application modules.
// Localized copy comes from the shared i18n module, without guessing saved language.
(function(){
 let openingTimer,localeApi;
 const localeReady=import('./i18n/core.js?v=9.99.63').then(api=>{localeApi=api;return api;}).catch(()=>null);
 window.showPortalOpeningFailure=function(){const root=document.getElementById('app');if(!root?.querySelector('.portal-opening[aria-busy="true"]'))return;clearTimeout(openingTimer);const en=localeApi?.getLocale()==='en';root.innerHTML='<main role="alert" style="padding:3rem 1rem;text-align:center"><p></p><button type="button" class="btn btn-primary" style="min-height:44px"></button></main>';root.firstElementChild.dir=en?'ltr':'rtl';root.querySelector('p').textContent=en?'Could not open this page. Try reloading.':'تعذر فتح الصفحة. جرّب إعادة التحميل.';root.querySelector('button').textContent=en?'Retry':'إعادة المحاولة';root.querySelector('button').onclick=()=>location.reload();};
 window.renderPortalOpening=function(root){if(!root)return;
 root.innerHTML=`<main class="portal-opening brand-loading" role="status" aria-busy="true" aria-label="Loading">${renderBrandLoader()}</main>`;
 const current=root.querySelector('.portal-opening');localeReady.then(api=>{if(!api || !current.isConnected)return;const en=api.getLocale()==='en';current.dir=en?'ltr':'rtl';current.setAttribute('aria-label',api.localize('جار تحميل مساحتك التعليمية','Loading your learning space'));});
 clearTimeout(openingTimer);openingTimer=setTimeout(window.showPortalOpeningFailure,35000);
 };
 window.renderPortalOpening(document.getElementById('app'));
})();
