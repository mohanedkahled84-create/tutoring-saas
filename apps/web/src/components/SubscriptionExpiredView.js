import { getIcon } from '../utils/icons.js?v=9.99.63';

export function renderSubscriptionExpiredView({ en = false, delegated = false } = {}) {
  return `
    <style>
      .subscription-renewal{--renewal-ink:#162447;--renewal-muted:#52617a;max-width:1080px;margin:clamp(8px,3vw,40px) auto;color:var(--renewal-ink)}
      .subscription-renewal *{box-sizing:border-box}
      .subscription-renewal .renewal-panel{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,.75fr);overflow:hidden;background:#fff;border:1px solid #dce4ef;border-radius:24px;box-shadow:0 12px 40px #182c4b08}
      .subscription-renewal .renewal-copy{padding:clamp(24px,4vw,52px)}
      .subscription-renewal .renewal-status{display:inline-flex;align-items:center;gap:8px;padding:7px 12px;border-radius:24px;background:#fff4dc;color:#835411;font-size:13px;font-weight:700}
      .subscription-renewal .renewal-status:before{content:'';width:7px;height:7px;border-radius:50%;background:#b77916}
      .subscription-renewal h1{font-size:clamp(26px,3vw,36px);line-height:1.5;margin:20px 0 12px;font-weight:800;letter-spacing:-.5px;color:var(--renewal-ink)}
      .subscription-renewal p{font-size:16px;line-height:1.9;color:var(--renewal-muted);margin:0}
      .subscription-renewal .renewal-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
      .subscription-renewal .renewal-action{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:48px;border-radius:12px;padding:12px 20px;border:1px solid #d7dfec;background:#fff;color:var(--renewal-ink);font:inherit;font-size:15px;font-weight:700;cursor:pointer;text-decoration:none;transition:background .15s ease}
      .subscription-renewal .renewal-primary{background:#182956;border-color:#182956;color:#fff}
      .subscription-renewal .renewal-action:hover{background:#f0f4fa}
      .subscription-renewal .renewal-primary:hover{background:#263e78}
      .subscription-renewal .renewal-action:focus-visible{outline:3px solid #5175cf;outline-offset:4px}
      .subscription-renewal .renewal-footnote{display:flex;align-items:flex-start;gap:8px;margin-top:24px;font-size:13px;line-height:1.8}
      .subscription-renewal .renewal-footnote svg{flex-shrink:0;margin-top:4px}
      .subscription-renewal .renewal-aside{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:22px;padding:36px 24px;background:linear-gradient(145deg,#eef3ff,#f5f7fc);border-inline-start:1px solid #e3e9f4}
      .subscription-renewal .renewal-art{position:relative;width:180px;height:164px;display:grid;place-items:center}
      .subscription-renewal .renewal-orbit{position:absolute;width:156px;height:156px;border:1px solid #d0dcf2;border-radius:50%}
      .subscription-renewal .renewal-orbit:after{content:'';position:absolute;width:114px;height:114px;border:1px solid #dce5f6;border-radius:50%;inset:20px}
      .subscription-renewal .renewal-calendar{position:relative;width:112px;height:122px;border-radius:18px;background:white;box-shadow:0 12px 24px #233c6c15;transform:rotate(-7deg);border:1px solid #d4dff1;overflow:hidden}
      .subscription-renewal .renewal-calendar:before{content:'';display:block;height:30px;background:#263d71;border-bottom:5px solid #e2e9f7}
      .subscription-renewal .renewal-calendar svg{margin-top:15px;color:#415e9a}
      .subscription-renewal .renewal-clock{position:absolute;inset-inline-end:8px;bottom:7px;display:grid;place-items:center;width:58px;height:58px;border-radius:18px;background:#fff0d2;border:5px solid #f2f5fc;color:#966419;transform:rotate(7deg)}
      .subscription-renewal .renewal-aside strong{display:block;font-size:18px;line-height:1.6;margin-bottom:7px}
      .subscription-renewal .renewal-aside p{font-size:14px;max-width:250px}
      .subscription-renewal .renewal-next{display:flex;align-items:center;gap:12px;padding:20px 8px;font-size:14px;line-height:1.8;color:var(--renewal-muted)}
      .subscription-renewal .renewal-next svg{flex-shrink:0;color:#526a9c}
      @media(max-width:680px){.subscription-renewal .renewal-panel{grid-template-columns:minmax(0,1fr);border-radius:20px}.subscription-renewal .renewal-aside{grid-row:1;padding:24px 20px;border-inline-start:0;border-bottom:1px solid #e3e9f4;gap:12px}.subscription-renewal .renewal-art{height:126px;transform:scale(.8);margin:-12px 0}.subscription-renewal .renewal-aside strong{font-size:16px}.subscription-renewal .renewal-aside p{display:none}.subscription-renewal .renewal-action{width:100%}.subscription-renewal .renewal-copy{padding:24px}.subscription-renewal h1{font-size:26px}.subscription-renewal .renewal-next{padding:16px 4px}}
      @media(prefers-reduced-motion:reduce){.subscription-renewal .renewal-action{transition:none}}
    </style>
    <section class="subscription-renewal" dir="${en ? 'ltr' : 'rtl'}" aria-labelledby="renewal-title">
      <div class="renewal-panel">
        <div class="renewal-copy">
          <span class="renewal-status">${en ? 'Subscription ended' : 'انتهت مدة الاشتراك'}</span>
          <h1 id="renewal-title">${en ? 'Renew and keep teaching' : 'جدّد اشتراكك وكمّل رحلتك'}</h1>
          <p>${en ? 'Access to this page requires an active subscription. Review the available plans and choose what suits your work.' : 'الوصول للصفحة دي محتاج اشتراك ساري. راجع الباقات المتاحة واختار الأنسب لشغلك علشان تكمّل استخدام أدوات سنترلي.'}</p>
          ${delegated ? `<p class="renewal-footnote">${en ? 'Ask the teacher to renew the subscription from their account.' : 'اطلب من المدرس تجديد الاشتراك من حسابه علشان تقدر تكمّل شغلك.'}</p>` : `
          <div class="renewal-actions">
            <button type="button" class="renewal-action renewal-primary" onclick="window.centrlyApp.navigate('billing')">${getIcon('billing', 19)}<span>${en ? 'Renew subscription' : 'تجديد الاشتراك'}</span></button>
            <button type="button" class="renewal-action" onclick="window.centrlyApp.navigate('support')">${en ? 'Get help' : 'محتاج مساعدة؟'}</button>
          </div>
          <p class="renewal-footnote">${getIcon('info', 16)}<span>${en ? 'Already renewed? Contact support if this page still appears.' : 'جدّدت بالفعل ولسه الشاشة ظاهرة؟ تواصل مع الدعم لمراجعة حالة اشتراكك.'}</span></p>`}
        </div>
        <aside class="renewal-aside">
          <div class="renewal-art" aria-hidden="true"><div class="renewal-orbit"></div><div class="renewal-calendar">${getIcon('book', 44)}</div><div class="renewal-clock">${getIcon('clock', 26)}</div></div>
          <div><strong>${en ? 'Your next class starts here' : 'حصتك الجاية تبدأ من هنا'}</strong><p>${en ? 'Your classes, students and daily tools — together in Centerly.' : 'حصصك وطلابك وأدواتك اليومية، كلهم في مكان واحد مع سنترلي.'}</p></div>
        </aside>
      </div>
      <div class="renewal-next">${getIcon('billing', 20)}<span>${en ? 'Review plans and renewal options on the subscription page.' : 'تفاصيل الباقات وخيارات التجديد متاحة في صفحة الاشتراك.'}</span></div>
    </section>`;
}
