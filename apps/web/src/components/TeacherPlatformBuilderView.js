import {html} from '../i18n/index.js?v=9.99.51';
import {prepareTeacherCutout,validateCutoutFile,readImageFileAsDataUrl,renderCutoutHelpBox,renderCutoutErrorHtml} from '../utils/teacherCutout.js?v=9.99.51';
import {localize as t} from '../utils/language.js?v=9.99.51';
import { escapeHtml } from "../utils/escapeHtml.js?v=9.99.51";
import { getIcon } from "../utils/icons.js?v=9.99.51";
import { request, API_BASE_URL } from "../services/api.js?v=9.99.51";

/**
 * Centrly White-Label Platform Builder & Student Engagement Hub
 * Allows teachers to track real-time student engagement, video progress, homework submissions,
 * and manage platform branding with a calm, unified, authentic Centrly visual identity.
 * STRICT ZERO EMOJIS - Clean SVG icons only.
 */

export function renderTeacherPlatformBuilderView(state = {}, user = {}, students = []) {
  const settings = state.settings || {};
  const plan = state.plan || {};

  // Display entitlement comes from the API; saving is also checked by the server.
  const isPro = Boolean(plan.is_pro);

  // Canonical records use is_active; legacy records may also carry is_published.
  const isPublished = Boolean(settings.subdomain && settings.is_active !== false &&
    (settings.is_published === true || settings.is_active === true));

  const subdomain = settings.subdomain || "";
  const displayTitle = (settings.display_title || '').trim() || (user.name ? t(`منصة ${user.name}`,`${user.name}'s platform`) : t('منصة الأستاذ','Teacher platform'));

  let subjectTitle = (settings.subject_title || user.subject || '').trim();
  if (!subjectTitle) subjectTitle = t('المرحلة الثانوية','Secondary education');

  const headlineText = settings.headline_text || t('بوابتك التعليمية الشاملة للتفوق والدرجة النهائية','Your learning platform for success');
  const subtitleText = settings.subtitle_text || t('هنا تجد كل ما تحتاجه من واجبات تفاعلية، امتحانات دورية، وشروحات ومذكرات معتمدة.','Find your assignments, quizzes, lessons, and materials here.');
  const themePreset = settings.theme_preset || "emerald";
  const cutoutAvatarUrl = settings.cutout_avatar_url || "";

  // Official live URL (الرابط الرسمي على السابدومين الخاص بالمدرس)
  const officialSubdomain = subdomain || 'yourname';
  const domainVerified = Boolean(subdomain && state.destination?.origin === `https://${subdomain}.centerly-eg.com` && state.destination?.presentation?.subdomain === subdomain);
  const livePlatformUrl = domainVerified ? `${state.destination.origin}/login` : 'https://centerly-eg.com/portal?role=student';
  const previewPlatformUrl = domainVerified ? `${state.destination.origin}/dashboard` : livePlatformUrl;

  // Theme metadata
  const themesMeta = {
    navy: { name: 'كحلي ملكي', color: '#11204d', ring: '#2563eb' },
    red: { name: 'أحمر ناري', color: '#b91c1c', ring: '#ef4444' },
    emerald: { name: 'زمردي فاخر', color: '#064e3b', ring: '#10b981' },
    purple: { name: 'بنفسجي إمبراطوري', color: '#581c87', ring: '#9333ea' },
    slate: { name: 'أسود كربوني', color: '#0f172a', ring: '#64748b' },
  };

  // A teacher without a saved platform begins with setup, not the student dashboard.
  if (isPro && !subdomain) return renderPlatformSetup(state.setupDraft || {}, {displayTitle,subjectTitle,headlineText,subtitleText,themePreset,cutoutAvatarUrl});

  // Resolve effective tracking students from real database
  let trackingStudents = Array.isArray(students) && students.length > 0 ? [...students] : [];
  // Dynamic Student Tracking Map: Combines Database server logs with any active local tracking
  let liveTrackingMap = {};

  // Use the tenant-scoped API response, never another account's global/local cache.
  for (const v of (Array.isArray(state.views) ? state.views : [])) {
    if (v?.student_code) liveTrackingMap[String(v.student_code).trim()] = {
      status: ['watching', 'in_progress'].includes(v.status) ? 'watching' : 'watched',
      studentName: v.student_name,
      materialTitle: v.material_title,
      updatedAt: v.watched_at || v.updated_at,
    };
  }

  const totalStudents = trackingStudents.length;
  const watchedCount = trackingStudents.filter(s => {
    const code = String(s.student_code || s.code || '').trim();
    return liveTrackingMap[code]?.status === 'watched';
  }).length;
  const watchingCount = trackingStudents.filter(s => {
    const code = String(s.student_code || s.code || '').trim();
    return liveTrackingMap[code]?.status === 'watching';
  }).length;
  const notWatchedCount = totalStudents - watchedCount - watchingCount;
  // فحص نتائج الكويزات الأونلاين الحقيقية فقط بدون أي نتائج ورقية أو وهمية
  function resolveStudentOnlineQuiz(studentCode, studentId) {
    const sCode = String(studentCode || '').trim();
    const sId = String(studentId || '').trim();

    // 1. فحص تسليمات الكويزات الأونلاين الفعلية القادمة من قاعدة البيانات مع دمج كافة المصادر
    const rawOnlineSubs = Array.isArray(state.onlineSubmissions) ? state.onlineSubmissions : [];

    const seen = new Set();
    const onlineSubs = [];
    for (const item of rawOnlineSubs) {
      if (!item) continue;
      const key = item.id || `${item.student_code}_${item.quiz_id || item.material_id}`;
      if (!seen.has(key)) {
        seen.add(key);
        onlineSubs.push(item);
      }
    }

    const studentSubs = onlineSubs.filter(s =>
      (sCode && String(s.student_code || '').trim() === sCode) ||
      (sId && String(s.student_id || '').trim() === sId)
    );

    if (studentSubs.length > 0) {
      // رتّب التسليمات من الأحدث للأقدم بناء على تاريخ التصحيح أو التسليم
      studentSubs.sort((a, b) => {
        const timeA = new Date(b.graded_at || b.submitted_at || 0).getTime();
        const timeB = new Date(a.graded_at || a.submitted_at || 0).getTime();
        return timeA - timeB;
      });
      const sub = studentSubs[0];

      let notes = {};
      try {
        notes = typeof sub.teacher_notes === 'string' ? JSON.parse(sub.teacher_notes) : (sub.teacher_notes || {});
      } catch (_) {}

      const hasEssay = Boolean(notes.has_essay || sub.has_essay || (Array.isArray(sub.questions) && sub.questions.some(q => q.type === 'essay')));
      const isGraded = notes.is_graded === true || sub.is_graded === true || sub.status === 'approved' || sub.status === 'graded';

      const score = (notes.final_score !== undefined && notes.final_score !== null)
        ? Number(notes.final_score)
        : (notes.total_score !== undefined && notes.total_score !== null)
          ? Number(notes.total_score)
          : (sub.total_score !== undefined && sub.total_score !== null)
            ? Number(sub.total_score)
            : (sub.final_score !== undefined && sub.final_score !== null)
              ? Number(sub.final_score)
              : (sub.score !== undefined && sub.score !== null)
                ? Number(sub.score)
                : ((sub.mcq_score !== undefined || sub.essay_score !== undefined)
                    ? (Number(sub.mcq_score || 0) + Number(sub.essay_score || 0))
                    : null);

      const maxScore = Number(notes.max_score || sub.max_score || 10);
      const quizTitle = notes.title || sub.quiz_title || notes.quiz_title || (notes.quiz_number ? t(`كويز ${notes.quiz_number}`,`Quiz ${notes.quiz_number}`) : (sub.quiz_number ? t(`كويز ${sub.quiz_number}`,`Quiz ${sub.quiz_number}`) : t('كويز أونلاين','Online quiz')));

      if (!isGraded && hasEssay) {
        return {
          title: quizTitle,
          status: 'pending_grading',
          displayText: 'قيد التصحيح'
        };
      }

      if (score !== null && !isNaN(score)) {
        const pct = Math.round((score / maxScore) * 100);
        return {
          title: quizTitle,
          score,
          maxScore,
          pct,
          tier: pct >= 85 ? t('ممتاز','Excellent') : (pct >= 75 ? t('جيد جداً','Very good') : (pct >= 60 ? t('جيد','Good') : t('يحتاج متابعة','Needs attention'))),
          status: 'graded'
        };
      }
    }

    return null;
  }

  return html`
    <div class="platform-builder-view" style="max-width: 1240px; margin: 0 auto; padding-bottom: 2.5rem; display: flex; flex-direction: column; gap: 1rem;" dir="${t('rtl','ltr')}">
      <style>
        .platform-builder-view{width:100%;min-width:0}.platform-builder-view *{box-sizing:border-box}.platform-builder-view :where(div,input,select){min-width:0}.platform-builder-view code{overflow-wrap:anywhere;word-break:break-word;unicode-bidi:isolate}.platform-builder-view :where(button,a){min-height:44px}.platform-builder-view :where(input,select){max-width:100%;min-height:44px}.platform-builder-view .card{border-radius:16px!important}.platform-builder-view .platform-link{max-width:100%;padding:8px 12px!important}.platform-builder-view .platform-link code{flex:1}.platform-builder-view .platform-link button{min-width:44px;flex-shrink:0}.platform-builder-view .platform-header-actions{gap:10px!important}.platform-builder-view .builder-theme-btn{min-width:44px;width:44px!important;height:44px!important}.platform-builder-view :where(button,a,input):focus-visible{outline:3px solid #5175cf;outline-offset:3px}
        @media(max-width:768px){.platform-builder-view .platform-header-identity{width:100%}.platform-builder-view .platform-link{width:100%;font-size:12px!important}.platform-builder-view .platform-header-actions{width:100%;display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))}.platform-builder-view .platform-header-actions :where(a,button){justify-content:center;padding:8px!important;height:auto!important;font-size:13px!important}.platform-builder-view .platform-search{min-width:0!important;max-width:none!important;width:100%}.platform-builder-view .mobile-tracking-cards{padding:12px;gap:12px}.platform-builder-view .mobile-tracking-cards .tracking-student-row{padding:16px!important;overflow-wrap:anywhere}.platform-builder-view .student-card-heading{flex-wrap:wrap}.platform-builder-view .student-card-details{grid-template-columns:minmax(0,1fr)!important;gap:12px!important}.platform-builder-view .student-card-details>div{border:0!important;padding:0!important}.platform-builder-view .student-card-actions{flex-wrap:wrap}.platform-builder-view .student-card-actions a{min-height:44px;white-space:normal!important;text-align:center}.platform-builder-view #builderSettingsFormSection>.card{padding:18px!important}.platform-builder-view .platform-settings-heading{flex-wrap:wrap;gap:12px}.platform-builder-view .platform-image-upload{flex-wrap:wrap}.platform-builder-view .platform-image-upload input{flex-basis:100%!important}.platform-builder-view #btnPublishPlatform{width:100%;justify-content:center}}
      </style>

      <!-- ======================================================== -->
      <!-- 1. شريط الهيدر الهادئ فائق البساطة (Calm Minimal Header) -->
      <!-- ======================================================== -->
      <div class="card" style="margin: 0; padding: 0.85rem 1.15rem; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; box-shadow: 0 1px 2px rgba(0,0,0,0.02);">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.65rem;">

          <div class="platform-header-identity" style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
            <div>
              <div style="display: flex; align-items: center; gap: 6px;">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: #10b981; display: inline-block;"></span>
                <h2 style="margin: 0; font-size: 0.95rem; font-weight: 700; color: #0f172a;">
                  ${escapeHtml(displayTitle)}
                </h2>
                <span style="font-size: 0.72rem; color: #64748b; background: #f8fafc; border: 1px solid #e2e8f0; padding: 1px 6px; border-radius: 4px; font-weight: 600;">${t('بوابة الطلاب','Student portal')}</span>
              </div>
              <p style="margin: 2px 0 0 0; font-size: 0.76rem; color: #64748b;">
                ${escapeHtml(subjectTitle)} • ${totalStudents} ${t('طالب مسجل','students enrolled')}
              </p>
            </div>

            <!-- رابط المنصة المباشر بزر نسخ هادئ -->
            <div class="platform-link" style="display: inline-flex; align-items: center; gap: 6px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 2px 8px; font-size: 0.74rem;">
              <span style="color: #64748b; font-size: 0.72rem;">${t('الرابط:','Link:')}</span>
              <code style="direction: ltr; font-weight: 600; color: #1e293b; font-family: monospace;">${escapeHtml(livePlatformUrl)}</code>
              <button type="button" onclick="window.teacherPlatformActions.copyPlatformLink(this, '${escapeHtml(livePlatformUrl)}')" title="${t('نسخ الرابط','Copy link')}" style="background: none; border: none; padding: 2px; cursor: pointer; color: #64748b; display: inline-flex; align-items: center;">
                ${getIcon('copy', 12)}
              </button>
            </div>
          </div>

          <!-- أزرار الإجراءات السريعة -->
          <div class="platform-header-actions" style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
            <a href="${escapeHtml(previewPlatformUrl)}" target="_blank" rel="noopener noreferrer"
              style="height: 30px; padding: 0 11px; font-size: 0.76rem; font-weight: 600; background: #0f172a; color: #ffffff; border-radius: 6px; text-decoration: none; display: inline-flex; align-items: center; gap: 5px;">
              <span>${t('معاينة المنصة','Preview platform')}</span>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="7" y1="17" x2="17" y2="7"></line><polyline points="7 7 17 7 17 17"></polyline></svg>
            </a>

            <button type="button" onclick="window.teacherPlatformActions.toggleEditSettings()"
              style="height: 30px; padding: 0 10px; font-size: 0.76rem; font-weight: 600; background: #ffffff; color: #334155; border: 1px solid #cbd5e1; border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
              ${getIcon('edit', 12, '#334155')}
              <span id="toggleEditBtnText">${t('تعديل الهوية','Edit identity')}</span>
            </button>
          </div>

        </div>
      </div>

      ${!domainVerified?`<p role="status" style="margin:0;padding:.75rem 1rem;border:1px solid #fcd34d;border-radius:8px;background:#fffbeb;color:#78350f">${t('الرابط المخصص لم يتأكد تفعيله بعد. شارك رابط دخول سنترلي الظاهر أعلاه مؤقتًا؛ سيظهر الرابط المخصص بعد تأمينه.','The custom address is not verified yet. Share the Centerly sign-in link above for now; the custom address will appear after it is secured.')}</p>`:''}
      <!-- ======================================================== -->
      <!-- 2. شريط البحث والعدّاد الهادئ (Search Strip) -->
      <!-- ======================================================== -->
      <div class="card" style="margin: 0; padding: 0.5rem 0.85rem; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">

          <div class="platform-search" style="position: relative; flex: 1; min-width: 200px; max-width: 360px;">
            <span style="position: absolute; inset-inline-end: 9px; top: 50%; transform: translateY(-50%); color: #94a3b8; display: flex;">
              ${getIcon('search', 13)}
            </span>
            <input type="text" id="platformStudentSearch"
              placeholder="${t('ابحث باسم الطالب، الكود، أو السنتر...','Search by student, code, or center...')}"
              oninput="window.teacherPlatformActions.filterStudents(this.value)"
              style="width: 100%; height: 30px; padding-inline: 8px 28px; border: 1px solid #cbd5e1; border-radius: 5px; font-size: 0.78rem; font-family: inherit; background: #f8fafc; color: #1e293b;">
          </div>

          <div style="font-size: 0.74rem; color: #64748b; font-weight: 600;" id="trackingVisibleCount">
            ${t('عرض','Showing')} ${totalStudents} ${t('طالب','students')}
          </div>

        </div>
      </div>

      <!-- ======================================================== -->
      <!-- 3. كشف حسابات ومتابعة الطلاب المتجاوب (Responsive Table & Mobile Cards) -->
      <!-- ======================================================== -->
      <div class="card" style="margin: 0; padding: 0; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">

        <!-- Desktop Table View (>= 769px) -->
        <div class="desktop-tracking-table">
          <table style="width: 100%; min-width: 680px; border-collapse: collapse; text-align: start; font-size: 0.82rem;">
            <thead>
              <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #64748b; font-weight: 600; font-size: 0.73rem;">
                <th style="padding: 9px 14px; width: 30%;">${t('الطالب والسنتر','Student and center')}</th>
                <th style="padding: 9px 14px; width: 25%;">${t('حساب دخول المنصة','Platform login')}</th>
                <th style="padding: 9px 14px; width: 25%;">${t('آخر نتيجة كويز أونلاين','Latest online quiz')}</th>
                <th style="padding: 9px 14px; width: 20%; text-align: center;">${t('إجراء مباشر','Action')}</th>
              </tr>
            </thead>
            <tbody id="trackingTableBody">
              ${trackingStudents.map(s => {
                const sCode = String(s.student_code || s.code || '').trim();
                const sName = s.name || t('طالب','Student');
                const sCenter = s.center_name || s.center || '—';
                const sGroup = s.group_name || s.group || '';
                const sPhone = s.student_phone || s.phone || s.parent_phone || '';
                const sPass = s.portal_password || '';

                const quiz = resolveStudentOnlineQuiz(sCode, s.id);
                const searchAttr = `${sName} ${sCode} ${sCenter} ${sGroup} ${sPhone}`.toLowerCase();

                const cleanPhone = String(sPhone).replace(/\D/g, '').replace(/^2/, '').replace(/^0/, '');
                const waText = `السلام عليكم يا ${sName}، بيانات دخولك لمنصة ${displayTitle}:\nكود الطالب: *${sCode}*\nكلمة المرور: *${sPass}*\nرابط المنصة:\n${livePlatformUrl}\nنتمنى لك دوام التوفيق والتميز!`;
                const waUrl = sPhone && sCode && sPass ? `https://api.whatsapp.com/send?phone=20${cleanPhone}&text=${encodeURIComponent(waText)}` : "#";
                const studentDashboardUrl = livePlatformUrl;

                return html`
                  <tr class="tracking-student-row" data-search="${escapeHtml(searchAttr)}" style="border-bottom: 1px solid #f1f5f9; transition: background 0.15s ease;">

                    <!-- 1. الطالب والسنتر -->
                    <td style="padding: 10px 14px; vertical-align: middle;">
                      <div style="font-weight: 700; font-size: 0.85rem; color: #0f172a;">${escapeHtml(sName)}</div>
                      <div style="font-size: 0.73rem; color: #64748b; margin-top: 1px;">
                        <span>${t('كود:','Code:')} <strong style="color: #334155; font-family: monospace;">${escapeHtml(sCode)}</strong></span>
                        <span>•</span>
                        <span>${t('سنتر','Center')} ${escapeHtml(sCenter)}</span>
                        ${sGroup ? `<span>• ${escapeHtml(sGroup)}</span>` : ''}
                      </div>
                    </td>

                    <!-- 2. حساب دخول المنصة -->
                    <td style="padding: 10px 14px; vertical-align: middle;">
                      <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="font-size: 0.71rem; color: #15803d; font-weight: 600; background: #f0fdf4; border: 1px solid #bbf7d0; padding: 2px 7px; border-radius: 4px;">
                          ${sCode && sPass ? t('مفعل','Active') : t('بيانات الدخول غير مكتملة','Login details incomplete')}
                        </span>
                        <span style="font-size: 0.74rem; color: #475569; font-family: monospace;">
                          ${t('كلمة السر:','Password:')} <strong>${escapeHtml(sPass)}</strong>
                        </span>
                      </div>
                    </td>

                    <!-- 3. آخر نتيجة كويز أونلاين -->
                    <td style="padding: 10px 14px; vertical-align: middle;">
                      ${quiz ? (
                        quiz.status === 'pending_grading' ? `
                          <div style="display: inline-flex; align-items: center; gap: 6px;">
                            <span style="font-size: 0.71rem; font-weight: 600; color: #b45309; background: #fef3c7; border: 1px solid #fde68a; padding: 2px 7px; border-radius: 4px;">
                              ${t('قيد التصحيح','Awaiting grading')}
                            </span>
                            <span style="font-size: 0.72rem; color: #64748b;">${escapeHtml(quiz.title)}</span>
                          </div>
                        ` : `
                          <div style="display: inline-flex; align-items: center; gap: 6px;">
                            <span style="font-weight: 700; font-size: 0.84rem; color: #0f172a; font-family: monospace;">${quiz.score} / ${quiz.maxScore}</span>
                            <span style="font-size: 0.7rem; color: #475569; background: #f8fafc; border: 1px solid #e2e8f0; padding: 1px 6px; border-radius: 4px;">${escapeHtml(quiz.title)}</span>
                            <span style="font-size: 0.7rem; font-weight: 600; color: #166534; background: #f0fdf4; padding: 1px 6px; border-radius: 4px;">${escapeHtml(quiz.tier)}</span>
                          </div>
                        `
                      ) : `
                        <span style="font-size: 0.74rem; color: #94a3b8;">${t('لم يرصد بعد','Not graded yet')}</span>
                      `}
                    </td>

                    <!-- 4. إجراء مباشر -->
                    <td style="padding: 10px 14px; text-align: center; vertical-align: middle;">
                      <div style="display: inline-flex; align-items: center; gap: 5px;">
                        <a href="${escapeHtml(waUrl)}" aria-disabled="${!sPhone || !sCode || !sPass}" onclick="if(this.getAttribute('aria-disabled')==='true'){event.preventDefault();window.centrlyApp?.showToast('${t('بيانات الدخول غير مكتملة؛ راجع سجل الطالب أولًا','Login details are incomplete; check the student record.')}','warning');}" target="_blank" rel="noopener noreferrer"
                          style="min-height: 36px; padding: 4px 9px; white-space: nowrap; font-size: 0.73rem; font-weight: 600; background: #ffffff; color: #15803d; border: 1px solid #bbf7d0; border-radius: 5px; text-decoration: none; display: inline-flex; align-items: center; gap: 4px;">
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
                          <span>${t('إرسال الحساب','Open message')}</span>
                        </a>
                        <a href="${escapeHtml(studentDashboardUrl)}" target="_blank" rel="noopener noreferrer"
                          style="min-height: 36px; padding: 4px 8px; white-space: nowrap; font-size: 0.73rem; font-weight: 500; background: #ffffff; color: #475569; border: 1px solid #cbd5e1; border-radius: 5px; text-decoration: none; display: inline-flex; align-items: center;">
                          ${t('معاينة','Preview')}
                        </a>
                      </div>
                    </td>

                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        <!-- Mobile Card View (<= 768px) -->
        <div class="mobile-tracking-cards">
          ${trackingStudents.map(s => {
            const sCode = String(s.student_code || s.code || '').trim();
            const sName = s.name || t('طالب','Student');
            const sCenter = s.center_name || s.center || '—';
            const sGroup = s.group_name || s.group || '';
            const sPhone = s.student_phone || s.phone || s.parent_phone || '';
            const sPass = s.portal_password || '';

            const quiz = resolveStudentOnlineQuiz(sCode, s.id);
            const searchAttr = `${sName} ${sCode} ${sCenter} ${sGroup} ${sPhone}`.toLowerCase();

            const cleanPhone = String(sPhone).replace(/\D/g, '').replace(/^2/, '').replace(/^0/, '');
            const waText = `السلام عليكم يا ${sName}، بيانات دخولك لمنصة ${displayTitle}:\nكود الطالب: *${sCode}*\nكلمة المرور: *${sPass}*\nرابط المنصة:\n${livePlatformUrl}\nنتمنى لك دوام التوفيق والتميز!`;
            const waUrl = sPhone && sCode && sPass ? `https://api.whatsapp.com/send?phone=20${cleanPhone}&text=${encodeURIComponent(waText)}` : "#";
            const studentDashboardUrl = livePlatformUrl;

            return `
              <div class="tracking-student-row card" data-search="${escapeHtml(searchAttr)}" style="margin: 0; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.85rem; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">

                <!-- Top Row: Student Name + Status Badge -->
                <div class="student-card-heading" style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem; margin-bottom: 0.55rem;">
                  <div>
                    <div style="font-weight: 800; font-size: 0.95rem; color: #0f172a; line-height: 1.3;">
                      ${escapeHtml(sName)}
                    </div>
                    <div style="font-size: 0.74rem; color: #64748b; margin-top: 3px; display: flex; align-items: center; gap: 5px; flex-wrap: wrap;">
                      <span style="font-family: monospace; font-weight: 800; color: #1e293b; background: #f1f5f9; padding: 1px 6px; border-radius: 4px; border: 1px solid #e2e8f0;">${t('كود:','Code:')} ${escapeHtml(sCode)}</span>
                      <span>•</span>
                      <span>${t('سنتر','Center')} ${escapeHtml(sCenter)}</span>
                      ${sGroup ? `<span>• ${escapeHtml(sGroup)}</span>` : ''}
                    </div>
                  </div>

                  <span style="font-size: 0.72rem; color: #15803d; font-weight: 700; background: #f0fdf4; border: 1px solid #bbf7d0; padding: 2px 8px; border-radius: 4px; flex-shrink: 0;">
                    ${sCode && sPass ? t('مفعل','Active') : t('بيانات الدخول غير مكتملة','Login details incomplete')}
                  </span>
                </div>

                <!-- Middle Box: Password & Online Quiz Score -->
                <div class="student-card-details" style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 0.6rem 0.75rem; margin-bottom: 0.75rem;">

                  <div style="border-left: 1px solid #e2e8f0; padding-left: 0.4rem;">
                    <div style="font-size: 0.68rem; color: #64748b; font-weight: 700;">${t('دخول المنصة:','Platform login:')}</div>
                    <div style="font-size: 0.76rem; color: #0f172a; margin-top: 2px;">
                      ${t('كلمة السر:','Password:')} <strong style="font-family: monospace; font-size: 0.85rem; color: #1e293b;">${escapeHtml(sPass)}</strong>
                    </div>
                  </div>

                  <div style="padding-right: 0.2rem;">
                    <div style="font-size: 0.68rem; color: #64748b; font-weight: 700;">${t('آخر نتيجة كويز:','Latest quiz:')}</div>
                    <div style="margin-top: 2px;">
                      ${quiz ? (
                        quiz.status === 'pending_grading' ? `
                          <div style="display: inline-flex; align-items: center; gap: 4px;">
                            <span style="font-size: 0.68rem; font-weight: 700; color: #b45309; background: #fef3c7; border: 1px solid #fde68a; padding: 1px 5px; border-radius: 3px;">${t('قيد التصحيح','Awaiting grading')}</span>
                            <span style="font-size: 0.7rem; color: #64748b;">${escapeHtml(quiz.title)}</span>
                          </div>
                        ` : `
                          <div style="display: flex; align-items: center; gap: 4px; flex-wrap: wrap;">
                            <span style="font-weight: 900; font-size: 0.82rem; color: #0f172a; font-family: monospace;">${quiz.score} / ${quiz.maxScore}</span>
                            <span style="font-size: 0.68rem; color: #475569; background: #ffffff; border: 1px solid #cbd5e1; padding: 1px 5px; border-radius: 3px;">${escapeHtml(quiz.title)}</span>
                            <span style="font-size: 0.68rem; font-weight: 700; color: #166534; background: #f0fdf4; padding: 1px 5px; border-radius: 3px;">${escapeHtml(quiz.tier)}</span>
                          </div>
                        `
                      ) : `
                        <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 600;">${t('لم يرصد بعد','Not graded yet')}</span>
                      `}
                    </div>
                  </div>

                </div>

                <!-- Bottom Row: Action Buttons -->
                <div class="student-card-actions" style="display: flex; gap: 0.5rem; align-items: center;">
                  <a href="${escapeHtml(waUrl)}" aria-disabled="${!sPhone || !sCode || !sPass}" onclick="if(this.getAttribute('aria-disabled')==='true'){event.preventDefault();window.centrlyApp?.showToast('${t('بيانات الدخول غير مكتملة؛ راجع سجل الطالب أولًا','Login details are incomplete; check the student record.')}','warning');}" target="_blank" rel="noopener noreferrer"
                    style="flex: 1; min-height: 40px; padding: 4px 10px; white-space: nowrap; font-size: 0.76rem; font-weight: 700; background: #15803d; color: #ffffff; border-radius: 6px; text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 1px 2px rgba(21,128,61,0.15);">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
                    <span>${t('إرسال الحساب واتساب','Open WhatsApp')}</span>
                  </a>
                  <a href="${escapeHtml(studentDashboardUrl)}" target="_blank" rel="noopener noreferrer"
                    style="height: 34px; padding: 0 14px; font-size: 0.76rem; font-weight: 700; background: #ffffff; color: #334155; border: 1px solid #cbd5e1; border-radius: 6px; text-decoration: none; display: flex; align-items: center; justify-content: center;">
                    <span>${t('معاينة','Preview')}</span>
                  </a>
                </div>

              </div>
            `;
          }).join('')}
        </div>

        <div id="trackingEmptySearch" style="display: none; padding: 24px; text-align: center; color: #64748b;">
          <div style="font-size: 0.88rem; font-weight: 700; color: #0f172a; margin-bottom: 2px;">${t('لا توجد نتائج مطابقة لبحثك','No matching results')}</div>
          <p style="font-size: 0.75rem; margin: 0;">${t('تأكد من صحة اسم الطالب أو الكود وجرب البحث مرة أخرى.','Check the student name or code and try again.')}</p>
        </div>

      </div>

      <!-- ======================================================== -->
      <!-- 4. قسم تعديل الهوية والمظهر (Collapsible Settings Drawer) -->
      <!-- ======================================================== -->
      <div id="builderSettingsFormSection" style="display: ${isPublished ? 'none' : 'flex'}; flex-direction: column; gap: 16px; margin-top: 8px;">

        <div class="card" style="margin: 0; padding: 1.25rem 1.5rem; background: var(--centrly-white, #ffffff); border: 1px solid var(--centrly-line, #e2e8f0); border-radius: 0.75rem;">
          <div class="platform-settings-heading" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; padding-bottom: 0.5rem; border-bottom: 1px solid var(--centrly-line, #e2e8f0);">
            <div>
              <h3 style="margin: 0; font-size: 1rem; font-weight: 800; color: var(--centrly-ink, #182349);">
                ${t('تخصيص هوية ومظهر المنصة التعليمية','Customize platform identity')}
              </h3>
              <p style="font-size: 0.78rem; color: var(--centrly-text, #46516e); margin: 2px 0 0 0;">
                ${t('تعديل الرابط المخصص، الألوان، الصورة المفرغة، والعناوين الترويجية لمنصتك.','Edit your custom address, colors, teacher image, and platform text.')}
              </p>
            </div>
            <button type="button" class="btn btn-secondary" onclick="window.teacherPlatformActions.toggleEditSettings()" style="height: 30px; font-size: 0.75rem; font-weight: 700;">
              ${t('إغلاق','Close')}
            </button>
          </div>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 14px;">

            <!-- حجز الرابط المخصص -->
            <div>
              <label style="display: block; font-size: 0.78rem; font-weight: 800; color: #334155; margin-bottom: 5px;">${t('اسم الرابط (Subdomain)','Address (subdomain)')}</label>
              <div style="display: flex; align-items: center; direction: ltr; background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 6px; overflow: hidden; height: 38px;">
                <span style="background: #e2e8f0; color: #475467; font-size: 0.8rem; font-weight: 800; padding: 0 8px; height: 100%; display: flex; align-items: center;">https://</span>
                <input type="text" class="platform-address-input" id="builderSubdomainInput" value="${escapeHtml(subdomain)}" placeholder="mr-omar"
                  style="border: none; background: transparent; padding: 0 8px; font-size: 0.85rem; font-weight: 800; color: #0f172a; outline: none; flex: 1; text-align: left;"
                  oninput="window.teacherPlatformActions.handleSubdomainInput(this.value)">
                <span style="background: #e2e8f0; color: #475467; font-size: 0.8rem; font-weight: 800; padding: 0 8px; height: 100%; display: flex; align-items: center;">.centerly-eg.com</span>
              </div>
              <div id="subdomainCheckFeedback" style="font-size: 0.72rem; font-weight: 700; margin-top: 3px; min-height: 16px;"></div>
            </div>

            <!-- الاسم المعروض -->
            <div>
              <label style="display: block; font-size: 0.78rem; font-weight: 800; color: #334155; margin-bottom: 5px;">${t('اسم المنصة الرسمي','Official platform name')}</label>
              <input type="text" id="builderTitleInput" value="${escapeHtml(displayTitle)}" placeholder="${t('مثال: منصة مستر عمر المحمدي','Example: Your learning platform')}"
                style="width: 100%; height: 38px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 0 10px; font-size: 0.82rem;"
                oninput="window.teacherPlatformActions.updatePreviewText('title', this.value)">
            </div>

            <!-- المادة التخصصية -->
            <div>
              <label style="display: block; font-size: 0.78rem; font-weight: 800; color: #334155; margin-bottom: 5px;">${t('المادة التعليمية والتخصص','Subject and specialty')}</label>
              <input type="text" id="builderSubjectInput" value="${escapeHtml(subjectTitle)}" placeholder="${t('مثال: فيزياء الثانوية العامة','Example: Secondary physics')}"
                style="width: 100%; height: 38px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 0 10px; font-size: 0.82rem;"
                oninput="window.teacherPlatformActions.updatePreviewText('subject', this.value)">
            </div>

            <!-- لوحة الألوان المعتمدة -->
            <div>
              <label style="display: block; font-size: 0.78rem; font-weight: 800; color: #334155; margin-bottom: 5px;">${t('اللون المعتمد لمنصتك','Platform color')}</label>
              <div style="display: flex; gap: 8px; align-items: center; padding-top: 2px;">
                ${[
                  { id: 'navy', color: '#11204d', ring: '#2563eb' },
                  { id: 'red', color: '#b91c1c', ring: '#ef4444' },
                  { id: 'emerald', color: '#064e3b', ring: '#10b981' },
                  { id: 'purple', color: '#581c87', ring: '#9333ea' },
                  { id: 'slate', color: '#0f172a', ring: '#64748b' },
                ].map(th => {
                  const isSelected = themePreset === th.id;
                  return `
                    <button type="button" class="builder-theme-btn ${isSelected ? 'active' : ''}"
                      data-theme="${th.id}"
                      onclick="window.teacherPlatformActions.selectTheme('${th.id}')"
                      style="width: 32px; height: 32px; border-radius: 50%; background: ${th.color}; border: 2.5px solid ${isSelected ? '#ffffff' : 'transparent'}; box-shadow: ${isSelected ? `0 0 0 2.5px ${th.ring}` : '0 1px 4px rgba(0,0,0,0.12)'}; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0;">
                      <span class="theme-check-icon" style="display: ${isSelected ? 'inline-flex' : 'none'}; color: #ffffff;">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
                      </span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- رفع الصورة المفرغة -->
            <div style="grid-column: 1 / -1;">
              <label style="display: block; font-size: 0.78rem; font-weight: 800; color: #334155; margin-bottom: 5px;">${t('الصورة المفرغة للمدرس (PNG Cutout)','Teacher image (PNG cutout)')}</label>
              <div class="platform-image-upload" style="display: flex; gap: 8px;">
                <input type="text" id="builderCutoutInput" value="${escapeHtml(cutoutAvatarUrl)}" placeholder="${t('ارفع صورتك بالزر المجاور أو الصق رابط صورة PNG','Upload an image or paste a PNG image URL')}"
                  style="flex: 1; height: 38px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 0 10px; font-size: 0.82rem;"
                  oninput="window.teacherPlatformActions.updatePreviewAvatar(this.value)">
                <button type="button" onclick="document.getElementById('builderCutoutFileUploader').click()"
                  style="background: var(--centrly-ink, #182349); color: #ffffff; border: none; border-radius: 6px; padding: 0 14px; font-size: 0.8rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                  <span>${t('رفع صورة','Upload image')}</span>
                </button>
                <input type="file" id="builderCutoutFileUploader" accept="image/png,.png" style="display: none;" onchange="window.teacherPlatformActions.handleImageUpload(event)">
              </div>
              <div id="builderCutoutFeedback" role="alert" style="display: none;"></div>
              ${renderCutoutHelpBox()}
            </div>

          </div>

          <!-- زر الحفظ -->
          <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 14px;">
            <button type="button" id="btnPublishPlatform" onclick="window.teacherPlatformActions.savePlatformSettings()"
              style="background: var(--centrly-blue-700, #2949ba); color: #ffffff; border: none; height: 38px; padding: 0 22px; border-radius: 6px; font-size: 0.85rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 6px; box-shadow: 0 2px 6px rgba(41,73,186,0.2);">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
              <span>${t('تحديث وحفظ التعديلات','Save changes')}</span>
            </button>
          </div>

        </div>

      </div>

    </div>
  `;
}

export function renderPlatformSetup(draft={},defaults={}) {
 const value=(key,fallback='')=>escapeHtml(draft[key] ?? fallback);
 const theme=draft.theme || defaults.themePreset || 'emerald';
 const step=Math.min(3,Math.max(0,Number(draft.step)||0));
 const themes=[['navy','#11204d',t('كحلي','Navy')],['red','#b91c1c',t('أحمر','Red')],['emerald','#064e3b',t('زمردي','Emerald')],['purple','#581c87',t('بنفسجي','Purple')],['slate','#0f172a',t('داكن','Dark')]];
 return `<section class="platform-setup" dir="${t('rtl','ltr')}" style="text-align:start;max-width:760px;margin:0 auto;display:grid;gap:1rem"><div class="card" style="margin:0;padding:clamp(1rem,4vw,2rem)"><p style="color:#64748b">${t('منصتك التعليمية','Your learning platform')}</p><h1>${t('أنشئ منصتك خطوة بخطوة','Create your platform step by step')}</h1><p>${t('جهّز اسم المنصة ورابطها ومظهرها، ثم راجع الإعدادات قبل نشرها.','Set up your platform name, address, and appearance, then review before publishing.')}</p><p id="platformSetupProgress" role="status" aria-live="polite">${step===0?t('ابدأ عندما تكون جاهزًا','Start when you are ready'):t('الخطوة','Step')+' '+step+' / 3'}</p><progress id="platformSetupProgressBar" max="3" value="${step}" style="width:100%"></progress></div>
 <div class="card" style="margin:0;padding:clamp(1rem,4vw,2rem)">
 <section data-platform-step="0" ${step===0?'':'hidden'}><h2>${t('ابدأ إنشاء منصتك','Start creating your platform')}</h2><p>${t('ستحتاج اسمًا للمنصة، تخصصك، واسم رابط إنجليزي. يمكنك إضافة صورة واختيار اللون.','You will need a platform name, subject, and an English web address. You can also add a photo and choose a color.')}</p><button type="button" class="btn btn-primary" style="min-height:44px" onclick="window.teacherPlatformActions.setupGo(1)">${t('ابدأ الآن','Get started')}</button></section>
 <section data-platform-step="1" ${step===1?'':'hidden'} style="display:${step===1?'grid':'none'};gap:1rem"><h2>${t('هوية المنصة والرابط','Platform identity and address')}</h2><label>${t('اسم المنصة','Platform name')}<input id="builderTitleInput" class="form-input" value="${value('title',defaults.displayTitle)}" maxlength="120" oninput="window.teacherPlatformActions.captureSetup()" required></label><label>${t('المادة والتخصص','Subject and specialty')}<input id="builderSubjectInput" class="form-input" value="${value('subject',defaults.subjectTitle)}" maxlength="120" oninput="window.teacherPlatformActions.captureSetup()" required></label><label>${t('اسم الرابط الإنجليزي','English address')}<div style="display:flex;align-items:center;gap:.35rem;flex-wrap:wrap;direction:ltr"><span>https://</span><input id="builderSubdomainInput" class="form-input" value="${value('subdomain')}" placeholder="your-name" style="flex:1;min-width:10rem" dir="ltr" maxlength="30" oninput="window.teacherPlatformActions.handleSubdomainInput(this.value);window.teacherPlatformActions.captureSetup()" required><span>.centerly-eg.com</span></div></label><div id="subdomainCheckFeedback" role="status"></div><div style="display:flex;gap:.5rem;flex-wrap:wrap"><button type="button" class="btn btn-secondary" onclick="window.teacherPlatformActions.setupGo(0)">${t('السابق','Back')}</button><button type="button" class="btn btn-primary" onclick="window.teacherPlatformActions.setupGo(2)">${t('التالي','Next')}</button></div></section>
 <section data-platform-step="2" ${step===2?'':'hidden'} style="display:${step===2?'grid':'none'};gap:1rem"><h2>${t('المظهر والمحتوى','Appearance and content')}</h2><fieldset style="border:0;padding:0"><legend>${t('لون المنصة','Platform color')}</legend><div style="display:flex;gap:.75rem;flex-wrap:wrap">${themes.map(([id,color,label])=>`<button type="button" class="builder-theme-btn" data-theme="${id}" aria-label="${label}" aria-pressed="${theme===id}" onclick="window.teacherPlatformActions.selectTheme('${id}');window.teacherPlatformActions.captureSetup()" style="width:44px;height:44px;border-radius:50%;background:${color};border:3px solid white;box-shadow:${theme===id?'0 0 0 3px #2563eb':'0 0 0 1px #cbd5e1'}"><span class="theme-check-icon" style="display:${theme===id?'inline':'none'};color:white">✓</span></button>`).join('')}</div></fieldset><label>${t('عنوان الترحيب','Welcome headline')}<input id="builderHeadlineInput" class="form-input" value="${value('headline',defaults.headlineText)}" maxlength="180" oninput="window.teacherPlatformActions.captureSetup()"></label><label>${t('وصف المنصة','Platform description')}<textarea id="builderSubtitleInput" class="form-input" maxlength="500" oninput="window.teacherPlatformActions.captureSetup()">${value('subtitle',defaults.subtitleText)}</textarea></label><label>${t('صورة المدرس الشفافة (اختياري)','Transparent teacher image (optional)')}<input id="builderCutoutInput" class="form-input" value="${value('avatar',defaults.cutoutAvatarUrl)}" oninput="window.teacherPlatformActions.captureSetup()"></label><label class="receipt-upload"><input id="builderCutoutFileUploader" type="file" accept="image/png,.png" onchange="window.teacherPlatformActions.handleImageUpload(event)"><span aria-hidden="true">＋</span><strong>${t('اختيار صورة','Choose an image')}</strong></label><div id="builderCutoutFeedback" role="alert" style="display:none"></div>${renderCutoutHelpBox()}<div style="display:flex;gap:.5rem;flex-wrap:wrap"><button type="button" class="btn btn-secondary" onclick="window.teacherPlatformActions.setupGo(1)">${t('السابق','Back')}</button><button type="button" class="btn btn-primary" onclick="window.teacherPlatformActions.setupGo(3)">${t('مراجعة الإعدادات','Review settings')}</button></div></section>
 <section data-platform-step="3" ${step===3?'':'hidden'} style="display:${step===3?'grid':'none'};gap:1rem"><h2>${t('راجع قبل النشر','Review before publishing')}</h2><p>${t('تُفعَّل شهادة الأمان HTTPS للرابط المخصص تلقائيًا عند الحفظ خلال ثوانٍ؛ وإن احتاجت وقتًا إضافيًا سيتاح رابط دخول سنترلي مؤقتًا حتى يكتمل التفعيل.','HTTPS for your custom address activates automatically within seconds on save; if it takes a little longer, a Centerly sign-in link stays ready meanwhile.')}</p><div id="platformSetupReview" style="overflow-wrap:anywhere;line-height:1.9"><p>${t('الاسم','Name')}: <strong>${value('title',defaults.displayTitle)}</strong></p><p>${t('المادة','Subject')}: ${value('subject',defaults.subjectTitle)}</p><p>${t('اسم الرابط المطلوب','Requested address')}: <bdi>https://${value('subdomain')}.centerly-eg.com</bdi></p><p>${t('عنوان الترحيب','Welcome headline')}: ${value('headline',defaults.headlineText)}</p><p>${t('الوصف','Description')}: ${value('subtitle',defaults.subtitleText)}</p><p>${t('اللون','Color')}: ${escapeHtml(theme)}</p></div><div style="display:flex;gap:.5rem;flex-wrap:wrap"><button type="button" class="btn btn-secondary" onclick="window.teacherPlatformActions.setupGo(2)">${t('السابق','Back')}</button><button type="button" id="btnPublishPlatform" class="btn btn-primary" onclick="window.teacherPlatformActions.savePlatformSettings()">${t('نشر منصتي','Publish my platform')}</button></div></section>
 </div></section>`;
}

export function registerTeacherPlatformActions(appInstance) {
  let isSaving = false;
  let subdomainCheckTimer = null;
  let currentTheme = null;
  let themeTenant = null;
  let destinationTimer = null;
  let destinationWatchKey = null;
  function watchDestination() {
    if(appInstance.currentRoute!=='platform-builder')return;
    const state=appInstance.platformBuilderState, sub=state?.settings?.subdomain;
    if(!sub || state.settings.is_active!==true || state.destination?.presentation?.subdomain===sub)return;
    const owner=[appInstance.user?.id,appInstance.user?.tenant_id].join(':'),key=owner+':'+sub;
    if(destinationWatchKey===key)return;
    clearTimeout(destinationTimer);destinationWatchKey=key;
    let attempts=0;
    const current=()=>destinationWatchKey===key && (!appInstance.currentRoute || appInstance.currentRoute==='platform-builder') && [appInstance.user?.id,appInstance.user?.tenant_id].join(':')===owner && appInstance.platformBuilderState?.settings?.subdomain===sub;
    const tick=async()=>{
      if(!current()){if(destinationWatchKey===key)destinationWatchKey=null;return;}
      try {
        const response=await request('/platform/settings');
        if(!current())return;
        if(response?.destination?.presentation?.subdomain===sub && response.destination.origin===`https://${sub}.centerly-eg.com`){
          appInstance.platformBuilderState.destination=response.destination;
          appInstance.saveCache('platformBuilderState',appInstance.platformBuilderState);
          destinationWatchKey=null;appInstance.renderMainContent();return;
        }
      }catch { /* Keep the safe sign-in link visible and retry a bounded number of times. */ }
      if(current() && ++attempts<30)destinationTimer=setTimeout(tick,4000);
      else if(destinationWatchKey===key)destinationWatchKey=null;
    };
    destinationTimer=setTimeout(tick,4000);
  }

  function notify(msg, type = 'success') {
    if (appInstance && typeof appInstance.showToast === 'function') {
      appInstance.showToast(msg, type);
    } else if (typeof window.centrlyApp?.showToast === 'function') {
      window.centrlyApp.showToast(msg, type);
    }
  }

  const themeColors = {
    navy: { bg: '#11204d', circle: 'radial-gradient(circle, #2563eb 0%, #0a1330 100%)', ring: '#2563eb', btn: '#11204d' },
    red: { bg: '#b91c1c', circle: 'radial-gradient(circle, #ef4444 0%, #7f1d1d 100%)', ring: '#ef4444', btn: '#b91c1c' },
    emerald: { bg: '#064e3b', circle: 'radial-gradient(circle, #10b981 0%, #022c22 100%)', ring: '#10b981', btn: '#064e3b' },
    purple: { bg: '#581c87', circle: 'radial-gradient(circle, #9333ea 0%, #2e1065 100%)', ring: '#9333ea', btn: '#581c87' },
    slate: { bg: '#0f172a', circle: 'radial-gradient(circle, #334155 0%, #020617 100%)', ring: '#64748b', btn: '#0f172a' },
  };

  window.teacherPlatformActions = {
    watchDestination,
    showToast: notify,

    filterStudents(query) {
      const q = (query || '').toLowerCase().trim();
      const rows = document.querySelectorAll('.tracking-student-row');
      let visibleTrCount = 0;
      let visibleCardCount = 0;
      let totalTrCount = 0;
      let totalCardCount = 0;
      rows.forEach(r => {
        const text = (r.getAttribute('data-search') || '').toLowerCase();
        const match = !q || text.includes(q);
        r.style.display = match ? '' : 'none';
        if (r.tagName === 'TR') {
          totalTrCount++;
          if (match) visibleTrCount++;
        } else {
          totalCardCount++;
          if (match) visibleCardCount++;
        }
      });
      const effectiveCount = (window.innerWidth <= 768) ? visibleCardCount : visibleTrCount;
      const effectiveTotal = (window.innerWidth <= 768) ? totalCardCount : totalTrCount;
      const countEl = document.getElementById('trackingVisibleCount');
      if (countEl) countEl.innerText = `عرض ${effectiveCount} من أصل ${effectiveTotal} طالب`;
      const emptyEl = document.getElementById('trackingEmptySearch');
      if (emptyEl) emptyEl.style.display = (effectiveCount === 0 && effectiveTotal > 0) ? 'block' : 'none';
    },

    async refreshVideoTracking() {
      const btn = document.getElementById('refreshTrackingBtn');
      if (btn) {
        btn.style.opacity = '0.5';
        btn.style.pointerEvents = 'none';
      }
      try {
        const res = await (appInstance?.request
          ? appInstance.request('/platform/video-views')
          : request('/platform/video-views').catch(() => null));
        if (res && Array.isArray(res.views)) {
          window.__centrlyServerVideoViews = res.views;
          if (appInstance?.platformBuilderState) appInstance.platformBuilderState.views = res.views;
          if (appInstance && typeof appInstance.renderMainContent === 'function') {
            appInstance.renderMainContent();
          }
          notify('تم تحديث بيانات المشاهدة من قاعدة البيانات بنجاح', 'success');
        } else {
          notify('تم فحص السجلات - لا توجد بيانات جديدة', 'info');
        }
      } catch (err) {
        console.warn('Could not refresh video tracking:', err);
        notify('تعذر تحديث البيانات من السيرفر حالياً', 'error');
      } finally {
        if (btn) {
          btn.style.opacity = '1';
          btn.style.pointerEvents = 'auto';
        }
      }
    },

    async simulateStudentWatch(sCode, sName, vTitle, btnEl) {
      if (btnEl) {
        btnEl.innerText = 'جارٍ...';
        btnEl.disabled = true;
      }
      try {
        const payload = {
          student_code: String(sCode).trim(),
          student_name: sName || 'طالب',
          material_title: vTitle || 'فيديو حل واجب الباب الرابع',
          status: 'watched',
          watched_at: new Date().toISOString()
        };

        await request(`/platform/public/${encodeURIComponent(subdomain)}/video-view`, {
          method: 'POST',
          body: {
            student_code: payload.student_code,
            student_name: payload.student_name,
            material_title: payload.material_title,
            progress_percent: 100,
            status: 'completed',
          },
        });

        // 3. Local reactive update
        const trackingMap = JSON.parse(localStorage.getItem('centrly_video_tracking_map') || '{}');
        trackingMap[sCode] = {
          status: 'watched',
          studentName: sName,
          updatedAt: payload.watched_at
        };
        localStorage.setItem('centrly_video_tracking_map', JSON.stringify(trackingMap));

        // 4. Update memory cache and re-render view
        if (!Array.isArray(window.__centrlyServerVideoViews)) {
          window.__centrlyServerVideoViews = [];
        }
        window.__centrlyServerVideoViews.unshift(payload);

        if (appInstance && typeof appInstance.renderMainContent === 'function') {
          appInstance.renderMainContent();
        }
        notify(`تم توثيق مشاهدة ${sName} في قاعدة البيانات بنجاح!`, 'success');
      } catch (err) {
        console.error('Failed to simulate watch:', err);
        notify('تعذر توثيق المشاهدة', 'error');
      }
    },

    async resetStudentWatch(sCode, sName, btnEl) {
      if (btnEl) {
        btnEl.innerText = '...';
        btnEl.disabled = true;
      }
      try {
        await request(`/platform/video-views/${encodeURIComponent(sCode)}`, { method: 'DELETE' });

        // 3. Update local storage
        const trackingMap = JSON.parse(localStorage.getItem('centrly_video_tracking_map') || '{}');
        delete trackingMap[sCode];
        localStorage.setItem('centrly_video_tracking_map', JSON.stringify(trackingMap));

        // 4. Update memory cache and re-render
        if (Array.isArray(window.__centrlyServerVideoViews)) {
          window.__centrlyServerVideoViews = window.__centrlyServerVideoViews.filter(v => String(v.student_code || '').trim() !== String(sCode).trim());
        }

        if (appInstance && typeof appInstance.renderMainContent === 'function') {
          appInstance.renderMainContent();
        }
        notify(`تمت إعادة تعيين ${sName} إلى "لم يشاهد" بنجاح`, 'info');
      } catch (err) {
        console.error('Failed to reset watch:', err);
      }
    },

    setTrackingFilter(filterType, btnEl) {
      document.querySelectorAll('.tracking-filter-pill').forEach(b => {
        b.style.background = 'var(--centrly-surface, #f8f7f1)';
        b.style.borderColor = 'var(--centrly-line, #e2e8f0)';
        b.style.color = 'var(--centrly-ink, #182349)';
        b.classList.remove('active');
      });
      if (btnEl) {
        btnEl.classList.add('active');
        btnEl.style.background = 'var(--centrly-blue-700, #2949ba)';
        btnEl.style.borderColor = 'var(--centrly-blue-700, #2949ba)';
        btnEl.style.color = '#ffffff';
      }
      const rows = document.querySelectorAll('.tracking-student-row');
      let visibleCount = 0;
      rows.forEach(r => {
        const status = r.getAttribute('data-status') || '';
        let match = false;
        if (filterType === 'all') match = true;
        else if (filterType === 'watched') match = status.includes('watched ') && !status.includes('not_watched');
        else if (filterType === 'watching') match = status.includes('watching');
        else if (filterType === 'not_watched') match = status.includes('not_watched');
        else if (filterType === 'submitted_hw') match = status.includes('submitted_hw');
        r.style.display = match ? '' : 'none';
        if (match) visibleCount++;
      });
      const countEl = document.getElementById('trackingVisibleCount');
      if (countEl) countEl.innerText = t(`عرض ${visibleCount} من أصل ${rows.length} طالب`,`Showing ${visibleCount} of ${rows.length} students`);
      const emptyEl = document.getElementById('trackingEmptySearch');
      if (emptyEl) emptyEl.style.display = (visibleCount === 0 && rows.length > 0) ? 'block' : 'none';
    },

    captureSetup() {
      if (!document.querySelector('.platform-setup')) return;
      const state=appInstance?.platformBuilderState;if(!state)return;
      const draft=state.setupDraft ||= {};
      for(const [key,id] of [['title','builderTitleInput'],['subject','builderSubjectInput'],['subdomain','builderSubdomainInput'],['headline','builderHeadlineInput'],['subtitle','builderSubtitleInput'],['avatar','builderCutoutInput']]) {
        const input=document.getElementById(id);if(input)draft[key]=input.value;
      }
      if(themeTenant===appInstance?.user?.tenant_id && currentTheme)draft.theme=currentTheme;
    },
    setupGo(step) {
      this.captureSetup();
      const draft=appInstance?.platformBuilderState?.setupDraft || {};
      if(step>=2){
        const sub=String(draft.subdomain || '').trim().toLowerCase();
        if(!String(draft.title || '').trim() || !String(draft.subject || '').trim() || !/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(sub)) {
          notify(t('اكتب اسم المنصة والمادة ورابطًا صالحًا من ٣ إلى ٣٠ حرفًا إنجليزيًا أو رقمًا.','Enter a platform name, subject, and valid 3–30 character address.'),'error');return;
        }
      }
      draft.step=step;
      for(const el of document.querySelectorAll('[data-platform-step]')){const active=Number(el.dataset.platformStep)===step;el.hidden=!active;el.style.display=active?(step===0?'block':'grid'):'none';}
      const progress=document.getElementById('platformSetupProgress'),bar=document.getElementById('platformSetupProgressBar');
      if(progress)progress.textContent=step===0?t('ابدأ عندما تكون جاهزًا','Start when you are ready'):t('الخطوة','Step')+' '+step+' / 3';
      if(bar)bar.value=step;
      const review=document.getElementById('platformSetupReview');
      if(review && step===3)review.innerHTML=`<p>${t('الاسم','Name')}: <strong>${escapeHtml(draft.title || '')}</strong></p><p>${t('المادة','Subject')}: ${escapeHtml(draft.subject || '')}</p><p>${t('اسم الرابط المطلوب','Requested address')}: <bdi>https://${escapeHtml(draft.subdomain || '')}.centerly-eg.com</bdi></p><p>${t('عنوان الترحيب','Welcome headline')}: ${escapeHtml(draft.headline || '')}</p><p>${t('الوصف','Description')}: ${escapeHtml(draft.subtitle || '')}</p><p>${t('اللون','Color')}: ${escapeHtml(draft.theme || 'emerald')}</p>`;
    },

    toggleEditSettings() {
      const section = document.getElementById('builderSettingsFormSection');
      const btnText = document.getElementById('toggleEditBtnText');
      if (!section) return;

      const isHidden = window.getComputedStyle(section).display === 'none';
      if (isHidden) {
        section.style.display = 'flex';
        if (btnText) btnText.innerText = t('إخفاء','Hide');
        section.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else {
        section.style.display = 'none';
        if (btnText) btnText.innerText = t('تعديل الهوية','Edit identity');
      }
    },

    async copyPlatformLink(btnEl, url) {
      const targetUrl = url || '';
      let copied = false;

      if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(targetUrl);
          copied = true;
        } catch (_) {}
      }

      if (!copied) {
        try {
          const tempInput = document.createElement('textarea');
          tempInput.value = targetUrl;
          tempInput.setAttribute('readonly', '');
          tempInput.style.position = 'fixed';
          tempInput.style.left = '-9999px';
          tempInput.style.top = '0';
          document.body.appendChild(tempInput);
          tempInput.focus();
          tempInput.select();
          tempInput.setSelectionRange(0, 99999);
          copied = document.execCommand('copy');
          document.body.removeChild(tempInput);
        } catch (_) {}
      }

      if (btnEl) {
        const originalContent = btnEl.innerHTML;
        btnEl.innerHTML = html`
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          <span style="color: #16a34a; font-weight: 800;">تم النسخ!</span>
        `;
        setTimeout(() => {
          btnEl.innerHTML = originalContent;
        }, 2200);
      }

      notify('تم نسخ رابط المنصة المباشر إلى الحافظة بنجاح!', 'success');
    },

    selectTheme(themeId) {
      currentTheme = themeId;
      themeTenant = appInstance?.user?.tenant_id;
      document.querySelectorAll('.builder-theme-btn').forEach(btn => {
        const isCurrent = btn.getAttribute('data-theme') === themeId;
        const icon = btn.querySelector('.theme-check-icon');
        if (isCurrent) {
          btn.style.borderColor = '#ffffff';
          btn.style.boxShadow = `0 0 0 2.5px ${themeColors[themeId]?.ring || '#2563eb'}`;
          if (icon) icon.style.display = 'inline-flex';
          btn.setAttribute('aria-pressed','true');
        } else {
          btn.style.borderColor = 'transparent';
          btn.style.boxShadow = '0 1px 4px rgba(0,0,0,0.12)';
          if (icon) icon.style.display = 'none';
          btn.setAttribute('aria-pressed','false');
        }
      });

      // Preview only. The visible Save action persists the complete settings.

    },

    updatePreviewText(field, val) {},
    updatePreviewAvatar(url) {},

    async handleImageUpload(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      const input = document.getElementById('builderCutoutInput');
      const feedback = document.getElementById('builderCutoutFeedback');
      const showCutoutError = (msg) => {
        if (feedback) {
          feedback.innerHTML = renderCutoutErrorHtml(msg);
          feedback.style.display = 'block';
        }
        notify(msg, 'error');
      };
      try {
        validateCutoutFile(file);
      } catch (err) {
        e.target.value = '';
        showCutoutError(err.message);
        return;
      }
      e.target.disabled = true;
      try {
        const dataUrl = await readImageFileAsDataUrl(file);
        const png = await prepareTeacherCutout(dataUrl);
        if (!input?.isConnected) return;
        input.value = png;
        this.captureSetup();
        if (feedback) {
          feedback.innerHTML = `<div style="margin-top:.5rem;padding:.65rem .85rem;border-radius:10px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;font-size:.82rem;font-weight:700">${t('تم قبول الصورة بصيغة PNG شفافة وجاهزة للحفظ.','Transparent PNG image accepted and ready to save.')}</div>`;
          feedback.style.display = 'block';
        }
        notify(t('الصورة شفافة وجاهزة بصيغة PNG. احفظ التعديلات.','Transparent PNG ready. Save your changes.'),'success');
      } catch (error) {
        e.target.value = '';
        showCutoutError(error.message);
      } finally {
        e.target.disabled = false;
      }
    },

    handleSubdomainInput(val) {
      const clean = (val || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32);
      const input = document.getElementById('builderSubdomainInput');
      if (input && input.value !== clean) {
        input.value = clean;
      }

      const feedback = document.getElementById('subdomainCheckFeedback');
      clearTimeout(subdomainCheckTimer);
      if (!clean) {
        if (feedback) feedback.innerHTML = '';
        return;
      }

      if (clean.length < 3) {
        if (feedback) feedback.innerHTML = `<span style="color: #ef4444;">${t('يجب ألا يقل اسم الرابط عن 3 أحرف','Use at least 3 characters.')}</span>`;
        return;
      }

      if (feedback) feedback.innerHTML = `<span style="color: #64748b;">${t('جاري التحقق من التوفر...','Checking availability…')}</span>`;

      subdomainCheckTimer = setTimeout(async () => {
        try {
          const res = await request(`/platform/check/${encodeURIComponent(clean)}`);
          if (!input?.isConnected || input.value !== clean) return;
          if (res && res.available) {
            if (feedback) feedback.innerHTML = `<span style="color: #10b981;">${t('الرابط متاح للاستخدام','Address is available')}</span>`;
          } else {
            if (feedback) feedback.innerHTML = `<span style="color: #ef4444;">${t('هذا الرابط محجوز بالفعل، اختر اسماً آخر','This address is taken; choose another.')}</span>`;
          }
        } catch (_) {
          if (!input?.isConnected || input.value !== clean) return;
          if (feedback) feedback.innerHTML = `<span style="color: #b45309;">${t('تعذر التحقق الآن؛ سيُفحص الرابط عند الحفظ.','Could not check now; the address will be checked when saving.')}</span>`;
        }
      }, 400);
    },

    async savePlatformSettings() {
      if (isSaving) return;

      const subdomainInput = document.getElementById('builderSubdomainInput');
      const titleInput = document.getElementById('builderTitleInput');
      const subjectInput = document.getElementById('builderSubjectInput');
      const cutoutInput = document.getElementById('builderCutoutInput');

      const rawSub = subdomainInput ? subdomainInput.value.trim().toLowerCase() : '';
      if (!rawSub || rawSub.length < 3) {
        notify('يرجى إدخال اسم رابط فرعي لا يقل عن 3 أحرف', 'error');
        if (subdomainInput) subdomainInput.focus();
        return;
      }

      const previous = appInstance?.platformBuilderState?.settings || {};
      const payload = {
        ...previous,
        subdomain: rawSub,
        display_title: titleInput ? titleInput.value.trim() : '',
        subject_title: subjectInput ? subjectInput.value.trim() : '',
        headline_text: document.getElementById('builderHeadlineInput')?.value.trim() ?? previous.headline_text ?? 'بوابتك التعليمية الشاملة للتفوق والدرجة النهائية',
        subtitle_text: document.getElementById('builderSubtitleInput')?.value.trim() ?? previous.subtitle_text ?? 'هنا تجد كل ما تحتاجه من واجبات تفاعلية، امتحانات دورية، وشروحات ومذكرات معتمدة.',
        theme_preset: (themeTenant === appInstance?.user?.tenant_id ? currentTheme : null) || appInstance?.platformBuilderState?.setupDraft?.theme || previous.theme_preset || 'emerald',
        cutout_avatar_url: cutoutInput ? cutoutInput.value.trim() : '',
        is_published: true,
        is_active: true
      };

      if(payload.cutout_avatar_url){try{payload.cutout_avatar_url=await prepareTeacherCutout(payload.cutout_avatar_url);}catch(error){const fb=document.getElementById('builderCutoutFeedback');if(fb){fb.innerHTML=renderCutoutErrorHtml(error.message);fb.style.display='block';}notify(error.message,'error');return;}}
      const saveBtn = document.getElementById('btnPublishPlatform');
      const originalText = saveBtn ? saveBtn.innerHTML : '';
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = `<span>${t('جاري حفظ وتأمين الرابط... (قد يستغرق بضع ثوانٍ)','Saving & activating link… (a few seconds)')}</span>`;
      }

      isSaving = true;

      try {
        const res = await request('/platform/settings', {
          method: 'POST',
          body: payload
        });

        if (!res?.settings) throw new Error('Missing saved platform settings');
        const savedSettings = res.settings;
        currentTheme = null;
        themeTenant = null;
        const activeTenantKey = appInstance?.user?.tenant_id || 'active';
        localStorage.setItem(`centrly_platform_settings_${activeTenantKey}`, JSON.stringify(savedSettings));
        localStorage.setItem('centrly_platform_settings', JSON.stringify(savedSettings));
        localStorage.setItem('centrly_platform_settings_saved_at',String(Date.now()));
        localStorage.setItem(`centrly_platform_published_${activeTenantKey}`, 'true');
        localStorage.setItem('centrly_platform_published', 'true');
        localStorage.setItem('portal_theme', savedSettings.theme_preset);

        notify(res.destination?.presentation ? t('تم حفظ إعدادات منصتك بنجاح!','Platform settings saved successfully.') : t('تم حفظ الإعدادات. الرابط المخصص يحتاج التفعيل؛ استخدم رابط دخول سنترلي مؤقتًا.','Settings saved. The custom address needs activation; use the Centerly sign-in link for now.'), 'success');

        if (appInstance && typeof appInstance.navigateTo === 'function') {
          appInstance.platformBuilderState = {
            ...appInstance.platformBuilderState,
            settings: savedSettings,
            destination: res.destination || null,
            setupDraft: undefined,
          };
          appInstance.saveCache('platformBuilderState', appInstance.platformBuilderState);
          appInstance.renderMainContent();
          watchDestination();
        }
      } catch (err) {
        console.error('Save platform error:', err);
        notify(err?.message || t('حدث خطأ أثناء حفظ الإعدادات، يرجى المحاولة لاحقاً','Could not save settings. Please try again.'), 'error');
      } finally {
        isSaving = false;
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.innerHTML = originalText;
        }
      }
    }
  };
}
