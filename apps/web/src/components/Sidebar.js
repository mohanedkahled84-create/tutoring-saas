import {teacherPageTitles} from '../utils/teacherPageTitles.js?v=9.99.55';
import { getIcon } from '../utils/icons.js?v=9.99.55';
import { escapeHtml } from '../utils/escapeHtml.js?v=9.99.55';
import {getLocale,translate,translateSidebarRoute} from '../utils/locale.js?v=9.99.55';
import {isUserPro} from '../utils/proGating.js?v=9.99.55';

export function syncSidebarPlanBadges(user,billing){
  if(typeof document==='undefined' || !document.querySelectorAll)return;
  const included=isUserPro(user,billing),locale=getLocale();
  for(const route of document.querySelectorAll('.app-sidebar [data-pro-feature="true"]')){
    const badge=route.querySelector('.nav-pro-badge');
    if(included)badge?.remove();
    else if(!badge){const label=document.createElement('span');label.className='nav-pro-badge';label.textContent='PRO';route.querySelector('.nav-title')?.append(label);}
  }
  for(const label of document.querySelectorAll('.app-sidebar [data-pro-section="section.platform"],.app-sidebar [data-pro-section="section.smart"]'))label.textContent=translate(included?'section.platformIncluded':label.dataset.proSection,locale);
}

export function renderSidebar(currentRoute = 'sessions', user = {}, securityState = { hasPin: false, isUnlocked: true }, accessState = null, billing = null) {
  const locale=getLocale(), t=key=>translate(key,locale);
  const proIncluded=isUserPro(user,billing);
  const sectionKeys={'إدارة المنظومة (Centrly HQ)':'section.admin','منصتي والتعليم الذكي (تجربة المعلم PRO)':'section.smart','الرقابة والأمان العام':'section.security','تشغيل السنتر والقاعات':'section.centerOps','المدرسين وفريق العمل والطلاب':'section.centerTeam','الإدارة والماليات':'section.centerAdmin','العمليات اليومية للحصة':'section.daily','منظومة الكويزات والامتحانات':'section.quizzes','منصتي والتعليم الذكي (PRO)':'section.platform','إدارة الطلاب والمجاميع وفريق العمل':'section.roster','الأرباح والتقارير الأكاديمية':'section.reports','الإعدادات والاشتراك':'section.settings','متابعة الطلاب والتحصيل':'section.followup'};
  const compactTitles = {groups:'المجموعات',students:'الطلاب',sessions:'الحضور',homework:'الواجبات',materials:'المذكرات',quizzes:'درجات الكويزات','online-quizzes':'الكويزات الإلكترونية','paper-exams':'الامتحانات الورقية','platform-builder':'منصتي','video-lessons':'الفيديوهات',assistants:'المساعدون',dashboard:'لوحة المدرس'};
  const compactEnglishTitles = {
    'admin-dashboard':'Overview', 'admin-proofs':'Payment receipts', 'admin-tenants':'Teachers & centers',
    'announcement-admin':'Message templates', 'admin-support':'Support requests', 'whatsapp-inbox':'WhatsApp inbox',
    'admin-outreach':'Outreach', coupons:'Coupons', 'platform-builder':'My platform',
    'video-lessons':'Lesson videos', quizzes:'Quiz grades', announcements:'Messages', sessions:'Attendance',
    homework:'Homework', materials:'Materials', 'activity-logs':'Activity log',
    'center-sessions':'Live classes', 'center-dashboard':'Center overview', 'center-rooms':'Rooms & labs',
    'center-teachers':'Teachers', 'center-assistants':'Assistants', groups:'Groups', students:'Students',
    calendar:'Class schedule', 'student-cards':'Student cards', settings:'Settings', billing:'Subscription',
    support:'Help & support', 'online-quizzes':'Online quizzes', 'paper-exams':'Paper exams',
    assistants:'Assistants', dashboard:'Dashboard', reports:'Reports', 'risk-watchlist':'Risk alerts',
  };
  const isAdmin = user?.role === 'admin';
  const isCenterOwner = user?.role === 'center_owner' || user?.account_type === 'center';
  // Dedicated Executive Superadmin HQ Navigation (100% separate for the platform owner)
  const adminSections = [
    {
      category: 'إدارة المنظومة (Centrly HQ)',
      routes: [
        { id: 'admin-dashboard', title: 'لوحة الإحصائيات والأرباح', icon: 'dashboard' },
        { id: 'admin-proofs', title: 'مراجعة إيصالات الدفع', icon: 'billing' },
        { id: 'admin-tenants', title: 'المشتركين والمعلمين والسناتر', icon: 'teachers' },
        { id: 'announcement-admin', title: 'قوالب وتنبيهات الدراسة', icon: 'whatsapp' },
        { id: 'admin-support', title: 'طلبات دعم المشتركين', icon: 'info' },
        { id: 'whatsapp-inbox', title: 'محادثات الواتساب وحاسبة الأرباح', icon: 'whatsapp' },
        { id: 'admin-outreach', title: 'حملات التواصل (Outreach)', icon: 'whatsapp' },
        { id: 'coupons', title: 'أكواد الخصم والكوبونات', icon: 'billing' },
      ],
    },
    {
      category: 'منصتي والتعليم الذكي (تجربة المعلم PRO)',
      routes: [
        { id: 'platform-builder', title: 'إنشاء وتخصيص منصتك', icon: 'globe', isPro: true },
        { id: 'video-lessons', title: 'فيديوهات الشرح والحل', icon: 'video', isPro: true },
        { id: 'quizzes', title: 'الكويزات والامتحانات الشاملة', icon: 'reports', isPro: true },
        { id: 'sessions', title: 'بدء حصة ورصد الحضور', icon: 'sessions' },
        { id: 'homework', title: 'مراجعة وتصحيح الواجبات', icon: 'homework' },
        { id: 'materials', title: 'المذكرات والماتريال', icon: 'materials' },
      ],
    },
    {
      category: 'الرقابة والأمان العام',
      routes: [
        { id: 'activity-logs', title: 'سجل نشاطات المنصة', icon: 'activity' },
      ],
    },
  ];

  // Dedicated Center Navigation grouped logically by daily operations, academics, and administration
  const centerSections = [
    {
      category: 'تشغيل السنتر والقاعات',
      routes: [
        { id: 'center-sessions', title: 'الحصص والقاعات الجارية', icon: 'sessions' },
        { id: 'center-dashboard', title: 'لوحة السنتر والإيرادات', icon: 'center' },
        { id: 'center-rooms', title: 'القاعات والمختبرات', icon: 'rooms' },
      ],
    },
    {
      category: 'المدرسين وفريق العمل والطلاب',
      routes: [
        { id: 'center-teachers', title: 'المدرسين المعتمدين', icon: 'teachers' },
        { id: 'center-assistants', title: 'المساعدين وفريق الاستقبال', icon: 'assistants' },
        { id: 'groups', title: 'مجاميع السنتر الدراسية', icon: 'groups' },
        { id: 'students', title: 'دليل الطلاب والتسجيل', icon: 'students' },
        { id: 'calendar', title: 'جدول السنتر الشامل', icon: 'calendar' },
        { id: 'student-cards', title: 'طلب كروت طلاب السنتر', icon: 'cards' },
      ],
    },
    {
      category: 'الإدارة والماليات',
      routes: [
        { id: 'settings', title: 'الإعدادات', icon: 'gear' },
        { id: 'billing', title: 'الاشتراك', icon: 'billing' },
        { id: 'support', title: 'الدعم والمساعدة', icon: 'info' },
        { id: 'activity-logs', title: 'تسويات المدرسين والماليات', icon: 'billing' },
      ],
    },
  ];

  // Dedicated Teacher Navigation grouped strictly by operational priority:
  // 1. Daily in-class actions (Sessions, Manual Quiz Grades, Homework, Materials) - Basic tier
  // 2. Pro Platform & Smart LMS (Platform Builder, Video Lessons, Electronic Exams) - PRO tier
  // 3. Students & Classes management (Students, Groups, Calendar, Cards)
  // 4. Analytics & Financials (Earnings Dashboard, Reports, Risk Watchlist)
  // 5. Administration & Settings (Assistants, WhatsApp, Billing, Activity)
  const teacherDailyRoutes = [
    { id: 'announcements', title: teacherPageTitles.announcements, icon: 'whatsapp' },
    { id: 'sessions', title: teacherPageTitles.attendance, icon: 'sessions' },
    { id: 'homework', title: teacherPageTitles.homework, icon: 'homework' },
    { id: 'materials', title: teacherPageTitles.materials, icon: 'materials' },
  ];

  const teacherSections = [
    {
      category: 'العمليات اليومية للحصة',
      routes: teacherDailyRoutes,
    },
    {
      category: 'منظومة الكويزات والامتحانات',
      routes: [
        { id: 'online-quizzes', title: 'الكويزات الإلكترونية (أونلاين)', icon: 'edit', isPro:true },
        { id: 'paper-exams', title: 'الامتحانات الورقية وبابل شيت', icon: 'print', badge: 'قريباً' },
        { id: 'quizzes', title: teacherPageTitles.quizzes, icon: 'reports' },
      ],
    },
    ...([
      {
        category: 'منصتي والتعليم الذكي (PRO)',
        routes: [
          { id: 'platform-builder', title: 'إنشاء منصتك المستقلة', icon: 'globe', isPro: true },
          { id: 'video-lessons', title: 'فيديوهات الشرح والحل', icon: 'video', isPro: true },
        ],
      }
    ]),
    {
      category: 'إدارة الطلاب والمجاميع وفريق العمل',
      routes: [
        { id: 'students', title: teacherPageTitles.students, icon: 'students' },
        { id: 'groups', title: teacherPageTitles.groups, icon: 'groups' },
        { id: 'assistants', title: 'إدارة المساعدين (الأسستنت)', icon: 'assistants' },
        { id: 'calendar', title: teacherPageTitles.sessions, icon: 'calendar' },
        { id: 'student-cards', title: 'طلب كروت الطلاب', icon: 'cards' },
      ],
    },
    {
      category: 'الأرباح والتقارير الأكاديمية',
      routes: [
        { id: 'dashboard', title: 'لوحة المعلم والأرباح', icon: 'dashboard' },
        { id: 'reports', title: teacherPageTitles.reports, icon: 'reports' },
        { id: 'risk-watchlist', title: 'مؤشرات الخطر والإنذارات', icon: 'risk' },
      ],
    },
    {
      category: 'الإعدادات والاشتراك',
      routes: [
        { id: 'settings', title: 'الإعدادات', icon: 'gear' },
        { id: 'billing', title: 'الاشتراك', icon: 'billing' },
        { id: 'support', title: 'الدعم والمساعدة', icon: 'info' },
      ],
    },
  ];

  const baseSections = isCenterOwner ? centerSections : teacherSections;
  // When user is Admin, show ONLY the dedicated admin sections — zero teacher clutter!
  const sections = isAdmin ? adminSections : baseSections;
  if(accessState?.supplementalRoutes?.length)sections.push({category:'متابعة الطلاب والتحصيل',routes:accessState.supplementalRoutes});

  return `
    <aside class="app-sidebar" id="appSidebar">
      <div class="sidebar-header" style="position: relative; flex-shrink: 0; padding: 0.85rem 1rem; border-bottom: 1px solid var(--centrly-line); display: flex; align-items: center; gap: 0.65rem;">
        <div class="brand-logo-badge" style="background: #0f172a; border-radius: 6px; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 2px rgba(0,0,0,0.05); flex-shrink: 0;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 3L1 9L12 15L21 10.09V17H23V9M5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18Z" fill="#F59E0B"/>
            <path d="M12 15L3 10.09L12 5.18L21 10.09L12 15Z" fill="#FFFFFF" fill-opacity="0.95"/>
          </svg>
        </div>
        <div style="flex: 1; min-width: 0;">
          <div class="brand-name" style="font-size: 1.02rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 4px;">
            <span>${locale==='en'?'Centerly':'سنترلي'}</span>
            ${locale==='en'?'':'<span style="font-size: 0.72rem; font-weight: 600; color: #64748b;">| Centrly</span>'}
          </div>
          <div class="brand-tagline" style="font-size: 0.68rem; color: #64748b; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
            ${escapeHtml(t(isAdmin ? 'brand.admin' : (isCenterOwner ? 'brand.center' : 'brand.teacher')))}
          </div>
        </div>
        <button type="button" aria-label="${getLocale()==='en'?'Close menu':'إغلاق القائمة'}" class="mobile-close-btn" onclick="window.centrlyApp.toggleSidebar()" style="display: none; min-width:44px;min-height:44px;align-items:center;justify-content:center;background: transparent; border: none; cursor: pointer; color: var(--centrly-text); padding: 0.25rem;">
          ${getIcon('close', 20)}
        </button>
      </div>

      <nav class="sidebar-nav" style="padding: 0.5rem 0.6rem; overflow-y: auto; overflow-x: hidden; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; touch-action: pan-y; flex: 1 1 0%; min-height: 0;">
        ${sections.map((sec, secIdx) => `
          <div class="sidebar-section" style="${secIdx > 0 ? 'margin-top: 0.85rem; padding-top: 0.65rem; border-top: 1px solid #f1f5f9;' : ''}">
            <div style="font-size: 0.68rem; font-weight: 800; color: #94a3b8; padding: 0.3rem 0.6rem; display: flex; align-items: center; justify-content: space-between; letter-spacing: 0.02em;">
              <span data-pro-section="${sectionKeys[sec.category] || ''}">${escapeHtml(proIncluded && ['section.platform','section.smart'].includes(sectionKeys[sec.category]) ? t('section.platformIncluded') : sectionKeys[sec.category] ? t(sectionKeys[sec.category]) : sec.category)}</span>
            </div>
            
            <div style="display: flex; flex-direction: column; gap: 2px; margin-top: 2px;">
              ${sec.routes.map(r => {
                const isLocked = accessState?.canNavigate ? !accessState.canNavigate(r.id) : false;
                const isActive = !isLocked && currentRoute === r.id;
                return `
                  <button type="button" data-route="${r.id}" data-pro-feature="${Boolean(r.isPro)}" aria-label="${escapeHtml(translateSidebarRoute(r.id,r.title,locale))}" class="nav-link ${isActive ? 'active' : ''} ${isLocked?'nav-locked':''}" ${isLocked?`disabled aria-disabled="true" title="${escapeHtml(t('nav.locked'))}"`:`onclick="window.centrlyApp.navigate('${r.id}')"`} ${isActive?'aria-current="page"':''}
                    style="position: relative; display: flex; align-items: center; gap: 0.65rem; border-radius: 6px; padding: 0.48rem 0.7rem; border: none; width: 100%; cursor: pointer; text-align: start; transition: all 0.12s ease;">
                    <span class="nav-icon" style="display: inline-flex; align-items: center; justify-content: center;">
                      ${getIcon(r.icon, 16, 'currentColor')}
                    </span>
                    <span class="nav-title" style="font-size: 0.82rem; flex: 1; display: flex; align-items: center; justify-content: space-between;">
                      <span>${escapeHtml(locale==='en' ? (compactEnglishTitles[r.id] || translateSidebarRoute(r.id,r.title,locale)) : (compactTitles[r.id] || r.title))}</span>
                      ${isLocked?`<span class="nav-lock" aria-label="${escapeHtml(t('nav.lockedBadge'))}">${getIcon('lock',14)}</span>`:''}
                      ${r.isPro && !proIncluded ? '<span class="nav-pro-badge">PRO</span>' : ''}
                      ${r.badge ? `<span style="background: ${isActive ? '#1e293b' : '#f1f5f9'}; color: ${isActive ? '#f8fafc' : '#64748b'}; border: 1px solid ${isActive ? '#334155' : '#e2e8f0'}; font-size: 0.62rem; font-weight: 700; padding: 1px 6px; border-radius: 4px;">${escapeHtml(locale==='en' && r.badge==='قريباً'?'Coming soon':r.badge)}</span>` : ''}
                    </span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </nav>

      <div class="sidebar-footer" style="padding: 0.85rem 1rem; border-top: 1px solid var(--centrly-line); flex-shrink: 0; background: var(--centrly-white);">
        <button class="btn btn-secondary btn-sm" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 0.5rem;" onclick="window.centrlyApp.promptLogout()">
          ${getIcon('close', 16)}
          <span>${escapeHtml(t('nav.logout'))}</span>
        </button>
      </div>
    </aside>
  `;
}
