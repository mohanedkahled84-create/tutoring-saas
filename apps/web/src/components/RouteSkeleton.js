export function renderRouteSkeleton(route = '', en = false) {
  const titles={students:['قائمة الطلاب','student list'],groups:['المجموعات','groups'],dashboard:['لوحة المتابعة','dashboard'],homework:['الواجبات','homework'],materials:['المذكرات','study materials'],quizzes:['الدرجات','grades'],'online-quizzes':['الكويزات','quizzes'],'video-lessons':['مكتبة الفيديوهات','video library'],settings:['الإعدادات','settings'],announcements:['الرسائل والإعلانات','announcements'],sessions:['الحصص والحضور','classes and attendance'],calendar:['جدول الحصص','class calendar'],billing:['الاشتراك والمحفظة','subscription and wallet']};
  const title=(titles[route] || ['صفحتك','your page'])[en?1:0];
  const heading=`<header class="loading-heading"><span class="loading-symbol" aria-hidden="true"><svg viewBox="0 0 32 32" width="30" height="30" fill="none"><path d="M8 6h17v21H8z" stroke="currentColor" stroke-width="1.8"/><path d="M4 23V3h17M12 12h9m-9 5h9m-9 5h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span><div><strong>${en?'Preparing':'جار تجهيز'} ${title}</strong><p>${en?'Loading your latest data':'بنحمّل أحدث بياناتك'}</p></div><span class="loading-signal" aria-hidden="true"><i></i><i></i><i></i></span></header>`;
  const box = (width, height = 16) => `<span class="skeleton-box" style="width:${width};height:${height}px"></span>`;
  const bar = `<div class="route-skeleton-toolbar">${box('200px',26)}${box('110px',40)}</div>`;
  const tabs = `<div class="route-skeleton-tabs">${[1,2,3].map(()=>box('110px',38)).join('')}</div>`;
  const cards = (count=3, cls='route-skeleton-group') => `<div class="route-skeleton-groups">${Array.from({length:count},()=>`<div class="skeleton-card ${cls}">${box('60%',22)}${box('85%')}${box('70%')}${box('95%',38)}</div>`).join('')}</div>`;
  const rows = (count=5) => `<div class="route-skeleton-content">${Array.from({length:count},()=>`<div class="route-skeleton-row">${box('24%',18)}${box('20%')}${box('18%')}${box('70px',32)}</div>`).join('')}</div>`;
  const metrics = `<div class="route-skeleton-metrics">${[1,2,3,4].map(()=>`<div class="skeleton-card">${box('60%')}${box('40%',28)}</div>`).join('')}</div>`;
  const hero = `<div class="skeleton-card route-skeleton-hero">${box('45%',26)}${box('75%')}${box('130px',40)}</div>`;
  const form = `<div class="skeleton-card route-skeleton-form">${[1,2,3,4].map(()=>`${box('25%')}${box('100%',44)}`).join('')}</div>`;
  let content;
  if (['dashboard','center-dashboard','admin-dashboard','reports','risk-watchlist'].includes(route)) content = metrics + rows(3);
  else if (['groups','assistants','center-assistants','center-rooms','center-teachers','materials','video-lessons','online-quizzes','paper-exams','billing','student-cards','coupons'].includes(route)) content = tabs + cards();
  else if (['calendar','sessions','center-sessions'].includes(route)) content = tabs + cards(3,'route-skeleton-day') + rows(2);
  else if (route === 'platform-builder') content = hero + rows();
  else if (['settings','whatsapp'].includes(route)) content = tabs + form;
  else if (['announcements','support','admin-support','announcement-admin'].includes(route)) content = hero + rows(3);
  else content = tabs + rows();
  return `<section class="route-skeleton" role="status" aria-busy="true" aria-label="${en?'Loading page':'جار تحميل الصفحة'}">${heading}<div class="loading-layout" aria-hidden="true">${bar}${content}</div></section>`;
}
