import { getIcon } from '../utils/icons.js?v=9.99.58';

// Illustrative library only: no invented teacher records or simulated watch counts.
export function renderVideoLessonsPreview(en = false) {
  const lessons = [
    {title:en?'Chapter one · Concepts and practice':'الفصل الأول · شرح وتطبيقات',group:en?'Grade 3 · Sunday group':'الصف الثالث · مجموعة الأحد',kind:en?'Lesson':'شرح الدرس',locked:false},
    {title:en?'Lesson three · Homework solutions':'المحاضرة الثالثة · حل الواجب',group:en?'Grade 3 · Wednesday group':'الصف الثالث · مجموعة الأربعاء',kind:en?'Homework solution':'حل الواجب',locked:true},
    {title:en?'Chapter revision · Exam practice':'مراجعة الفصل · تدريبات الامتحان',group:en?'All groups':'كل المجموعات',kind:en?'Revision':'مراجعة',locked:false},
  ];
  return `<section class="video-library-preview" data-video-preview dir="${en?'ltr':'rtl'}" aria-label="${en?'Sample video library':'نموذج قائمة الفيديوهات'}">
    <style>
      .video-library-preview{min-width:0;width:100%;color:#172544}
      .vlibrary-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:18px 0}
      .vlibrary-heading h2{font-size:19px;margin:0 0 6px}.vlibrary-heading p{font-size:14px;color:#58677f;margin:0;line-height:1.8}
      .vlibrary-label{font-size:12px;color:#52617a;border:1px solid #dbe3ef;border-radius:8px;padding:6px 10px;background:#f4f7fc}
      .vlibrary-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:18px}
      .vlibrary-card{min-width:0;border:1px solid #dde5ef;border-radius:18px;overflow:hidden;background:#fff;display:flex;flex-direction:column}
      .vlibrary-thumb{aspect-ratio:16/9;position:relative;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#1f335e,#111e3c);color:#fff;overflow:hidden}
      .vlibrary-card:nth-child(2) .vlibrary-thumb{background:linear-gradient(135deg,#1a5958,#123c44)}.vlibrary-card:nth-child(3) .vlibrary-thumb{background:linear-gradient(135deg,#534779,#282344)}
      .vlibrary-thumb:before{content:'';position:absolute;width:180px;height:180px;border:1px solid #ffffff18;border-radius:50%;inset-inline-start:-65px;top:-90px}
      .vlibrary-thumb-text{position:absolute;inset-inline-start:18px;top:16px;font-size:14px;font-weight:700;color:#e1e9fa}
      .vlibrary-play{display:grid;place-items:center;width:48px;height:48px;border:1px solid #ffffff60;border-radius:50%;background:#ffffff18}
      .vlibrary-yt{position:absolute;bottom:12px;inset-inline-end:12px;background:#0c162bb3;border-radius:6px;padding:4px 8px;font-size:11px;color:#e2e8f0}
      .vlibrary-body{padding:18px;display:grid;gap:10px;flex:1;align-content:start}.vlibrary-body h3{font-size:16px;line-height:1.7;margin:0;overflow-wrap:anywhere;color:#172544}.vlibrary-body p{font-size:13px;margin:0;color:#58677f;line-height:1.7}
      .vlibrary-access{display:flex;align-items:flex-start;gap:6px;font-size:12px;color:#146344;line-height:1.7}.vlibrary-access.is-locked{color:#875917}.vlibrary-access svg{flex-shrink:0;margin-top:3px}
      .vlibrary-foot{display:flex;align-items:center;gap:8px;padding-top:12px;margin-top:4px;border-top:1px solid #e7edf5;color:#68768d;font-size:12px;line-height:1.7}
      .vlibrary-note{font-size:13px;line-height:1.8;color:#58677f;margin:18px 0 0;display:flex;align-items:flex-start;gap:8px}.vlibrary-note svg{flex-shrink:0;margin-top:4px}
      @media(max-width:600px){.vlibrary-grid{grid-template-columns:minmax(0,1fr)}.vlibrary-heading{padding-top:8px}.vlibrary-body{padding:16px}.vlibrary-heading h2{font-size:18px}}
    </style>
    <header class="vlibrary-heading"><div><h2>${en?'Your lessons, neatly organised':'محاضراتك مرتّبة في مكتبة واحدة'}</h2><p>${en?'This is how a video appears in the library after you add it.':'ده شكل الفيديو في القائمة بعد إضافته، بالصورة والعنوان والمجموعة وشروط الفتح.'}</p></div><span class="vlibrary-label">${en?'Illustrative preview':'معاينة توضيحية'}</span></header>
    <div class="vlibrary-grid">${lessons.map(lesson=>`<article class="vlibrary-card"><div class="vlibrary-thumb" aria-hidden="true"><span class="vlibrary-thumb-text">${lesson.kind}</span><span class="vlibrary-play"><svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><path d="m9 5 11 7-11 7z"/></svg></span><span class="vlibrary-yt">YouTube · ${en?'Unlisted':'غير مدرج'}</span></div><div class="vlibrary-body"><h3>${lesson.title}</h3><p>${lesson.group}</p><div class="vlibrary-access ${lesson.locked?'is-locked':''}">${getIcon(lesson.locked?'lock':'check',15)}<span>${lesson.locked?(en?'Opens after homework approval':'يفتح بعد اعتماد الواجب'):(en?'Available to the assigned group':'متاح لطلاب المجموعة مباشرة')}</span></div><div class="vlibrary-foot">${getIcon('video',16)}<span>${en?'The student watches inside your platform':'الطالب يشاهد الفيديو داخل منصتك'}</span></div></div></article>`).join('')}</div>
    <p class="vlibrary-note">${getIcon('info',16)}<span>${en?'Sample lessons to show the layout. Your own videos appear here after you add them.':'الفيديوهات دي أمثلة للشكل فقط. فيديوهاتك الفعلية بتظهر هنا بعد إضافتها.'}</span></p>
  </section>`;
}
