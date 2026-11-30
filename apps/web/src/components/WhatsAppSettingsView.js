import {t as uiText} from '../i18n/index.js?v=9.99.53';
import {html,t,message,formatLocale} from '../i18n/index.js?v=9.99.53';
import { request } from "../services/api.js?v=9.99.53";
import { escapeHtml } from '../utils/escapeHtml.js?v=9.99.53';
import { getIcon } from '../utils/icons.js?v=9.99.53';

/**
 * Centrly WhatsApp Settings & Templates Workspace (DEV-65)
 */

export function renderWhatsAppSettingsView(data = {}) {
  const isConnected = data.status === 'connected';
  const isAssistant = data.role === 'assistant' || data.role === 'assistant_to_teacher' || data.role === 'assistant_to_center';

  return html`
    <div style="display: flex; flex-direction: column; gap: 1.5rem;" dir="rtl">
      
      <!-- Connection & Strategy Status Card -->
      <div class="card" style="margin: 0;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
          <div>
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <span>${getIcon('whatsapp', 24, 'var(--centrly-blue-700)')}</span>
              <h2 class="card-title" style="margin: 0; font-size: 1.25rem;">إعدادات خدمة واتساب</h2>
              <span class="badge ${isConnected ? 'badge-success' : 'badge-warning'}" id="settingsWaBadge">
                ${isConnected ? `${getIcon('dotSuccess', 8)} متصل` : message`${getIcon('dotWarning', 8)} بانتظار مسح رمز QR`}
              </span>
            </div>
            <p style="font-size: 0.85rem; color: var(--centrly-text); margin-top: 0.35rem; line-height: 1.6;">
              ربط رقم واتساب لإرسال روابط المتابعة والتقارير للطلاب وأولياء الأمور تلقائياً.
            </p>
          </div>

          <div style="display: flex; gap: 0.5rem;">
            <button class="btn btn-secondary btn-sm" onclick="window.centrlyApp.reconnectWhatsApp()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
              ${getIcon('refresh', 14)}
              <span>فحص الاتصال</span>
            </button>
            ${isConnected && !isAssistant ? html`
              <button class="btn btn-danger btn-sm" onclick="window.centrlyApp.disconnectWhatsApp()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
                ${getIcon('close', 14)}
                <span>إلغاء ربط الحساب</span>
              </button>
            ` : ''}
          </div>
        </div>

        <!-- Dynamic QR Connect Area (shown when not connected) -->
        ${!isConnected ? html`
          <div style="background: var(--centrly-surface); border: 1px solid var(--centrly-line); border-radius: 8px; padding: 1.25rem; margin-top: 1.25rem; display: flex; gap: 1.5rem; align-items: center; flex-wrap: wrap;">
            <div style="width: 180px; height: 180px; background: #ffffff; border: 2px dashed var(--centrly-blue-700); border-radius: 8px; display: flex; align-items: center; justify-content: center; overflow: hidden; padding: 6px;">
              <img id="settingsQrImage" src="${data.qr_base64 || ''}" alt="WhatsApp QR Code" style="width: 100%; height: 100%; object-fit: contain; ${data.qr_base64 ? '' : 'display: none;'}">
              <div id="settingsQrLoading" style="font-size: 0.8rem; color: #64748b; padding: 1rem; text-align: center; ${data.qr_base64 ? 'display: none;' : ''}">
                جارٍ إنشاء رمز QR...
              </div>
            </div>
            <div style="flex: 1; min-width: 250px;">
              <h4 style="margin: 0 0 0.5rem; font-size: 1rem; color: var(--centrly-ink);">ربط رقم واتساب بالمنظومة</h4>
              <p style="font-size: 0.825rem; color: var(--centrly-text); margin-bottom: 0.75rem;">
                امسح رمز QR من هاتفك عبر <strong>الأجهزة المرتبطة > ربط جهاز</strong> في تطبيق واتساب لتفعيل إرسال الرسائل.
              </p>
              ${(data.pairing_code && data.pairing_code.length <= 15) ? html`
                <div style="font-size: 0.85rem; font-weight: 700; color: var(--centrly-ink); margin-bottom: 0.75rem;">
                  كود الاقتران: <span id="settingsPairingCode" style="font-family: monospace; color: var(--centrly-blue-700); background: var(--centrly-white); padding: 0.25rem 0.6rem; border-radius: 6px; border: 1px solid var(--centrly-line); font-size: 1.05rem; letter-spacing: 2px; font-weight: 800;">${escapeHtml(data.pairing_code)}</span>
                </div>
              ` : ''}
              <button class="btn btn-secondary btn-sm" onclick="window.centrlyApp.refreshWhatsAppQR()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
                ${getIcon('refresh', 14)}
                <span>تحديث رمز QR</span>
              </button>
            </div>
          </div>
        ` : ''}
      </div>

      <!-- WhatsApp Usage Guidelines Card -->
      <div class="card" style="margin: 0;">
        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
          <span>${getIcon('info', 20, 'var(--centrly-blue-700)')}</span>
          <h3 style="margin: 0; font-size: 1.05rem; font-weight: 700; color: var(--centrly-ink);">
            إرشادات استخدام خدمة الواتساب
          </h3>
        </div>
        <p style="font-size: 0.85rem; color: var(--centrly-text); margin-bottom: 1rem; line-height: 1.6;">
          لضمان وصول الرسائل بسلاسة واستقرار الخدمة، يُرجى مراعاة الإرشادات التالية:
        </p>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem;">
          
          <div style="background: var(--centrly-surface); padding: 1rem; border-radius: 8px; border: 1px solid var(--centrly-line);">
            <div style="font-weight: 700; color: var(--centrly-blue-700); font-size: 0.9rem; margin-bottom: 0.35rem;">
              1. إرسال هادئ ومتباعد
            </div>
            <div style="font-size: 0.82rem; color: var(--centrly-text); line-height: 1.6;">
              تجنب إرسال كميات كبيرة من الرسائل دفعة واحدة في وقت قصير. يقوم النظام تلقائياً بوضع فواصل زمنية بسيطة بين الرسائل لضمان وصولها بثبات ودون انقطاع.
            </div>
          </div>

          <div style="background: var(--centrly-surface); padding: 1rem; border-radius: 8px; border: 1px solid var(--centrly-line);">
            <div style="font-weight: 700; color: var(--centrly-blue-700); font-size: 0.9rem; margin-bottom: 0.35rem;">
              2. حفظ الرقم في جهات الاتصال
            </div>
            <div style="font-size: 0.82rem; color: var(--centrly-text); line-height: 1.6;">
              يُستحسن تذكير أولياء الأمور والطلاب بحفظ رقمك في جهات الاتصال لديهم، مما يتيح لهم فتح روابط المتابعة والتقارير والواجبات مباشرة وبكل سهولة.
            </div>
          </div>

          <div style="background: var(--centrly-surface); padding: 1rem; border-radius: 8px; border: 1px solid var(--centrly-line);">
            <div style="font-weight: 700; color: var(--centrly-blue-700); font-size: 0.9rem; margin-bottom: 0.35rem;">
              3. الاعتماد على رابط المتابعة الموحد
            </div>
            <div style="font-size: 0.82rem; color: var(--centrly-text); line-height: 1.6;">
              يكفي إرسال رابط البوابة لمرة واحدة لكل طالب وولي أمر؛ فالرابط دائم ومحدث تلقائياً بالحضور والغياب ودرجات الكويزات والواجبات والمذكرات دون الحاجة لإرسال رسائل متكررة كل يوم.
            </div>
          </div>

        </div>
      </div>

      <!-- Quick Test Message Sender -->
      <div class="card" style="margin: 0;">
        <h3 class="card-title" style="font-size: 1.05rem; margin-bottom: 0.75rem; display: flex; align-items: center; gap: 0.5rem;">
          ${getIcon('send', 18, 'var(--centrly-blue-700)')}
          <span>إرسال رسالة اختبارية إلى هاتفك للتأكد من وصول الإشعارات</span>
        </h3>
        <p style="font-size: 0.825rem; color: var(--centrly-text); margin-bottom: 0.75rem;">
          أدخل رقم هاتفك لتجربة استلام رسالة واتساب فورية والتأكد من جاهزية الخدمة وتنسيق الروابط:
        </p>

        <!-- Quick Fill Buttons -->
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.85rem;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="
            document.getElementById('testMsgInput').value = 'مرحباً بك! رسالة اختبارية لتأكيد ربط منظومة سنترلي بحسابك بنجاح.';
          " style="font-size: 0.78rem;">
            نموذج: رسالة ترحيبية عادية
          </button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="
            document.getElementById('testMsgInput').value = 'السلام عليكم ولي أمر الطالب (محمد أحمد).\\nحرصاً على متابعة المستوى الدراسي، رابط بوابة المتابعة المباشرة:\\nhttps://centerly-eg.com/p/p12345678\\n\\nيرجى حفظ هذا الرقم في جهات اتصالكم لتفعيل الروابط ولضمان وصول التقارير باستمرار.';
          " style="font-size: 0.78rem; background: var(--centrly-surface); color: var(--centrly-blue-700); border-color: var(--centrly-line);">
            نموذج: تجربة رسالة رابط بوابة ولي الأمر (مع تنبيه حفظ الرقم)
          </button>
        </div>

        <form id="whatsappTestForm" onsubmit="window.centrlyApp.sendTestWhatsAppMessage(event)" style="display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: flex-end;">
          <div class="form-group" style="flex: 1; min-width: 240px; margin: 0;">
            <label class="form-label" style="font-weight: 700;">رقم الهاتف (مع كود الدولة أو محلي)</label>
            <input type="tel" id="testPhoneInput" class="form-input" placeholder="رقم الهاتف للتجربة" dir="ltr" required>
          </div>
          <div class="form-group" style="flex: 2; min-width: 280px; margin: 0;">
            <label class="form-label" style="font-weight: 700;">نص الرسالة الاختبارية</label>
            <input type="text" id="testMsgInput" class="form-input" value="مرحباً بك! رسالة اختبارية لتأكيد ربط منظومة سنترلي بحسابك بنجاح.">
          </div>
          <button type="submit" id="btnSendTestMsg" class="btn btn-primary" style="height: 42px; font-weight: 700; white-space: nowrap; display: inline-flex; align-items: center; gap: 0.4rem;">
            ${getIcon('send', 16, '#ffffff')}
            <span>إرسال الآن</span>
          </button>
        </form>
        <div id="testMsgFeedback" style="display: none; margin-top: 0.75rem; padding: 0.6rem 0.8rem; border-radius: 6px; font-size: 0.85rem;"></div>
      </div>

      <!-- Ready Message Templates -->
      <div class="card" style="margin: 0;">
        <div class="card-header">
          <div>
            <h3 class="card-title" style="font-size: 1.05rem; display: flex; align-items: center; gap: 0.5rem; margin: 0;">
              ${getIcon('note', 18, 'var(--centrly-blue-700)')}
              <span>قوالب رسائل الواتساب</span>
            </h3>
            <p style="font-size: 0.8rem; color: var(--centrly-text); margin: 0.25rem 0 0;">
              نماذج الرسائل التي ترسل للطلاب وأولياء الأمور، مع إدراج الأسماء والروابط تلقائياً لكل طالب.
            </p>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; margin-top: 1rem;">
          
          <!-- Template 1: Parent Portal Invite (Most Important) -->
          <div style="background: var(--centrly-surface); border: 2px solid var(--centrly-blue-700); border-radius: 8px; padding: 1rem; position: relative;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
              <span style="font-weight: 800; font-size: 0.95rem; color: var(--centrly-blue-700);">1. رسالة تفعيل بوابة ولي الأمر</span>
              <span class="badge badge-blue">روابط المتابعة</span>
            </div>
            <div style="background: var(--centrly-white); border: 1px dashed var(--centrly-line); border-radius: 6px; padding: 0.75rem; font-size: 0.8rem; line-height: 1.7; color: var(--centrly-ink);">
              أهلاً بحضرتك ولي أمر الطالب (<strong>{اسم_الطالب}</strong>)، نتمنى له عاماً دراسياً حافلاً بالتفوق والنجاح!<br>
              يسعدنا تزويدكم ببيانات بوابة المتابعة الخاصة بمتابعة مستواه مع <strong>{اسم_المعلم}</strong>:<br><br>
              <strong>رابط بوابة المتابعة:</strong> https://centerly-eg.com/portal<br>
              <strong>اسم الدخول (رقم هاتفك):</strong> {رقم_ولي_الأمر}<br>
              <strong>كلمة المرور:</strong> {كلمة_المرور_تلقائياً}<br><br>
              • من خلال هذه البوابة يمكنكم متابعة تسجيل الحضور والغياب فور دخول الحصة، درجات الكويزات، وحالة الواجبات أولاً بأول.<br>
              • <strong>تنبيه هام:</strong> يرجى حفظ وتسجيل هذا الرقم في جهات اتصالك أولاً حتى يصبح الرابط أزرق وقابلاً للضغط، ولتصلك تقارير الحصص والدرجات بانتظام.
            </div>
          </div>

          <!-- Template 2: Student Portal & Homework Submission -->
          <div style="background: var(--centrly-surface); border: 1px solid var(--centrly-line); border-radius: 8px; padding: 1rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
              <span style="font-weight: 800; font-size: 0.95rem; color: var(--centrly-ink);">2. رسالة تفعيل بوابة الطالب</span>
              <span class="badge" style="background: rgba(14, 165, 233, 0.15); color: #0284c7;">بوابة الطالب</span>
            </div>
            <div style="background: var(--centrly-white); border: 1px dashed var(--centrly-line); border-radius: 6px; padding: 0.75rem; font-size: 0.8rem; line-height: 1.7; color: var(--centrly-ink);">
              أهلاً بك يا (<strong>{اسم_الطالب}</strong>)، نتمنى لك كل التوفيق والتميز دائماً!<br>
              تم تفعيل بوابتك التعليمية الرسمية لمتابعة دروسك مع <strong>{اسم_المعلم}</strong>:<br><br>
              <strong>رابط بوابتك التعليمية:</strong> https://centerly-eg.com/portal<br>
              <strong>اسم الدخول (رقم هاتفك):</strong> {رقم_هاتف_الطالب}<br>
              <strong>كلمة المرور:</strong> {كلمة_المرور_تلقائياً}<br><br>
              • من خلال هذه البوابة يمكنك تحميل المذكرات وملازم الشرح، رفع حلول الواجبات بصيغة PDF، والاطلاع على درجات كويزاتك.<br>
              • <strong>تنبيه:</strong> يرجى حفظ وتسجيل هذا الرقم في جهات اتصالك أولاً لتفعيل الرابط واستلام تنبيهات الحصص والواجبات أولاً بأول.
            </div>
          </div>

          <!-- Template 3: Absence Alert -->
          <div style="background: var(--centrly-surface); border: 1px solid var(--centrly-line); border-radius: 8px; padding: 1rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
              <span style="font-weight: 800; font-size: 0.95rem; color: var(--centrly-ink);">3. إشعار غياب عن الحصة</span>
              <span class="badge badge-warning">تنبيه غياب</span>
            </div>
            <div style="background: var(--centrly-white); border: 1px dashed var(--centrly-line); border-radius: 6px; padding: 0.75rem; font-size: 0.8rem; line-height: 1.7; color: var(--centrly-ink);">
              السلام عليكم ولي أمر الطالب <strong>{اسم_الطالب}</strong>،<br>
              نود إحاطتكم علماً بعدم حضوره حصة اليوم لمجموعة <strong>{اسم_المجموعة}</strong> بتاريخ {تاريخ_الحصة}.<br>
              يرجى مراجعة بوابة المتابعة للاطلاع على مذكرة الحصة وتنسيق موعد التعويض:<br>
              • <strong>{رابط_بوابة_ولي_الأمر}</strong>
            </div>
          </div>

          <!-- Template 4: Monthly Report Card -->
          <div style="background: var(--centrly-surface); border: 1px solid var(--centrly-line); border-radius: 8px; padding: 1rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
              <span style="font-weight: 800; font-size: 0.95rem; color: #10b981;">4. إشعار التقرير الشهري ولوحة الشرف</span>
              <span class="badge badge-success">تقارير دورية</span>
            </div>
            <div style="background: var(--centrly-white); border: 1px dashed var(--centrly-line); border-radius: 6px; padding: 0.75rem; font-size: 0.8rem; line-height: 1.7; color: var(--centrly-ink);">
              السلام عليكم ولي أمر الطالب <strong>{اسم_الطالب}</strong>،<br>
              تم رصد وتحديث تقرير التقييم الشامل ودرجات الكويزات لهذا الشهر.<br>
              يمكنكم الاطلاع على التقرير وملاحظات المعلم عبر بوابة المتابعة المباشرة:<br>
              • <strong>{رابط_بوابة_ولي_الأمر}</strong><br>
              مع خالص تمنياتنا له بدوام التميز والتفوق.
            </div>
          </div>

        </div>
      </div>

    </div>
  `;
}

export function registerWhatsAppSettingsActions(app) {
  app.initOnboardingStep4 = async function() {
    try {
      const teacherParam = this.user?.teacher_id ? `?teacher_id=${encodeURIComponent(this.user.teacher_id)}` : '';
      const [qrRes, statusRes] = await Promise.all([
        request(`/whatsapp/qr${teacherParam}`).catch(() => null),
        request(`/whatsapp/status${teacherParam}`).catch(() => null),
      ]);

      const img = document.getElementById('obQrImage');
      const loading = document.getElementById('obQrLoading');
      const code = document.getElementById('obPairingCode');
      const badge = document.getElementById('obWaStatusBadge');

      if (statusRes?.status === 'connected' || qrRes?.status === 'connected') {
        if (badge) {
          badge.className = 'badge badge-success';
          badge.textContent = 'بوابة الإرسال متصلة وجاهزة';
        }
        if (loading) {
          loading.style.display = 'block';
          loading.textContent = 'الحساب متصل بالفعل وجاهز للاستخدام!';
        }
        return;
      }

      if (qrRes && qrRes.qr_base64 && img) {
        img.src = qrRes.qr_base64;
        img.style.display = 'block';
        if (loading) loading.style.display = 'none';
      }
      const pContainer = document.getElementById('obPairingContainer');
      const pCode = qrRes?.pairing_code ? String(qrRes.pairing_code).trim() : '';
      if (code && pCode && pCode.length <= 15 && !pCode.includes('@') && !pCode.includes(',')) {
        code.textContent = pCode;
        if (pContainer) pContainer.style.display = 'block';
      } else {
        if (code) code.textContent = '';
        if (pContainer) pContainer.style.display = 'none';
      }

      this.startWhatsAppStatusPolling('onboarding');
    } catch (err) {
      console.warn('initOnboardingStep4 error:', err);
    }
  }

  app.startWhatsAppStatusPolling = function(_context = 'onboarding') {
    // Disabled in favor of 100% safe direct wa.me messaging and portal links
    this.stopWhatsAppStatusPolling();
  }

  app.stopWhatsAppStatusPolling = function() {
    if (this.waPollingInterval) {
      clearInterval(this.waPollingInterval);
      this.waPollingInterval = null;
    }
  }

  app.refreshWhatsAppQR = async function() {
    try {
      const teacherParam = this.user?.teacher_id ? `?teacher_id=${encodeURIComponent(this.user.teacher_id)}` : '';
      const qrRes = await request(`/whatsapp/qr${teacherParam}`);
      const img = document.getElementById('settingsQrImage');
      const loading = document.getElementById('settingsQrLoading');
      const code = document.getElementById('settingsPairingCode');

      if (img && qrRes.qr_base64) {
        img.src = qrRes.qr_base64;
        img.style.display = 'block';
        if (loading) loading.style.display = 'none';
      }
      if (code) {
        const pCode = qrRes?.pairing_code ? String(qrRes.pairing_code).trim() : '';
        const parentDiv = code.closest('div');
        if (pCode && pCode.length <= 15 && !pCode.includes('@') && !pCode.includes(',')) {
          code.textContent = pCode;
          if (parentDiv) parentDiv.style.display = 'block';
        } else {
          code.textContent = '';
          if (parentDiv) parentDiv.style.display = 'none';
        }
      }
      this.startWhatsAppStatusPolling('settings');
    } catch (err) {
      this.showToast('فشل تحديث رمز QR: ' + (err.message || 'خطأ في الاتصال'), 'danger');
    }
  }

  app.disconnectWhatsApp = function() {
    this.showConfirmModal({
      title: 'إلغاء ربط واتساب',
      message: 'هل أنت متأكد من رغبتك في إلغاء ربط حساب واتساب؟ ستحتاج إلى مسح رمز QR مجدداً لإعادة تفعيل الإشعارات.',
      confirmText: 'إلغاء الربط',
      cancelText: 'تراجع',
      isDanger: true,
      onConfirm: async () => {
        try {
          const teacherParam = this.user?.teacher_id ? `?teacher_id=${encodeURIComponent(this.user.teacher_id)}` : '';
          await request(`/whatsapp/disconnect${teacherParam}`, { method: 'POST' });
          this.showToast(uiText('تم فصل الحساب بنجاح. يرجى مسح رمز QR لإعادة الربط.'), 'info');
          await this.loadRouteData('whatsapp');
        } catch (err) {
          this.showToast('فشل فصل الحساب: ' + (err.message || 'خطأ غير متوقع'), 'danger');
        }
      }
    });
  }

  app.reconnectWhatsApp = function() {
    this.refreshWhatsAppQR();
  }

  app.sendTestWhatsAppMessage = async function(e) {
    e.preventDefault();
    const phoneInput = document.getElementById('testPhoneInput');
    const msgInput = document.getElementById('testMsgInput');
    const btn = document.getElementById('btnSendTestMsg');
    const feedback = document.getElementById('testMsgFeedback');

    const phone = phoneInput?.value?.trim();
    const message = msgInput?.value?.trim();

    if (!phone) {
      this.showToast(uiText('يرجى إدخال رقم هاتف صحيح'), 'danger');
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.innerText = 'جارٍ الإرسال...';
    }
    if (feedback) feedback.style.display = 'none';

    try {
      await request('/whatsapp/test', {
        method: 'POST',
        body: JSON.stringify({ phone, message }),
      });
      if (feedback) {
        feedback.style.display = 'block';
        feedback.style.background = '#f0fdf4';
        feedback.style.color = '#15803d';
        feedback.style.border = '1px solid #bbf7d0';
        feedback.innerHTML = html`تم إرسال الرسالة الاختبارية بنجاح إلى الرقم <strong>${escapeHtml(phone)}</strong>!`;
      }
    } catch (err) {
      if (feedback) {
        feedback.style.display = 'block';
        feedback.style.background = '#fef2f2';
        feedback.style.color = '#b91c1c';
        feedback.style.border = '1px solid #fecaca';
        feedback.innerHTML = `فشل إرسال الرسالة: ${escapeHtml(err.message || 'خطأ في الاتصال')}`;
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerText = 'إرسال الآن';
      }
    }
  };
}
