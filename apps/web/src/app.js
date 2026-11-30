import {renderOnlineQuizPreview} from './components/OnlineQuizPreview.js?v=9.99.56';
import {t as uiText,html,markup,renderSystemText} from './i18n/index.js?v=9.99.56';
import {renderAdminShell,renderAdminPage,registerAdminWorkspaceActions,adminRoutePath,adminPathRoute,ADMIN_ROUTES} from './components/AdminWorkspace.js?v=9.99.56';
import {renderRouteSkeleton} from './components/RouteSkeleton.js?v=9.99.56';
import {renderSubscriptionExpiredView} from './components/SubscriptionExpiredView.js?v=9.99.56';
import {applyLocale,getLocale} from './utils/locale.js?v=9.99.56';
import {portalCairoClock} from './utils/portalClock.js?v=9.99.56';
import { assistantPay } from "./utils/assistantPay.js?v=9.99.56";
import { authService } from './services/auth.js?v=9.99.56';
import { request, API_BASE_URL, isJwtExpired } from './services/api.js?v=9.99.56';
import { renderSidebar, syncSidebarPlanBadges } from './components/Sidebar.js?v=9.99.56';
import { renderNavbar, renderNavLiveBadgeHtml } from './components/Navbar.js?v=9.99.56';
import { renderAuthScreens, renderEmailVerificationScreen, registerAuthActions } from './components/AuthScreens.js?v=9.99.56';
import { renderOnboardingWizard, registerOnboardingActions } from './components/OnboardingWizard.js?v=9.99.56';
import { renderUnifiedPortalLoginView, registerUnifiedPortalActions } from './components/UnifiedPortalLoginView.js?v=9.99.56';
import { renderLandingView, registerLandingActions } from './components/LandingView.js?v=9.99.56';
import { mountPhoneVerification } from './components/PhoneVerification.js?v=9.99.56';
import { renderTeacherPlatformPreview, initTeacherPlatformPreviewCarousel } from './components/TeacherPlatformPreview.js?v=9.99.56';
import { renderVideoLessonsPreview } from './components/VideoLessonsPreview.js?v=9.99.56';
import { getIcon } from './utils/icons.js?v=9.99.56';
import { escapeHtml } from './utils/escapeHtml.js?v=9.99.56';
import { playBeep, unlockAudio } from './utils/beepAudio.js?v=9.99.56';
import { normalizeDigits } from './utils/normalizeDigits.js?v=9.99.56';

let renderTeacherDashboard, renderTeacherCalendar, renderSessionsView, renderStudentsView, renderGroupsView, renderMessageLogsView, renderHomeworkReviewView, renderCenterOwnerDashboard, renderStudentReportsView, renderRiskWatchlistView, renderBillingView, renderWhatsAppSettingsView, renderStudentCardsView, renderTeacherQuizzesView, renderCenterSessionsView, renderCenterTeachersView, renderCenterAssistantsView, renderCenterRoomsView, renderCenterSettlementsView, renderMaterialsView, renderTeacherAssistantsView, renderBusinessOwnerDashboard, renderAdminPaymentProofsView, renderAdminTenantsView, renderAdminOutreachView, renderTeacherSettingsView, renderCouponsView, renderWhatsAppCenterView, renderVideoLessonsView, renderTeacherPlatformBuilderView,renderSupportView,renderAnnouncementsView,renderAnnouncementAdminView;

export function mergePrefetchedBilling(previous, summary) { return {...(previous || {}),...summary,...(previous?.commercial ? {commercial:previous.commercial} : {})}; }

export class CentrlyApp {
  isPlatformAdmin(user = this.user) {
    if (!user) return false;
    return user.role === 'admin';
  }

  constructor(delegation = null) {
    this.delegation = delegation;
    this.user = delegation?.user || authService.getUser();
    const isAdmin = this.isPlatformAdmin(this.user);
    const isCenter = this.user?.role === 'center_owner' || this.user?.account_type === 'center';
    this.currentRoute = isAdmin ? 'admin-dashboard' : (isCenter ? 'center-dashboard' : 'dashboard');
    this.giftCodes = [];
    this.whatsappInboxData = null;
    this.whatsappActiveTab = 'inbox';
    this.whatsappFilter = 'ALL';
    this.adminOverviewData = null;
    this.adminProofsData = null;
    this.adminProofsFilter = 'pending';
    this.adminTenantsData = null;
    this.adminTenantsFilter = 'all';
    this.adminTenantsSearchQuery = '';
    this.adminOutreachData = null;
    this.adminOutreachFilter = 'all';
    this.adminOutreachSearchQuery = '';
    this.centerDashboardState = {
      activeTab: 'teachers',
      period: new Date().toISOString().slice(0, 7),
      rollup: null,
      rooms: [],
      conflictCheckResult: null,
      frontDeskScanResult: null,
      generatedInvite: null,
    };
    this.centerTeachers = [];
    this.centerRooms = [];
    this.centerAssistants = [];
    this.centerSessionsState = {
      activeSessions: [],
      upcomingSessions: [],
      scanResult: null,
    };
    this.quizzesState = {
      selectedGroupId: '',
      currentQuizNumber: 1,
      groupQuizzes: {},
      groupScores: {},
      groupNotes: {},
      groupDeliveryStatus: {},
      groupCurrentQuiz: {},
      quizzes: [],
      scoresMap: {},
      notesMap: {},
    };
    this.studentsLoading = false;
    this.onboardingStep = 1;
    this.onboardingState = {
      groupName: '',
      sessionPrice: 100,
      students: [],
      homeworkSubmission: 'in_session',
      autoNotification: true,
    };
    this.sessionState = {
      id: null,
      status: 'scheduled',
      group: null,
      attendanceList: [],
      financials: {
        totalRevenue: 0,
        attendeeCount: 0,
        absentCount: 0,
        exemptCount: 0,
        makeupCount: 0,
      },
    };
    this.messageLogs = [];
    this.students = [];
    this.groups = [];
    this.dashboardData = null;
    this.platformBuilderState = null;
    this.calendarSessions = [];
    this.calendarState = {
      view: 'week',
      selectedGroup: 'all',
      dateLabel: 'جدول الحصص والتقويم الأسبوعي',
      weekOffset: 0,
      sessions: [],
      groups: [],
    };
    this.reportsState = {
      activeTab: 'academic',
      period: { month: new Date().getMonth() + 1, year: new Date().getFullYear() },
      leaderboard: [],
      groups: [],
      assistants: [],
      students: [],
      selectedGroupId: '',
      searchQuery: '',
      total_students: 0,
      average_attendance_rate: 0,
      average_score: 0,
      isSubmittingBulk: false,
    };
    this.watchlistData = [];
    this.billingState = null;
    this.billingCycle = 'monthly';
    this.whatsappState = null;
    this.routeErrors = {};
    this.materials = [];
    this.materialsGroupId = 'all';
    this.teacherAssistants = [];
    this.hasSecurityPin = false;
    this.isFinancialUnlocked = true;
    try { localStorage.removeItem('centrly_financial_pin'); localStorage.removeItem('centrly_has_security_pin'); } catch (_) {}
    this.hideFinancialNumbers = false;
    this.routeLoadingState = {};
    this.dataLoadedState = {};
    this.settingsState = { activeTab: 'profile', barcodeAudio: true };
    this.currentTheme = 'light';
    if (!delegation) this.restoreCachedData();
    this.initTheme();
    registerOnboardingActions(this);
    registerAuthActions(this);
    registerLandingActions(this);
    registerUnifiedPortalActions(this);
  }

  async ensureWorkspaceModules() {
    if (this.workspaceReady) return;
    if (!this.workspaceModulesPromise) {
      this.workspaceModulesPromise = import('./workspace.js?v=9.99.56').then(module => {
        ({ renderTeacherDashboard, renderTeacherCalendar, renderSessionsView, renderStudentsView, renderGroupsView, renderMessageLogsView, renderHomeworkReviewView, renderCenterOwnerDashboard, renderStudentReportsView, renderRiskWatchlistView, renderBillingView, renderWhatsAppSettingsView, renderStudentCardsView, renderTeacherQuizzesView, renderCenterSessionsView, renderCenterTeachersView, renderCenterAssistantsView, renderCenterRoomsView, renderCenterSettlementsView, renderMaterialsView, renderTeacherAssistantsView, renderBusinessOwnerDashboard, renderAdminPaymentProofsView, renderAdminTenantsView, renderAdminOutreachView, renderTeacherSettingsView, renderCouponsView, renderWhatsAppCenterView, renderVideoLessonsView, renderTeacherPlatformBuilderView,renderSupportView,renderAnnouncementsView,renderAnnouncementAdminView } = module);
        module.registerWorkspaceActions(this);
        registerAdminWorkspaceActions(this);
        this.workspaceReady = true;
      }).catch(error => {
        this.workspaceModulesPromise = null;
        throw error;
      });
    }
    return this.workspaceModulesPromise;
  }

  renderWorkspaceLoadError() {
    window.__centrlyLoaded = true;
    const target = this.getAppEl();
    if (target) target.innerHTML = html`<main dir="rtl" style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:1.5rem;background:var(--centrly-surface)">
      <section class="card" role="alert" style="max-width:440px;width:100%;padding:2rem;box-shadow:var(--shadow-lg)">
        <h1 style="font-size:1.5rem">تعذر تحميل الصفحة</h1>
        <p>تأكد من الاتصال بالإنترنت، ثم اضغط إعادة المحاولة.</p>
        <button class="btn btn-primary" style="min-height:44px" onclick="window.location.reload()">إعادة المحاولة</button>
      </section></main>`;
  }

  initTheme() {
    this.currentTheme = 'light';
    try {
      localStorage.removeItem('centrly_theme');
    } catch (_) {}
    if (typeof document !== 'undefined') {
      document.documentElement.removeAttribute('data-theme');
      document.documentElement.setAttribute('data-theme', 'light');
    }
  }

  setTheme(theme = 'light') {
    this.currentTheme = 'light';
    if (typeof document !== 'undefined') {
      document.documentElement.removeAttribute('data-theme');
      document.documentElement.setAttribute('data-theme', 'light');
    }
    try {
      localStorage.removeItem('centrly_theme');
    } catch (_) {}
  }

  toggleTheme() {
    this.setTheme('light');
  }

  getCachePrefix() {
    if (this.delegation) return null;
    const user = this.user || authService.getUser();
    if (!user || !user.id) return null;
    const tenantId = user.tenant_id || user.id;
    return `centrly_cache_${tenantId}_`;
  }

  getStorageKey(key) {
    return this.delegation ? `centrly:assistant:${this.user.tenant_id}:${this.delegation.actor.id}:${key}` : key;
  }

  purgeLegacyCaches() {
    try {
      if (typeof localStorage === 'undefined') return;
      const legacyKeys = [
        'centrly_cache_students',
        'centrly_cache_groups',
        'centrly_cache_dashboardData',
        'centrly_cache_billingState',
        'centrly_cache_materials',
        'centrly_cache_teacherAssistants',
        'centrly_cache_centerTeachers',
        'centrly_cache_centerAssistants',
        'centrly_cache_centerRooms',
      ];
      legacyKeys.forEach(k => localStorage.removeItem(k));
    } catch (_) {}
  }

  resetTenantState() {
    this.adminOverviewData=null;this.adminProofsData=null;this.adminTenantsData=null;this.adminOutreachData=null;
    this.whatsappInboxData=null;this.whatsappSelectedTenant=null;this.hqChatKey=null;this.hqChatDrafts={};
    this._hqInboxRequest=(this._hqInboxRequest||0)+1;this.hqCustomerQuery='';this.hqCustomerFilter='all';this.hqLeadQuery='';this.hqLeadFilter='all';this.hqLeadSource='centerly';this.hqProofTenant=null;this.hqProofFilter='pending';this.hqChatQuery='';this.hqChatFilter='all';
    this._stopDeletionVerification?.();this._stopDeletionVerification=null;this._deletionIntent=null;this._deletionReceipt=null;
    if(typeof document!=='undefined')this.closeModal();
    this.announcementAdminData=null;this._announcementAdminBusy=false;this._announcementReviewId=null;this._announcementDefinitionSeed=null;
    this.announcementsData=null;this._announcement=null;this._announcementPreview=null;this._announcementTypeRequestId=null;this._announcementBusy=false;
    this.supportData=null;this._supportTicketId=null;this._supportRequestId=null;this._supportReplyId=null;
    this.settingsState={activeTab:'profile',barcodeAudio:true};this._academicYears=null;this._academicYearDraft=null;this._groupAssignmentMaterial=null;this._materialCopyId=null;this._studentTransfer=null;this._classroomArchive=null;
    this.students = [];
    this.groups = [];
    this.dashboardData = null;
    this.calendarSessions = [];
    this.calendarState = {
      view: 'week',
      selectedGroup: 'all',
      dateLabel: 'جدول الحصص والتقويم الأسبوعي',
      weekOffset: 0,
      sessions: [],
      groups: [],
    };
    this.reportsState = {
      activeTab: 'academic',
      period: { month: new Date().getMonth() + 1, year: new Date().getFullYear() },
      leaderboard: [],
      groups: [],
      assistants: [],
      students: [],
      selectedGroupId: '',
      searchQuery: '',
      total_students: 0,
      average_attendance_rate: 0,
      average_score: 0,
      isSubmittingBulk: false,
    };
    this.watchlistData = [];
    this.billingState = null;
    this.whatsappState = null;
    this.routeErrors = {};
    this.materials = [];
    this.teacherAssistants = [];
    this.routeLoadingState = {};
    this.dataLoadedState = {};
    this.centerTeachers = [];
    this.centerAssistants = [];
    this.centerRooms = [];
  }

  saveCache(key, data) {
    try {
      const prefix = this.getCachePrefix();
      if (!prefix) return;
      localStorage.setItem(`${prefix}${key}`, JSON.stringify({ v: '9.98.0', ts: Date.now(), data }));
    } catch (_) {}
  }

  loadCache(key, defaultValue = null) {
    try {
      const prefix = this.getCachePrefix();
      if (!prefix) return defaultValue;
      const raw = localStorage.getItem(`${prefix}${key}`);
      if (!raw) return defaultValue;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.v === '9.98.0' && Number.isFinite(parsed.ts) && (Date.now() - parsed.ts) < 2 * 60 * 60 * 1000) {
        return parsed.data !== undefined ? parsed.data : defaultValue;
      }
      localStorage.removeItem(`${prefix}${key}`);
      return defaultValue;
    } catch (_) {
      return defaultValue;
    }
  }

  restoreCachedData() {
    try {
      this.purgeLegacyCaches();
      const prefix = this.getCachePrefix();
      if (!prefix) {
        this.resetTenantState();
        return;
      }
      const cachedPlatform = this.loadCache('platformBuilderState', null);
      if (cachedPlatform) {
        // A cached address is not proof that its domain is still verified.
        this.platformBuilderState = {...cachedPlatform,destination:null};
      }
      const cachedGroups = this.loadCache('groups', null);
      if (cachedGroups && Array.isArray(cachedGroups) && cachedGroups.length > 0) {
        this.groups = cachedGroups;
      }
      const cachedStudents = this.loadCache('students', null);
      if (cachedStudents && Array.isArray(cachedStudents) && cachedStudents.length > 0) {
        this.students = cachedStudents;
      }
      const cachedDashboard = this.loadCache('dashboardData', null);
      if (cachedDashboard) {
        this.dashboardData = cachedDashboard;
      }
      const cachedAdminOverview = this.loadCache('adminOverviewData', null);
      if (cachedAdminOverview && Array.isArray(cachedAdminOverview.activation_radar) && cachedAdminOverview.activation_radar.length > 0) {
        this.adminOverviewData = cachedAdminOverview;
      }
      const cachedBilling = this.loadCache('billingState', null);
      if (cachedBilling && cachedBilling.commercial) {
        this.billingState = cachedBilling;
      }
      const cachedMaterials = this.loadCache('materials', null);
      if (cachedMaterials && Array.isArray(cachedMaterials)) {
        this.materials = cachedMaterials;
      }
      const cachedAssistants = this.loadCache('teacherAssistants', null);
      if (cachedAssistants && Array.isArray(cachedAssistants)) {
        this.teacherAssistants = cachedAssistants;
      }
    } catch (_) {}
  }

  hasRouteData(route) {
    // An empty result is still loaded data. Failed requests stay retryable.
    if (['students','groups','materials','video-lessons','assistants','calendar'].includes(route) && this.dataLoadedState?.[route] && !this.routeErrors?.[route]) return true;
    switch (route) {
      case 'admin-dashboard':
        return Boolean(this.adminOverviewData && Array.isArray(this.adminOverviewData.activation_radar));
      case 'admin-proofs':
        return Boolean(this.adminProofsData && Array.isArray(this.adminProofsData.payment_proofs));
      case 'admin-tenants':
        return Boolean(this.adminTenantsData && Array.isArray(this.adminTenantsData.tenants));
      case 'admin-outreach':
        return Boolean(this.adminOutreachData);
      case 'whatsapp-inbox':
        return Boolean(this.whatsappInboxData);
      case 'dashboard':
      case 'teacher-dashboard':
        return Boolean(this.dashboardData);
      case 'students':
        return Boolean(Array.isArray(this.students) && this.students.length > 0);
      case 'groups':
        return Boolean(Array.isArray(this.groups) && this.groups.length > 0);
      case 'sessions':
        return Boolean(this.sessionState?.id || (Array.isArray(this.groups) && this.groups.length > 0));
      case 'quizzes':
      case 'online-quizzes':
      case 'paper-exams':
        return Boolean(Array.isArray(this.groups) && this.groups.length > 0);
      case 'homework':
        return Boolean(this.homeworkState?.assignments);
      case 'risk-watchlist':
        return Boolean(Array.isArray(this.watchlistData));
      case 'reports':
        return Boolean(this.reportsState?.leaderboard);
      case 'billing':
        return Boolean(this.billingState?.commercial);
      case 'settings':
        return Boolean(this.billingState);
      case 'materials':
      case 'video-lessons':
        return Boolean(this.materials && this.materials.length > 0);
      case 'platform-builder':
        return Boolean(this.platformBuilderState);
      case 'assistants':
        return Boolean(this.teacherAssistants && this.teacherAssistants.length > 0);
      case 'student-cards':
        return Boolean(this.students && this.students.length > 0);
      case 'calendar':
        return Boolean(this.calendarSessions && this.calendarSessions.length > 0);
      case 'center-dashboard':
        return Boolean(this.centerDashboardState?.rollup);
      default:
        return false;
    }
  }

  startProgressBar() {
    let bar = document.getElementById('centrlyProgressBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'centrlyProgressBar';
      bar.className = 'top-progress-bar';
      document.body.appendChild(bar);
    }
    bar.classList.add('active');
    bar.style.width = '30%';
    if (this._progressTimer) clearTimeout(this._progressTimer);
    this._progressTimer = setTimeout(() => {
      if (bar.classList.contains('active')) {
        bar.style.width = '70%';
      }
    }, 200);
  }

  finishProgressBar() {
    const bar = document.getElementById('centrlyProgressBar');
    if (!bar) return;
    if (this._progressTimer) clearTimeout(this._progressTimer);
    bar.style.width = '100%';
    setTimeout(() => {
      bar.classList.remove('active');
      bar.style.width = '0%';
    }, 250);
  }

  buildAdminOverviewData(overviewRaw, proofsRaw, tenantsRaw) {
    const overview = overviewRaw?.metrics || overviewRaw || {};
    const proofs = proofsRaw?.payment_proofs || [];
    const allTenants = tenantsRaw?.tenants || [];
    
    // Completely exclude archived / soft-deleted test teachers from calculations, radar, and KPIs
    const tenants = allTenants.filter(t => !t.deleted_at && t.subscription_status !== 'archived');
    
    const pendingProofs = proofs.filter(p => p.status === 'pending');
    const approvedProofs = proofs.filter(p => p.status === 'approved');
    const activeCount = tenants.filter(t => t.subscription_status === 'active').length;
    const trialCount = tenants.filter(t => t.subscription_status === 'trial').length;
    const expiredCount = tenants.filter(t => ['expired', 'past_due', 'deactivated'].includes(t.subscription_status)).length;

    // 1. Real Cash Collected (All-time from approved payment proofs)
    const totalCollectedEgp = approvedProofs.reduce((sum, p) => sum + Number(p.amount || 0), 0);

    // 2. This Month Collected Cash & New Clients
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();

    const thisMonthApprovedProofs = approvedProofs.filter(p => {
      const d = new Date(p.reviewed_at || p.created_at);
      return d.getFullYear() === curYear && d.getMonth() === curMonth;
    });
    const thisMonthCollectedEgp = thisMonthApprovedProofs.reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const thisMonthNewTenants = tenants.filter(t => {
      if (!t.created_at) return false;
      const d = new Date(t.created_at);
      return d.getFullYear() === curYear && d.getMonth() === curMonth;
    });
    const newClientsThisMonth = thisMonthNewTenants.length;

    // 3. Expected Next Month Normalized MRR (Restores regular plan prices after discounts)
    let expectedNextMonthMrr = 0;
    tenants.filter(t => t.subscription_status === 'active').forEach(t => {
      if (t.commercial) { expectedNextMonthMrr += Number(t.commercial.recurring_piasters || 0) / 100; return; }
      const tier = (t.subscription_tier || '').toLowerCase();
      const limit = Number(t.students_limit || t.settings?.students_limit || 0);
      const planName = (t.plan_name || t.settings?.plan_name || '').toLowerCase();
      if (limit >= 1500 || tier === 'pro' || planName.includes('1500')) {
        expectedNextMonthMrr += 1399;
      } else if (limit >= 750 || tier === 'growth' || planName.includes('750')) {
        expectedNextMonthMrr += 899;
      } else {
        expectedNextMonthMrr += 499;
      }
    });

    // 4. Onboarding & Activation Radar for New Clients
    const activationRadar = tenants.map(t => {
      const studentCount = Number(t.students_count || 0);
      let stage = 'no_students';
      let stageLabel = 'سجل ولم يضف طلاب بعد';
      let stageColor = '#f59e0b';
      if (studentCount > 0) {
        stage = 'has_students';
        stageLabel = `أضاف ${studentCount} طالب ⏳`;
        stageColor = '#2563eb';
      }
      return {
        ...t,
        studentCount,
        stage,
        stageLabel,
        stageColor,
      };
    });

    return {
      overview: {
        total_tenants: tenants.length || overview.total_tenants || 0,
        active_tenants: activeCount || overview.active_tenants || 0,
        trial_tenants: trialCount || overview.trial_tenants || 0,
        expired_tenants: expiredCount,
        total_collected_egp: totalCollectedEgp,
        approved_proofs_count: approvedProofs.length,
        this_month_collected_egp: thisMonthCollectedEgp,
        new_clients_this_month: newClientsThisMonth,
        expected_next_month_mrr: expectedNextMonthMrr,
        total_students: overview.total_students || 0,
        total_sessions: overview.total_sessions || 0,
        whatsapp: overview.whatsapp || { total_sent: 0, total_failed: 0, estimated_cost_egp: 0, status: 'active' },
      },
      subscription_breakdown: {
        active: activeCount,
        trial: trialCount,
        pending_verification: pendingProofs.length,
        expired: expiredCount,
      },
      pending_proofs: pendingProofs,
      activation_radar: activationRadar,
      recent_signups: tenants.slice(0, 5),
      at_risk_tenants: tenants.filter(t => t.subscription_status === 'trial').slice(0, 5).map(t => ({
        tenant_id: t.id,
        tenant_name: t.name,
        details: `تنتهي التجربة في: ${t.trial_ends_at ? new Date(t.trial_ends_at).toLocaleDateString('ar-EG') : 'قريباً'}`,
      })),
    };
  }

  async prefetchCoreData() {
    if (!authService.isAuthenticated()) return;
    const isAdmin = this.user?.role === 'admin';
    if (isAdmin) {
      try {
        const [ovRes, proofsRes, tenantsRes] = await Promise.all([
          request('/admin/overview').catch(() => null),
          request('/admin/payment-proofs').catch(() => null),
          request('/admin/tenants').catch(() => null),
        ]);
        if (ovRes || proofsRes || tenantsRes) {
          this.adminOverviewData = this.buildAdminOverviewData(ovRes, proofsRes, tenantsRes);
          if (proofsRes) this.adminProofsData = proofsRes;
          if (tenantsRes) this.adminTenantsData = tenantsRes;
          this.saveCache('adminOverviewData', this.adminOverviewData);
          if (['admin-dashboard', 'admin-proofs', 'admin-tenants', 'admin-outreach'].includes(this.currentRoute)) {
            this.renderMainContent();
          }
        }
      } catch (_) {}
      return;
    }

    try {
      const [studRes, grpRes, billingRes] = await Promise.all([
        request('/students').catch(() => null),
        request('/groups').catch(() => null),
        request('/billing/status').catch(() => null),
      ]);
      if (studRes) {
        this.students = Array.isArray(studRes) ? studRes : (studRes.students || []);
        this.saveCache('students', this.students);
        this.dataLoadedState['students'] = true;
      }
      if (grpRes) {
        this.groups = Array.isArray(grpRes) ? grpRes : (grpRes.groups || []);
        this.saveCache('groups', this.groups);
        this.dataLoadedState['groups'] = true;
      }
      if (billingRes) {
        this.billingState = mergePrefetchedBilling(this.billingState,billingRes);
        this.saveCache('billingState', this.billingState);
        this.dataLoadedState['billing'] = true;
      }
    } catch (_) {}
  }

  async init() {
    if(['terms','privacy'].includes(new URLSearchParams(location.search).get('policy'))){this.renderLanding();return;}
    this.setupModalKeyboardShortcuts();

    // Prevent accidental mouse wheel number changes across all number inputs
    document.addEventListener('wheel', () => {
      if (document.activeElement && document.activeElement.type === 'number') {
        document.activeElement.blur();
      }
    }, { passive: true });

    // Offline / Online network listeners for resilient attendance recording
    window.addEventListener('online', () => {
      this.showToast(uiText('عادت شبكة الإنترنت! جاري مزامنة الحضور المسجل مع السيرفر...'), 'info');
      if (typeof this.flushOfflineAttendanceQueue === 'function') this.flushOfflineAttendanceQueue();
      if (this.sessionState?.id && this.sessionState.status === 'in_progress') {
        this.pollLiveSessionUpdates();
      }
      if (this.currentRoute === 'sessions') {
        this.renderMainContent();
      }
    });

    window.addEventListener('offline', () => {
      this.showToast(uiText('انقطع اتصال الإنترنت. تم تفعيل وضع عدم الاتصال (Offline Mode) تلقائياً، يمكنك الاستمرار في رصد الحضور وسيتم حفظه بأمان.'), 'warning');
      if (this.currentRoute === 'sessions') {
        this.renderMainContent();
      }
    });

    // Browser Back/Forward history navigation
    window.addEventListener('popstate', () => {
      const p = new URLSearchParams(window.location.search);
      const r = p.get('route');
      const target = r || (this.isPlatformAdmin(this.user) ? 'admin-dashboard' : (this.user?.role === 'center_owner' || this.user?.account_type === 'center' ? 'center-dashboard' : 'dashboard'));
      if (target && target !== this.currentRoute) {
        this.navigate(target);
      }
    });

    // Cross-origin arrival: remove the one-time fragment before any asynchronous work.
    const handoff = new URLSearchParams(window.location.hash.slice(1)).get('handoff');
    if (window.location.pathname === '/portal-entry' && handoff) {
      window.history.replaceState(null, '', '/portal-entry');
      try {
        const arrival = await request('/public/portal/handoff', { method: 'POST', body: { ticket: handoff } });
        if (!arrival?.token || !['parent', 'student'].includes(arrival.role)) throw new Error('تعذر إكمال الانتقال');
        // A shared device must not briefly hydrate another pupil from the old platform cache.
        for (const key of Object.keys(localStorage)) {
          if (key.startsWith('centrly_cached_') || ['portal_student', 'portal_student_code', 'centrly_platform_content', 'centrly_materials'].includes(key)) localStorage.removeItem(key);
        }
        localStorage.removeItem('centrly_explicit_logout');
        localStorage.setItem('centrly_portal_token', arrival.token);
        localStorage.setItem('centrly_portal_role', arrival.role);
        sessionStorage.setItem('centrly_portal_token', arrival.token);
        sessionStorage.setItem('centrly_portal_role', arrival.role);
        // Consumption already verified the current destination. Reuse that answer for this render.
        window.__centrlyPortalArrival = { ...arrival, origin: window.location.origin };
        if (arrival.role === 'student' && arrival.presentation) window.location.replace('/dashboard');
        else if (arrival.role === 'student') await this.loadStudentPortal(arrival.token);
        else await this.loadParentPortal(arrival.token);
      } catch (error) { this.renderPortalLogin(error?.message || 'افتح رابط المتابعة الأصلي مجددًا'); }
      return;
    }

    // Check if Short Portal URL is present (/p/:code or /s/:code or /p:code or /s:code or ?s=:code or ?p=:code)
    const urlParams = new URLSearchParams(window.location.search);
    const pathname = (window.location.pathname || '').trim();
    const shortMatch = pathname.match(/^\/([ps])\/([a-zA-Z0-9_-]+)$/i) || pathname.match(/^\/([ps])([ps]?[a-f0-9]{8})$/i);
    const queryShortCode = urlParams.get('s') || urlParams.get('p');
    const queryShortType = urlParams.get('s') ? 's' : (urlParams.get('p') ? 'p' : null);

    const resolvedShortCode = shortMatch ? shortMatch[2] : queryShortCode;
    const resolvedShortType = shortMatch ? shortMatch[1].toLowerCase() : queryShortType;

    if (resolvedShortCode) {
      try {
        const queryCode = (resolvedShortCode.startsWith('p') || resolvedShortCode.startsWith('s'))
          ? resolvedShortCode
          : `${resolvedShortType || 'p'}${resolvedShortCode}`;
        const shortData = await request(`/public/short-links/${encodeURIComponent(queryCode)}`);
        if (shortData && shortData.token) {
          if (shortData.portal_type === 'student' || resolvedShortType === 's') {
            await this.loadStudentPortal(shortData.token);
          } else {
            await this.loadParentPortal(shortData.token);
          }
          return;
        }
      } catch (err) {
        console.warn('Could not resolve short portal link:', err);
      }
    }

    // Check if Portal token is present in URL (Student vs Parent Portal)
    const portalToken = urlParams.get('token');
    const portalType = urlParams.get('portal');
    const explicitRoleParam = urlParams.get('role');
    if (portalToken) {
      if (portalType === 'student' || explicitRoleParam === 'student') {
        await this.loadStudentPortal(portalToken);
      } else {
        await this.loadParentPortal(portalToken);
      }
      return;
    }

    // DEV-PORTAL: Unified Portal Route (/portal, ?view=portal, teacher subdomain, or teacher path)
    const cleanPath = (window.location.pathname || '').trim().replace(/\/+$/, '');
    const currentHost = (window.location.hostname || '').toLowerCase();

    // Check if accessed via teacher subdomain (e.g. mr-omar.centerly-eg.com)
    let detectedTeacherSubdomain = null;
    const teacherHostMatch = currentHost.match(/^([a-z0-9-]+)\.(?:centerly-eg\.com|centrly\.app)$/i);
    if (teacherHostMatch && !['www', 'app', 'admin', 'api', 'dev', 'mail', 'centrly-platform'].includes(teacherHostMatch[1])) {
      detectedTeacherSubdomain = teacherHostMatch[1];
    }

    // Or check if accessed via path (e.g. /mr-omar, /mr-omar/dashboard)
    const pathSegments = cleanPath.split('/').filter(Boolean);
    if (!detectedTeacherSubdomain && pathSegments.length > 0) {
      const seg0 = pathSegments[0].toLowerCase();
      if (seg0 === 'mr-omar' || seg0.startsWith('mr-')) {
        detectedTeacherSubdomain = seg0;
      }
    }

    if (detectedTeacherSubdomain) {
      window.__teacherSubdomain = detectedTeacherSubdomain;
    }

    const isPortalRoute = cleanPath === '/portal' || cleanPath === '/portal-entry' ||
                          urlParams.get('view') === 'portal' || 
                          (urlParams.get('portal') === 'login' && !portalToken) ||
                          Boolean(detectedTeacherSubdomain);

    if (isPortalRoute) {
      const cachedPortalToken = (typeof localStorage !== 'undefined' && localStorage.getItem('centrly_portal_token')) ||
                                (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('centrly_portal_token'));
      const cachedPortalRole = (typeof localStorage !== 'undefined' && localStorage.getItem('centrly_portal_role')) ||
                               (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('centrly_portal_role'));

      if (cachedPortalToken) {
        const effectiveRole = (explicitRoleParam === 'parent' || explicitRoleParam === 'student')
          ? explicitRoleParam
          : (cachedPortalRole || 'parent');

        try {
          if (window.history && window.history.replaceState && window.location.pathname !== '/portal') {
            window.history.replaceState(null, '', cleanPath === '/portal-entry' ? '/portal-entry' : '/portal');
          }
          if (effectiveRole) {
            localStorage.setItem('centrly_portal_role', effectiveRole);
            sessionStorage.setItem('centrly_portal_role', effectiveRole);
          }
        } catch (_) {}

        if (effectiveRole === 'student') {
          await this.loadStudentPortal(cachedPortalToken);
        } else {
          await this.loadParentPortal(cachedPortalToken);
        }
        return;
      }
      this.renderPortalLogin();
      return;
    }

    // Check for password recovery hash / query (from Supabase password reset email)
    const hash = window.location.hash || '';
    const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
    const isRecovery = hashParams.get('type') === 'recovery' || urlParams.get('type') === 'recovery';
    const recoveryToken = hashParams.get('access_token') || urlParams.get('token');

    if (isRecovery || hashParams.get('error_code') === 'otp_expired') {
      this.renderAuth('login');
      this.openResetPasswordModal(recoveryToken || '');
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      return;
    }

    let hasToken = authService.isAuthenticated();
    const hasCachedSession = authService.hasSession();

    const adminRoutes = [...ADMIN_ROUTES,'video-lessons','materials','homework'];
    const rawRouteParam = urlParams.get('route');
    const requestedAdminRoute =
      (rawRouteParam && adminRoutes.includes(rawRouteParam)) ? rawRouteParam :
      adminPathRoute(cleanPath);
    const explicitAdminEntry = adminPathRoute(cleanPath) ||
      (ADMIN_ROUTES.includes(rawRouteParam) && rawRouteParam !== 'activity-logs' ? rawRouteParam : null);

    if (!hasToken && !hasCachedSession) {
      if (requestedAdminRoute) {
        try {
          sessionStorage.setItem('centrly_redirect_route', requestedAdminRoute);
          localStorage.setItem('centrly_redirect_route', requestedAdminRoute);
        } catch (_) {}
        if (explicitAdminEntry) this.openAdminLogin(requestedAdminRoute);
        else this.renderAuth('login');
        return;
      }

      const viewParam = urlParams.get('view');
      if (viewParam === 'login' || viewParam === 'signup') {
        this.renderAuth(viewParam);
      } else {
        this.renderLanding();
      }
      return;
    }

    // If access token is expired or missing, but session / refresh token exists, refresh it synchronously BEFORE making route requests
    if (!hasToken && hasCachedSession) {
      try {
        const refreshed = await authService.tryRefreshSession();
        if (refreshed) {
          hasToken = true;
        }
      } catch (err) {
        console.warn('Silent refresh on init encountered error:', err);
      }
    }

    // Retrieve active cached or refreshed user profile
    this.user = authService.getUser();

    // If user profile is missing but token is valid, fetch fresh profile from /auth/me
    if (!this.user && hasToken) {
      try {
        const me = await authService.getProfile();
        if (me?.user) {
          this.user = me.user;
          authService.setUser(this.user);
        }
      } catch (_) {}
    }

    // Safety fallback: only if completely unable to resolve any user or session credentials
    if (!this.user && !hasToken && !authService.hasSession()) {
      this.renderLanding();
      return;
    }

    // A staff session must never silently consume an administrator deep link.
    // Verify the live role before selecting any cached teacher or admin route.
    if (explicitAdminEntry) {
      this.getAppEl().innerHTML = this.renderRouteLoading('admin-dashboard');
      try {
        const me = await authService.getProfile();
        if (!me?.user) throw new Error('Missing profile');
        this.user = me.user;
        authService.setUser(this.user);
      } catch (_) {
        this.renderAdminAccess(explicitAdminEntry, true);
        return;
      }
      if (!this.isPlatformAdmin(this.user)) {
        this.renderAdminAccess(explicitAdminEntry);
        return;
      }
    }

    // Clean up any lingering view=login or view=signup query params from address bar
    if (urlParams.has('view')) {
      const v = urlParams.get('view');
      if (v === 'login' || v === 'signup') {
        urlParams.delete('view');
        const remainingQuery = urlParams.toString();
        const cleanUrl = window.location.pathname + (remainingQuery ? `?${remainingQuery}` : '');
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, '', cleanUrl);
        }
      }
    }

    // Revalidate fresh profile in the background without blocking render or kicking user
    if (!explicitAdminEntry) authService.getProfile().then(me => {
      if (me?.user) {
        this.user = { ...this.user, ...me.user };
        authService.setUser(this.user);
      }
    }).catch(() => {});

    const isAdmin = this.isPlatformAdmin(this.user);
    const isCenter = this.user?.role === 'center_owner' || this.user?.account_type === 'center';

    // Mandatory Teacher Phone Verification Gate:
    // Teachers and Center Owners must verify their phone number via SMS OTP before accessing the dashboard.
    if (!isAdmin && !this.delegation && (this.user?.role === 'owner' || this.user?.role === 'teacher' || !this.user?.role)) {
      const isVerified = await this.ensureTeacherPhoneVerified();
      if (!isVerified) return;
    }
    const validTeacherRoutes = [
      'sessions', 'video-lessons', 'platform-builder', 'online-quizzes', 'paper-exams', 'quizzes', 'homework', 'materials',
      'students', 'groups', 'assistants', 'calendar', 'student-cards',
      'dashboard', 'reports', 'risk-watchlist', 'settings', 'billing', 'whatsapp', 'announcements', 'support'
    ];
    const validCenterRoutes = [
      'center-sessions', 'center-dashboard', 'center-rooms',
      'center-teachers', 'center-assistants', 'groups', 'students', 'calendar', 'student-cards',
      'settings', 'activity-logs'
    ];
    const urlRoute = urlParams.get('route');
    const effectiveSavedRoute = (urlRoute && urlRoute !== 'null' && urlRoute !== 'undefined') ? urlRoute :
      ((typeof localStorage !== 'undefined' && localStorage.getItem('centrly_current_route')) ||
       (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('centrly_current_route')));
    const redirectRoute = (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('centrly_redirect_route')) ||
                          (typeof localStorage !== 'undefined' && localStorage.getItem('centrly_redirect_route'));

    if (isAdmin) {
      if (requestedAdminRoute && adminRoutes.includes(requestedAdminRoute)) {
        this.currentRoute = requestedAdminRoute;
        try {
          sessionStorage.setItem('centrly_current_route', requestedAdminRoute);
          localStorage.setItem('centrly_current_route', requestedAdminRoute);
          sessionStorage.removeItem('centrly_redirect_route');
          localStorage.removeItem('centrly_redirect_route');
        } catch (_) {}
      } else if (redirectRoute && adminRoutes.includes(redirectRoute)) {
        this.currentRoute = redirectRoute;
        try {
          sessionStorage.setItem('centrly_current_route', redirectRoute);
          localStorage.setItem('centrly_current_route', redirectRoute);
          sessionStorage.removeItem('centrly_redirect_route');
          localStorage.removeItem('centrly_redirect_route');
        } catch (_) {}
      } else {
        this.currentRoute = (effectiveSavedRoute && adminRoutes.includes(effectiveSavedRoute)) ? effectiveSavedRoute : 'admin-dashboard';
      }
    } else if (isCenter) {
      this.currentRoute = (effectiveSavedRoute && validCenterRoutes.includes(effectiveSavedRoute)) ? effectiveSavedRoute : 'center-dashboard';
    } else {
      this.currentRoute = (effectiveSavedRoute && validTeacherRoutes.includes(effectiveSavedRoute)) ? effectiveSavedRoute : 'dashboard';
    }

    try {
      localStorage.setItem('centrly_current_route', this.currentRoute);
      sessionStorage.setItem('centrly_current_route', this.currentRoute);
      if (window.history && window.history.replaceState) {
        const cleanUrl = isAdmin ? adminRoutePath(this.currentRoute) : this.currentRoute && !['dashboard', 'admin-dashboard'].includes(this.currentRoute)
          ? `/?route=${encodeURIComponent(this.currentRoute)}`
          : '/';
        window.history.replaceState(null, '', cleanUrl);
      }
    } catch (_) {}

    try {
      await this.ensureWorkspaceModules();
    } catch (error) {
      this.renderWorkspaceLoadError();
      return;
    }
    this.restoreSessionState();
    this.flushOfflineAttendanceQueue();

    const initialRoute = this.currentRoute;
    this.routeLoadingState[initialRoute] = true;
    this.studentsLoading = initialRoute === 'students' && (!Array.isArray(this.students) || this.students.length === 0);
    this.renderApp();
    this.startProactiveSessionRefresher();

    // Mark app as successfully loaded so watchdog/splash dismisses
    window.__centrlyLoaded = true;

    // Async background active session sync without blocking initial render
    if (!this.sessionState?.id) {
      request('/sessions?status=in_progress').then(async (activeSessions) => {
        const activeList = Array.isArray(activeSessions) ? activeSessions : (activeSessions?.sessions || []);
        if (activeList.length > 0) {
          await this.syncAndResumeServerSession(activeList[0].id);
          this.renderMainContent();
        }
      }).catch(() => {});
    } else if (this.sessionState?.status === 'in_progress') {
      this.startLiveSessionSync();
    }

    // Load active route data once
    try {
      await this.loadRouteData(initialRoute);
    } catch (err) {
      console.warn('Initial route load error on refresh:', err);
    } finally {
      this.finishInitialRouteLoad(initialRoute);
    }

    // Defer prefetching core data until main thread is idle (saves bandwidth and CPU on weak phones)
    const deferPrefetch = () => {
      this.prefetchCoreData().then(() => {
        if (['students', 'groups', 'dashboard', 'billing'].includes(this.currentRoute)) {
          this.renderMainContent();
        }
      }).catch(() => {});
    };
    if (typeof window !== 'undefined' && window.requestIdleCallback) {
      window.requestIdleCallback(deferPrefetch, { timeout: 3000 });
    } else {
      setTimeout(deferPrefetch, 1000);
    }
  }

  finishInitialRouteLoad(route) {
    this.routeLoadingState[route] = false;
    this.dataLoadedState[route] = true;
    if (this.currentRoute !== route) return;
    if (route === 'students') this.studentsLoading = false;
    this.renderMainContent();
  }

  startProactiveSessionRefresher() {
    if (this._sessionRefresherInitialized) return;
    this._sessionRefresherInitialized = true;

    const checkAndRefresh = async () => {
      if (!authService.hasSession()) return;
      const token = authService.getToken();
      if (!token) {
        try { await authService.tryRefreshSession(); } catch (_) {}
        return;
      }

      // Proactively refresh if token will expire within 15 minutes (900 seconds)
      if (isJwtExpired(token, 900)) {
        try {
          await authService.tryRefreshSession();
        } catch (err) {
          console.warn('[ProactiveSessionRefresher] Background refresh deferred:', err);
        }
      }
    };

    // Run periodic check every 3 minutes
    if (this._sessionRefreshTimer) clearInterval(this._sessionRefreshTimer);
    this._sessionRefreshTimer = setInterval(checkAndRefresh, 3 * 60 * 1000);

    // Immediate check when window regains focus or browser tab becomes visible
    window.addEventListener('focus', checkAndRefresh);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        checkAndRefresh();
      }
    });

    // Cross-tab synchronization via storage events
    window.addEventListener('storage', (e) => {
      if (e.key === 'centrly_user' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && parsed.id) {
            this.user = parsed;
          }
        } catch (_) {}
      } else if (e.key === 'centrly_token' && e.newValue) {
        checkAndRefresh();
      }
    });

    // Initial check right after bootstrap
    setTimeout(checkAndRefresh, 1000);
  }

  getAppEl() {
    if (this.delegation?.isActive && !this.delegation.isActive()) return null;
    const splash = document.getElementById('centrlyInitialSplash');
    if (splash) splash.remove();
    let appEl = document.getElementById('app');
    if (!appEl && typeof document !== 'undefined' && document.body) {
      appEl = document.createElement('div');
      appEl.id = 'app';
      document.body.appendChild(appEl);
    }
    return appEl;
  }

  // ==========================================================================
  renderAdminAccess(route = 'admin-dashboard', verificationFailed = false) {
    for (const storage of [localStorage, sessionStorage]) storage.setItem('centrly_redirect_route', route);
    history.replaceState(null, '', adminRoutePath(route));
    this._adminEntryRoute = route;
    const en = getLocale() === 'en';
    this.getAppEl().innerHTML = `<main id="adminAccessGate" dir="${en?'ltr':'rtl'}" style="min-height:100dvh;background:#f5f7fa;display:grid;place-items:center;padding:24px"><section style="width:100%;max-width:530px;background:white;border:1px solid #e5eaf0;border-radius:16px;padding:32px;color:#24334a;line-height:1.9"><p style="color:#28675e;font-weight:800">Centerly · ${en?'Administration':'إدارة سنترلي'}</p><h1 style="font-size:24px;margin:16px 0">${verificationFailed?(en?'Could not verify your administrator access':'تعذر التحقق من حساب الإدارة'):(en?'Sign in with your administrator account':'ادخل بحساب إدارة سنترلي')}</h1><p>${verificationFailed?(en?'Retry verification or sign in with your administrator account.':'أعد التحقق أو سجّل الدخول بحساب الإدارة.'):(en?'The account currently open is a staff account. This link belongs to Centerly administration.':'الحساب المفتوح حاليًا حساب مدرس أو سنتر. الرابط ده خاص بإدارة سنترلي.')}</p><p style="background:#f4f7f9;padding:12px;border-radius:8px;overflow-wrap:anywhere">${escapeHtml(this.user?.full_name||this.user?.name||this.user?.email||'')}</p><div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:24px"><button type="button" class="btn btn-primary" style="min-height:48px" onclick="window.centrlyApp.openAdminLogin()">${en?'Administrator sign-in':'تسجيل دخول الإدارة'}</button>${verificationFailed?`<button type="button" class="btn btn-secondary" style="min-height:48px" onclick="window.centrlyApp.init()">${en?'Retry verification':'إعادة التحقق'}</button>`:''}<button type="button" class="btn btn-secondary" style="min-height:48px" onclick="window.centrlyApp.returnToStaffWorkspace()">${en?'Open current staff account':'فتح حساب المدرس الحالي'}</button></div></section></main>`;
  }

  openAdminLogin(route = this._adminEntryRoute || adminPathRoute(location.pathname) || 'admin-dashboard') {
    this._adminEntryRoute = route;
    for (const storage of [localStorage, sessionStorage]) storage.setItem('centrly_redirect_route', route);
    history.replaceState(null, '', adminRoutePath(route));
    this.renderAuth('login');
    const notice = document.createElement('div');
    notice.id = 'adminLoginNotice';
    notice.setAttribute('role', 'status');
    notice.style.cssText = 'padding:14px 20px;background:#eaf3ef;color:#236357;text-align:center;line-height:1.8';
    notice.textContent = getLocale()==='en'?'Centerly administrator sign-in — use your administrator account.':'تسجيل دخول إدارة سنترلي — استخدم حساب الأدمن، وليس حساب المدرس.';
    this.getAppEl().prepend(notice);
  }

  returnToStaffWorkspace() {
    for (const storage of [localStorage, sessionStorage]) storage.removeItem('centrly_redirect_route');
    this._adminEntryRoute = null;
    history.replaceState(null, '', '/');
    return this.init();
  }

  async logout() {
    this.stopWhatsAppStatusPolling();
    if (typeof this.stopOmrCamera === 'function') {
      try { this.stopOmrCamera(true); } catch (_) {}
    } else if (this.quizzesState?.cameraStream) {
      try {
        this.quizzesState.cameraStream.getTracks().forEach(t => { try { t.stop(); } catch(_) {} });
      } catch (_) {}
      this.quizzesState.cameraStream = null;
      this.quizzesState.isOmrCameraOpen = false;
    }
    if (typeof this.closeCameraModal === 'function') {
      try { this.closeCameraModal(); } catch (_) {}
    }
    this.resetTenantState();
    await authService.logout();
  }

  toggleSidebar(forceClose = false) {
    const sidebar = document.getElementById('appSidebar');
    let backdrop = document.getElementById('appSidebarBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'appSidebarBackdrop';
      backdrop.onclick = () => this.toggleSidebar(true);
      backdrop.addEventListener('touchmove', (e) => {
        if (e.cancelable) e.preventDefault();
      }, { passive: false });
      document.body.appendChild(backdrop);
    }
    const isOpening = !forceClose && sidebar && !sidebar.classList.contains('open');
    if (isOpening) {
      sidebar.classList.add('open');
      backdrop.classList.add('active');
      document.body.classList.add('sidebar-open');
      document.documentElement.classList.add('sidebar-open');
    } else {
      if (sidebar) sidebar.classList.remove('open');
      backdrop.classList.remove('active');
      document.body.classList.remove('sidebar-open');
      document.documentElement.classList.remove('sidebar-open');
    }
  }

  async navigate(route) {
    if (this.delegation && !this.delegation.canNavigate(route)) {
      this.showToast(uiText('هذه الصفحة غير متاحة ضمن صلاحياتك'), 'warning');
      return;
    }
    unlockAudio();
    this.stopWhatsAppStatusPolling();
    // Automatically stop OMR camera and release hardware sensor whenever navigating away from paper_scanner
    if (typeof this.stopOmrCamera === 'function') {
      const isStayingOnScanner = (route === 'paper-exams' && this.quizzesState?.activeSubTab === 'paper_scanner');
      if (!isStayingOnScanner && (this.quizzesState?.isOmrCameraOpen || this.quizzesState?.cameraStream)) {
        this.stopOmrCamera(true);
      }
    } else if (this.quizzesState?.cameraStream) {
      const isStayingOnScanner = (route === 'paper-exams' && this.quizzesState?.activeSubTab === 'paper_scanner');
      if (!isStayingOnScanner) {
        try {
          this.quizzesState.cameraStream.getTracks().forEach(t => { try { t.stop(); } catch(_) {} });
        } catch (_) {}
        this.quizzesState.cameraStream = null;
        this.quizzesState.isOmrCameraOpen = false;
      }
    }
    if (typeof this.closeCameraModal === 'function') {
      try { this.closeCameraModal(); } catch (_) {}
    }

    const isAdmin = this.isPlatformAdmin(this.user);
    const isCenter = this.user?.role === 'center_owner' || this.user?.account_type === 'center';

    // Mandatory Teacher Phone Verification Gate:
    // Teachers and Center Owners must verify their phone number via SMS OTP before accessing the dashboard.
    if (!isAdmin && !this.delegation && (this.user?.role === 'owner' || this.user?.role === 'teacher' || !this.user?.role)) {
      const isVerified = await this.ensureTeacherPhoneVerified();
      if (!isVerified) return;
    }
    const dedicatedAdminOnlyRoutes = ['admin-dashboard', 'admin-proofs', 'admin-tenants', 'admin-outreach', 'admin-support', 'announcement-admin', 'whatsapp-inbox', 'coupons'];
    if (!isAdmin && dedicatedAdminOnlyRoutes.includes(route)) {
      route = isCenter ? 'center-dashboard' : 'dashboard';
    }

    if (route === 'online-quizzes') {
      this.quizzesState = this.quizzesState || {};
      this.quizzesState.onlineViewMode = 'list';
      if (this.quizzesState.activeSubTab !== 'online_grading') {
        this.quizzesState.activeSubTab = 'online_builder';
      }
    } else if (route === 'paper-exams') {
      this.quizzesState = this.quizzesState || {};
      this.quizzesState.paperViewMode = 'list';
      if (this.quizzesState.activeSubTab !== 'paper_scanner') {
        this.quizzesState.activeSubTab = 'paper_builder';
      }
    } else if (route === 'quizzes') {
      this.quizzesState = this.quizzesState || {};
      this.quizzesState.activeSubTab = 'roster';
    }
    this.currentRoute = route;
    try {
      if (!this.delegation) {
        localStorage.setItem('centrly_current_route', route);
        sessionStorage.setItem('centrly_current_route', route);
      }
      if (window.history && window.history.replaceState) {
        const cleanUrl = isAdmin ? adminRoutePath(route) : this.delegation ? `/assistant?workspace=${encodeURIComponent(this.user.tenant_id)}&route=${encodeURIComponent(route)}` : route && !['dashboard', 'admin-dashboard'].includes(route)
          ? `/?route=${encodeURIComponent(route)}`
          : '/';
        window.history.replaceState(null, '', cleanUrl);
      }
    } catch (_) {}
    this.toggleSidebar(true);

    // Instant tactile touch feedback with top progress bar
    this.startProgressBar();

    // Cached arrays do not establish current route access or a complete response.
    this.routeLoadingState[route] = true;
    this.renderApp();

    try {
      await this.loadRouteData(route);
    } finally {
      this.routeLoadingState[route] = false;
      this.dataLoadedState[route] = true;
      this.finishProgressBar();
      this.renderMainContent();
      document.querySelector('centrly-startup-progress')?.refresh?.();
    }
  }

  navigateTo(route) {
    return this.navigate(route);
  }

  async retryDashboardActions() {
    if(this.actionSummaryLoading || !this.dashboardData) return;
    this.actionSummaryLoading=true;
    try {
      this.dashboardData.actionSummary=await request('/reports/action-summary');
      this.dashboardData.actionSummaryError=false;
    } catch {
      this.dashboardData.actionSummaryError=true;
      this.showToast(uiText('تعذر تحميل الإجراءات المطلوبة؛ حاول مجددًا'), 'warning');
    } finally {
      this.actionSummaryLoading=false;
      this.renderMainContent();
    }
  }

  async retryRoute(route) {
    if (this.routeErrors) this.routeErrors[route] = null;
    this.routeLoadingState[route] = true;
    this.renderMainContent();
    await this.loadRouteData(route);
  }

  async loadRouteData(route, retried = false) {
    if (this.delegation && !this.delegation.canNavigate(route)) return;
    this.routeLoadingState[route] = true;
    this.renderMainContent();
    if (this.routeErrors) this.routeErrors[route] = null;
    if (this.commercialRouteBlocks) delete this.commercialRouteBlocks[route];
    try {
      await this.ensureWorkspaceModules();
      switch (route) {
        case 'announcement-admin': {
          const actorId=this.user?.id,data=await request('/announcement-admin');if(this.user?.id===actorId){this.announcementAdminData={...data,actorId};this.renderMainContent();}break;
        }
        case 'announcements': {
          const actorId=this.user?.id,assistantId=this.delegation?.actor?.id || this.delegation?.assistant_id;
          const [data,groups]=await Promise.all([request('/announcements'),request('/groups')]);
          if(this.user?.id===actorId && (this.delegation?.actor?.id || this.delegation?.assistant_id)===assistantId){this.announcementsData={...data,actorId};this.groups=groups.groups || [];this.renderMainContent();}break;
        }
        case 'support':
        case 'admin-support': {
          const actorId=this.user?.id;
          try{const data=await request('/support');if(this.user?.id===actorId){this.supportData={...data,actorId};this.renderMainContent();}}
          catch(error){if(this.user?.id===actorId){this.supportData={actorId,error:error.message};this.renderMainContent();}}break;
        }
        case 'admin-dashboard': {
          try {
            const [ovRes, proofsRes, tenantsRes] = await Promise.all([
              request('/admin/overview'),
              request('/admin/payment-proofs'),
              request('/admin/tenants'),
            ]);
            this.adminOverviewData = this.buildAdminOverviewData(ovRes, proofsRes, tenantsRes);
            this.adminProofsData = proofsRes;
            this.adminTenantsData = tenantsRes;
            this.saveCache('adminOverviewData', this.adminOverviewData);
            await this.loadCoupons();
          } catch (err) {
            console.warn('admin-dashboard load error', err);
            if (err?.status === 401) {
              this.showToast(uiText('انتهت صلاحية الجلسة. يرجى تسجيل الدخول مجدداً.'), 'warning');
              authService.clearSession();
              this.renderAuth('login');
              return;
            }
            throw err;
          }
          this.routeLoadingState['admin-dashboard'] = false;
          this.dataLoadedState['admin-dashboard'] = true;
          this.renderMainContent();
          break;
        }
        case 'admin-proofs': {
          try {
            const res = await request('/admin/payment-proofs');
            this.adminProofsData = res || { payment_proofs: [] };
          } catch (err) {
            console.warn('admin-proofs load error', err);
            throw err;
          }
          this.routeLoadingState['admin-proofs'] = false;
          this.dataLoadedState['admin-proofs'] = true;
          this.renderMainContent();
          break;
        }
        case 'admin-tenants': {
          try {
            const res = await request('/admin/tenants');
            this.adminTenantsData = res || { tenants: [] };
          } catch (err) {
            console.warn('admin-tenants load error', err);
            throw err;
          }
          this.routeLoadingState['admin-tenants'] = false;
          this.dataLoadedState['admin-tenants'] = true;
          this.renderMainContent();
          break;
        }
        case 'admin-outreach': {
          try {
            const res = await request('/admin/outreach'+(this.hqLeadSource==='legacy'?'?source=legacy':''));
            if (res && res.leads) {
              this.adminOutreachData = res;
            } else {
              this.adminOutreachData = { leads: [], metrics: { total: 0, ready: 0, sent: 0, replied: 0, interested: 0, converted: 0, not_interested: 0 } };
            }
          } catch (err) {
            console.warn('admin-outreach load error', err);
            throw err;
          }
          this.routeLoadingState['admin-outreach'] = false;
          this.dataLoadedState['admin-outreach'] = true;
          this.renderMainContent();
          break;
        }
        case 'coupons': {
          if (this.user?.role !== 'admin') {
            this.navigate('dashboard');
            break;
          }
          await this.loadCoupons();
          this.renderMainContent();
          break;
        }
        case 'calendar': {
          const weekOffset = Number(this.calendarState.weekOffset) || 0;
          const range = this.getCalendarRequestRange();
          const [calRes, grpRes] = await Promise.all([
            request(`/sessions/calendar?from=${range.from}&to=${range.to}`),
            request('/groups'),
          ]);
          if (weekOffset !== (Number(this.calendarState.weekOffset) || 0) || JSON.stringify(range)!==JSON.stringify(this.getCalendarRequestRange())) break;
          const rawSessions = Array.isArray(calRes) ? calRes : (calRes.sessions || []);
          this.groups = Array.isArray(grpRes) ? grpRes : (grpRes.groups || []);
          
          const arabicDayNames = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
          const jsDayToDayName = {
            0: 'الأحد',
            1: 'الإثنين',
            2: 'الثلاثاء',
            3: 'الأربعاء',
            4: 'الخميس',
            5: 'الجمعة',
            6: 'السبت',
          };

          // 1. Recurring weekly classes for all teacher groups (pure schedule of class times)
          const recurringGroupSessions = [];
          (this.groups || []).forEach(g => {
            const rawDay = g.day_of_week || (arabicDayNames.find(d => g.schedule && g.schedule.includes(d))) || 'السبت';
            const matchedDays = arabicDayNames.filter(d => rawDay.includes(d));
            const daysToUse = matchedDays.length > 0 ? matchedDays : [rawDay];

            let time1 = g.session_time || '04:00 م - 06:00 م';
            let time2 = time1;
            if (g.session_time && g.session_time.includes('/')) {
              const parts = g.session_time.split('/').map(s => s.trim());
              time1 = parts[0] || time1;
              time2 = parts[1] || time1;
            } else if (g.schedule && g.schedule.includes('•') && !g.session_time) {
              time1 = g.schedule.split('•')[1].trim();
              time2 = time1;
            }

            daysToUse.forEach((dName, idx) => {
              recurringGroupSessions.push({
                id: `rec-${g.id}-${idx}`,
                group_id: g.id,
                group_name: g.name,
                center_name: g.center_name || g.centerName || 'سنتر تعليمي',
                day_name: dName,
                time: idx === 1 ? time2 : time1,
                date: 'موعد أسبوعي ثابت',
                is_recurring: true,
                status: 'recurring',
                price: g.price || 0,
              });
            });
          });

          // One card per saved session; preserve the actual state and effective date.
          const savedSessions=rawSessions.map(saved=>{
            const group=this.groups.find(g=>g.id===saved.group_id) || (Array.isArray(saved.groups)?saved.groups[0]:saved.groups) || {};
            const date=saved.rescheduled_to_date || saved.session_date;
            return {...saved,group_name:group.name || saved.group_name || 'حصة',center_name:group.center_name || saved.center_name || '',date,original_session_date:saved.original_session_date || saved.session_date,day_name:jsDayToDayName[new Date(date+'T12:00:00').getDay()],time:saved.rescheduled_to_time || saved.session_time || group.session_time || 'وقت غير محدد'};
          });
          this.calendarSessions=[...recurringGroupSessions,...savedSessions];
          this.calendarState.sessions=this.calendarSessions;
          this.calendarState.groups=this.groups;
          this.renderMainContent();
          break;
        }
        case 'center-dashboard': {
          const period = this.centerDashboardState.period || new Date().toISOString().slice(0, 7);
          const [rollupRes, roomsRes, teachersRes] = await Promise.all([
            request(`/centers/financials/rollup?period=${period}`),
            request('/centers/rooms'),
            request('/centers/teachers'),
          ]);
          if (rollupRes) this.centerDashboardState.rollup = rollupRes;
          if (roomsRes) this.centerDashboardState.rooms = Array.isArray(roomsRes) ? roomsRes : (roomsRes.rooms || []);
          if (teachersRes) this.centerTeachers = Array.isArray(teachersRes) ? teachersRes : (teachersRes.teachers || []);
          this.renderMainContent();
          break;
        }
        case 'center-sessions': {
          const [activeRes, grpRes, roomsRes, teachersRes] = await Promise.all([
            request('/sessions?status=in_progress'),
            request('/groups'),
            request('/centers/rooms'),
            request('/centers/teachers'),
          ]);
          const activeList = Array.isArray(activeRes) ? activeRes : (activeRes?.sessions || []);
          this.groups = Array.isArray(grpRes) ? grpRes : (grpRes?.groups || []);
          this.centerRooms = Array.isArray(roomsRes) ? roomsRes : (roomsRes?.rooms || []);
          this.centerTeachers = Array.isArray(teachersRes) ? teachersRes : (teachersRes?.teachers || []);

          this.centerSessionsState.activeSessions = activeList.map(s => {
            const grp = this.groups.find(g => g.id === s.group_id);
            const teacher = this.centerTeachers.find(t => t.id === (s.teacher_id || grp?.teacher_id));
            const room = this.centerRooms.find(r => r.id === (s.room_id || grp?.room_id));
            return {
              ...s,
              group_name: grp?.name || s.group_name || 'حصة عامة',
              subject: grp?.subject || s.subject || 'عامة',
              teacher_name: teacher?.name || s.teacher_name || 'مدرس المادة',
              room_name: room?.name || s.room_name || 'القاعة الرئيسية',
            };
          });

          this.centerSessionsState.upcomingSessions = this.groups.map(g => {
            const teacher = this.centerTeachers.find(t => t.id === g.teacher_id);
            const room = this.centerRooms.find(r => r.id === g.room_id);
            return {
              ...g,
              teacher_name: teacher?.name || 'مدرس المادة',
              room_name: room?.name || 'القاعة الرئيسية',
            };
          });

          this.renderMainContent();
          break;
        }
        case 'center-teachers': {
          const [teachersRes, grpRes] = await Promise.all([
            request('/centers/teachers'),
            request('/groups'),
          ]);
          this.centerTeachers = Array.isArray(teachersRes) ? teachersRes : (teachersRes?.teachers || []);
          this.groups = Array.isArray(grpRes) ? grpRes : (grpRes?.groups || []);
          this.renderMainContent();
          break;
        }
        case 'center-assistants': {
          const [assistantsRes, teachersRes] = await Promise.all([
            request('/centers/assistants'),
            request('/centers/teachers'),
          ]);
          this.centerAssistants = Array.isArray(assistantsRes) ? assistantsRes : (assistantsRes?.assistants || []);
          this.centerTeachers = Array.isArray(teachersRes) ? teachersRes : (teachersRes?.teachers || []);
          this.renderMainContent();
          break;
        }
        case 'center-rooms': {
          const roomsRes = await request('/centers/rooms');
          this.centerRooms = Array.isArray(roomsRes) ? roomsRes : (roomsRes?.rooms || []);
          this.renderMainContent();
          break;
        }
        case 'paper-exams': {
          this.renderMainContent();
          break;
        }
        case 'online-quizzes':
        case 'quizzes': {
          const [grpRes, studRes] = await Promise.all([
            (!this.groups || this.groups.length === 0) ? request('/groups') : Promise.resolve(this.groups),
            (!this.students || this.students.length === 0) ? request('/students') : Promise.resolve(this.students),
          ]);
          this.groups = Array.isArray(grpRes) ? grpRes : (grpRes?.groups || []);
          this.students = Array.isArray(studRes) ? studRes : (studRes?.students || []);
          if ((!this.quizzesState.selectedGroupId || route === 'quizzes' && this.quizzesState.selectedGroupId === 'all') && this.groups.length > 0) {
            this.quizzesState.selectedGroupId = this.groups[0].id;
          }
          if (route === 'online-quizzes') {
            const status=await request('/billing/status');
            if(status.subscription_tier==='basic_v1'){const error=new Error('Online quizzes require Pro');error.status=402;error.data={error:{code:'PLAN_FEATURE_REQUIRED'}};throw error;}
            this.quizzesState.activeSubTab = this.quizzesState.activeSubTab === 'online_grading' ? 'online_grading' : 'online_builder';
            this.quizzesState.isLoadingRichQuizzes = true;
            this.renderMainContent();
            if (this.loadRichQuizzes) await this.loadRichQuizzes();
            if (this.loadOnlineSubmissions) await this.loadOnlineSubmissions();
            this.quizzesState.isLoadingRichQuizzes = false;
          } else if (route === 'paper-exams') {
            this.quizzesState.activeSubTab = this.quizzesState.activeSubTab === 'paper_scanner' ? 'paper_scanner' : 'paper_builder';
            this.quizzesState.isLoadingRichQuizzes = true;
            this.renderMainContent();
            if (this.loadRichQuizzes) await this.loadRichQuizzes();
            this.quizzesState.isLoadingRichQuizzes = false;
          } else if (route === 'quizzes') {
            this.quizzesState.activeSubTab = 'roster';
          }
          if (this.quizzesState.selectedGroupId) {
            try {
              const groupRes = await request(`/groups/${this.quizzesState.selectedGroupId}`);
              if (groupRes?.students && Array.isArray(groupRes.students)) {
                groupRes.students.forEach(st => {
                  st.group_id = this.quizzesState.selectedGroupId;
                  const exists = this.students.find(s => s.id === st.id);
                  if (exists) {
                    exists.group_id = this.quizzesState.selectedGroupId;
                    if (!exists.group_ids) exists.group_ids = [];
                    if (!exists.group_ids.includes(this.quizzesState.selectedGroupId)) {
                      exists.group_ids.push(this.quizzesState.selectedGroupId);
                    }
                  } else {
                    this.students.push(st);
                  }
                });
              }
            } catch (_) {}
          }
          if (route === 'quizzes' && this.quizzesState.selectedGroupId) {
            if (this.syncActiveGroupQuizzes) {
              this.syncActiveGroupQuizzes(this.quizzesState.selectedGroupId);
            }
            await this.loadQuizzesForGroup(this.quizzesState.selectedGroupId);
          }
          this.renderMainContent();
          break;
        }
        case 'students': {
          this.studentsLoading = true;
          if (!this.students || this.students.length === 0) {
            this.renderMainContent();
          }
          try {
            const [studRes, grpRes, billingRes] = await Promise.all([
              request('/students'),
              request('/groups'),
              request('/billing/status'),
            ]);
            this.students = Array.isArray(studRes) ? studRes : (studRes.students || []);
            this.groups = Array.isArray(grpRes) ? grpRes : (grpRes.groups || []);
            if (billingRes) this.billingState = mergePrefetchedBilling(this.billingState, billingRes);
            this.saveCache('students', this.students);
            this.saveCache('groups', this.groups);
            if (billingRes) this.saveCache('billingState', this.billingState);
          } finally {
            this.studentsLoading = false;
            this.renderMainContent();
          }
          break;
        }
        case 'reports': {
          const month = this.reportsState.period.month;
          const year = this.reportsState.period.year;
          const groupId = this.reportsState.selectedGroupId;
          let url = `/reports/monthly?month=${month}&year=${year}`;
          if (groupId) url += `&group_id=${groupId}`;
          if (this.reportsState.searchQuery) url += `&q=${encodeURIComponent(this.reportsState.searchQuery)}`;

          const [reportsRes, grpRes, astRes, studRes] = await Promise.all([
            request(url),
            request('/groups'),
            request(`/assistants?month=${month}&year=${year}`),
            request('/students'),
          ]);

          if (reportsRes) {
            this.reportsState.leaderboard = reportsRes.leaderboard || [];
            this.reportsState.total_students = reportsRes.total_students || 0;
            this.reportsState.average_attendance_rate = reportsRes.average_attendance_rate || 0;
            this.reportsState.average_score = reportsRes.average_score || 0;
            this.reportsState.attendance_students = reportsRes.attendance_students;
            this.reportsState.graded_students = reportsRes.graded_students;
          }
          this.reportsState.groups = Array.isArray(grpRes) ? grpRes : (grpRes?.groups || []);
          this.reportsState.assistants = Array.isArray(astRes) ? astRes : (astRes?.assistants || []);
          this.reportsState.students = Array.isArray(studRes) ? studRes : (studRes?.students || []);
          this.teacherAssistants = this.reportsState.assistants;
          this.saveCache('teacherAssistants', this.teacherAssistants);
          this.renderMainContent();
          break;
        }
        case 'groups': {
          const isCenterOwner = this.user?.role === 'center_owner' || this.user?.account_type === 'center';
          const promises = [
            request('/groups'),
            (!this.students || this.students.length === 0) ? request('/students') : Promise.resolve(this.students),
          ];
          if (isCenterOwner) {
            promises.push(request('/centers/teachers'));
            promises.push(request('/centers/rooms'));
          }

          const [grpRes, studRes, teachersRes, roomsRes] = await Promise.all(promises);
          this.groups = Array.isArray(grpRes) ? grpRes : (grpRes.groups || []);
          if (studRes) {
            const fetchedStudents = Array.isArray(studRes) ? studRes : (studRes.students || []);
            if (fetchedStudents.length > 0) {
              this.students = fetchedStudents;
              this.saveCache('students', this.students);
            }
          }

          if (isCenterOwner) {
            this.centerTeachers = teachersRes?.teachers || (Array.isArray(teachersRes) ? teachersRes : []);
            this.centerRooms = roomsRes?.rooms || (Array.isArray(roomsRes) ? roomsRes : []);
          }

          this.groups = this.groups.map(g => {
            const matchedTeacher = isCenterOwner ? this.centerTeachers.find(t => t.id === g.teacher_id) : null;
            const matchedRoom = isCenterOwner ? this.centerRooms.find(r => r.id === g.room_id) : null;
            const enrolled = (this.students || []).filter(s => s.group_id === g.id || (Array.isArray(s.group_ids) && s.group_ids.includes(g.id)));
            const count = enrolled.length || g.students_count || g.studentCount || 0;
            return {
              ...g,
              teacher_name: matchedTeacher ? matchedTeacher.name : g.teacher_name,
              room_name: matchedRoom ? matchedRoom.name : g.room_name,
              students_count: count,
              studentCount: count,
            };
          });
          this.saveCache('groups', this.groups);
          this.renderMainContent();
          break;
        }
        case 'dashboard': {
          const currentMonth = new Date().getMonth() + 1;
          const currentYear = new Date().getFullYear();
          const [studRes, grpRes, riskRes, repRes, astRes, actEarnRes, actionSummary] = await Promise.all([
            request('/students'),
            request('/groups'),
            request('/at-risk'),
            request(`/reports/monthly?month=${currentMonth}&year=${currentYear}`),
            request('/assistants'),
            request(`/sessions/actual-earnings?month=${currentMonth}&year=${currentYear}`),
            request('/reports/action-summary').catch(()=>null),
          ]);
          const students = Array.isArray(studRes) ? studRes : (studRes.students || []);
          const groups = Array.isArray(grpRes) ? grpRes : (grpRes.groups || []);
          const atRisk = Array.isArray(riskRes) ? riskRes : (riskRes?.watchlist || riskRes?.students || []);
          const assistants = Array.isArray(astRes) ? astRes : (astRes?.assistants || []);
          this.teacherAssistants = assistants;
          this.saveCache('teacherAssistants', assistants);

          let totalMonthlyRev = 0;
          let totalGrossTeacherProfit = 0;
          const mappedGroups = groups.map(g => {
            const enrolledCount = students.filter(s => s.group_id === g.id || (Array.isArray(s.group_ids) && s.group_ids.includes(g.id))).length;
            const count = enrolledCount || Number(g.students_count || g.student_count || 0);
            const price = Number(g.price ?? g.session_price ?? 0);
            const monthlyGross = price * count * 4;
            let netProfit = Math.round(monthlyGross * 0.8);

            if (g.billing_model === 'no_center' || (g.billing_model === 'percentage' && Number(g.center_cut_percentage) === 0)) {
              netProfit = monthlyGross;
            } else if (g.billing_model === 'fixed_per_student') {
              const cut = Number(g.fixed_per_student_amount || 0);
              netProfit = Math.max(0, (price - cut) * count * 4);
            } else if (g.billing_model === 'fixed_rent') {
              const rent = Number(g.fixed_rent_amount || 0);
              netProfit = Math.max(0, monthlyGross - (rent * 4));
            } else if (g.center_cut_percentage !== undefined && g.center_cut_percentage !== null) {
              const pct = Number(g.center_cut_percentage);
              netProfit = Math.round(monthlyGross * ((100 - pct) / 100));
            }

            totalMonthlyRev += monthlyGross;
            totalGrossTeacherProfit += netProfit;

            return {
              ...g,
              student_count: count,
              students_count: count,
              monthly_rev: monthlyGross,
              net_profit: netProfit,
            };
          });

          // Assistant deductions calculation
          const activeAssistants = assistants.filter(a => a.status !== 'inactive');
          let totalAssistantSalaries = 0;
          activeAssistants.forEach(a => {
            totalAssistantSalaries += assistantPay(a).amount;
          });

          const totalCenterCut = Math.max(0, totalMonthlyRev - totalGrossTeacherProfit);
          const finalTeacherNetProfit = Math.max(0, totalGrossTeacherProfit - totalAssistantSalaries);

          // Pure real data - zero arbitrary mock numbers or fake constants
          const attendanceRate = repRes && repRes.average_attendance_rate !== undefined
            ? `${repRes.average_attendance_rate}%`
            : '0%';
          const leaderboard = repRes?.leaderboard && Array.isArray(repRes.leaderboard)
            ? repRes.leaderboard.slice(0, 5)
            : [];

          await this.loadCoupons();

          this.dashboardData = {
            actionSummary,
            actionSummaryError:!actionSummary,
            students,
            stats: {
              totalStudents: students.length,
              activeGroups: groups.length,
              todayAttendanceRate: attendanceRate,
              monthlyRevenue: totalMonthlyRev,
              centerCut: totalCenterCut,
              assistantSalaries: totalAssistantSalaries,
              teacherProfit: finalTeacherNetProfit,
              pendingMessages: 0,
            },
            actualEarnings: actEarnRes || null,
            groups: mappedGroups,
            assistants: assistants,
            atRiskStudents: atRisk,
            topPerformers: leaderboard,
            giftCodes: this.giftCodes || [],
          };
          this.saveCache('dashboardData', this.dashboardData);
          this.saveCache('students', students);
          this.saveCache('groups', groups);
          this.renderMainContent();
          break;
        }
        case 'risk-watchlist': {
          const [riskRes, studRes, grpRes] = await Promise.all([
            request('/at-risk/watchlist').catch(err => { if (err?.status === 404) return request('/at-risk'); throw err; }),
            (!this.students || this.students.length === 0) ? request('/students') : Promise.resolve(this.students),
            (!this.groups || this.groups.length === 0) ? request('/groups') : Promise.resolve(this.groups),
          ]);
          this.students = Array.isArray(studRes) ? studRes : (studRes.students || this.students || []);
          this.groups = Array.isArray(grpRes) ? grpRes : (grpRes.groups || this.groups || []);

          let rawWatchlist = riskRes?.watchlist || (Array.isArray(riskRes) ? riskRes : (riskRes?.students || []));
          this.watchlistData = rawWatchlist.map(s => {
            const sid = s.id || s.student_id;
            const matchedStudent = (this.students || []).find(st => st.id === sid);
            const matchedGroup = (this.groups || []).find(g => g.id === (s.group_id || matchedStudent?.group_id));
            const resolvedGroupName = s.group || s.group_name || matchedStudent?.group_name || matchedGroup?.name || 'مجموعة عامة';
            return {
              ...s,
              id: sid,
              name: s.name || s.student_name || matchedStudent?.name,
              code: s.code || s.student_code || matchedStudent?.code || matchedStudent?.student_code,
              group: resolvedGroupName,
              group_name: resolvedGroupName,
              alert_type: s.alert_type || s.primary_risk || 'absence_warning',
              severity: s.severity || 'medium',
              reason: s.reason || s.recommended_action || 'متابعة الأداء الأكاديمي والغياب',
            };
          });
          this.renderMainContent();
          break;
        }
        case 'billing': {
          const [commercial, catalog] = await Promise.all([request('/billing/commercial'),request('/billing/commercial/catalog')]);
          const l=commercial.limits;
          this.billingState = {subscription_status:l.is_trial?'trial':l.active?'active':'expired',is_paid_active:l.active && !l.is_trial,subscription_tier:l.plan_id,students_count:commercial.students_used,students_limit:l.students,subscription_ends_at:l.paid_until || l.period_end,days_remaining:Math.max(0,Math.ceil((Date.parse(l.paid_until || l.period_end)-Date.now())/86400000)),commercial:{...commercial,catalog}};
          this.saveCache('billingState', this.billingState);
          this.renderMainContent();
          break;
        }
        case 'settings': {
          const actorId=this.user?.id;
          const [settingsRes,meRes,phoneInfo]=await Promise.all([request('/settings'),request('/auth/me'),this.delegation?Promise.resolve(null):request('/auth/phone/info',{method:'POST',body:{}}).catch(()=>null)]);
          if(this.user?.id!==actorId)break;
          if(meRes?.user){this.user={...this.user,...meRes.user};authService.setUser(this.user);}
          this.settingsState.portalPreferences=settingsRes.settings?.portal_preferences;
          this.settingsState.phoneVerification=phoneInfo?{...phoneInfo,userId:actorId}:null;
          this.renderMainContent();
          break;
        }
        case 'whatsapp': {
          const teacherParam = this.user?.teacher_id ? `?teacher_id=${encodeURIComponent(this.user.teacher_id)}` : '';
          const [quotaRes, statusRes, tplRes] = await Promise.all([
            request('/whatsapp/quota'),
            request(`/whatsapp/status${teacherParam}`),
            request('/templates'),
          ]);
          let qrRes = null;
          if (statusRes?.status !== 'connected') {
            try {
              qrRes = await request(`/whatsapp/qr${teacherParam}`);
            } catch (err) {
              console.warn('Initial QR load failed:', err);
            }
          }
          this.whatsappState = {
            role: this.user?.role,
            quota: quotaRes || {},
            status: statusRes?.status || 'disconnected',
            phone_number: statusRes?.phone_number || '',
            qr_base64: qrRes?.qr_base64 || null,
            pairing_code: qrRes?.pairing_code || null,
            templates: tplRes?.templates || [],
          };
          this.renderMainContent();
          if (this.whatsappState.status !== 'connected') {
            this.startWhatsAppStatusPolling('settings');
          }
          break;
        }
        case 'whatsapp-inbox': {
          const isAdmin = this.isPlatformAdmin(this.user);
          if (!isAdmin) {
            this.navigate('dashboard');
            return;
          }
          await this.loadWhatsAppInboxData(false);
          this.renderMainContent();
          setTimeout(() => {
            this.recalculateWhatsAppEconomics();
          }, 60);
          break;
        }
        case 'activity-logs': {
          const isCenter = this.user?.role === 'center_owner' || this.user?.account_type === 'center';
          if (isCenter) {
            const period = this.centerDashboardState.period || new Date().toISOString().slice(0, 7);
            const rollupRes = await request(`/centers/financials/rollup?period=${period}`);
            if (rollupRes) this.centerDashboardState.rollup = rollupRes;
          } else {
            const logsRes = await request('/whatsapp/logs').catch(err => { if (err?.status === 404) return request('/activity-logs'); throw err; });
            this.messageLogs = Array.isArray(logsRes) ? logsRes : (logsRes?.logs || []);
          }
          this.renderMainContent();
          break;
        }
        case 'sessions': {
          const date=portalCairoClock().date;
          const [grpRes, studRes, scheduleRes] = await Promise.all([
            (!this.groups || this.groups.length === 0) ? request('/groups') : Promise.resolve(this.groups),
            (!this.students || this.students.length === 0) ? request('/students') : Promise.resolve(this.students),
            request('/sessions?from='+date+'&to='+new Date(Date.parse(date+'T12:00:00Z')+90*86400000).toISOString().slice(0,10)),
          ]);
          this.groups = Array.isArray(grpRes) ? grpRes : (grpRes.groups || this.groups || []);
          this.students = Array.isArray(studRes) ? studRes : (studRes.students || []);

          const todayStr = date;
          // If the active session has ended, or is stale (not in_progress) from an old date, clean it up
          if (this.sessionState?.id && this.sessionState.status !== 'in_progress' && (this.sessionState.session_date && this.sessionState.session_date !== todayStr)) {
            this.sessionState = {
              id: null,
              status: 'scheduled',
              group: null,
              attendanceList: [],
              financials: { totalRevenue: 0, attendeeCount: 0, absentCount: 0, exemptCount: 0, makeupCount: 0 },
            };
            localStorage.removeItem(this.getStorageKey?.('centrly_active_session_state') || 'centrly_active_session_state');
            localStorage.removeItem(this.getStorageKey?.('centrly_active_session_id') || 'centrly_active_session_id');
            this.stopLiveSessionSync();
          }

          // Cross-Device Real-Time Sync:
          // 1. If NO active session in local state, check server for in_progress session and auto-resume it!
          if (!this.sessionState?.id) {
            const todaySessions = await request('/sessions?status=in_progress');
            const activeList = Array.isArray(todaySessions) ? todaySessions : (todaySessions?.sessions || []);
            this.ongoingServerSessions = activeList;
            if (activeList.length > 0) {
              await this.syncAndResumeServerSession(activeList[0].id);
            } else if (this.sessionState) {
              this.sessionState.ongoingServerSessions = [];
            }
          } else if (!String(this.sessionState.id).startsWith('sess-')) {
            // 2. If active session is loaded, pull latest server attendance and status
            await this.syncAndResumeServerSession(this.sessionState.id);
          }

          if (this.sessionState?.status === 'in_progress') {
            this.startLiveSessionSync();
          }

          this.sessionState.scheduleRecords=Array.isArray(scheduleRes)?scheduleRes:scheduleRes.sessions || [];
          this.renderMainContent();
          this.updateNavbarBadge();
          if (this.sessionState?.status === 'in_progress') {
            this.focusScanInput();
          }
          break;
        }
        case 'student-cards': {
          if (!this.students || this.students.length === 0) {
            const studentsRes = await request('/students');
            this.students = Array.isArray(studentsRes) ? studentsRes : (studentsRes.students || []);
          }
          if (!this.groups || this.groups.length === 0) {
            const groupsRes = await request('/groups');
            this.groups = Array.isArray(groupsRes) ? groupsRes : (groupsRes.groups || []);
          }
          this.renderMainContent();
          break;
        }
        case 'materials': {
          const [matRes, grpRes] = await Promise.all([
            request('/materials'),
            request('/groups'),
          ]);
          this.materials = Array.isArray(matRes) ? matRes : (matRes.materials || []);
          this.groups = Array.isArray(grpRes) ? grpRes : (grpRes.groups || []);
          this.materialsGroupId = this.materialsGroupId || 'all';
          this.saveCache('materials', this.materials);
          try {
            localStorage.setItem(this.getStorageKey('centrly_materials'), JSON.stringify(this.materials));
            localStorage.setItem(this.getStorageKey('centrly_platform_content'), JSON.stringify(this.materials));
          } catch (_) {}
          this.saveCache('groups', this.groups);
          this.renderMainContent();
          break;
        }
        case 'video-lessons': {
          const [matRes, grpRes, stdRes] = await Promise.all([
            request('/materials?type=video'),
            request('/groups'),
            request('/students'),
          ]);
          this.materials = Array.isArray(matRes) ? matRes : (matRes.materials || []);
          this.groups = Array.isArray(grpRes) ? grpRes : (grpRes.groups || []);
          this.students = Array.isArray(stdRes) ? stdRes : (stdRes.students || []);
          this.videoLessonsGroupId = this.videoLessonsGroupId || 'all';
          this.saveCache('materials', this.materials);
          try {
            localStorage.setItem(this.getStorageKey('centrly_materials'), JSON.stringify(this.materials));
            localStorage.setItem(this.getStorageKey('centrly_platform_content'), JSON.stringify(this.materials));
          } catch (_) {}
          this.saveCache('groups', this.groups);
          this.saveCache('students', this.students);
          this.renderMainContent();
          break;
        }
        case 'platform-builder': {
          let [res, viewsRes, onlineSubsRes, stdRes] = await Promise.all([
            request('/platform/settings'),
            request('/platform/video-views'),
            request('/quizzes/submissions'),
            (!this.students || this.students.length === 0) ? request('/students') : Promise.resolve(this.students)
          ]);

          if (Array.isArray(stdRes) && stdRes.length > 0) {
            this.students = stdRes;
          } else if (stdRes?.students && Array.isArray(stdRes.students)) {
            this.students = stdRes.students;
          }

          const onlineSubmissions = Array.isArray(onlineSubsRes) 
            ? onlineSubsRes 
            : (Array.isArray(onlineSubsRes?.submissions) ? onlineSubsRes.submissions : (this.quizzesState?.onlineSubmissions || []));
          window.__centrlyOnlineSubmissions = onlineSubmissions;

          // A successful response with no settings means there is no platform.
          // Do not resurrect old settings from local storage after a reset or account change.
          const finalSettings = res?.settings ?? null;
          if (finalSettings && finalSettings.theme_preset) {
            try {
              localStorage.setItem('portal_theme', finalSettings.theme_preset);
              localStorage.setItem(this.getStorageKey('centrly_platform_settings'), JSON.stringify(finalSettings));
            } catch (_) {}
          }

          this.platformBuilderState = {
            settings: finalSettings,
            destination: res?.destination || null,
            plan: res?.plan || { is_pro: false },
            views: viewsRes?.views || [],
            onlineSubmissions: onlineSubmissions,
            setupDraft: this.platformBuilderState?.setupDraft
          };
          this.saveCache('platformBuilderState', this.platformBuilderState);
          this.renderMainContent();
          window.teacherPlatformActions?.watchDestination?.();
          break;
        }
        case 'homework': {
          const [matRes, grpRes] = await Promise.all([
            request('/materials'),
            request('/groups'),
          ]);
          const materialsList = Array.isArray(matRes) ? matRes : (matRes.materials || []);
          const hwAssignments = materialsList.filter(m => m.is_homework && m.type !== 'online_quiz');
          const groupsList = Array.isArray(grpRes) ? grpRes : (grpRes.groups || []);
          
          let selectedMaterialId = this.homeworkState?.selectedMaterialId || (hwAssignments[0]?.id || '');
          let selectedGroupId = this.homeworkState?.selectedGroupId || 'all';
          let activeTab = this.homeworkState?.activeTab || 'submitted';
          let subTab = this.homeworkState?.subTab || 'pending';

          let submissionsData = { assignments: hwAssignments, submitted: [], missing: [] };
          if (selectedMaterialId) {
              let url = `/homework/submissions?material_id=${encodeURIComponent(selectedMaterialId)}`;
              if (selectedGroupId && selectedGroupId !== 'all') {
                url += `&group_id=${encodeURIComponent(selectedGroupId)}`;
              }
              submissionsData = await request(url);
          }

          const currentHw = hwAssignments.find(a => a.id === selectedMaterialId) || hwAssignments[0] || null;

          this.homeworkState = {
            assignments: hwAssignments,
            currentHomework: currentHw,
            groups: groupsList,
            selectedMaterialId,
            selectedGroupId,
            activeTab,
            subTab,
            submitted: submissionsData.submitted || [],
            missing: submissionsData.missing || [],
          };
          try {
            localStorage.setItem(this.getStorageKey('centrly_materials'), JSON.stringify(materialsList));
            localStorage.setItem(this.getStorageKey('centrly_platform_content'), JSON.stringify(materialsList));
          } catch (_) {}
          this.renderMainContent();
          break;
        }
        case 'assistants': {
          const [astRes, grpRes] = await Promise.all([
            request('/assistants'),
            request('/groups'),
          ]);
          this.teacherAssistants = Array.isArray(astRes) ? astRes : (astRes.assistants || []);
          this.groups = Array.isArray(grpRes) ? grpRes : (grpRes.groups || []);
          this.saveCache('teacherAssistants', this.teacherAssistants);
          this.saveCache('groups', this.groups);
          this.renderMainContent();
          break;
        }
      }
    } catch (err) {
      console.warn('loadRouteData error:', err);
      const isAuthErr = err.message && (
        err.message.includes('token') ||
        err.message.includes('UNAUTHORIZED') ||
        err.message.includes('401')
      );

      if (isAuthErr && !retried) {
        // Try refreshing token once and re-attempting route load
        const refreshed = await authService.tryRefreshSession().catch(() => false);
        if (refreshed) {
          try {
            await this.loadRouteData(route, true);
            return;
          } catch (_) {}
        }
      }

      if (err.status === 402 || err.data?.error?.code?.startsWith('SUBSCRIPTION_') || err.data?.error?.code === 'PLAN_FEATURE_REQUIRED') { this.commercialRouteBlocks = {...this.commercialRouteBlocks, [route]:err.data?.error?.code || true}; }
      if (this.routeErrors) {
        const hasRefresh = Boolean(authService.getRefreshToken());
        this.routeErrors[route] = (isAuthErr && !hasRefresh)
          ? 'انتهت صلاحية الجلسة. يرجى إعادة تسجيل الدخول لمتابعة العمل بأمان.'
          : (err.message || 'حدث خطأ أثناء تحميل البيانات من الخادم. يرجى التحقق من الاتصال والمحاولة مجدداً.');
      }
      this.renderMainContent();
    } finally {
      this.routeLoadingState[route] = false;
      if (this.currentRoute === route) this.renderMainContent();
    }
  }

  renderApp(force = false) {
    applyLocale();
    if (this.delegation?.isActive && !this.delegation.isActive()) return;
    if (!this.workspaceReady) {
      const target = this.getAppEl();
      if (target) target.innerHTML = this.renderRouteLoading();
      this.ensureWorkspaceModules().then(() => this.renderApp(force)).catch(() => {
        this.renderWorkspaceLoadError();
      });
      return;
    }
    window.__centrlyLoaded = true;
    const appEl = this.getAppEl();
    const mainContentEl = document.getElementById('mainContent');
    const appContainer = document.querySelector('.app-container');

    if (this.user?.role !== 'admin' && !force && appEl && mainContentEl && appContainer) {
      document.querySelectorAll('.app-sidebar .nav-link').forEach(btn => {
        const onclickAttr = btn.getAttribute('onclick') || '';
        const match = onclickAttr.match(/navigate\('([^']+)'\)/);
        const btnRoute = match ? match[1] : '';
        const isActive = btnRoute === this.currentRoute;
        btn.classList.toggle('active', isActive);
        btn.style.background = '';
        btn.style.color = '';
        const title = btn.querySelector('.nav-title');
        if (title) title.style.color = '';
        const icon = btn.querySelector('.nav-icon');
        if (icon) icon.style.color = '';
        const svg = btn.querySelector('svg');
        if (svg) svg.setAttribute('stroke', isActive ? '#ffffff' : '#64748b');
      });

      this.renderMainContent();
      this.updateNavbarBadge();
      return;
    }

    if (this.user?.role === 'admin') {
      if (appEl) appEl.innerHTML = renderAdminShell(this,this.getContentHtml(this.currentRoute));
      return;
    }
    const html = `
      <div class="app-container">
        ${renderSidebar(this.currentRoute, this.user, { hasPin: this.hasSecurityPin, isUnlocked: this.isFinancialUnlocked }, this.delegation, this.billingState)}
        ${!this.delegation && this.user?.role !== 'admin' ? '<centrly-startup-progress></centrly-startup-progress>' : ''}
        <div class="app-main">
          ${renderNavbar(this.user, this.getActiveSessionSummary())}
          <main class="content-body" id="mainContent">
            ${this.getContentHtml(this.currentRoute)}
          </main>
        </div>
      </div>
    `;
    if (appEl) appEl.innerHTML = html;
    if (this.currentRoute === 'students') {
      this.initStudentsTableScrollSync();
    }
    if (['platform-builder', 'video-lessons'].includes(this.currentRoute)) {
      initTeacherPlatformPreviewCarousel();
    }
  }

  renderMainContent() {
    if (this.delegation?.isActive && !this.delegation.isActive()) return;
    syncSidebarPlanBadges(this.user,this.billingState);
    const el = document.getElementById('mainContent');
    if (el) el.innerHTML = this.getContentHtml(this.currentRoute);
    if (this.currentRoute === 'students') {
      this.initStudentsTableScrollSync();
      if (typeof this.filterStudentsTable === 'function') {
        this.filterStudentsTable();
      }
    }
    if (['platform-builder', 'video-lessons'].includes(this.currentRoute)) {
      initTeacherPlatformPreviewCarousel();
    }
  }

  renderRouteLoading(route = this.currentRoute) {
    return renderRouteSkeleton(route, getLocale() === 'en');
  }

  getContentHtml(route) {
    if (this.delegation && !this.delegation.canNavigate(route)) return markup('<section class="card"><h1>هذه الصفحة غير متاحة ضمن صلاحياتك</h1></section>');
    // Decide the final view only after the route request settles, including access checks.
    const isRouteFetching = Boolean(this.routeLoadingState[route]);
    if (isRouteFetching) return this.renderRouteLoading(route);
    if(route==='online-quizzes' && this.commercialRouteBlocks?.[route]==='PLAN_FEATURE_REQUIRED')return renderOnlineQuizPreview();
    if(route==='online-quizzes' && !this.dataLoadedState[route] && !this.routeErrors?.[route] && !this.commercialRouteBlocks?.[route])return this.renderRouteLoading(route);
    const adminContent = renderAdminPage(this);
    if (adminContent !== null) return adminContent;
    if (this.commercialRouteBlocks?.[route]==='PLAN_FEATURE_REQUIRED' && ['platform-builder','video-lessons'].includes(route)) {
      const platform=route==='platform-builder';
      const en=getLocale()==='en';
      return `<section class="card plan-feature-preview" dir="${en?'ltr':'rtl'}" style="padding:clamp(16px,3vw,28px);display:grid;gap:1.15rem;min-width:0;border-radius:20px">
        <style>.plan-feature-preview>div{min-width:0}.plan-feature-preview h1{font-size:clamp(22px,3vw,28px);line-height:1.5;margin:12px 0 8px}.plan-feature-preview>div>p{font-size:14px;line-height:1.9;margin:0;color:#52617a}.plan-feature-preview>.btn{min-height:48px!important;border-radius:12px}@media(max-width:600px){.plan-feature-preview>.btn{width:100%!important}.plan-feature-preview .ppv-login-nav{gap:8px}.plan-feature-preview .ppv-url{font-size:11px}}</style>
        <div><span class="badge">Pro</span><h1>${platform?(en?'Your teaching platform':'منصتك التعليمية'):(en?'Lesson videos':'فيديوهات الشرح والحل')}</h1><p>${en?'Available with Pro or Max. Upgrade to activate this feature.':markup('الميزة متاحة في باقتي <bdi dir="ltr">Pro</bdi> و <bdi dir="ltr">Max</bdi>. فعّلها بترقية اشتراكك.')}</p></div>
        ${platform?renderTeacherPlatformPreview(en):renderVideoLessonsPreview(en)}
        ${this.delegation?`<p>${en?'Ask the teacher to update the subscription.':'راجع المدرس لتعديل الاشتراك.'}</p>`:`<button type="button" class="btn btn-primary" style="min-height:44px;width:fit-content" onclick="window.centrlyApp.navigate('billing')">${en?'View plans':'عرض الباقات'}</button>`}
      </section>`;
    }
    if (this.commercialRouteBlocks?.[route] === 'SUBSCRIPTION_EXPIRED') {
      return renderSubscriptionExpiredView({en:getLocale()==='en', delegated:Boolean(this.delegation)});
    }
    if (this.routeErrors && this.routeErrors[route]) {
      const isAuthErr = this.routeErrors[route].includes('الجلسة') || this.routeErrors[route].includes('token');
      return `
        <div class="card" style="text-align: center; padding: 2.5rem; border-top: 4px solid var(--centrly-danger); margin: 1rem 0;" dir="rtl">
          <div style="font-size: 2.5rem; margin-bottom: 0.5rem; color: var(--centrly-danger); display: flex; justify-content: center;">
            ${getIcon('risk', 40)}
          </div>
          <h3 style="color: var(--centrly-danger); font-size: 1.2rem; font-weight: 800; margin: 0 0 0.5rem 0;">${isAuthErr ? 'انتهت صلاحية الجلسة' : 'تعذر تحميل بيانات هذه الصفحة'}</h3>
          <p style="color: var(--centrly-text); font-size: 0.9rem; margin: 0 0 1.25rem 0; line-height: 1.6;">
            ${escapeHtml(this.routeErrors[route])}
          </p>
          ${this.commercialRouteBlocks?.[route] ? this.delegation ? markup('<p>راجع المدرس لتعديل الاشتراك.</p>') : html`<button class="btn btn-primary" style="min-height:44px" onclick="window.centrlyApp.navigate('billing')">مراجعة الاشتراك والباقات</button>` : isAuthErr ? html`
            <button class="btn btn-primary btn-sm" onclick="window.centrlyApp.renderAuth('login')" style="font-weight: 700; padding: 0.5rem 1.5rem;">
              <span>تسجيل الدخول مجدداً</span>
            </button>
          ` : html`
            <button class="btn btn-secondary btn-sm" onclick="window.centrlyApp.retryRoute('${route}')" style="font-weight: 700;">
              ${getIcon('refresh', 14)} <span>إعادة المحاولة</span>
            </button>
          `}
        </div>
      `;
    }

    switch (route) {
      case 'announcement-admin':
        return renderAnnouncementAdminView(this.announcementAdminData?.actorId===this.user?.id?this.announcementAdminData:{});
      case 'announcements':
        return renderAnnouncementsView(this.announcementsData?.actorId===this.user?.id?this.announcementsData:{},this);
      case 'support':
      case 'admin-support':
        return renderSupportView(this.supportData?.actorId===this.user?.id?this.supportData:{},this.user);
      case 'admin-dashboard':
        return renderBusinessOwnerDashboard(this.adminOverviewData || {});
      case 'admin-proofs':
        return renderAdminPaymentProofsView(this.adminProofsData || {}, this.adminProofsFilter || 'pending');
      case 'admin-tenants':
        return renderAdminTenantsView(this.adminTenantsData || {}, this.adminTenantsFilter || 'all', this.adminTenantsSearchQuery || '');
      case 'admin-outreach':
        return renderAdminOutreachView(this.adminOutreachData || {}, this.adminOutreachFilter || 'all', this.adminOutreachSearchQuery || '');
      case 'coupons':
        if (!this.isPlatformAdmin(this.user)) {
          return renderTeacherDashboard(this.dashboardData || {}, this.user || {}, {
            hasPin: this.hasSecurityPin,
            isUnlocked: this.isFinancialUnlocked,
            hideNumbers: this.hideFinancialNumbers,
          });
        }
        return renderCouponsView(this.giftCodes || [], this.user || {});
      case 'dashboard':
        return renderTeacherDashboard(this.dashboardData || {}, this.user || {}, {
          hasPin: this.hasSecurityPin,
          isUnlocked: this.isFinancialUnlocked,
          hideNumbers: this.hideFinancialNumbers,
        });
      case 'materials':
        return renderMaterialsView(this.materials, this.groups, this.materialsGroupId);
      case 'video-lessons':
        return renderVideoLessonsView(this.materials, this.groups, this.students, this.videoLessonsGroupId, this.user);
      case 'platform-builder':
        return renderTeacherPlatformBuilderView(this.platformBuilderState || {}, this.user, this.students || []);
      case 'homework':
        return renderHomeworkReviewView(this.homeworkState || {});
      case 'assistants':
        return renderTeacherAssistantsView(this.teacherAssistants, this.groups, {
          hasPin: this.hasSecurityPin,
          isUnlocked: this.isFinancialUnlocked,
          hideNumbers: this.hideFinancialNumbers,
        });
      case 'center-dashboard':
        return renderCenterOwnerDashboard(this.centerDashboardState);
      case 'center-sessions':
        return renderCenterSessionsView(this.centerSessionsState, this.groups, this.centerRooms, this.centerTeachers);
      case 'center-teachers':
        return renderCenterTeachersView(this.centerTeachers, this.groups);
      case 'center-assistants':
        return renderCenterAssistantsView(this.centerAssistants, this.centerTeachers);
      case 'center-rooms':
        return renderCenterRoomsView(this.centerRooms);
      case 'online-quizzes':
      case 'paper-exams':
      case 'quizzes':
        return renderTeacherQuizzesView(
          this.quizzesState, 
          this.groups, 
          this.students, 
          isRouteFetching, 
          Boolean(this.dataLoadedState['quizzes'] || this.dataLoadedState[this.currentRoute]),
          this.user,
          this.currentRoute
        );
      case 'calendar':
        return renderTeacherCalendar(this.calendarState);
      case 'sessions':
        return renderSessionsView(this.sessionState, this.user, this.groups);
      case 'students':
        return renderStudentsView(
          this.students, 
          this.groups, 
          this.studentsLoading || isRouteFetching, 
          this.billingState, 
          Boolean(this.dataLoadedState['students'])
        );
      case 'student-cards':
        return renderStudentCardsView(this.students, this.groups, this.user);
      case 'reports':
        return renderStudentReportsView(this.reportsState, {
          hasPin: this.hasSecurityPin,
          isUnlocked: this.isFinancialUnlocked,
          hideNumbers: this.hideFinancialNumbers,
        });
      case 'groups':
        return renderGroupsView(
          this.groups, 
          this.user, 
          isRouteFetching, 
          Boolean(this.dataLoadedState['groups'])
        );
      case 'risk-watchlist':
        return renderRiskWatchlistView(this.watchlistData || this.dashboardData?.atRiskStudents || []);
      case 'billing':
        return renderBillingView(this.billingState || {}, this.user || {});
      case 'settings':
        return renderTeacherSettingsView(this.settingsState, this.user, this.billingState || {}, this.whatsappState || {}, {
          hasPin: this.hasSecurityPin,
          isUnlocked: this.isFinancialUnlocked
        });
      case 'whatsapp':
        return renderWhatsAppSettingsView(this.whatsappState || {});
      case 'whatsapp-inbox': {
        const isAdmin = this.isPlatformAdmin(this.user);
        if (!isAdmin) {
          return this.renderRouteView('dashboard');
        }
        return renderWhatsAppCenterView(
          this.whatsappInboxData || {
            stats: { total_sent: 0, total_replied: 0, pending_reply: 0, reply_rate: 0 },
            conversations: [],
            total_students: (this.students?.length || 68),
          },
          this.whatsappActiveTab || 'inbox'
        );
      }
      case 'activity-logs': {
        const isAdmin = this.user?.role === 'admin';
        if (isAdmin) {
          return renderMessageLogsView(this.messageLogs);
        }
        const isCenter = this.user?.role === 'center_owner' || this.user?.account_type === 'center';
        if (isCenter) {
          return renderCenterSettlementsView(this.centerDashboardState);
        }
        return renderMessageLogsView(this.messageLogs);
      }
      default: {
        const isAdmin = this.user?.role === 'admin';
        if (isAdmin) {
          return renderBusinessOwnerDashboard(this.adminOverviewData || {});
        }
        const isCenter = this.user?.role === 'center_owner' || this.user?.account_type === 'center';
        if (isCenter) {
          return renderCenterOwnerDashboard(this.centerDashboardState);
        }
        return renderTeacherDashboard(this.dashboardData || {}, this.user || {}, {
          hasPin: this.hasSecurityPin,
          isUnlocked: this.isFinancialUnlocked,
          hideNumbers: this.hideFinancialNumbers,
        });
      }
    }
  }

  // Modal Helper Functions
  openEarningsBreakdown(trigger) {
    const template=trigger?.closest('.earnings-estimate')?.querySelector('.earnings-breakdown-template');
    if(!template)return;
    const en=getLocale()==='en';
    this.showModal(trigger.getAttribute('data-popup-title') || (en?'Estimated earnings calculation':'تفاصيل حساب الأرباح التقديرية'),template.innerHTML,`<button type="button" class="btn btn-secondary" style="min-height:44px" onclick="window.centrlyApp.closeModal()">${en?'Close':'إغلاق'}</button>`,'900px');
    this._modalReturnFocus=trigger;
    this.setupModalKeyboardShortcuts();
    const modal=document.getElementById('centrlyCustomModal');
    modal?.querySelector('.modal-header button')?.focus({preventScroll:true});
    modal?.addEventListener('keydown',event=>{
      if(event.key!=='Tab')return;
      const buttons=[...modal.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')].filter(el=>el.getClientRects().length);
      const first=buttons[0],last=buttons.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
    });
  }

  showModal(title, bodyHtml, footerHtml) {
    const customMaxWidth = arguments[3] || null;
    this.closeModal();
    const modalEl = document.createElement('div');
    modalEl.id = 'centrlyCustomModal';
    modalEl.className = 'modal-overlay';
    modalEl.innerHTML = `
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="centrlyModalTitle" dir="${getLocale()==='en'?'ltr':'rtl'}"${customMaxWidth ? ` style="max-width: ${customMaxWidth};"` : ''}>
        <div class="modal-header">
          <h3 id="centrlyModalTitle" style="margin: 0; font-size: 1.15rem; font-weight: 800; color: var(--centrly-ink);">${renderSystemText(title)}</h3>
          <button type="button" aria-label="${getLocale()==='en'?'Close':'إغلاق'}" class="btn btn-secondary btn-sm" onclick="window.centrlyApp.closeModal()" style="min-width:44px;min-height:44px;padding: 0.35rem 0.55rem; border: none; cursor: pointer; display: flex; align-items: center;justify-content:center;">${getIcon('close', 16, '#64748b')}</button>
        </div>
        <div class="modal-body" style="font-size: 0.9rem; line-height: 1.6;">
          ${bodyHtml}
        </div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    `;
    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) this.closeModal();
    });
    document.body.appendChild(modalEl);

    // Auto-focus first input for immediate typing
    setTimeout(() => {
      if (!modalEl.isConnected || modalEl.contains(document.activeElement)) return;
      const firstInput = modalEl.querySelector('input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled])');
      if (firstInput) firstInput.focus();
    }, 60);
  }

  closeModal() {
    const existing = document.getElementById('centrlyCustomModal');
    if (existing) {
      existing.remove();
      const trigger=this._modalReturnFocus;this._modalReturnFocus=null;
      if(trigger?.isConnected)trigger.focus({preventScroll:true});
    }
  }

  setupModalKeyboardShortcuts() {
    if (this._modalKeydownBound) return;
    this._modalKeydownBound = true;

    document.addEventListener('keydown', (e) => {
      // Find active modal overlay
      const customModal = document.getElementById('centrlyCustomModal');
      const confirmModal = document.getElementById('centrlyConfirmModal');
      const cameraModal = document.getElementById('cameraScannerModal');
      const scannerModal = document.getElementById('scannerSetupModal');
      const quotaModal = document.getElementById('quotaBlockedModal');
      const paymentModal = document.getElementById('paymentProofModal');
      const genericModal = document.querySelector('.modal-overlay:not([style*="display: none"])');

      const activeModal = customModal || confirmModal || cameraModal || scannerModal || quotaModal || paymentModal || genericModal;
      if (!activeModal || !document.body.contains(activeModal)) return;

      const style = window.getComputedStyle(activeModal);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return;

      // 1. Handle Escape -> Close modal
      if (e.key === 'Escape') {
        e.preventDefault();
        if (customModal) {
          this.closeModal();
        } else if (confirmModal) {
          confirmModal.remove();
        } else if (cameraModal) {
          if (typeof this.closeCameraScannerModal === 'function') this.closeCameraScannerModal();
          else cameraModal.remove();
        } else if (scannerModal) {
          scannerModal.remove();
        } else if (quotaModal) {
          quotaModal.remove();
        } else if (paymentModal) {
          paymentModal.remove();
        } else {
          const closeBtn = activeModal.querySelector('.modal-header button, button.btn-secondary, button[onclick*="close"]');
          if (closeBtn) closeBtn.click();
          else activeModal.remove();
        }
        return;
      }

      // 2. Handle Enter -> Save / Submit modal
      if (e.key === 'Enter') {
        const target = e.target;

        // In a textarea: allow regular Enter for line-breaks.
        // Pressing Ctrl+Enter or Cmd+Enter triggers submit.
        if (target && target.tagName === 'TEXTAREA') {
          if (!e.ctrlKey && !e.metaKey) {
            return;
          }
        }

        // If target is already a button, let the browser fire the native click unless Ctrl/Cmd was pressed
        if (target && target.tagName === 'BUTTON' && !e.ctrlKey && !e.metaKey) {
          return;
        }

        e.preventDefault();

        // If confirm modal is active, trigger confirm action button
        if (confirmModal && activeModal === confirmModal) {
          const confirmBtn = confirmModal.querySelector('#confirmModalActionBtn');
          if (confirmBtn && !confirmBtn.disabled) {
            confirmBtn.click();
            return;
          }
        }

        // Identify associated form
        const form = (target && target.closest('form')) || activeModal.querySelector('form');

        // Locate primary submit or save button
        let primaryBtn = null;
        if (form && form.id) {
          primaryBtn = document.querySelector(`button[form="${form.id}"][type="submit"], button[form="${form.id}"].btn-primary`);
        }
        if (!primaryBtn && form) {
          primaryBtn = form.querySelector('button[type="submit"], input[type="submit"], button.btn-primary');
        }
        if (!primaryBtn) {
          primaryBtn = activeModal.querySelector(
            '#confirmModalActionBtn, button[type="submit"], .modal-footer .btn-primary, .modal-footer button:not(.btn-secondary), .modal-body button.btn-primary, button.btn-primary'
          );
        }

        if (primaryBtn && !primaryBtn.disabled) {
          primaryBtn.click();
          return;
        }

        // Fallback: Submit form directly if found
        if (form) {
          if (typeof form.requestSubmit === 'function') {
            form.requestSubmit();
          } else {
            form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
          }
        }
      }
    });
  }

  showToast(message, type = 'success') {
    let container = document.getElementById('centrlyToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'centrlyToastContainer';
      container.style.cssText = `
        position: fixed;
        bottom: 16px;
        left: 16px;
        z-index: 999999;
        display: flex;
        flex-direction: column;
        gap: 8px;
        max-width: 420px;
        width: calc(100% - 32px);
        pointer-events: none;
      `;
      document.body.appendChild(container);
    }

    // Limit active toasts to 2 max so they never pile up on mobile screens
    while (container.children.length >= 2) {
      container.firstElementChild.remove();
    }

    const toast = document.createElement('div');
    toast.style.cssText = `
      pointer-events: auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 18px;
      border-radius: 10px;
      font-size: 0.9rem;
      font-weight: 700;
      box-shadow: 0 10px 30px rgba(0,0,0,0.18);
      transform: translateY(20px);
      opacity: 0;
      transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      direction: rtl;
    `;

    if (type === 'success') {
      toast.style.background = '#059669';
      toast.style.color = '#ffffff';
      toast.style.border = '1px solid #10b981';
      toast.style.boxShadow = '0 10px 25px rgba(5, 150, 105, 0.4)';
    } else if (type === 'warning') {
      toast.style.background = '#d97706';
      toast.style.color = '#ffffff';
      toast.style.border = '1px solid #f59e0b';
      toast.style.boxShadow = '0 10px 25px rgba(217, 119, 6, 0.4)';
    } else if (type === 'error' || type === 'danger') {
      toast.style.background = '#dc2626';
      toast.style.color = '#ffffff';
      toast.style.border = '1px solid #ef4444';
      toast.style.boxShadow = '0 10px 25px rgba(220, 38, 38, 0.4)';
    } else {
      toast.style.background = '#1d4ed8';
      toast.style.color = '#ffffff';
      toast.style.border = '1px solid #3b82f6';
      toast.style.boxShadow = '0 10px 25px rgba(29, 78, 216, 0.4)';
    }

    const toastIcon = type === 'success' 
      ? getIcon('check', 16, '#ffffff') 
      : ((type === 'error' || type === 'danger') 
        ? getIcon('close', 16, '#ffffff') 
        : (type === 'warning' ? getIcon('alertTriangle', 16, '#ffffff') : getIcon('lightbulb', 16, '#ffffff')));

    toast.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px; flex: 1;">
        <span style="display: flex; align-items: center;">${toastIcon}</span>
        <span>${escapeHtml(message)}</span>
      </div>
      <button style="background: transparent; border: none; color: #fff; cursor: pointer; padding: 0 4px; opacity: 0.85; display: flex; align-items: center;" onclick="this.parentElement.remove()">${getIcon('close', 14, '#ffffff')}</button>
    `;

    container.appendChild(toast);
    requestAnimationFrame(() => {
      toast.style.transform = 'translateY(0)';
      toast.style.opacity = '1';
    });

    setTimeout(() => {
      toast.style.transform = 'translateY(20px)';
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 350);
    }, 2500);
  }

  showConfirmModal({ title, message, confirmText = 'حذف', cancelText = 'إلغاء', onConfirm, isDanger = true }) {
    const existing = document.getElementById('centrlyConfirmModal');
    if (existing) existing.remove();

    const modalEl = document.createElement('div');
    modalEl.id = 'centrlyConfirmModal';
    modalEl.className = 'modal-overlay';
    modalEl.style.cssText = `
      position: fixed; inset: 0; z-index: 100000;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(4px);
      display: flex; align-items: center; justify-content: center; padding: 1rem;
      overflow-y: auto;
    `;
    modalEl.innerHTML = `
      <div class="modal-dialog" dir="${getLocale()==='en'?'ltr':'rtl'}" style="background: #ffffff; border-radius: 14px; max-width: 440px; width: 100%; box-shadow: 0 25px 50px rgba(0,0,0,0.25); overflow: hidden; border: 1px solid var(--centrly-line); margin: auto; max-height: calc(100vh - 2rem); display: flex; flex-direction: column;">
        <div style="padding: 1.25rem 1.5rem; border-bottom: 1px solid var(--centrly-line); display: flex; justify-content: space-between; align-items: center;">
          <h3 style="margin: 0; font-size: 1.1rem; font-weight: 800; color: ${isDanger ? 'var(--centrly-danger)' : 'var(--centrly-ink)'};">
            ${escapeHtml(title)}
          </h3>
          <button onclick="document.getElementById('centrlyConfirmModal')?.remove()" style="background: transparent; border: none; cursor: pointer; color: var(--centrly-text); display: flex; align-items: center;">${getIcon('close', 16, 'currentColor')}</button>
        </div>
        <div style="padding: 1.5rem; font-size: 0.925rem; color: var(--centrly-ink); line-height: 1.6; white-space: pre-line;">
          ${escapeHtml(message)}
        </div>
        <div style="padding: 1rem 1.5rem; background: var(--centrly-surface); border-top: 1px solid var(--centrly-line); display: flex; justify-content: flex-end; gap: 0.75rem;">
          <button id="confirmModalCancelBtn" class="btn" style="background: #ffffff; color: #1e293b; border: 1px solid #cbd5e1; font-weight: 700; padding: 0.5rem 1.25rem; border-radius: 8px; cursor: pointer;">
            ${escapeHtml(cancelText)}
          </button>
          <button id="confirmModalActionBtn" class="btn" style="background: ${isDanger ? '#ef4444' : 'var(--centrly-blue-700)'}; color: #ffffff; border: none; font-weight: 800; padding: 0.5rem 1.4rem; border-radius: 8px; cursor: pointer; box-shadow: 0 4px 12px ${isDanger ? 'rgba(239,68,68,0.35)' : 'rgba(37,99,235,0.35)'};">
            ${escapeHtml(confirmText)}
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);

    document.getElementById('confirmModalCancelBtn').onclick = () => {
      modalEl.remove();
    };
    document.getElementById('confirmModalActionBtn').onclick = async () => {
      const btn = document.getElementById('confirmModalActionBtn');
      if (btn) {
        btn.disabled = true;
        btn.style.opacity = '0.5';
        btn.style.pointerEvents = 'none';
      }
      modalEl.remove();
      if (onConfirm) await onConfirm();
    };
  }

  async ensureTeacherPhoneVerified() {
    if (!this.user || this.delegation) return true;
    const role = this.user.role || 'teacher';
    if (!['owner', 'teacher'].includes(role) && this.user.account_type !== 'teacher') return true;

    const cacheKey = 'centrly_phone_verified_' + this.user.id;
    if (localStorage.getItem(cacheKey) === 'true') {
      return true;
    }

    try {
      const info = await request('/auth/phone/info', { method: 'POST', body: {} });
      if (info?.verified) {
        localStorage.setItem(cacheKey, 'true');
        return true;
      }
      this.renderMandatoryPhoneVerification(info);
      return false;
    } catch (err) {
      if (err?.status === 401) return true;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
      console.warn('Teacher phone verification check:', err);
      return true;
    }
  }

  renderMandatoryPhoneVerification(info) {
    window.__centrlyLoaded = true;
    this.currentRoute = 'phone-verification';
    const appEl = this.getAppEl();
    if (!appEl) return;

    appEl.innerHTML = html`
      <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background-color: #f8fafc; padding: 1.5rem; font-family: 'Cairo', system-ui, -apple-system, sans-serif; direction: rtl;">
        <div style="max-width: 460px; width: 100%; background: #ffffff; border-radius: 1.25rem; padding: 2.25rem 2rem; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.03); border: 1px solid #e2e8f0; position: relative;">
          
          <div style="text-align: center; margin-bottom: 1.5rem;">
            <div style="margin: 0 auto 0.75rem; width: 56px; height: 56px; background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); border-radius: 1rem; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 20px rgba(37, 99, 235, 0.25); color: #fff; font-size: 1.5rem; font-weight: 900;">
              سـ
            </div>
            <span style="display: inline-block; padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; background: #eff6ff; color: #1d4ed8; margin-bottom: 0.5rem; border: 1px solid #dbeafe;">
              خطوة إجبارية لتفعيل الحساب
            </span>
            <h1 style="font-size: 1.35rem; font-weight: 800; margin: 0 0 0.35rem 0; color: #0f172a;">
              تأكيد رقم الموبايل
            </h1>
            <p style="font-size: 0.85rem; color: #64748b; margin: 0; line-height: 1.6;">
              أهلاً بك <strong>${escapeHtml(this.user?.full_name || this.user?.name || 'يا أستاذنا')}</strong>! للحفاظ على أمان حسابك وتفعيل السنتر، أكّد ملكية رقم موبايلك عبر كود SMS.
            </p>
          </div>

          <div id="mandatory-phone-verification-container" style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 1rem; padding: 1.25rem;"></div>

          <div style="margin-top: 1rem; text-align: center;">
            <button type="button" id="btnToggleChangePhone" onclick="const f=document.getElementById('mandatory-change-phone-form');if(f){f.style.display=f.style.display==='none'?'block':'none';}" style="background: none; border: none; color: #2563eb; font-size: 0.8rem; font-family: inherit; font-weight: 700; cursor: pointer; text-decoration: underline;">
              الرقم به خطأ؟ اضغط لتعديله
            </button>
            <div id="mandatory-change-phone-form" style="display: none; margin-top: 0.75rem; background: #f1f5f9; padding: 0.85rem; border-radius: 0.75rem; border: 1px dashed #cbd5e1;">
              <form onsubmit="window.centrlyApp && window.centrlyApp.handleChangePhoneInVerification ? window.centrlyApp.handleChangePhoneInVerification(event) : event.preventDefault()" style="display: flex; gap: 0.5rem; align-items: center;">
                <input type="tel" id="mandatoryNewPhoneInput" placeholder="01xxxxxxxxx" dir="ltr" required style="flex: 1; padding: 0.5rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 0.5rem; font-family: inherit; font-size: 0.9rem;">
                <button type="submit" class="btn btn-primary btn-sm" style="padding: 0.5rem 0.75rem; font-size: 0.8rem; white-space: nowrap;">تأكيد وتغيير</button>
              </form>
            </div>
          </div>

          <div style="margin-top: 1.5rem; border-top: 1px solid #f1f5f9; padding-top: 1rem; text-align: center;">
            <button type="button" onclick="window.centrlyApp && window.centrlyApp.logout ? window.centrlyApp.logout() : (location.href='/?view=login')" 
              style="background: none; border: none; color: #64748b; font-size: 0.8rem; font-family: inherit; font-weight: 600; cursor: pointer; text-decoration: underline;">
              تسجيل الخروج أو استخدام حساب آخر
            </button>
          </div>
        </div>
      </div>
    `;

    const container = document.getElementById('mandatory-phone-verification-container');
    if (!container) return;

    mountPhoneVerification(container, {
      info,
      requestChallenge: () => request('/auth/phone/challenge', { method: 'POST', body: {} }),
      requestCode: (proof = {}) => request('/auth/phone/request', { method: 'POST', body: proof }),
      verifyCode: body => request('/auth/phone/verify', { method: 'POST', body }),
      onVerified: async () => {
        const cacheKey = 'centrly_phone_verified_' + this.user.id;
        localStorage.setItem(cacheKey, 'true');
        this.showToast(uiText('تم تأكيد رقم الموبايل بنجاح!'), 'success');
        setTimeout(() => {
          this.init();
        }, 500);
      }
    });
  }

  async handleChangePhoneInVerification(e) {
    e?.preventDefault();
    const input = document.getElementById('mandatoryNewPhoneInput');
    const raw = normalizeDigits(input?.value || '').replace(/[\s()-]/g, '');
    if (!/^01[0125]\d{8}$/.test(raw)) {
      this.showToast(uiText('يرجى كتابة رقم موبايل مصري صحيح يبدأ بـ 01'), 'warning');
      return;
    }
    try {
      const info = await request('/auth/phone/change/begin', { method: 'POST', body: { phone: raw } });
      const container = document.getElementById('mandatory-phone-verification-container');
      const changeForm = document.getElementById('mandatory-change-phone-form');
      if (changeForm) changeForm.style.display = 'none';
      if (container) {
        mountPhoneVerification(container, {
          info: { ...info, is_phone_change: true },
          requestChallenge: () => request('/auth/phone/change/challenge', { method: 'POST', body: {} }),
          requestCode: (proof = {}) => request('/auth/phone/change/request', { method: 'POST', body: proof }),
          verifyCode: data => request('/auth/phone/change/verify', { method: 'POST', body: data }),
          onVerified: async (result) => {
            this.user.phone = result.phone;
            authService.setUser(this.user);
            const cacheKey = 'centrly_phone_verified_' + this.user.id;
            localStorage.setItem(cacheKey, 'true');
            this.showToast(uiText('تم تأكيد وتحديث رقم الموبايل بنجاح!'), 'success');
            setTimeout(() => this.init(), 500);
          }
        });
      }
    } catch (err) {
      this.showToast(err.message || 'تعذر تغيير الرقم', 'danger');
    }
  }

  promptLogout() {
    this.showConfirmModal({
      title: 'تسجيل الخروج من المنظومة',
      message: 'هل أنت متأكد من رغبتك في تسجيل الخروج؟ ستحتاج إلى تسجيل الدخول مرة أخرى لمتابعة الحصص أو إدارة السنتر.',
      confirmText: 'تسجيل الخروج',
      cancelText: 'إلغاء ومتابعة العمل',
      isDanger: true,
      onConfirm: () => this.logout(),
    });
  }
}

if (!window.__CENTRLY_ASSISTANT_RUNTIME__) {
window.centrlyApp = new CentrlyApp();
window.togglePasswordVisibility = (inputId, btnEl, event) => {
  if (window.centrlyApp) {
    return window.centrlyApp.togglePasswordVisibility(inputId, btnEl, event);
  }
};
window.switchPortalLoginRole = (role) => {
  if (window.centrlyApp) {
    return window.centrlyApp.switchPortalLoginRole(role);
  }
};
if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', () => {
    window.centrlyApp.init();
  });
} else {
  window.centrlyApp.init();
}
}
