import {renderParentPortalLogin, saveParentBranding} from './components/ParentPortalLoginView.js?v=9.99.26';
import {portalCache} from './utils/portalSession.js?v=9.99.26';
import {normalizeDigits} from './utils/normalizeDigits.js?v=9.99.26';
import {registerFamilyActions,savedFamilyToken,parentEntryPath} from './parentFamily.js?v=9.99.26';
export function registerParentPortalActions(app) {
 app.loadParentPortal=async function(){this.renderPortalLogin('استخدم رقم ولي الأمر وكلمة مرور المدرس المرسلة في واتساب');return false;};
 app.reloadParentPortal=async function(){return this.loadFamilyPortal({force:true});};
}

export async function mountParentPortal(errorMessage = '') {
  // Public parent pages do not initialize staff authentication, dashboards or student UI.
  const app = {
    getAppEl:()=>document.getElementById('app'),
    _portalPresentation:null,
    _familyTenantScope:null,
    renderPortalLogin(message='') {
      window.__centrlyLoaded=true;
      this.getAppEl().innerHTML=renderParentPortalLogin(message,null,true);
      history.replaceState(null,'',parentEntryPath());
    },
    handlePortalLogout() {
      this.logoutFamily();
      saveParentBranding(this._portalPresentation);
      portalCache.clear('parent'); portalCache.clear('student');
      for(const storage of [localStorage,sessionStorage]) {
        for(const key of ['centrly_portal_token','centrly_portal_role','centrly_student_portal_token','centrly_portal_last_id','centrly_parent_students']) storage.removeItem(key);
      }
      this._parentPortalToken=null;this._parentPortalRenderedToken=null;
      window.__centrlyPortalArrival=null;
      this.renderPortalLogin();
    },
    async handlePortalLogin(event) {
      event.preventDefault();
      if(this._loginPending) return;
      const form=document.getElementById('portalLoginForm'),button=document.getElementById('portalSubmitBtn'),alert=document.getElementById('portalLoginAlert');
      if(!form.reportValidity())return;
      this._loginPending=true;button.disabled=true;button.setAttribute('aria-busy','true');
      alert.hidden=true;
      try {
        await this.loginFamily(normalizeDigits(form.elements.identifier.value).trim(),normalizeDigits(form.elements.password.value).trim());
      } catch(error) {
        alert.textContent=error.message || 'تعذر الاتصال، حاول مجددًا.';alert.hidden=false;alert.style.display='block';alert.focus();
      } finally {
        this._loginPending=false;
        if(button.isConnected){button.disabled=false;button.removeAttribute('aria-busy');}
      }
    },
    toggleParentPassword(button) {
      const field=document.getElementById('portalPassword'),visible=field.type==='password';
      field.type=visible?'text':'password';button.textContent=visible?'إخفاء':'إظهار';button.setAttribute('aria-pressed',String(visible));
    }
  };
  registerParentPortalActions(app);registerFamilyActions(app);window.centrlyApp=app;window.__centrlyLoaded=true;
  app._familyMode=true;
  // Version 1 was global across teachers. Never restore its token, children or snapshot.
  for(const storage of [localStorage,sessionStorage]){
   for(const key of ['centrly_family_token_v1','centrly_family_snapshot_v1','centrly_family_selected_v1','centrly_parent_students'])storage.removeItem(key);
  }
  portalCache.clear('parent');
  if(savedFamilyToken() && !errorMessage)await app.loadFamilyPortal();
  else app.renderPortalLogin(errorMessage);
  return app;
}
