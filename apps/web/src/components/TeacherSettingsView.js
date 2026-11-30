import {t as uiText} from '../i18n/index.js?v=9.99.55';
import {html,markup,t,message,formatLocale} from '../i18n/index.js?v=9.99.55';
import {renderAccountDeletion,registerAccountDeletion} from './AccountDeletion.js?v=9.99.55';
import {mountPhoneVerification} from './PhoneVerification.js?v=9.99.55';
import {renderPortalPreferencesSettings,registerPortalPreferencesSettings} from './PortalPreferencesSettings.js?v=9.99.55';
import { getIcon } from '../utils/icons.js?v=9.99.55';
import { escapeHtml } from '../utils/escapeHtml.js?v=9.99.55';
import { request } from '../services/api.js?v=9.99.55';
import { authService } from '../services/auth.js?v=9.99.55';
import { normalizeDigits } from '../utils/normalizeDigits.js?v=9.99.55';

/**
 * Centrly Teacher Settings & Account Management View
 * Features:
 * 1. Profile & Teaching Info (Name, subject, phone, governorate)
 * 2. WhatsApp Gateway & Templates (Unified inside Settings)
 * 3. Subscription & Plan Quota (Unified full pricing & proofs inside Settings)
 * 4. Security & Password (Current password required + Forgot password link to email)
 */

function formatArabicDate(dateStr) {
  if (!dateStr) return 'غير محدد';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const months = [
      'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
      'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
    ];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  } catch {
    return dateStr;
  }
}

export function renderTeacherSettingsView(state = {}, user = {}, billing = {}, whatsapp = {}, securityState = { hasPin: false, isUnlocked: true }) {
  let activeTab = state?.activeTab || 'profile';
  if (activeTab === 'appearance') activeTab = 'profile';
  const displayName = (user?.full_name || user?.name || '').replace(/^(أ\.\s*|مستر\s*|د\.\s*|أستاذ\s*)/, '').trim();
  const email = user?.email || '';
  const phone = user?.phone || '';
  const verification=state.phoneVerification;
  const canonicalPhone=value=>{const digits=normalizeDigits(value || '').replace(/\D/g,'').replace(/^00/,'');return /^01\d{9}$/.test(digits)?'2'+digits:digits;};
  const verifiedPhone=verification?.verified===true && verification.userId===user.id && canonicalPhone(verification.phone)===canonicalPhone(phone);
  const contactPhone = user?.contact_phone || user?.whatsapp_phone || billing?.settings?.contact_phone || phone;
  const subject = user?.subject || '';
  const tenantName = user?.tenant_name || '';

  // Billing Data
  const status = billing.subscription_status || billing.status || 'trial';
  const rawDate = billing.subscription_ends_at || billing.trial_ends_at || '';
  const formattedDate = formatArabicDate(rawDate);
  const currentStudents = billing.students_count || (window.centrlyApp?.students?.length || 0);
  const studentLimit = billing.students_limit || 300;
  const quotaPercent = Math.min(100, Math.round((currentStudents / studentLimit) * 100));

  let daysRemaining = typeof billing.days_remaining === 'number' ? billing.days_remaining : null;
  if (daysRemaining === null || (daysRemaining <= 0 && rawDate && new Date(rawDate).getTime() > Date.now())) {
    if (rawDate) {
      const ms = new Date(rawDate).getTime() - Date.now();
      daysRemaining = Math.max(0, Math.ceil(ms / (24 * 60 * 60 * 1000)));
    } else {
      daysRemaining = 0;
    }
  }



  return html`
    <div style="display: flex; flex-direction: column; gap: 1.5rem; font-family: 'Cairo', sans-serif;" dir="rtl">
      
      <!-- Top Header Card -->
      <div class="card" style="margin: 0; background: linear-gradient(135deg, #172D70 0%, #2563eb 100%); color: #fff; border: none; border-radius: 16px; padding: 1.75rem; box-shadow: 0 10px 25px rgba(37,99,235,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
          <div>
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
              <span>${getIcon('gear', 24, '#fcd34d')}</span>
                <h2 style="margin: 0; font-size: 1.4rem; font-weight: 900; color: #fff;">
                  الإعدادات
                </h2>
            </div>
            <p style="font-size: 0.875rem; color: #cbd5e1; margin: 0;">
              بيانات المعلم، تجربة الطالب وولي الأمر، وأمان الحساب.
            </p>
          </div>

          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <div style="background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.25); padding: 0.4rem 0.85rem; border-radius: 10px; font-size: 0.8rem; font-weight: 700;">
              <span>${escapeHtml(user?.tenant_name || t('حساب تعليمي'))}</span>
            </div>

          </div>
        </div>
      </div>

      ${!window.centrlyApp?.delegation?html`<section class="card" style="margin:0;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem"><div><h3>السنة الدراسية والأرشيف</h3><p>تنظيم السنة الحالية، ونقل المجموعات والطلاب مع حفظ تاريخهم.</p></div><button type="button" class="btn btn-secondary" style="min-height:44px" onclick="window.centrlyApp.openAcademicYears()">إدارة السنوات</button></section>`:''}
      <!-- Settings Navigation Tabs -->
      <div style="display: flex; gap: 0.5rem; border-bottom: 2px solid var(--centrly-line); padding-bottom: 0.65rem; overflow-x: auto; -webkit-overflow-scrolling: touch;">
        
        <button type="button" onclick="window.centrlyApp.switchSettingsTab('profile')"
          class="btn ${activeTab === 'profile' ? 'btn-primary' : 'btn-secondary'}"
          style="font-weight: 800; font-size: 0.875rem; display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.15rem; border-radius: 10px; white-space: nowrap;">
          ${getIcon('teachers', 16)}
          <span>الملف الشخصي والمادة</span>
        </button>

        <button type="button" onclick="window.centrlyApp.switchSettingsTab('portal')"
          class="btn ${activeTab === 'portal' ? 'btn-primary' : 'btn-secondary'}"
          style="font-weight: 800; font-size: 0.875rem; display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.15rem; border-radius: 10px; white-space: nowrap;">
          ${getIcon('billing', 16)}
          <span>الطالب وولي الأمر</span>
        </button>

        <button type="button" onclick="window.centrlyApp.switchSettingsTab('security')"
          class="btn ${activeTab === 'security' ? 'btn-primary' : 'btn-secondary'}"
          style="font-weight: 800; font-size: 0.875rem; display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.15rem; border-radius: 10px; white-space: nowrap;">
          ${getIcon('lock', 16)}
          <span>الأمان وكلمة المرور</span>
        </button>

      </div>

      <!-- ================= TAB 1: PROFILE ================= -->
      <div id="settingsTabProfile" style="display: ${activeTab === 'profile' ? 'block' : 'none'};">
        <div class="card" style="margin: 0; padding: 1.75rem; border-radius: var(--radius-lg);">
          <h3 style="margin: 0 0 0.5rem 0; font-size: 1.2rem; font-weight: 800; color: var(--centrly-ink);">
            بيانات المعلم والمنظومة
          </h3>
          <p style="font-size: 0.85rem; color: var(--centrly-text); margin: 0 0 1.5rem 0;">
            تظهر هذه البيانات في كروت الطلاب، الرسائل الرسمية، وجدول الحصص.
          </p>

          <form onsubmit="window.centrlyApp.handleSaveTeacherProfile(event)">
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%,280px), 1fr)); gap: 1.25rem;">
              
              <div class="form-group">
                <label class="form-label" style="font-weight: 700;">اسم المعلم الشائع (كما يظهر للطلاب)</label>
                <input type="text" id="settingsTeacherName" class="form-input" value="${escapeHtml(displayName)}" required placeholder="اسم المعلم بالكامل">
              </div>

              <div class="form-group">
                <label class="form-label" style="font-weight: 700;">المادة التعليمية</label>
                <input type="text" id="settingsSubject" class="form-input" value="${escapeHtml(subject)}" placeholder="اكتب المادة التعليمية (مثال: لغة عربية، فيزياء...)" autocomplete="off">
              </div>

              <div class="form-group">
                <label class="form-label" style="font-weight: 700;">رقم الهاتف الأساسي (تسجيل الدخول)</label>
                <input type="tel" id="settingsPhone" class="form-input" value="${escapeHtml(phone)}" placeholder="010..." dir="ltr">
                ${verifiedPhone?html`<p data-teacher-phone-verified role="status" style="color:#047857;margin-top:.75rem">✓ رقم موبايلك مؤكد.</p>`:html`<button type="button" class="btn btn-secondary" style="min-height:44px;margin-top:.75rem" onclick="window.centrlyApp.openTeacherPhoneVerification()">تأكيد رقم الموبايل</button>`}
              </div>

              <div class="form-group">
                <label class="form-label" style="font-weight: 700;">رقم واتساب للتواصل مع الطلاب وأولياء الأمور 💬</label>
                <input type="tel" id="settingsContactPhone" class="form-input" value="${escapeHtml(contactPhone || phone)}" placeholder="010..." dir="ltr">
                <span style="font-size: 0.725rem; color: #64748b; margin-top: 0.25rem; display: block;">
                  يظهر هذا الرقم كزر مباشر في بوابات الطلاب وأولياء الأمور للتواصل معك عبر واتساب.
                </span>
              </div>

              <div class="form-group">
                <label class="form-label" style="font-weight: 700;">البريد الإلكتروني (حساب الدخول)</label>
                <input type="email" class="form-input" value="${escapeHtml(email)}" disabled dir="ltr" style="opacity: 0.7; cursor: not-allowed; background: #f1f5f9;">
                <span style="font-size: 0.725rem; color: #94a3b8; margin-top: 0.25rem; display: block;">البريد الإلكتروني مرتبط بحسابك الأساسي ولا يمكن تغييره يدوياً.</span>
              </div>

            </div>

            <div style="margin-top: 1.5rem; display: flex; justify-content: flex-end;">
              <button type="submit" id="saveProfileBtn" class="btn btn-primary" style="font-weight: 800; padding: 0.65rem 1.75rem; border-radius: 10px;">
                <span>حفظ التعديلات</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <div id="settingsTabPortal" style="display: ${activeTab === 'portal' ? 'block' : 'none'};">
        ${renderPortalPreferencesSettings(state)}
      </div>

      <!-- ================= TAB 4: SECURITY ================= -->
      <div id="settingsTabSecurity" style="display: ${activeTab === 'security' ? 'block' : 'none'};">
        <div style="display: flex; flex-direction: column; gap: 1.5rem;">
          
          <!-- Change Password Card -->
          <div class="card" style="margin: 0; padding: 1.75rem; border-radius: var(--radius-lg);">
            <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.25rem; border-bottom: 1.5px solid var(--centrly-line); padding-bottom: 1rem;">
              <div style="display: flex; align-items: center; gap: 0.6rem;">
                <div style="width: 40px; height: 40px; border-radius: 10px; background: rgba(37,99,235,0.1); display: flex; align-items: center; justify-content: center;">
                  ${getIcon('lock', 22, 'var(--centrly-blue-700)')}
                </div>
                <div>
                  <h3 style="margin: 0; font-size: 1.2rem; font-weight: 800; color: var(--centrly-ink);">
                    إدارة وأمان كلمة المرور
                  </h3>
                  <p style="font-size: 0.825rem; color: var(--centrly-text); margin: 0.2rem 0 0 0;">
                    غيّر كلمة مرورك الحالية، أو عيّن كلمة مرور عبر بريدك لو بتدخل باستخدام Google.
                  </p>
                </div>
              </div>
            </div>

            <div id="settingsPasswordAlert" style="display: none; padding: 0.75rem 1rem; border-radius: var(--radius-md); margin-bottom: 1.25rem; font-size: 0.85rem;"></div>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%,310px), 1fr)); gap: 1.25rem; align-items: stretch;">
              
              <!-- Option 1: Change using Old Password -->
              <div style="background: var(--centrly-surface); border: 1.5px solid var(--centrly-line); border-radius: 14px; padding: 1.35rem; display: flex; flex-direction: column; justify-content: space-between;">
                <div>
                  <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1rem;">
                    <span style="display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 50%; background: var(--centrly-blue-700); color: #fff; font-size: 0.8rem; font-weight: 800;">1</span>
                    <h4 style="margin: 0; font-size: 1rem; font-weight: 800; color: var(--centrly-ink);">
                      تغيير كلمة المرور (بمعرفة القديمة)
                    </h4>
                  </div>

                  <form id="formSettingsChangePassword" onsubmit="window.centrlyApp.handleSettingsChangePassword(event)">
                    <div style="display: flex; flex-direction: column; gap: 0.85rem;">
                      
                      <div class="form-group" style="margin: 0;">
                        <label class="form-label" style="font-weight: 700; font-size: 0.85rem;">كلمة المرور الحالية (القديمة) *</label>
                        <div style="position: relative;">
                          <input type="password" id="settingsCurrentPassword" class="form-input" required placeholder="••••••••" dir="ltr" style="padding-left: 2.5rem;">
                          <button type="button" class="password-toggle-btn" onclick="window.centrlyApp.togglePasswordVisibility('settingsCurrentPassword', this, event)" onmousedown="event.preventDefault()" title="إظهار/إخفاء كلمة المرور" aria-label="إظهار/إخفاء كلمة المرور">
                            ${getIcon('eye', 18)}
                          </button>
                        </div>
                      </div>

                      <div class="form-group" style="margin: 0;">
                        <label class="form-label" style="font-weight: 700; font-size: 0.85rem;">كلمة المرور الجديدة *</label>
                        <div style="position: relative;">
                          <input type="password" id="settingsNewPassword" class="form-input" required placeholder="••••••••" dir="ltr" style="padding-left: 2.5rem;" oninput="window.centrlyApp.validateSettingsPasswordLive(this.value)">
                          <button type="button" class="password-toggle-btn" onclick="window.centrlyApp.togglePasswordVisibility('settingsNewPassword', this, event)" onmousedown="event.preventDefault()" title="إظهار/إخفاء كلمة المرور" aria-label="إظهار/إخفاء كلمة المرور">
                            ${getIcon('eye', 18)}
                          </button>
                        </div>

                        <!-- Live Criteria -->
                        <div id="settingsPwdChecklist" style="margin-top: 0.4rem; background: #fff; border: 1px solid var(--centrly-line); border-radius: 8px; padding: 0.45rem 0.65rem; font-size: 0.725rem;">
                          <div id="ruleSettingsLen" style="color: #94a3b8;">• 8 أحرف أو أكثر</div>
                          <div id="ruleSettingsNum" style="color: #94a3b8; margin-top: 2px;">• رقم واحد على الأقل (0-9)</div>
                          <div id="ruleSettingsUp" style="color: #94a3b8; margin-top: 2px;">• حرف كبير واحد على الأقل (A-Z)</div>
                        </div>
                      </div>

                      <div class="form-group" style="margin: 0;">
                        <label class="form-label" style="font-weight: 700; font-size: 0.85rem;">تأكيد كلمة المرور الجديدة *</label>
                        <div style="position: relative;">
                          <input type="password" id="settingsConfirmPassword" class="form-input" required placeholder="••••••••" dir="ltr" style="padding-left: 2.5rem;">
                          <button type="button" class="password-toggle-btn" onclick="window.centrlyApp.togglePasswordVisibility('settingsConfirmPassword', this, event)" onmousedown="event.preventDefault()" title="إظهار/إخفاء كلمة المرور" aria-label="إظهار/إخفاء كلمة المرور">
                            ${getIcon('eye', 18)}
                          </button>
                        </div>
                      </div>

                      <div style="margin-top: 0.35rem;">
                        <button type="submit" id="btnSettingsUpdatePassword" class="btn btn-primary" style="width: 100%; font-weight: 800; padding: 0.65rem 1.25rem; border-radius: 10px;">
                          <span>تحديث كلمة المرور</span>
                        </button>
                      </div>

                    </div>
                  </form>
                </div>
              </div>

              <!-- Option 2: Forgot Password Recovery via Email -->
              <div style="background: rgba(37,99,235,0.03); border: 1.5px dashed var(--centrly-blue-700); border-radius: 14px; padding: 1.35rem; display: flex; flex-direction: column; justify-content: space-between;">
                <div>
                  <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem;">
                    <span style="display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 50%; background: #f59e0b; color: #fff; font-size: 0.8rem; font-weight: 800;">2</span>
                    <h4 style="margin: 0; font-size: 1rem; font-weight: 800; color: var(--centrly-ink);">
                      تعيين أو استعادة كلمة المرور
                    </h4>
                  </div>

                  <p style="font-size: 0.825rem; color: var(--centrly-text); margin: 0 0 1rem 0; line-height: 1.6;">
                    لو بتدخل باستخدام Google أو نسيت كلمة المرور، ابعت رابط تعيين إلى بريدك المسجل. مش محتاج كلمة مرور قديمة:
                  </p>

                  <div style="background: #fff; border: 1px solid var(--centrly-line); border-radius: 8px; padding: 0.6rem 0.85rem; margin-bottom: 0.85rem; display: flex; align-items: center; gap: 0.5rem;">
                    <span>${getIcon('mail', 18, 'var(--centrly-blue-700)')}</span>
                    <strong dir="ltr" style="font-size: 0.85rem; color: var(--centrly-ink); word-break: break-all;">${escapeHtml(email || 'لا يوجد بريد مسجل')}</strong>
                  </div>

                  <p style="font-size: 0.775rem; color: #64748b; margin: 0 0 1rem 0; line-height: 1.5;">
                    💡 عند الضغط على الزر، يُرسل لك رابط مباشر وآمن إلى بريدك. بالضغط عليه تفتح لك نافذة إدخال كلمة المرور الجديدة وتُحفظ في المنظومة تلقائياً دون الحاجة لكلمة المرور القديمة.
                  </p>

                  <div id="settingsForgotAlert" style="display: none; padding: 0.65rem 0.75rem; border-radius: var(--radius-md); margin-bottom: 1rem; font-size: 0.825rem;"></div>
                </div>

                <div>
                  <button type="button" id="btnSettingsForgotSubmit" onclick="window.centrlyApp.handleSettingsForgotPassword()" class="btn btn-secondary" style="width: 100%; font-weight: 800; padding: 0.65rem 1.25rem; border-radius: 10px; font-size: 0.875rem; display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem; background: #fff; border-color: var(--centrly-blue-700); color: var(--centrly-blue-700);">
                    ${getIcon('send', 16, 'var(--centrly-blue-700)')}
                    <span>إرسال رابط التعيين إلى بريدي الإلكتروني</span>
                  </button>
                </div>
              </div>

            </div>
          </div>


        </div>
      </div>

      ${renderAccountDeletion(user)}
    </div>
  `;
}

export function registerTeacherSettingsActions(app) {
  registerPortalPreferencesSettings(app);
  registerAccountDeletion(app);
  app.openTeacherPhoneVerification = async function() {
    const userId=this.user?.id;
    try {
      const info=await request('/auth/phone/info',{method:'POST',body:{}});
      if(this.user?.id!==userId)return;
      this.settingsState.phoneVerification={...info,userId};
      if(info.verified){this.renderMainContent();this.showToast(uiText('رقم موبايلك مؤكد.'),'info');return;}
      this.showModal(uiText('تأكيد رقم الموبايل'),html`<p>الرقم المحفوظ في حسابك. لو غيرته، احفظ بياناتك أولًا.</p>${info.verified?markup('<p role="status">رقم موبايلك مؤكد.</p>'):'<div id="teacher-phone-verification"></div>'}`,'');
      mountPhoneVerification(document.getElementById('teacher-phone-verification'),{info,requestChallenge:()=>request('/auth/phone/challenge',{method:'POST',body:{}}),requestCode:(proof={})=>request('/auth/phone/request',{method:'POST',body:proof}),verifyCode:body=>request('/auth/phone/verify',{method:'POST',body}),onVerified:()=>{if(this.user?.id!==userId)return;this.settingsState.phoneVerification={...info,userId,verified:true};this.closeModal();this.renderMainContent();this.showToast(uiText('تم تأكيد رقم الموبايل'),'success');}});
    } catch(error){this.showToast(error.message || 'تعذر فتح تأكيد الرقم','danger');}
  };
  app.switchSettingsTab = function(tab) {
    if (!this.settingsState) this.settingsState = {};
    this.settingsState.activeTab = tab;
    this.renderMainContent();
  };

  app.handleSaveTeacherProfile = async function(e) {
    e?.preventDefault();
    if(this.delegation){this.showToast(uiText('بيانات هوية الحساب يغيّرها المدرس نفسه'),'warning');return;}
    const actor=[this.user?.id,this.user?.tenant_id].join(':'),sameActor=()=>actor===[this.user?.id,this.user?.tenant_id].join(':');
    const body={teacher_name:document.getElementById('settingsTeacherName')?.value?.trim(),subject:document.getElementById('settingsSubject')?.value?.trim() || '',phone:normalizeDigits(document.getElementById('settingsPhone')?.value || ''),contact_phone:normalizeDigits(document.getElementById('settingsContactPhone')?.value || '')};
    body.contact_phone ||= body.phone;
    const canonical=value=>{let phone=normalizeDigits(value || '').replace(/[\s()+.\-]/g,'').replace(/^00/,'');return /^01[0125]\d{8}$/.test(phone)?'2'+phone:phone;};
    const button=document.getElementById('saveProfileBtn');
    const save=async()=>{
      if(!sameActor())return;
      if(button){button.disabled=true;button.textContent='جارٍ الحفظ…';}
      try{const result=await request('/settings/profile',{method:'POST',body});if(!sameActor())return;if(!result?.success || !result.user)throw Error('تعذر تأكيد حفظ البيانات');this.user={...this.user,...result.user};authService.setUser(this.user);this.showToast(uiText('تم حفظ بيانات الملف الشخصي'),'success');this.renderApp();}
      catch(error){if(sameActor())this.showToast(error.message || 'تعذر حفظ البيانات','danger');}
      finally{if(button?.isConnected){button.disabled=false;button.textContent='حفظ التعديلات';}}
    };
    if(canonical(body.phone)===canonical(this.user?.phone)){await save();return;}
    if(button){button.disabled=true;button.textContent='جارٍ تجهيز تأكيد الرقم…';}
    try{
      const info=await request('/auth/phone/change/begin',{method:'POST',body:{phone:body.phone}});if(!sameActor())return;
      this.showModal(uiText('تأكيد الرقم الجديد'),markup('<p>رقم حسابك الحالي يفضل محفوظ لحد ما تأكد الرقم الجديد. لو قفلت قبل تأكيد الكود، رقمك الحالي يفضل زي ما هو.</p><div id="teacher-phone-change"></div>'),'');
      mountPhoneVerification(document.getElementById('teacher-phone-change'),{info:{...info,is_phone_change:true},requestChallenge:()=>request('/auth/phone/change/challenge',{method:'POST',body:{}}),requestCode:(proof={})=>request('/auth/phone/change/request',{method:'POST',body:proof}),verifyCode:data=>request('/auth/phone/change/verify',{method:'POST',body:data}),onVerified:async result=>{if(!sameActor())return;this.user.phone=result.phone;this.settingsState.phoneVerification={phone:result.phone,verified:true,userId:this.user.id};authService.setUser(this.user);this.closeModal();await save();}});
    }catch(error){if(sameActor())this.showToast(error.message || 'تعذر تجهيز تأكيد الرقم','danger');}
    finally{if(button?.isConnected){button.disabled=false;button.textContent='حفظ التعديلات';}}
  };

  app.handleSettingsChangePassword = async function(e) {
    if (e) e.preventDefault();
    const currentPassword = document.getElementById('settingsCurrentPassword')?.value?.trim();
    const newPassword = document.getElementById('settingsNewPassword')?.value?.trim();
    const confirmPassword = document.getElementById('settingsConfirmPassword')?.value?.trim();
    const alertBox = document.getElementById('settingsPasswordAlert');
    const btn = document.getElementById('btnSettingsUpdatePassword');

    const showAlert = (msg, isError = true) => {
      if (!alertBox) return;
      alertBox.style.display = 'block';
      alertBox.style.background = isError ? '#fee2e2' : '#dcfce7';
      alertBox.style.border = isError ? '1px solid #fca5a5' : '1px solid #86efac';
      alertBox.style.color = isError ? '#991b1b' : '#166534';
      alertBox.innerHTML = msg;
    };

    if (!currentPassword) {
      showAlert('يرجى كتابة كلمة المرور الحالية للتأكد من هويتك.');
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      showAlert('يجب أن تكون كلمة المرور الجديدة 8 أحرف على الأقل.');
      return;
    }
    if (!/[0-9]/.test(newPassword)) {
      showAlert('يجب أن تحتوي كلمة المرور على رقم واحد على الأقل (0-9).');
      return;
    }
    if (!/[A-Z]/.test(newPassword)) {
      showAlert('يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل (A-Z).');
      return;
    }
    if (newPassword !== confirmPassword) {
      showAlert('كلمة المرور الجديدة غير متطابقة مع التأكيد.');
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.innerHTML = markup('<span>جارٍ التحديث...</span>');
    }

    try {
      await request('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      showAlert('تم تحديث كلمة المرور بنجاح!', false);
      const form = document.getElementById('formSettingsChangePassword');
      if (form) form.reset();
      this.showToast(uiText('تم تغيير كلمة المرور بنجاح'), 'success');
    } catch (err) {
      const msg = err.message || 'تعذر تغيير كلمة المرور';
      if (msg.includes('CURRENT_PASSWORD_INCORRECT') || msg.includes('الحالية غير صحيحة')) {
        showAlert('كلمة المرور الحالية غير صحيحة. إذا كنت لا تذكرها، اضغط على "نسيت كلمة المرور الحالية؟" بالأسفل لإرسال رابط تعيين إلى بريدك.');
      } else {
        showAlert(msg);
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = markup('<span>تحديث كلمة المرور</span>');
      }
    }
  };

  app.toggleSettingsForgotPanel = function() {
    const panel = document.getElementById('settingsForgotPanel');
    if (panel) {
      panel.style.display = (panel.style.display === 'none' || !panel.style.display) ? 'block' : 'none';
    }
  };

  app.handleSettingsForgotPassword = async function() {
    const alertBox = document.getElementById('settingsForgotAlert');
    const btn = document.getElementById('btnSettingsForgotSubmit');
    const email = this.user?.email;

    const showAlert = (msg, isError = true) => {
      if (!alertBox) return;
      alertBox.style.display = 'block';
      alertBox.style.background = isError ? '#fee2e2' : '#dcfce7';
      alertBox.style.border = isError ? '1px solid #fca5a5' : '1px solid #86efac';
      alertBox.style.color = isError ? '#991b1b' : '#166534';
      alertBox.innerHTML = msg;
    };

    if (!email) {
      showAlert('لم يتم العثور على بريد إلكتروني مسجل لهذا الحساب.');
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.innerHTML = markup('<span>جارٍ إرسال الرابط...</span>');
    }

    try {
      await authService.forgotPassword(email);
      showAlert(html`تم إرسال رابط تأكيد وتعيين كلمة المرور الجديدة إلى بريدك الإلكتروني: <strong>${escapeHtml(email)}</strong>.<br>يرجى فحص صندوق الوارد (أو مجلد Spam)، والضغط على الرابط لتسجيل كلمة المرور الجديدة وتحديثها في النظام تلقائياً.`, false);
      this.showToast(uiText('تم إرسال رابط استعادة كلمة المرور إلى بريدك'), 'success');
    } catch (err) {
      showAlert(err.message || 'تعذر إرسال رابط استعادة كلمة المرور.');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = markup('<span>إعادة إرسال الرابط</span>');
      }
    }
  };

  app.validateSettingsPasswordLive = function(val) {
    const ruleLen = document.getElementById('ruleSettingsLen');
    const ruleNum = document.getElementById('ruleSettingsNum');
    const ruleUp = document.getElementById('ruleSettingsUp');
    if (!ruleLen || !ruleNum || !ruleUp) return;

    const hasLen = val && val.length >= 8;
    const hasNum = /[0-9]/.test(val);
    const hasUp = /[A-Z]/.test(val);

    ruleLen.style.color = hasLen ? '#10b981' : '#94a3b8';
    ruleLen.innerHTML = (hasLen ? '✓ ' : '• ') + '8 أحرف أو أكثر';

    ruleNum.style.color = hasNum ? '#10b981' : '#94a3b8';
    ruleNum.innerHTML = (hasNum ? '✓ ' : '• ') + 'رقم واحد على الأقل (0-9)';

    ruleUp.style.color = hasUp ? '#10b981' : '#94a3b8';
    ruleUp.innerHTML = (hasUp ? '✓ ' : '• ') + 'حرف كبير واحد على الأقل (A-Z)';
  };

}
