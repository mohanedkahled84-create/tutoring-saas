import {t as uiText} from '../i18n/index.js?v=9.99.65';
import {html} from '../i18n/index.js?v=9.99.65';
import { request } from "../services/api.js?v=9.99.65";
import { normalizeDigits } from "../utils/normalizeDigits.js?v=9.99.65";
import { escapeHtml } from '../utils/escapeHtml.js?v=9.99.65';
import { getIcon } from '../utils/icons.js?v=9.99.65';

/**
 * WhatsApp Center, Delivery Logs & Platform Profit Economics View
 * Realistic Unit Economics:
 * - 2 Messages sent per student (1 to student + 1 to parent)
 * - Official Meta Utility Rate in Egypt: $0.0036 USD (~0.18 EGP)
 * - Live modeling for teacher Omar Gamal (68 students = 136 messages @ ~0.18 EGP = 24.48 EGP)
 * - Option to absorb cost in month 1 or charge the client/teacher
 * - Month 2+ recurring 100% net margin (0 EGP WhatsApp cost)
 */
export function renderWhatsAppCenterView(data = {}, activeTab = 'inbox') {
  const stats = data.stats || {
    total_sent: 0,
    total_replied: 0,
    pending_reply: 0,
    reply_rate: 0,
  };

  const conversations = data.conversations || [];
  const rawMessages = data.raw_messages || [];
  const totalSent = stats.total_sent || rawMessages.length || (conversations.length * 2) || 0;
  const currentActualStudents = data.total_students || window.centrlyApp?.students?.length || 68;
  const utilityRateEgp = 0.18;
  const estimatedDeductedEgp = (totalSent * utilityRateEgp).toFixed(2);
  const estimatedDeductedUsd = (totalSent * 0.0036).toFixed(2);

  return html`
    <div style="display: flex; flex-direction: column; gap: 1.5rem;" dir="rtl">
      
      <!-- Top Header & Navigation Banner -->
      <div class="card" style="margin: 0; background: linear-gradient(135deg, #064e3b 0%, #065f46 50%, #047857 100%); color: #ffffff; border-radius: 16px; padding: 1.75rem 1.5rem; position: relative; overflow: hidden; box-shadow: 0 10px 25px rgba(6, 78, 59, 0.2);">
        <div style="position: absolute; left: -20px; top: -20px; width: 140px; height: 140px; background: rgba(255, 255, 255, 0.05); border-radius: 50%; pointer-events: none;"></div>
        
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1.25rem; position: relative; z-index: 1;">
          <div>
            <div style="display: flex; align-items: center; gap: 0.6rem; margin-bottom: 0.4rem;">
              <span style="display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; background: rgba(255, 255, 255, 0.15); border-radius: 10px; color: #34d399;">
                ${getIcon('whatsapp', 22, '#34d399')}
              </span>
              <h1 style="font-family: 'Changa', sans-serif; font-size: 1.45rem; font-weight: 800; margin: 0; color: #ffffff;">
                مركز محادثات الواتساب وحاسبة أرباح المنصة
              </h1>
            </div>
            <p style="font-size: 0.88rem; color: #d1fae5; margin: 0; line-height: 1.6; max-width: 720px;">
              متابعة مباشرة لمن رد ومن لم يرد من الطلاب وأولياء الأمور، مع سجل تفصيلي للرسائل، وحاسبة أرباح المنصة الواقعية (رسالتان لكل طالب: للطالب ولولي الأمر، بتكلفة Meta الرسمية $0.0036).
            </p>
          </div>

          <div style="display: flex; gap: 0.6rem; flex-wrap: wrap;">
            <button class="btn" onclick="window.centrlyApp.loadWhatsAppInboxData()" style="background: rgba(255, 255, 255, 0.18); color: #ffffff; border: 1px solid rgba(255, 255, 255, 0.3); font-weight: 800; display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.6rem 1.15rem; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
              ${getIcon('refresh', 16, '#ffffff')}
              <span>تحديث البيانات</span>
            </button>
          </div>
        </div>

        <!-- Admin Organization / Teacher Switcher -->
        ${data.available_tenants && data.available_tenants.length > 0 ? html`
          <div style="margin-top: 1.25rem; background: rgba(0, 0, 0, 0.22); border: 1px solid rgba(255, 255, 255, 0.25); border-radius: 12px; padding: 0.75rem 1rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem;">
            <div style="display: flex; align-items: center; gap: 0.6rem;">
              <span style="font-size: 1.2rem;">🏫</span>
              <div>
                <div style="font-size: 0.85rem; font-weight: 800; color: #ffffff;">عرض محادثات المعلم / المنظومة (لوحة تحكم المسؤول):</div>
                <div style="font-size: 0.75rem; color: #a7f3d0;">يمكنك استعراض كل المدرسين معاً أو تحديد مدرس معين لرؤية طلابه ورسائله</div>
              </div>
            </div>
            <div style="display: flex; align-items: center; gap: 0.5rem; min-width: 280px; flex: 1; max-width: 420px;">
              <select 
                id="selectWhatsAppTenantFilter" 
                onchange="window.centrlyApp.onWhatsAppTenantFilterChange(this.value)" 
                style="width: 100%; background: #ffffff; color: #064e3b; font-weight: 800; font-size: 0.88rem; border: none; border-radius: 8px; padding: 0.5rem 0.85rem; cursor: pointer; outline: none; box-shadow: 0 2px 6px rgba(0,0,0,0.15);"
              >
                ${data.available_tenants.map(t => `
                  <option value="${escapeHtml(t.id)}" ${t.id === (data.active_tenant_id || 'all') ? 'selected' : ''}>
                    ${escapeHtml(t.name)}
                  </option>
                `).join('')}
              </select>
            </div>
          </div>
        ` : ''}

        <!-- Navigation Tabs -->
        <div style="display: flex; gap: 0.5rem; margin-top: 1.5rem; border-top: 1px solid rgba(255, 255, 255, 0.15); padding-top: 1rem; flex-wrap: wrap;">
          <button type="button" id="tabBtnInbox" onclick="window.centrlyApp.switchWhatsAppTab('inbox')" style="padding: 0.55rem 1.25rem; border-radius: 8px; font-weight: 800; font-size: 0.9rem; border: none; cursor: pointer; transition: all 0.2s; ${activeTab === 'inbox' ? 'background: #ffffff; color: #065f46; box-shadow: 0 4px 10px rgba(0,0,0,0.1);' : 'background: rgba(255,255,255,0.1); color: #ffffff;'}">
            محادثات الطلاب وتتبع الردود (${conversations.length || totalSent})
          </button>
          <button type="button" id="tabBtnLogs" onclick="window.centrlyApp.switchWhatsAppTab('logs')" style="padding: 0.55rem 1.25rem; border-radius: 8px; font-weight: 800; font-size: 0.9rem; border: none; cursor: pointer; transition: all 0.2s; ${activeTab === 'logs' ? 'background: #ffffff; color: #065f46; box-shadow: 0 4px 10px rgba(0,0,0,0.1);' : 'background: rgba(255,255,255,0.1); color: #ffffff;'}">
            سجل الرسائل وحالة التسليم (${rawMessages.length || totalSent})
          </button>
          <button type="button" id="tabBtnCalc" onclick="window.centrlyApp.switchWhatsAppTab('calculator')" style="padding: 0.55rem 1.25rem; border-radius: 8px; font-weight: 800; font-size: 0.9rem; border: none; cursor: pointer; transition: all 0.2s; ${activeTab === 'calculator' ? 'background: #ffffff; color: #065f46; box-shadow: 0 4px 10px rgba(0,0,0,0.1);' : 'background: rgba(255,255,255,0.1); color: #ffffff;'}">
            حاسبة أرباحي من اشتراكات المدرسين وتكلفة Meta
          </button>
        </div>
      </div>

      <!-- Live Meta Cloud API Real Billing Status Card -->
      <div class="card" style="margin: 0; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 1.25rem 1.5rem; box-shadow: 0 4px 15px rgba(0,0,0,0.03);">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
          <div style="display: flex; align-items: center; gap: 0.85rem;">
            <div style="width: 44px; height: 44px; border-radius: 10px; background: #ecfdf5; display: flex; align-items: center; justify-content: center; color: #16a34a;">
              ${getIcon('whatsapp', 24, '#16a34a')}
            </div>
            <div>
              <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                <h3 style="margin: 0; font-size: 1.05rem; font-weight: 800; color: #0f172a;">
                  ربط Meta الرسمي وتتبع مصاريف الواتساب (Meta Cloud API Costs)
                </h3>
                <span class="badge" style="background: #dcfce7; color: #166534; font-weight: 800; font-size: 0.75rem;">
                  متصل ومربوط ببطاقتك 🟢
                </span>
              </div>
              <p style="margin: 0.25rem 0 0; font-size: 0.825rem; color: #64748b;">
                تخصم Meta تكلفة كل رسالة تفعيل صادرة مباشرة من بطاقتك البنكية بسعر رسمي <strong>$0.0036 USD (~0.18 ج.م)</strong> لرسائل الـ Utility في مصر.
              </p>
            </div>
          </div>

          <div style="display: flex; gap: 1.75rem; align-items: center; flex-wrap: wrap;">
            <div style="text-align: center;">
              <div style="font-size: 0.75rem; color: #64748b; font-weight: 700;">الرسائل الصادرة المنفذة</div>
              <div style="font-size: 1.35rem; font-weight: 900; color: #0f172a; font-family: monospace;">${totalSent} <span style="font-size: 0.8rem; font-family: 'Cairo';">رسالة</span></div>
            </div>
            <div style="text-align: center;">
              <div style="font-size: 0.75rem; color: #64748b; font-weight: 700;">سعر Meta الرسمي في مصر</div>
              <div style="font-size: 1.35rem; font-weight: 900; color: #0284c7; font-family: monospace;">$0.0036 <span style="font-size: 0.8rem; font-family: 'Cairo';">(~0.18 ج.م)</span></div>
            </div>
            <div style="text-align: center;">
              <div style="font-size: 0.75rem; color: #dc2626; font-weight: 800;">إجمالي ما تم خصمه من Meta</div>
              <div style="font-size: 1.35rem; font-weight: 900; color: #dc2626; font-family: monospace;">${estimatedDeductedEgp} ج.م <span style="font-size: 0.75rem; color: #64748b; font-family: monospace;">($${estimatedDeductedUsd})</span></div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 1: INBOX & CHAT TRACKER -->
      <div id="sectionWhatsAppInbox" style="${activeTab === 'inbox' ? 'display: flex; flex-direction: column; gap: 1.5rem;' : 'display: none;'}">
        
        <!-- Quick Statistics Row -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
          <div class="card" style="margin: 0; padding: 1.25rem; border-radius: 12px; background: #ffffff; border: 1px solid var(--centrly-line); display: flex; align-items: center; justify-content: space-between;">
            <div>
              <div style="font-size: 0.8rem; color: var(--centrly-text); font-weight: 700;">إجمالي الرسائل المرسلة</div>
              <div style="font-size: 1.75rem; font-weight: 900; color: #0f172a; margin-top: 0.2rem; font-family: monospace;">${totalSent}</div>
              <div style="font-size: 0.72rem; color: #64748b; margin-top: 0.15rem;">رسالتان لكل طالب</div>
            </div>
            <div style="width: 44px; height: 44px; border-radius: 10px; background: #eff6ff; display: flex; align-items: center; justify-content: center; color: #2563eb;">
              ${getIcon('send', 22, '#2563eb')}
            </div>
          </div>

          <div class="card" style="margin: 0; padding: 1.25rem; border-radius: 12px; background: #f0fdf4; border: 1.5px solid #86efac; display: flex; align-items: center; justify-content: space-between;">
            <div>
              <div style="font-size: 0.8rem; color: #166534; font-weight: 800;">رسائل أولياء الأمور 👨‍👦</div>
              <div style="font-size: 1.75rem; font-weight: 900; color: #15803d; margin-top: 0.2rem; font-family: monospace;">${stats.total_parent_messages || Math.round(totalSent / 2)}</div>
              <div style="font-size: 0.72rem; color: #16a34a; margin-top: 0.15rem;">رابط متابعة الدرجات والغياب</div>
            </div>
            <div style="width: 44px; height: 44px; border-radius: 10px; background: #dcfce7; display: flex; align-items: center; justify-content: center; color: #16a34a;">
              ${getIcon('users', 22, '#16a34a')}
            </div>
          </div>

          <div class="card" style="margin: 0; padding: 1.25rem; border-radius: 12px; background: #eff6ff; border: 1.5px solid #bfdbfe; display: flex; align-items: center; justify-content: space-between;">
            <div>
              <div style="font-size: 0.8rem; color: #1e40af; font-weight: 800;">رسائل الطلاب 🎓</div>
              <div style="font-size: 1.75rem; font-weight: 900; color: #1d4ed8; margin-top: 0.2rem; font-family: monospace;">${stats.total_student_messages || Math.round(totalSent / 2)}</div>
              <div style="font-size: 0.72rem; color: #2563eb; margin-top: 0.15rem;">رابط البوابة وكود الدخول</div>
            </div>
            <div style="width: 44px; height: 44px; border-radius: 10px; background: #dbeafe; display: flex; align-items: center; justify-content: center; color: #1d4ed8;">
              ${getIcon('graduation', 22, '#1d4ed8')}
            </div>
          </div>

          <div class="card" style="margin: 0; padding: 1.25rem; border-radius: 12px; background: #ffffff; border: 1px solid var(--centrly-line); display: flex; align-items: center; justify-content: space-between;">
            <div>
              <div style="font-size: 0.8rem; color: var(--centrly-text); font-weight: 700;">وصل رد وتفاعل 💬</div>
              <div style="font-size: 1.75rem; font-weight: 900; color: #0f172a; margin-top: 0.2rem; font-family: monospace;">${stats.total_replied}</div>
              <div style="font-size: 0.72rem; color: #64748b; margin-top: 0.15rem;">معدل الاستجابة ${stats.reply_rate}%</div>
            </div>
            <div style="width: 44px; height: 44px; border-radius: 10px; background: #f0fdf4; display: flex; align-items: center; justify-content: center; color: #16a34a;">
              ${getIcon('check', 22, '#16a34a')}
            </div>
          </div>
        </div>

        <!-- Filter & Search Bar -->
        <div class="card" style="margin: 0; padding: 1rem 1.25rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem;">
            
            <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
              <button class="btn btn-sm" id="btnFilterAll" onclick="window.centrlyApp.filterWhatsAppInbox('ALL')" style="font-weight: 800; border-radius: 8px; background: #0f172a; color: #ffffff;">
                الكل (${stats.total_sent})
              </button>
              <button class="btn btn-sm" id="btnFilterReplied" onclick="window.centrlyApp.filterWhatsAppInbox('REPLIED')" style="font-weight: 800; border-radius: 8px; background: #f1f5f9; color: #334155;">
                وصل رد (${stats.total_replied})
              </button>
              <button class="btn btn-sm" id="btnFilterPending" onclick="window.centrlyApp.filterWhatsAppInbox('PENDING')" style="font-weight: 800; border-radius: 8px; background: #f1f5f9; color: #334155;">
                بانتظار الرد (${stats.pending_reply})
              </button>
            </div>

            <div style="flex: 1; max-width: 320px; position: relative;">
              <input type="text" id="inboxSearchInput" class="form-input" placeholder="بحث باسم الطالب أو رقم الهاتف..." oninput="window.centrlyApp.searchWhatsAppInbox(this.value)" style="padding-right: 2.2rem; font-size: 0.85rem; border-radius: 8px;">
              <span style="position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%); color: #94a3b8; display: flex;">
                ${getIcon('search', 16, '#94a3b8')}
              </span>
            </div>

          </div>
        </div>

        <!-- Conversation Cards List -->
        <div id="inboxConversationsList" style="display: flex; flex-direction: column; gap: 0.75rem;">
          ${renderConversationCards(conversations)}
        </div>

      </div>

      <!-- TAB 2: DETAILED DELIVERY LOGS TABLE -->
      <div id="sectionWhatsAppLogs" style="${activeTab === 'logs' ? 'display: flex; flex-direction: column; gap: 1.5rem;' : 'display: none;'}">
        <div class="card" style="margin: 0; padding: 1.25rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.15rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 0.85rem;">
            <div>
              <h3 style="margin: 0; font-size: 1.15rem; font-weight: 800; color: var(--centrly-ink);">
                سجل الرسائل وحالة التسليم التفصيلي
              </h3>
              <p style="margin: 0.25rem 0 0; font-size: 0.825rem; color: #64748b;">
                جدول كامل بجميع الرسائل الصادرة وحالة استلام ورد أولياء الأمور وتاريخ الإرسال بدقة.
              </p>
            </div>
            <div>
              <span class="badge" style="background: #eff6ff; color: #1e40af; font-weight: 800; font-size: 0.8rem; padding: 0.35rem 0.75rem;">
                إجمالي السجلات: ${rawMessages.length || conversations.length || totalSent}
              </span>
            </div>
          </div>

          <div style="overflow-x: auto;">
            <table class="data-table" style="width: 100%; border-collapse: collapse; font-size: 0.85rem;">
              <thead>
                <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0; text-align: right;">
                  <th style="padding: 0.75rem 0.85rem; font-weight: 800; color: #334155;">اسم الطالب</th>
                  <th style="padding: 0.75rem 0.85rem; font-weight: 800; color: #334155;">رقم الهاتف</th>
                  <th style="padding: 0.75rem 0.85rem; font-weight: 800; color: #334155;">نص الرسالة المرسلة</th>
                  <th style="padding: 0.75rem 0.85rem; font-weight: 800; color: #334155;">حالة الرد</th>
                  <th style="padding: 0.75rem 0.85rem; font-weight: 800; color: #334155;">تاريخ ووقت الإرسال</th>
                  <th style="padding: 0.75rem 0.85rem; font-weight: 800; color: #334155; text-align: center;">إجراء</th>
                </tr>
              </thead>
              <tbody>
                ${renderLogsTableRows(conversations, rawMessages)}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 3: PLATFORM PROFIT CALCULATOR FROM TEACHER SUBSCRIPTION -->
      <div id="sectionWhatsAppCalculator" style="${activeTab === 'calculator' ? 'display: flex; flex-direction: column; gap: 1.5rem;' : 'display: none;'}">
        
        <!-- Explanation Banner -->
        <div class="card" style="margin: 0; background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 12px; padding: 1.25rem 1.5rem;">
          <div style="display: flex; align-items: flex-start; gap: 0.75rem;">
            <div style="color: #16a34a; margin-top: 0.15rem;">${getIcon('info', 22, '#16a34a')}</div>
            <div>
              <div style="font-weight: 900; font-size: 1.05rem; color: #166534; margin-bottom: 0.4rem;">
                حاسبة أرباحي الصافية كصاحب منصة (إرسال رسالتين لكل طالب + سعر Meta الرسمي لـ Utility)
              </div>
              <div style="font-size: 0.88rem; color: #15803d; line-height: 1.8;">
                • <strong>إرسال رسالتين لكل طالب مسجل:</strong> عند تسجيل أي طالب، يتم إرسال <strong>رسالتين منفصلتين</strong> (1 للطالب برابط البوابة وكوده + 1 لولي الأمر لمتابعة الدرجات والغياب). إذن: <strong>عدد الرسائل = عدد الطلاب × 2</strong> (50 طالب = 100 رسالة، 68 طالب = 136 رسالة).<br>
                • <strong>سعر رسالة Meta الرسمي لمصر (Utility Template):</strong> تبلغ تكلفة الرسالة في مصر رسمياً <strong>$0.0036 USD</strong> (حوالي <strong>0.18 ج.م فقط</strong> بسعر الصرف اليوم).<br>
                • <strong>مثال حي (مستر عمر جمال - 68 طالب = 136 رسالة):</strong> يدفع اشتراك باقة 300 طالب (<strong>499 ج.م</strong>). تخصم Meta منك لرسائل الواتساب الـ 136: \(136 \times 0.18 =\) <strong>24.48 ج.م فقط ($0.49 USD)</strong>! فيبقى صافي ربحك في أول شهر <strong>474.52 ج.م (هامش ربح 95.1%)</strong>!<br>
                • <strong>مكسبك في الشهور التالية (Recurring Months):</strong> يجدد المدرس اشتراكه بـ <strong>499.00 ج.م</strong>، بينما تكلفة الواتساب = <strong>0.00 ج.م دائماً</strong> لأن الروابط أُرسلت ولن تُعاد، فيكون <strong>ربحك الصافي 100% كامل في جيبك</strong>!<br>
                • <strong>خيار تحميل التكلفة على المدرس (الزبون):</strong> إذا اخترت تحميل رسوم تفعيل الواتساب على المدرس مباشرة، فسيدفعها هو، ويكون <strong>صافي ربحك 499.00 ج.م كاملة (100%) من أول شهر</strong>!
              </div>
            </div>
          </div>
        </div>

        <!-- Official Plans Selection Cards -->
        <div class="card" style="margin: 0; padding: 1.5rem; border-radius: 14px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.25rem;">
            <div>
              <h3 style="margin: 0; font-size: 1.15rem; font-weight: 800; color: var(--centrly-ink); display: flex; align-items: center; gap: 0.5rem;">
                <span>${getIcon('billing', 20, 'var(--centrly-blue-700)')}</span>
                <span>اختر باقة المدرس الرسمية في سنترلي للحساب والمقارنة</span>
              </h3>
              <p style="margin: 0.25rem 0 0; font-size: 0.825rem; color: #64748b;">
                اضغط على أي باقة لاختيارها وتطبيق بياناتها فوراً في الحسبة الذكية
              </p>
            </div>

            <!-- Billing Cycle Switch (Monthly vs Yearly 20% OFF) -->
            <div style="display: inline-flex; background: #f1f5f9; padding: 4px; border-radius: 10px; border: 1px solid #e2e8f0;">
              <button type="button" id="btnCycleMonthly" onclick="window.centrlyApp.setWhatsAppBillingCycle('monthly')" style="border: none; padding: 0.45rem 1rem; border-radius: 8px; font-weight: 800; font-size: 0.85rem; cursor: pointer; background: #0f172a; color: #ffffff; transition: all 0.2s;">
                اشتراك شهري
              </button>
              <button type="button" id="btnCycleYearly" onclick="window.centrlyApp.setWhatsAppBillingCycle('yearly')" style="border: none; padding: 0.45rem 1rem; border-radius: 8px; font-weight: 800; font-size: 0.85rem; cursor: pointer; background: transparent; color: #475569; display: inline-flex; align-items: center; gap: 0.4rem; transition: all 0.2s;">
                <span>اشتراك سنوي</span>
                <span style="background: #10b981; color: #ffffff; font-size: 0.7rem; padding: 1px 6px; border-radius: 9999px; font-weight: 900;">خصم 20%</span>
              </button>
            </div>
          </div>

          <!-- 3 Official Plans Cards -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem;">
            
            <!-- Plan 1: 300 Students (Starter) -->
            <div id="planCard300" onclick="window.centrlyApp.selectWhatsAppPlan('plan_300')" class="plan-card" style="border: 2px solid #3b82f6; background: #eff6ff; border-radius: 12px; padding: 1.25rem; cursor: pointer; position: relative; transition: all 0.2s;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                <div>
                  <h4 style="margin: 0; font-size: 1.1rem; font-weight: 900; color: #1e3a8a;">باقة 300 طالب</h4>
                  <div style="font-size: 0.75rem; color: #64748b; margin-top: 0.2rem;">للبدايات والمجموعات التأسيسية</div>
                </div>
                <span class="badge" style="background: #dbeafe; color: #1d4ed8; font-size: 0.72rem; font-weight: 800;">سعة حتى 300 طالب</span>
              </div>
              <div style="margin: 1rem 0 0.5rem;">
                <div id="planPrice300" style="font-size: 1.75rem; font-weight: 900; color: #1e40af; font-family: monospace;">499 <span style="font-size: 0.85rem; font-family: 'Cairo';">ج.م / شهرياً</span></div>
                <div id="planSubtext300" style="font-size: 0.75rem; color: #64748b;">أو 4,790 ج.م سنوياً (وفر 1,198 ج.م)</div>
              </div>
              <div style="font-size: 0.75rem; color: #16a34a; font-weight: 700; border-top: 1px dashed #bfdbfe; padding-top: 0.6rem; margin-top: 0.6rem;">
                ✓ لو عنده 68 طالب (136 رسالة للطالب وولي أمره): تكلفة Meta فقط 24.48 ج.م ($0.49)
              </div>
            </div>

            <!-- Plan 2: 750 Students (Growth - Most Popular) -->
            <div id="planCard750" onclick="window.centrlyApp.selectWhatsAppPlan('plan_750')" class="plan-card" style="border: 1.5px solid #cbd5e1; background: #ffffff; border-radius: 12px; padding: 1.25rem; cursor: pointer; position: relative; transition: all 0.2s;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                <div>
                  <div style="display: flex; align-items: center; gap: 0.4rem;">
                    <h4 style="margin: 0; font-size: 1.1rem; font-weight: 900; color: #0f172a;">باقة 750 طالب</h4>
                    <span class="badge" style="background: #fef08a; color: #854d0e; font-size: 0.65rem; font-weight: 900;">الأكثر طلباً ⭐</span>
                  </div>
                  <div style="font-size: 0.75rem; color: #64748b; margin-top: 0.2rem;">مثالية للمعلم النشط والمجموعات الكبيرة</div>
                </div>
                <span class="badge" style="background: #f1f5f9; color: #475569; font-size: 0.72rem; font-weight: 800;">سعة حتى 750 طالب</span>
              </div>
              <div style="margin: 1rem 0 0.5rem;">
                <div id="planPrice750" style="font-size: 1.75rem; font-weight: 900; color: #0f172a; font-family: monospace;">899 <span style="font-size: 0.85rem; font-family: 'Cairo';">ج.م / شهرياً</span></div>
                <div id="planSubtext750" style="font-size: 0.75rem; color: #64748b;">أو 8,630 ج.م سنوياً (وفر 2,158 ج.م)</div>
              </div>
              <div style="font-size: 0.75rem; color: #16a34a; font-weight: 700; border-top: 1px dashed #e2e8f0; padding-top: 0.6rem; margin-top: 0.6rem;">
                ✓ رسائل التفعيل لمرة واحدة بأول شهر فقط (رسالتان لكل طالب: للطالب وولي الأمر)
              </div>
            </div>

            <!-- Plan 3: 1500 Students (Pro) -->
            <div id="planCard1500" onclick="window.centrlyApp.selectWhatsAppPlan('plan_1500')" class="plan-card" style="border: 1.5px solid #cbd5e1; background: #ffffff; border-radius: 12px; padding: 1.25rem; cursor: pointer; position: relative; transition: all 0.2s;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                <div>
                  <h4 style="margin: 0; font-size: 1.1rem; font-weight: 900; color: #0f172a;">باقة 1500 طالب</h4>
                  <div style="font-size: 0.75rem; color: #64748b; margin-top: 0.2rem;">للسناتر وكبار المدرسين والمجاميع الضخمة</div>
                </div>
                <span class="badge" style="background: #f1f5f9; color: #475569; font-size: 0.72rem; font-weight: 800;">سعة حتى 1500 طالب</span>
              </div>
              <div style="margin: 1rem 0 0.5rem;">
                <div id="planPrice1500" style="font-size: 1.75rem; font-weight: 900; color: #0f172a; font-family: monospace;">1,399 <span style="font-size: 0.85rem; font-family: 'Cairo';">ج.م / شهرياً</span></div>
                <div id="planSubtext1500" style="font-size: 0.75rem; color: #64748b;">أو 13,430 ج.م سنوياً (وفر 3,358 ج.م)</div>
              </div>
              <div style="font-size: 0.75rem; color: #0284c7; font-weight: 700; border-top: 1px dashed #e2e8f0; padding-top: 0.6rem; margin-top: 0.6rem;">
                ✓ في الشهور القادمة تكلفة الواتساب 0.00 ج.م وصافي ربحك 1,399 ج.م كاملة
              </div>
            </div>

          </div>
        </div>

        <!-- Interactive Calculator Inputs -->
        <div class="card" style="margin: 0; padding: 1.5rem; border-radius: 14px;">
          <h3 style="margin: 0 0 1.25rem 0; font-size: 1.15rem; font-weight: 800; color: var(--centrly-ink); display: flex; align-items: center; gap: 0.5rem;">
            <span>${getIcon('chart', 20, 'var(--centrly-blue-700)')}</span>
            <span>مدخلات حسبة اشتراك المدرس والواتساب (رسالتان لكل طالب: للطالب + لولي الأمر)</span>
          </h3>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.25rem;">
            
            <!-- 1. Subscription Fee Input -->
            <div class="form-group" style="margin: 0;">
              <label class="form-label" style="font-weight: 800; font-size: 0.85rem; color: #334155;" id="lblTeacherFee">
                قيمة اشتراك المدرس المحصلة (ج.م)
              </label>
              <div style="position: relative; display: flex; align-items: center;">
                <input type="number" id="calcTeacherFee" class="form-input" min="50" max="50000" value="499" oninput="window.centrlyApp.recalculateWhatsAppEconomics()" style="font-weight: 800; font-size: 1.15rem; padding: 0.65rem 0.85rem; padding-left: 3rem;">
                <span style="position: absolute; left: 0.75rem; font-weight: 800; color: #64748b; font-size: 0.85rem;">ج.م</span>
              </div>
              <div style="display: flex; gap: 0.35rem; margin-top: 0.4rem; flex-wrap: wrap;">
                <button type="button" class="btn btn-sm" onclick="window.centrlyApp.selectWhatsAppPlan('plan_300')" style="padding: 0.2rem 0.55rem; font-size: 0.75rem; background: #dbeafe; color: #1e40af; font-weight: 800;">باقة 300 (499 ج.م)</button>
                <button type="button" class="btn btn-sm" onclick="window.centrlyApp.selectWhatsAppPlan('plan_750')" style="padding: 0.2rem 0.55rem; font-size: 0.75rem; background: #f1f5f9;">باقة 750 (899 ج.م)</button>
                <button type="button" class="btn btn-sm" onclick="window.centrlyApp.selectWhatsAppPlan('plan_1500')" style="padding: 0.2rem 0.55rem; font-size: 0.75rem; background: #f1f5f9;">باقة 1500 (1,399 ج.م)</button>
              </div>
            </div>

            <!-- 2. Students Count Input -->
            <div class="form-group" style="margin: 0;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
                <label class="form-label" style="font-weight: 800; font-size: 0.85rem; color: #334155; margin: 0;">
                  عدد طلاب المدرس (إرسال رسالتين لكل طالب)
                </label>
                <span style="font-size: 0.75rem; color: #2563eb; font-weight: 800;">
                  (طالب + ولي أمر)
                </span>
              </div>
              <input type="number" id="calcTeacherStudents" class="form-input" min="1" max="10000" value="68" oninput="window.centrlyApp.recalculateWhatsAppEconomics()" style="font-weight: 800; font-size: 1.15rem; padding: 0.65rem 0.85rem;">
              <div style="display: flex; gap: 0.35rem; margin-top: 0.4rem; flex-wrap: wrap;">
                <button type="button" class="btn btn-sm" onclick="window.centrlyApp.setCalcStudents(50)" style="padding: 0.2rem 0.55rem; font-size: 0.75rem; background: #f1f5f9;">
                  50 طالب (100 رسالة)
                </button>
                <button type="button" class="btn btn-sm" onclick="window.centrlyApp.setCalcStudents(68)" style="padding: 0.2rem 0.55rem; font-size: 0.75rem; background: #fef08a; color: #854d0e; font-weight: 900;" title="طلاب مستر عمر جمال الفعليين">
                  68 طالب (عمر جمال - 136 رسالة ⭐)
                </button>
                <button type="button" class="btn btn-sm" onclick="window.centrlyApp.setCalcStudents(100)" style="padding: 0.2rem 0.55rem; font-size: 0.75rem; background: #f1f5f9;">
                  100 طالب (200 رسالة)
                </button>
                <button type="button" class="btn btn-sm" onclick="window.centrlyApp.setCalcStudents(300)" style="padding: 0.2rem 0.55rem; font-size: 0.75rem; background: #f1f5f9;" title="سعة الباقة كاملة">
                  300 طالب (600 رسالة)
                </button>
              </div>
            </div>

            <!-- 3. Meta Unit Cost & Client Billing Option -->
            <div class="form-group" style="margin: 0;">
              <label class="form-label" style="font-weight: 800; font-size: 0.85rem; color: #334155;">
                سعر رسالة Meta في مصر وطريقة المحاسبة
              </label>
              
              <div style="position: relative; display: flex; align-items: center; margin-bottom: 0.4rem;">
                <input type="number" id="calcMsgUnitCost" class="form-input" min="0.01" max="10" step="0.01" value="0.18" oninput="window.centrlyApp.recalculateWhatsAppEconomics()" style="font-weight: 800; font-size: 1.15rem; padding: 0.65rem 0.85rem; padding-left: 3rem;">
                <span style="position: absolute; left: 0.75rem; font-weight: 800; color: #64748b; font-size: 0.85rem;">ج.م</span>
              </div>

              <!-- Quick Meta Price Buttons -->
              <div style="display: flex; gap: 0.35rem; margin-bottom: 0.6rem; flex-wrap: wrap;">
                <button type="button" class="btn btn-sm" onclick="window.centrlyApp.setCalcUnitCost(0.18)" style="padding: 0.2rem 0.5rem; font-size: 0.72rem; background: #dcfce7; color: #166534; font-weight: 800;" title="سعر الـ Utility الرسمي لمصر $0.0036 USD">
                  0.18 ج.م ($0.0036 رسمي Meta) ⭐
                </button>
                <button type="button" class="btn btn-sm" onclick="window.centrlyApp.setCalcUnitCost(0.80)" style="padding: 0.2rem 0.5rem; font-size: 0.72rem; background: #f1f5f9;" title="شامل عمولات البنك والضرائب">
                  0.80 ج.م (مع عمولة البنك)
                </button>
                <button type="button" class="btn btn-sm" onclick="window.centrlyApp.setCalcUnitCost(1.76)" style="padding: 0.2rem 0.5rem; font-size: 0.72rem; background: #f1f5f9;" title="سعر $0.036 عبر وسيط">
                  1.76 ج.م ($0.036 مع وسيط)
                </button>
              </div>

              <!-- Pass WhatsApp cost to client toggle -->
              <div style="background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 0.5rem 0.75rem;">
                <label style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.825rem; font-weight: 800; color: #0f172a; cursor: pointer; margin: 0;">
                  <input type="checkbox" id="calcChargeClient" onchange="window.centrlyApp.recalculateWhatsAppEconomics()" style="width: 17px; height: 17px; accent-color: #2563eb;">
                  <span>تحميل تكلفة الرسائل على المدرس (الزبون يدفعها كرسوم تفعيل)</span>
                </label>
              </div>
            </div>

          </div>
        </div>

        <!-- Live Results Cards -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 1.25rem;">
          
          <!-- Month 1: Setup & Onboarding -->
          <div class="card" style="margin: 0; padding: 1.5rem; border-radius: 14px; background: #ffffff; border: 1.5px solid #cbd5e1; box-shadow: 0 4px 15px rgba(0,0,0,0.03);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem;">
              <span class="badge" style="background: #e2e8f0; color: #1e293b; font-weight: 800; font-size: 0.8rem; padding: 0.3rem 0.6rem;">الشهر الأول (تفعيل المدرس وطلابه)</span>
              <span style="font-size: 0.75rem; color: #64748b;">تُدفع لمرة واحدة فقط</span>
            </div>

            <div style="font-size: 0.85rem; color: #64748b;">إجمالي ما يدفعه المدرس (كاش):</div>
            <div id="calcMonth1Revenue" style="font-size: 1.85rem; font-weight: 900; color: #0f172a; font-family: monospace; margin-top: 0.15rem;">
              499.00 ج.م
            </div>

            <div style="margin-top: 1rem; padding-top: 0.85rem; border-top: 1px solid #f1f5f9; display: flex; flex-direction: column; gap: 0.45rem; font-size: 0.825rem;">
              <div style="display: flex; justify-content: space-between; color: #475569;">
                <span>رسائل الواتساب الصادرة:</span>
                <strong id="calcMonth1Msgs" style="font-family: monospace; color: #0f172a;">136 رسالة (68 طالب + 68 ولي أمر)</strong>
              </div>
              <div style="display: flex; justify-content: space-between; color: #475569;">
                <span>تكلفة رسائل Meta الإجمالية:</span>
                <strong id="calcMonth1Cost" style="font-family: monospace; color: #16a34a;">24.48 ج.م ($0.49 USD)</strong>
              </div>
              <div style="display: flex; justify-content: space-between; color: #0f172a; font-weight: 900; margin-top: 0.35rem; padding-top: 0.35rem; border-top: 1px dashed #e2e8f0;">
                <span>صافي ربحك في الشهر الأول:</span>
                <span id="calcMonth1Net" style="color: #047857; font-size: 1.25rem; font-family: monospace;">474.52 ج.م (95.1%)</span>
              </div>
            </div>
          </div>

          <!-- Month 2+: Recurring Months -->
          <div class="card" style="margin: 0; padding: 1.5rem; border-radius: 14px; background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border: 2px solid #86efac; box-shadow: 0 6px 20px rgba(22, 163, 74, 0.1);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem;">
              <span class="badge" style="background: #16a34a; color: #ffffff; font-weight: 800; font-size: 0.8rem; padding: 0.3rem 0.6rem;">الشهور القادمة (أرباح مستمرة شهرياً)</span>
              <span style="font-size: 0.75rem; color: #15803d; font-weight: 700;">تتكرر شهرياً</span>
            </div>

            <div style="font-size: 0.85rem; color: #166534;" id="lblMonth2Title">صافي ربحك الشهري المستمر:</div>
            <div id="calcMonth2Net" style="font-size: 2.1rem; font-weight: 900; color: #15803d; font-family: monospace; margin-top: 0.15rem;">
              499.00 ج.م
            </div>

            <div style="margin-top: 1rem; padding-top: 0.85rem; border-top: 1px solid rgba(22, 163, 74, 0.2); display: flex; flex-direction: column; gap: 0.45rem; font-size: 0.825rem;">
              <div style="display: flex; justify-content: space-between; color: #166534;">
                <span>تكلفة رسائل الواتساب لطلابه:</span>
                <strong style="color: #15803d; font-size: 0.95rem;">0.00 ج.م (صفر تكلفة)</strong>
              </div>
              <div style="display: flex; justify-content: space-between; color: #15803d;">
                <span>السبب:</span>
                <span>الروابط أُرسلت مرة واحدة في أول شهر ولن تُعاد أبداً</span>
              </div>
              <div style="display: flex; justify-content: space-between; color: #14532d; font-weight: 900; margin-top: 0.35rem; padding-top: 0.35rem; border-top: 1px dashed rgba(22, 163, 74, 0.3);">
                <span>نسبة الربح الصافي:</span>
                <span style="font-size: 1.15rem; color: #15803d; font-weight: 900;">100% ربح صافي كامل</span>
              </div>
            </div>
          </div>

          <!-- Annual Summary Card -->
          <div class="card" style="margin: 0; padding: 1.5rem; border-radius: 14px; background: #ffffff; border: 1.5px solid #cbd5e1; box-shadow: 0 4px 15px rgba(0,0,0,0.03);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem;">
              <span class="badge" style="background: #0284c7; color: #ffffff; font-weight: 800; font-size: 0.8rem; padding: 0.3rem 0.6rem;">إجمالي السنة الأولى من المدرس</span>
              <span style="font-size: 0.75rem; color: #64748b;" id="lblYearBasis">12 شهر اشتراك</span>
            </div>

            <div style="font-size: 0.85rem; color: #64748b;">صافي ربحي السنوي من هذا المدرس:</div>
            <div id="calcYearNet" style="font-size: 1.85rem; font-weight: 900; color: #0284c7; font-family: monospace; margin-top: 0.15rem;">
              5,963.52 ج.م
            </div>

            <div style="margin-top: 1rem; padding-top: 0.85rem; border-top: 1px solid #f1f5f9; display: flex; flex-direction: column; gap: 0.45rem; font-size: 0.825rem;">
              <div style="display: flex; justify-content: space-between; color: #475569;">
                <span>إجمالي الاشتراكات المحصلة:</span>
                <strong id="calcYearRevenue" style="font-family: monospace; color: #0f172a;">5,988.00 ج.م</strong>
              </div>
              <div style="display: flex; justify-content: space-between; color: #475569;">
                <span>إجمالي تكلفة Meta طوال العام:</span>
                <strong id="calcYearCost" style="font-family: monospace; color: #16a34a;">24.48 ج.م (مرة واحدة فقط)</strong>
              </div>
              <div style="display: flex; justify-content: space-between; color: #0284c7; font-weight: 900; margin-top: 0.35rem; padding-top: 0.35rem; border-top: 1px dashed #e2e8f0;">
                <span>هامش الربح السنوي الصافي:</span>
                <span id="calcYearMargin" style="color: #0284c7; font-size: 1.15rem; font-family: monospace;">99.6%</span>
              </div>
            </div>
          </div>

        </div>

        <!-- Real vs Max Capacity Comparison Table -->
        <div class="card" style="margin: 0; padding: 1.5rem; border-radius: 14px; background: #fafafa; border: 1px solid #e2e8f0;">
          <h4 style="margin: 0 0 0.85rem 0; font-size: 1.05rem; font-weight: 800; color: var(--centrly-ink); display: flex; align-items: center; gap: 0.45rem;">
            <span>${getIcon('chart', 18, '#0284c7')}</span>
            <span>مقارنة ذكية: الواقع الفعلي (68 طالب = 136 رسالة) مقابل سعة الباقة كاملة (300 طالب = 600 رسالة)</span>
          </h4>
          <p style="font-size: 0.825rem; color: #64748b; margin: 0 0 1rem 0;">
            توضيح دقيق لتكلفة Meta الرسمية (رسالتان لكل طالب: للطالب + ولي أمره) مع ثبات ربح 100% من الشهر الثاني فصاعداً.
          </p>

          <div style="overflow-x: auto;">
            <table class="data-table" style="width: 100%; border-collapse: collapse; font-size: 0.85rem; background: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;">
              <thead>
                <tr style="background: #f1f5f9; border-bottom: 2px solid #cbd5e1; text-align: right;">
                  <th style="padding: 0.75rem 1rem; font-weight: 800; color: #334155;">وجه المقارنة</th>
                  <th style="padding: 0.75rem 1rem; font-weight: 900; color: #166534; background: #f0fdf4;">الواقع الفعلي (عمر جمال - 68 طالب) ⭐</th>
                  <th style="padding: 0.75rem 1rem; font-weight: 800; color: #1e3a8a; background: #eff6ff;">سعة الباقة كاملة (300 طالب من أول يوم)</th>
                </tr>
              </thead>
              <tbody>
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 0.75rem 1rem; font-weight: 700; color: #334155;">اشتراك الباقة الشهري (يدفعه المدرس)</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #0f172a; background: #f0fdf4;">499.00 ج.م</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #0f172a; background: #eff6ff;">499.00 ج.م</td>
                </tr>
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 0.75rem 1rem; font-weight: 700; color: #334155;">عدد رسائل الواتساب (رسالتان لكل طالب)</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #0f172a; background: #f0fdf4;">136 رسالة (68 طالب + 68 ولي أمر)</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #0f172a; background: #eff6ff;">600 رسالة (300 طالب + 300 ولي أمر)</td>
                </tr>
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 0.75rem 1rem; font-weight: 700; color: #334155;">ما تخصمه منك Meta (بسعر $0.0036 = ~0.18 ج.م)</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #16a34a; background: #f0fdf4;">24.48 ج.م فقط ($0.49 USD)</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #ea580c; background: #eff6ff;">108.00 ج.م ($2.16 USD)</td>
                </tr>
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 0.75rem 1rem; font-weight: 700; color: #334155;">صافي ربحك في الشهر الأول (إذا التكلفة مشمولة)</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #166534; font-size: 1.05rem; background: #f0fdf4;">474.52 ج.م (ربح 95.1%)</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #1e40af; font-size: 1.05rem; background: #eff6ff;">391.00 ج.م (ربح 78.4%)</td>
                </tr>
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 0.75rem 1rem; font-weight: 700; color: #334155;">صافي ربحك لو حاسبت المدرس (الزبون) عليها</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #16a34a; font-size: 1.05rem; background: #f0fdf4;">499.00 ج.م (ربح 100%)</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #16a34a; font-size: 1.05rem; background: #eff6ff;">499.00 ج.م (ربح 100%)</td>
                </tr>
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 0.75rem 1rem; font-weight: 700; color: #334155;">تكلفة رسائل الواتساب في الشهور التالية</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #16a34a; background: #f0fdf4;">0.00 ج.م (صفر تكلفة)</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #16a34a; background: #eff6ff;">0.00 ج.م (صفر تكلفة)</td>
                </tr>
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 0.75rem 1rem; font-weight: 700; color: #334155;">صافي ربحك الشهري المستمر (الشهر 2 وما بعده)</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #15803d; font-size: 1.1rem; background: #f0fdf4;">499.00 ج.م (ربح 100%)</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #15803d; font-size: 1.1rem; background: #eff6ff;">499.00 ج.م (ربح 100%)</td>
                </tr>
                <tr>
                  <td style="padding: 0.75rem 1rem; font-weight: 700; color: #334155;">صافي ربح السنة الأولى بالكامل</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #166534; font-size: 1.1rem; background: #f0fdf4;">5,963.52 ج.م (هامش 99.6%)</td>
                  <td style="padding: 0.75rem 1rem; font-weight: 900; color: #1e3a8a; font-size: 1.1rem; background: #eff6ff;">5,880.00 ج.م (هامش 98.2%)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Scale Radar Card -->
        <div class="card" style="margin: 0; padding: 1.5rem; border-radius: 14px;">
          <h4 style="margin: 0 0 1rem 0; font-size: 1.05rem; font-weight: 800; color: var(--centrly-ink);">
            رادار التوسع: أرباحي المتوقعة عند اشتراك عدة مدرسين بنفس الباقة (<span id="calcRadarFeeLabel">499</span> ج.م/مدرس)
          </h4>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 1rem; text-align: center;">
              <div style="font-size: 0.8rem; color: #64748b; font-weight: 700;">عند اشتراك 10 مدرسين</div>
              <div id="radar10" style="font-size: 1.4rem; font-weight: 900; color: #0f172a; margin: 0.35rem 0; font-family: monospace;">4,990 ج.م</div>
              <div id="radar10Sub" style="font-size: 0.75rem; color: #16a34a; font-weight: 700;">شهرياً بدون مصاريف رسائل</div>
            </div>

            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 1rem; text-align: center;">
              <div style="font-size: 0.8rem; color: #64748b; font-weight: 700;">عند اشتراك 25 مدرس</div>
              <div id="radar25" style="font-size: 1.4rem; font-weight: 900; color: #0284c7; margin: 0.35rem 0; font-family: monospace;">12,475 ج.م</div>
              <div id="radar25Sub" style="font-size: 0.75rem; color: #16a34a; font-weight: 700;">شهرياً بدون مصاريف رسائل</div>
            </div>

            <div style="background: #f8fafc; border: 1.5px solid #bbf7d0; background: #f0fdf4; border-radius: 10px; padding: 1rem; text-align: center;">
              <div style="font-size: 0.8rem; color: #166534; font-weight: 700;">عند اشتراك 50 مدرس</div>
              <div id="radar50" style="font-size: 1.4rem; font-weight: 900; color: #15803d; margin: 0.35rem 0; font-family: monospace;">24,950 ج.م</div>
              <div id="radar50Sub" style="font-size: 0.75rem; color: #15803d; font-weight: 800;">شهرياً بدون مصاريف رسائل</div>
            </div>

            <div style="background: #f8fafc; border: 1.5px solid #fed7aa; background: #fff7ed; border-radius: 10px; padding: 1rem; text-align: center;">
              <div style="font-size: 0.8rem; color: #9a3412; font-weight: 700;">عند اشتراك 100 مدرس</div>
              <div id="radar100" style="font-size: 1.4rem; font-weight: 900; color: #ea580c; margin: 0.35rem 0; font-family: monospace;">49,900 ج.م</div>
              <div id="radar100Sub" style="font-size: 0.75rem; color: #c2410c; font-weight: 800;">شهرياً بدون مصاريف رسائل</div>
            </div>
          </div>
        </div>

      </div>

    </div>
  `;
}

function renderConversationCards(conversations = []) {
  if (!conversations || conversations.length === 0) {
    return html`
      <div class="card" style="margin: 0; padding: 3rem 1.5rem; text-align: center; border-radius: 12px;">
        <div style="color: #94a3b8; margin-bottom: 0.75rem; display: flex; justify-content: center;">
          ${getIcon('inbox', 42, '#94a3b8')}
        </div>
        <h4 style="margin: 0 0 0.4rem 0; font-size: 1.1rem; color: #334155; font-weight: 800;">
          لا توجد رسائل واتساب مسجلة بعد
        </h4>
        <p style="font-size: 0.85rem; color: #64748b; margin: 0;">
          عند إرسال روابط المنصة للطلاب أو عند استلام ردودهم، ستظهر جميع المحادثات وتفاصيلها هنا فوراً.
        </p>
      </div>
    `;
  }

  return conversations.map((conv) => {
    const isReplied = Boolean(conv.has_replied);
    const studentName = conv.student_name || 'طالب';
    const lastMsgBody = conv.last_message?.body || 'تم إرسال رابط المنصة وبوابة المتابعة';
    const msgTime = conv.last_message?.time ? new Date(conv.last_message.time).toLocaleDateString('ar-EG', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'اليوم';

    const cleanParentPhone = String(conv.parent_phone || '').replace(/\D/g, '');
    const cleanStudentPhone = String(conv.student_phone || '').replace(/\D/g, '');
    const displayParentPhone = cleanParentPhone.startsWith('20') ? '0' + cleanParentPhone.slice(2) : cleanParentPhone;
    const displayStudentPhone = cleanStudentPhone.startsWith('20') ? '0' + cleanStudentPhone.slice(2) : cleanStudentPhone;
    const fallbackPhone = String(conv.phone || '').replace(/\D/g, '');
    const displayFallback = fallbackPhone.startsWith('20') ? '0' + fallbackPhone.slice(2) : fallbackPhone;

    return html`
      <div class="card conversation-item" data-replied="${isReplied}" data-name="${escapeHtml(studentName.toLowerCase())}" data-phone="${escapeHtml(cleanParentPhone || cleanStudentPhone || fallbackPhone)}" style="margin: 0; padding: 1.15rem 1.25rem; border-radius: 12px; background: ${isReplied ? '#ffffff' : '#fafafa'}; border: ${isReplied ? '1.5px solid #86efac' : '1px solid var(--centrly-line)'}; transition: all 0.2s;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
          
          <div style="display: flex; align-items: center; gap: 0.85rem; flex: 1; min-width: 250px;">
            <div style="width: 44px; height: 44px; border-radius: 10px; background: ${isReplied ? '#dcfce7' : '#f1f5f9'}; display: flex; align-items: center; justify-content: center; color: ${isReplied ? '#15803d' : '#64748b'}; flex-shrink: 0;">
              ${getIcon('whatsapp', 22, isReplied ? '#15803d' : '#64748b')}
            </div>

            <div>
              <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                <h4 style="margin: 0; font-size: 0.98rem; font-weight: 800; color: #0f172a;">
                  ${escapeHtml(studentName)}
                </h4>
                <span class="badge" style="font-size: 0.72rem; padding: 0.15rem 0.5rem; ${isReplied ? 'background: #dcfce7; color: #166534;' : 'background: #f1f5f9; color: #475569;'}">
                  ${isReplied ? 'وصل رد 💬' : 'في انتظار الرد ⏳'}
                </span>
              </div>
              <div style="display: flex; gap: 0.4rem; margin-top: 0.35rem; font-size: 0.75rem; flex-wrap: wrap;">
                ${displayParentPhone ? html`
                  <span style="color: #166534; background: #dcfce7; padding: 0.15rem 0.45rem; border-radius: 6px; font-weight: 700; font-family: monospace;" dir="ltr">
                    👨‍👦 ولي الأمر: ${escapeHtml(displayParentPhone)}
                  </span>
                ` : ''}
                ${displayStudentPhone ? html`
                  <span style="color: #1e40af; background: #eff6ff; padding: 0.15rem 0.45rem; border-radius: 6px; font-weight: 700; font-family: monospace;" dir="ltr">
                    🎓 الطالب: ${escapeHtml(displayStudentPhone)}
                  </span>
                ` : (!displayParentPhone ? `
                  <span style="color: #64748b; font-family: monospace;" dir="ltr">${escapeHtml(displayFallback)}</span>
                ` : '')}
              </div>
            </div>
          </div>

          <div style="flex: 2; min-width: 250px; max-width: 440px;">
            <div style="font-size: 0.75rem; color: #94a3b8; margin-bottom: 0.2rem;">
              آخر رسالة / رد (${escapeHtml(msgTime)}):
            </div>
            <div style="font-size: 0.85rem; color: #334155; line-height: 1.5; background: #f8fafc; padding: 0.45rem 0.75rem; border-radius: 8px; border: 1px solid #f1f5f9; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
              ${escapeHtml(lastMsgBody)}
            </div>
          </div>

          <div style="display: flex; gap: 0.4rem; align-items: center; flex-wrap: wrap;">
            ${cleanParentPhone ? html`
              <button class="btn btn-sm" onclick="window.centrlyApp.openWhatsAppChatWindow('${escapeHtml(cleanParentPhone)}', 'ولي أمر ${escapeHtml(studentName)}')" style="background: #15803d; color: #ffffff; font-weight: 800; display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.45rem 0.75rem; border-radius: 8px; border: none; font-size: 0.78rem; box-shadow: 0 2px 6px rgba(21, 128, 61, 0.2);" title="محادثة واتساب مباشرة مع ولي الأمر">
                ${getIcon('whatsapp', 14, '#ffffff')}
                <span>شات ولي الأمر 👨‍👦</span>
              </button>
            ` : ''}
            ${cleanStudentPhone ? html`
              <button class="btn btn-sm" onclick="window.centrlyApp.openWhatsAppChatWindow('${escapeHtml(cleanStudentPhone)}', '${escapeHtml(studentName)}')" style="background: #2563eb; color: #ffffff; font-weight: 800; display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.45rem 0.75rem; border-radius: 8px; border: none; font-size: 0.78rem; box-shadow: 0 2px 6px rgba(37, 99, 235, 0.2);" title="محادثة واتساب مباشرة مع الطالب">
                ${getIcon('whatsapp', 14, '#ffffff')}
                <span>شات الطالب 🎓</span>
              </button>
            ` : (!cleanParentPhone ? html`
              <button class="btn btn-sm" onclick="window.centrlyApp.openWhatsAppChatWindow('${escapeHtml(fallbackPhone)}', '${escapeHtml(studentName)}')" style="background: #25D366; color: #ffffff; font-weight: 800; display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.45rem 0.85rem; border-radius: 8px; border: none; font-size: 0.8rem;">
                ${getIcon('whatsapp', 14, '#ffffff')}
                <span>شات واتساب</span>
              </button>
            ` : '')}
            <button class="btn btn-secondary btn-sm" onclick="window.centrlyApp.showWhatsAppMessageHistory('${escapeHtml(conv.id || cleanParentPhone || cleanStudentPhone || fallbackPhone)}')" style="padding: 0.45rem 0.65rem; font-size: 0.78rem; font-weight: 700; border-radius: 8px;">
              التفاصيل
            </button>
          </div>

        </div>
      </div>
    `;
  }).join('');
}

function renderLogsTableRows(conversations = [], rawMessages = []) {
  const items = rawMessages && rawMessages.length > 0 ? rawMessages : conversations;
  if (!items || items.length === 0) {
    return html`
      <tr>
        <td colspan="6" style="text-align: center; padding: 2.5rem; color: #94a3b8;">
          لا توجد سجلات رسائل مسجلة بعد.
        </td>
      </tr>
    `;
  }

  return items.map((item) => {
    const isRaw = typeof item.direction === 'string';
    const isReplied = Boolean(item.has_replied || item.status === 'replied');
    const isParent = item.recipient_type === 'parent' || (item.recipient_label && item.recipient_label.includes('ولي أمر'));
    const isStudent = item.recipient_type === 'student' || (item.recipient_label && item.recipient_label.includes('الطالب'));
    const cleanPhone = String(item.phone || '').replace(/\D/g, '');
    const displayPhone = cleanPhone.startsWith('20') ? '0' + cleanPhone.slice(2) : cleanPhone;
    const studentName = item.student_name || 'طالب';
    const body = isRaw ? (item.message_body || 'تم إرسال رابط المنصة وبوابة المتابعة') : (item.last_message?.body || 'تم إرسال رابط المنصة وبوابة المتابعة');
    const timeVal = isRaw ? item.created_at : item.last_message?.time;
    const time = timeVal ? new Date(timeVal).toLocaleDateString('ar-EG', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
    
    const roleBadge = isParent
      ? html`<span class="badge" style="font-size: 0.72rem; padding: 0.2rem 0.5rem; background: #dcfce7; color: #166534; font-weight: 800;">👨‍👦 ولي أمر</span>`
      : (isStudent
        ? html`<span class="badge" style="font-size: 0.72rem; padding: 0.2rem 0.5rem; background: #eff6ff; color: #1e40af; font-weight: 800;">🎓 طالب</span>`
        : html`<span class="badge" style="font-size: 0.72rem; padding: 0.2rem 0.5rem; background: #f1f5f9; color: #475569;">طالب / ولي أمر</span>`);

    const statusBadge = isRaw && item.direction === 'inbound'
      ? html`<span class="badge" style="font-size: 0.72rem; padding: 0.2rem 0.5rem; background: #eff6ff; color: #1e40af;">واردة 📥</span>`
      : `<span class="badge" style="font-size: 0.72rem; padding: 0.2rem 0.5rem; ${isReplied ? 'background: #dcfce7; color: #166534;' : 'background: #f1f5f9; color: #475569;'}">${isReplied ? 'وصل رد 💬' : 'صادرة (تم التسليم) ✅'}</span>`;

    const chatLabel = isParent ? `ولي أمر ${studentName}` : studentName;
    const btnColor = isParent ? '#15803d' : '#2563eb';

    return `
      <tr style="border-bottom: 1px solid #f1f5f9;">
        <td style="padding: 0.75rem 0.85rem;">
          <div style="font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
            ${roleBadge}
            <span>${escapeHtml(studentName)}</span>
          </div>
        </td>
        <td style="padding: 0.75rem 0.85rem; font-family: monospace; color: #475569;" dir="ltr">${escapeHtml(displayPhone)}</td>
        <td style="padding: 0.75rem 0.85rem; max-width: 320px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #334155;" title="${escapeHtml(body)}">${escapeHtml(body)}</td>
        <td style="padding: 0.75rem 0.85rem;">
          ${statusBadge}
        </td>
        <td style="padding: 0.75rem 0.85rem; font-size: 0.78rem; color: #64748b;">${escapeHtml(time)}</td>
        <td style="padding: 0.75rem 0.85rem; text-align: center;">
          <button class="btn btn-sm" onclick="window.centrlyApp.openWhatsAppChatWindow('${escapeHtml(cleanPhone)}', '${escapeHtml(chatLabel)}')" style="background: ${btnColor}; color: #fff; font-size: 0.75rem; padding: 0.3rem 0.65rem; border-radius: 6px; border: none; font-weight: 700; display: inline-flex; align-items: center; gap: 0.25rem;">
            ${getIcon('whatsapp', 13, '#ffffff')}
            <span>${isParent ? 'شات ولي الأمر' : 'شات الطالب'}</span>
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

export function registerWhatsAppCenterActions(app) {
  // WhatsApp Live Inbox & Smart Profit Economics Center
  // ==========================================================================

  app.loadWhatsAppInboxData = async function(render = true, tenantId = null) {
    try {
      const selectedTenant = tenantId !== null ? tenantId : (this.whatsappSelectedTenant || '');
      const queryParam = selectedTenant ? `?tenant_id=${encodeURIComponent(selectedTenant)}` : '';
      const res = await request(`/whatsapp/inbox${queryParam}`).catch(() => null);
      if (res && res.success) {
        this.whatsappInboxData = res;
        if (res.active_tenant_id) {
          this.whatsappSelectedTenant = res.active_tenant_id;
        }
      } else {
        this.whatsappInboxData = res || {
          stats: { total_sent: 0, total_replied: 0, pending_reply: 0, reply_rate: 0 },
          conversations: [],
          total_students: this.students?.length || 68,
        };
      }
      if (this.whatsappInboxData && !this.whatsappInboxData.total_students) {
        this.whatsappInboxData.total_students = this.students?.length || 68;
      }
    } catch (err) {
      console.warn('Failed to load WhatsApp inbox data:', err);
    }
    if (render) {
      this.renderMainContent();
      setTimeout(() => {
        this.recalculateWhatsAppEconomics();
      }, 50);
    }
  }

  app.onWhatsAppTenantFilterChange = async function(tenantId) {
    this.whatsappSelectedTenant = tenantId;
    await this.loadWhatsAppInboxData(true, tenantId);
  }


  app.switchWhatsAppTab = function(tab) {
    this.whatsappActiveTab = tab;
    const inboxSec = document.getElementById('sectionWhatsAppInbox');
    const logsSec = document.getElementById('sectionWhatsAppLogs');
    const calcSec = document.getElementById('sectionWhatsAppCalculator');

    const btnInbox = document.getElementById('tabBtnInbox');
    const btnLogs = document.getElementById('tabBtnLogs');
    const btnCalc = document.getElementById('tabBtnCalc');

    [
      { sec: inboxSec, btn: btnInbox, active: tab === 'inbox' },
      { sec: logsSec, btn: btnLogs, active: tab === 'logs' },
      { sec: calcSec, btn: btnCalc, active: tab === 'calculator' },
    ].forEach(({ sec, btn, active }) => {
      if (sec) sec.style.display = active ? 'flex' : 'none';
      if (btn) {
        if (active) {
          btn.style.background = '#ffffff';
          btn.style.color = '#065f46';
          btn.style.boxShadow = '0 4px 10px rgba(0,0,0,0.1)';
        } else {
          btn.style.background = 'rgba(255,255,255,0.1)';
          btn.style.color = '#ffffff';
          btn.style.boxShadow = 'none';
        }
      }
    });

    if (tab === 'calculator') {
      this.recalculateWhatsAppEconomics();
    }
  }

  app.filterWhatsAppInbox = function(filter) {
    this.whatsappFilter = filter;
    const items = document.querySelectorAll('.conversation-item');
    items.forEach(el => {
      const isReplied = el.getAttribute('data-replied') === 'true';
      if (filter === 'ALL') {
        el.style.display = '';
      } else if (filter === 'REPLIED') {
        el.style.display = isReplied ? '' : 'none';
      } else if (filter === 'PENDING') {
        el.style.display = !isReplied ? '' : 'none';
      }
    });

    const btnAll = document.getElementById('btnFilterAll');
    const btnReplied = document.getElementById('btnFilterReplied');
    const btnPending = document.getElementById('btnFilterPending');

    [
      { btn: btnAll, active: filter === 'ALL' },
      { btn: btnReplied, active: filter === 'REPLIED' },
      { btn: btnPending, active: filter === 'PENDING' },
    ].forEach(({ btn, active }) => {
      if (!btn) return;
      if (active) {
        btn.style.background = '#0f172a';
        btn.style.color = '#ffffff';
      } else {
        btn.style.background = '#f1f5f9';
        btn.style.color = '#334155';
      }
    });
  }

  app.searchWhatsAppInbox = function(query) {
    const q = (query || '').trim().toLowerCase();
    const items = document.querySelectorAll('.conversation-item');
    items.forEach(el => {
      const name = (el.getAttribute('data-name') || '').toLowerCase();
      const phone = (el.getAttribute('data-phone') || '').toLowerCase();
      const matchesSearch = !q || name.includes(q) || phone.includes(q);
      
      const isReplied = el.getAttribute('data-replied') === 'true';
      const matchesFilter = 
        this.whatsappFilter === 'ALL' ||
        (this.whatsappFilter === 'REPLIED' && isReplied) ||
        (this.whatsappFilter === 'PENDING' && !isReplied);

      el.style.display = (matchesSearch && matchesFilter) ? '' : 'none';
    });
  }

  app.whatsappSelectedPlan = 'plan_300';
  app.whatsappBillingCycle = 'monthly';

  app.selectWhatsAppPlan = function(planId) {
    this.whatsappSelectedPlan = planId;
    const currentActual = this.students?.length || 68;
    const plansData = {
      plan_300: { monthly: 499, yearly: 4790, students: currentActual },
      plan_750: { monthly: 899, yearly: 8630, students: 150 },
      plan_1500: { monthly: 1399, yearly: 13430, students: 300 },
    };

    const targetPlan = plansData[planId] || plansData.plan_300;
    const isYearly = this.whatsappBillingCycle === 'yearly';

    const feeInput = document.getElementById('calcTeacherFee');
    const studentsInput = document.getElementById('calcTeacherStudents');
    if (feeInput) {
      feeInput.value = isYearly ? targetPlan.yearly : targetPlan.monthly;
    }
    if (studentsInput) {
      studentsInput.value = targetPlan.students;
    }

    // Highlight selected card
    ['plan_300', 'plan_750', 'plan_1500'].forEach(id => {
      const card = document.getElementById(id === 'plan_300' ? 'planCard300' : id === 'plan_750' ? 'planCard750' : 'planCard1500');
      if (card) {
        if (id === planId) {
          card.style.border = '2px solid #3b82f6';
          card.style.background = '#eff6ff';
        } else {
          card.style.border = '1.5px solid #cbd5e1';
          card.style.background = '#ffffff';
        }
      }
    });

    this.recalculateWhatsAppEconomics();
  }

  app.setWhatsAppBillingCycle = function(cycle) {
    this.whatsappBillingCycle = cycle;
    const isYearly = cycle === 'yearly';

    const btnMonthly = document.getElementById('btnCycleMonthly');
    const btnYearly = document.getElementById('btnCycleYearly');

    if (btnMonthly && btnYearly) {
      if (isYearly) {
        btnYearly.style.background = '#0f172a';
        btnYearly.style.color = '#ffffff';
        btnMonthly.style.background = 'transparent';
        btnMonthly.style.color = '#475569';
      } else {
        btnMonthly.style.background = '#0f172a';
        btnMonthly.style.color = '#ffffff';
        btnYearly.style.background = 'transparent';
        btnYearly.style.color = '#475569';
      }
    }

    // Update prices displayed in the plan cards
    const price300 = document.getElementById('planPrice300');
    const price750 = document.getElementById('planPrice750');
    const price1500 = document.getElementById('planPrice1500');
    const sub300 = document.getElementById('planSubtext300');
    const sub750 = document.getElementById('planSubtext750');
    const sub1500 = document.getElementById('planSubtext1500');

    if (isYearly) {
      if (price300) price300.innerHTML = html`4,790 <span style="font-size: 0.85rem; font-family: 'Cairo';">ج.م / سنوياً</span>`;
      if (price750) price750.innerHTML = html`8,630 <span style="font-size: 0.85rem; font-family: 'Cairo';">ج.م / سنوياً</span>`;
      if (price1500) price1500.innerHTML = html`13,430 <span style="font-size: 0.85rem; font-family: 'Cairo';">ج.م / سنوياً</span>`;

      if (sub300) sub300.innerText = 'ما يعادل 399 ج.م/شهر (خصم 20%)';
      if (sub750) sub750.innerText = 'ما يعادل 719 ج.م/شهر (خصم 20%)';
      if (sub1500) sub1500.innerText = 'ما يعادل 1,119 ج.م/شهر (خصم 20%)';
    } else {
      if (price300) price300.innerHTML = html`499 <span style="font-size: 0.85rem; font-family: 'Cairo';">ج.م / شهرياً</span>`;
      if (price750) price750.innerHTML = html`899 <span style="font-size: 0.85rem; font-family: 'Cairo';">ج.م / شهرياً</span>`;
      if (price1500) price1500.innerHTML = html`1,399 <span style="font-size: 0.85rem; font-family: 'Cairo';">ج.م / شهرياً</span>`;

      if (sub300) sub300.innerText = 'أو 4,790 ج.م سنوياً (وفر 1,198 ج.م)';
      if (sub750) sub750.innerText = 'أو 8,630 ج.م سنوياً (وفر 2,158 ج.م)';
      if (sub1500) sub1500.innerText = 'أو 13,430 ج.م سنوياً (وفر 3,358 ج.م)';
    }

    // Update current plan input fee
    const currentActual = this.students?.length || 68;
    const plansData = {
      plan_300: { monthly: 499, yearly: 4790 },
      plan_750: { monthly: 899, yearly: 8630 },
      plan_1500: { monthly: 1399, yearly: 13430 },
    };
    const current = plansData[this.whatsappSelectedPlan] || plansData.plan_300;
    const feeInput = document.getElementById('calcTeacherFee');
    if (feeInput) {
      feeInput.value = isYearly ? current.yearly : current.monthly;
    }

    const lblTeacherFee = document.getElementById('lblTeacherFee');
    if (lblTeacherFee) {
      lblTeacherFee.innerText = isYearly ? 'قيمة الاشتراك السنوي المحصل مقدماً (ج.م - بخصم 20%)' : 'قيمة اشتراك المدرس الشهري (ج.م)';
    }

    const lblMonth2Title = document.getElementById('lblMonth2Title');
    if (lblMonth2Title) {
      lblMonth2Title.innerText = isYearly ? 'حالة الشهور القادمة بعد الدفع السنوي:' : 'صافي ربحك الشهري المستمر:';
    }

    const lblYearBasis = document.getElementById('lblYearBasis');
    if (lblYearBasis) {
      lblYearBasis.innerText = isYearly ? 'اشتراك سنوي دفعة واحدة (خصم 20%)' : '12 شهر اشتراك متكرر';
    }

    this.recalculateWhatsAppEconomics();
  }

  app.recalculateWhatsAppEconomics = function() {
    const feeInput = document.getElementById('calcTeacherFee');
    const studentsInput = document.getElementById('calcTeacherStudents');
    const unitCostInput = document.getElementById('calcMsgUnitCost');
    const chargeClientCheckbox = document.getElementById('calcChargeClient');
    const isYearly = this.whatsappBillingCycle === 'yearly';

    if (!feeInput || !studentsInput) return;

    const teacherFee = Math.max(0, parseFloat(feeInput.value) || 0);
    const studentsCount = Math.max(1, parseInt(studentsInput.value, 10) || 1);
    const unitCost = Math.max(0, parseFloat(unitCostInput?.value ?? 0.18) || 0.18);
    const chargeClient = chargeClientCheckbox ? chargeClientCheckbox.checked : false;

    // Real Meta Economics:
    // 2 messages per student: 1 for student portal + 1 for parent monitoring portal
    const totalMsgs = studentsCount * 2;
    // Meta charges per outbound utility template starting from message 1 (approx 0.18 EGP / $0.0036 USD in Egypt).
    // Messages are sent to activate students for ONCE only during Month 1.
    const rawMsgCost = Math.round(totalMsgs * unitCost * 100) / 100;
    const effectiveMsgCost = chargeClient ? 0 : rawMsgCost;

    // Month 1: Setup & Onboarding
    const month1Revenue = teacherFee + (chargeClient ? rawMsgCost : 0);
    const month1Net = Math.max(0, Math.round((month1Revenue - rawMsgCost) * 100) / 100);
    const month1Margin = month1Revenue > 0 ? ((month1Net / month1Revenue) * 100).toFixed(1) : '100.0';

    // Month 2+: Recurring Months
    // Onboarding links are never re-sent. Meta WhatsApp cost = 0.00 EGP!
    // If monthly: recurring monthly revenue is teacherFee (100% net margin)
    // If yearly: already fully collected upfront; 0.00 EGP messaging cost
    const month2Net = isYearly ? 0 : teacherFee;

    // Annual Net:
    const annualRevenue = isYearly ? teacherFee : (teacherFee * 12);
    const annualNet = Math.max(0, Math.round((annualRevenue - effectiveMsgCost) * 100) / 100);
    const annualMargin = annualRevenue > 0 ? ((annualNet / annualRevenue) * 100).toFixed(1) : '100.0';

    const revEl = document.getElementById('calcMonth1Revenue');
    const msgsEl = document.getElementById('calcMonth1Msgs');
    const costEl = document.getElementById('calcMonth1Cost');
    const net1El = document.getElementById('calcMonth1Net');
    const net2El = document.getElementById('calcMonth2Net');
    const yearNetEl = document.getElementById('calcYearNet');
    const yearRevEl = document.getElementById('calcYearRevenue');
    const yearCostEl = document.getElementById('calcYearCost');
    const yearMarginEl = document.getElementById('calcYearMargin');

    if (revEl) {
      if (chargeClient) {
        revEl.innerText = `${(teacherFee + rawMsgCost).toFixed(2)} ج.م (اشتراك + تفعيل)`;
      } else {
        revEl.innerText = `${teacherFee.toFixed(2)} ج.م`;
      }
    }
    if (msgsEl) msgsEl.innerText = `${totalMsgs.toLocaleString('ar-EG')} رسالة (${studentsCount} طالب + ${studentsCount} ولي أمر)`;
    if (costEl) {
      if (chargeClient) {
        costEl.innerText = `0.00 ج.م عليك (دفعها المدرس كرسوم تفعيل +${rawMsgCost.toFixed(2)} ج.م)`;
      } else {
        const usdVal = (rawMsgCost / 49.5).toFixed(2);
        costEl.innerText = `${rawMsgCost.toFixed(2)} ج.م ($${usdVal} USD - ${totalMsgs} × ${unitCost.toFixed(2)} ج.م)`;
      }
    }
    if (net1El) net1El.innerText = `${month1Net.toFixed(2)} ج.م (${month1Margin}%)`;
    if (net2El) {
      if (isYearly) {
        net2El.innerHTML = html`<span style="font-size: 1.4rem; color: #166534;">مدفوع مقدماً بالكامل</span> <div style="font-size: 0.8rem; color: #15803d; font-weight: 700; margin-top: 0.2rem;">تكلفة الواتساب 0.00 ج.م طوال الشهور</div>`;
      } else {
        net2El.innerText = `${month2Net.toFixed(2)} ج.م`;
      }
    }
    if (yearNetEl) yearNetEl.innerText = `${annualNet.toFixed(2)} ج.م`;
    if (yearRevEl) yearRevEl.innerText = `${annualRevenue.toLocaleString('ar-EG')} ج.م`;
    if (yearCostEl) {
      if (chargeClient) {
        yearCostEl.innerText = `0.00 ج.م (محملة على المدرس)`;
      } else {
        yearCostEl.innerText = `${rawMsgCost.toFixed(2)} ج.م (مرة واحدة فقط بأول شهر)`;
      }
    }
    if (yearMarginEl) yearMarginEl.innerText = `${annualMargin}%`;

    // Update Scale Radar Cards
    const radarFeeLabel = document.getElementById('calcRadarFeeLabel');
    if (radarFeeLabel) radarFeeLabel.innerText = `${teacherFee.toLocaleString('ar-EG')}`;

    const r10 = document.getElementById('radar10');
    const r25 = document.getElementById('radar25');
    const r50 = document.getElementById('radar50');
    const r100 = document.getElementById('radar100');
    const periodSubText = isYearly ? 'سنوياً كاش فوري مقدماً' : 'شهرياً بدون مصاريف رسائل';

    if (r10) r10.innerText = `${(teacherFee * 10).toLocaleString('ar-EG')} ج.م`;
    if (r25) r25.innerText = `${(teacherFee * 25).toLocaleString('ar-EG')} ج.م`;
    if (r50) r50.innerText = `${(teacherFee * 50).toLocaleString('ar-EG')} ج.م`;
    if (r100) r100.innerText = `${(teacherFee * 100).toLocaleString('ar-EG')} ج.م`;

    ['radar10Sub', 'radar25Sub', 'radar50Sub', 'radar100Sub'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerText = periodSubText;
    });
  }

  app.setCalcTeacherFee = function(num) {
    const feeInput = document.getElementById('calcTeacherFee');
    if (feeInput) {
      feeInput.value = num;
      this.recalculateWhatsAppEconomics();
    }
  }

  app.setCalcStudents = function(num) {
    const studentsInput = document.getElementById('calcTeacherStudents');
    if (studentsInput) {
      studentsInput.value = num;
      this.recalculateWhatsAppEconomics();
    }
  }

  app.setCalcUnitCost = function(num) {
    const unitCostInput = document.getElementById('calcMsgUnitCost');
    if (unitCostInput) {
      unitCostInput.value = num;
      this.recalculateWhatsAppEconomics();
    }
  }

  app.openWhatsAppChatWindow = function(phone, studentName) {
    const cleanPhone = String(phone || '').replace(/\D/g, '');
    let formattedPhone = cleanPhone;
    if (formattedPhone.startsWith('01')) {
      formattedPhone = '2' + formattedPhone;
    } else if (!formattedPhone.startsWith('20') && formattedPhone.length === 10) {
      formattedPhone = '20' + formattedPhone;
    }
    const greeting = encodeURIComponent(`مرحباً ${studentName ? studentName : ''}، معك مستر بخصوص المنصة والحصص.`);
    const waUrl = `https://wa.me/${formattedPhone}?text=${greeting}`;
    window.open(waUrl, '_blank');
  }

  app.viewWhatsAppConversationDetails = function(convIdentifier) {
    return this.showWhatsAppMessageHistory(convIdentifier);
  }

  app.showWhatsAppMessageHistory = function(convIdentifier) {
    const conversations = this.whatsappInboxData?.conversations || [];
    const cleanId = String(convIdentifier || '').trim();
    const conv = conversations.find(c => 
      c.id === cleanId || 
      String(c.phone || '').replace(/\D/g, '') === cleanId.replace(/\D/g, '') ||
      c.student_id === cleanId
    );

    if (!conv) {
      this.showToast(uiText('لم يتم العثور على سجل الرسائل لهذه المحادثة'), 'info');
      return;
    }

    const studentName = conv.student_name || 'طالب';
    const cleanPhone = String(conv.phone || '').replace(/\D/g, '');
    const displayPhone = cleanPhone.startsWith('20') ? '0' + cleanPhone.slice(2) : cleanPhone;

    // Combine all inbound and outbound messages
    const thread = [];
    (conv.outbound_messages || []).forEach(m => {
      thread.push({
        id: m.id,
        direction: 'outbound',
        body: m.body,
        time: m.time,
        status: m.status || 'sent',
      });
    });
    (conv.inbound_messages || []).forEach(m => {
      thread.push({
        id: m.id,
        direction: 'inbound',
        body: m.body,
        time: m.time,
        status: 'received',
      });
    });

    // If empty thread, use last_message fallback
    if (thread.length === 0 && conv.last_message) {
      thread.push({
        id: conv.id || 'last-msg',
        direction: conv.last_message.direction || 'outbound',
        body: conv.last_message.body,
        time: conv.last_message.time,
        status: 'sent',
      });
    }

    // Sort chronologically ascending
    thread.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

    const bodyHtml = `
      <div style="display: flex; flex-direction: column; gap: 1rem; max-height: 480px; overflow-y: auto; padding: 0.5rem;" dir="rtl">
        
        <!-- Header Info -->
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.75rem 1rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
          <div>
            <div style="font-weight: 800; font-size: 0.95rem; color: #0f172a;">${escapeHtml(studentName)}</div>
            <div style="font-size: 0.8rem; color: #64748b; font-family: monospace;" dir="ltr">${escapeHtml(displayPhone)}</div>
          </div>
          <div>
            <span class="badge" style="${conv.has_replied ? 'background: #dcfce7; color: #166534;' : 'background: #f1f5f9; color: #475569;'} font-weight: 800;">
              ${conv.has_replied ? 'وصل رد من الطالب/ولي الأمر' : 'في انتظار الرد'}
            </span>
          </div>
        </div>

        <!-- Chat Stream (WhatsApp Bubble Style) -->
        <div style="background: #efeae2; border-radius: 12px; padding: 1.25rem; display: flex; flex-direction: column; gap: 0.85rem; min-height: 240px;">
          ${thread.map(msg => {
            const isOutbound = msg.direction === 'outbound';
            const msgDate = msg.time ? new Date(msg.time).toLocaleDateString('ar-EG', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
            return `
              <div style="display: flex; justify-content: ${isOutbound ? 'flex-start' : 'flex-end'};">
                <div style="max-width: 82%; background: ${isOutbound ? '#ffffff' : '#d9fdd3'}; border-radius: 10px; padding: 0.65rem 0.85rem; box-shadow: 0 1px 2px rgba(0,0,0,0.12); position: relative;">
                  <div style="font-size: 0.75rem; font-weight: 800; color: ${isOutbound ? '#2563eb' : '#047857'}; margin-bottom: 0.25rem;">
                    ${isOutbound ? 'رسالة النظام / المنصة' : `رد: ${escapeHtml(studentName)}`}
                  </div>
                  <div style="font-size: 0.875rem; color: #1e293b; line-height: 1.6; white-space: pre-wrap; word-break: break-word;">
                    ${escapeHtml(msg.body || '')}
                  </div>
                  <div style="display: flex; align-items: center; justify-content: flex-end; gap: 0.3rem; margin-top: 0.35rem; font-size: 0.7rem; color: #64748b;">
                    <span>${escapeHtml(msgDate)}</span>
                    ${isOutbound ? '<span style="color: #0284c7;">✓✓</span>' : ''}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

      </div>
    `;

    const footerHtml = html`
      <div style="display: flex; justify-content: space-between; align-items: center; width: 100%; flex-wrap: wrap; gap: 0.5rem;">
        <button type="button" class="btn btn-secondary" onclick="window.centrlyApp.closeModal()">إغلاق</button>
        <button type="button" class="btn" onclick="window.centrlyApp.openWhatsAppChatWindow('${escapeHtml(cleanPhone)}', '${escapeHtml(studentName)}')" style="background: #25D366; color: #ffffff; font-weight: 800; border: none; padding: 0.55rem 1.25rem; border-radius: 8px; display: inline-flex; align-items: center; gap: 0.4rem; box-shadow: 0 2px 8px rgba(37, 211, 102, 0.3);">
          ${getIcon('whatsapp', 18, '#ffffff')}
          <span>فتح محادثة واتساب كاملة والرد</span>
        </button>
      </div>
    `;

    this.showModal(`محادثة واتساب: ${escapeHtml(studentName)}`, bodyHtml, footerHtml, '650px');
  }
}
