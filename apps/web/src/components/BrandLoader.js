// Shared by the synchronous opening script and in-app route loading.
// Decorative motion never schedules or delays the destination render.
export const brandLoaderStyles = `
.brand-loading{display:grid;place-items:center;min-width:0;min-height:60vh}
.portal-opening{min-height:100vh;min-height:100dvh;margin:0;background:#f6f8fb}
.brand-stage{position:relative;width:160px;height:160px;direction:ltr;isolation:isolate}
.brand-books{position:absolute;inset:0;animation:brand-fold .3s 1s ease-in forwards}
.brand-book{position:absolute;left:39px;width:82px;height:18px;border-radius:4px 6px 6px 4px;background:#172d50;box-shadow:inset 4px 0 #ffffff30;opacity:0;animation:brand-drop .44s cubic-bezier(.22,.7,.3,1) forwards}
.brand-book::after{content:"";position:absolute;inset:5px 4px 4px 10px;border-radius:1px 3px 3px 1px;background:#fff7e8;border-bottom:2px solid #e3d7c0}
.brand-book:nth-child(1){top:104px;transform:rotate(-5deg)}
.brand-book:nth-child(2){top:82px;left:44px;background:#d99121;animation-delay:.2s;transform:rotate(4deg)}
.brand-book:nth-child(3){top:60px;left:36px;background:#23736d;animation-delay:.4s;transform:rotate(-4deg)}
.brand-cap{position:absolute;inset:38px;display:grid;place-items:center;border-radius:24px;background:#0f172a;box-shadow:0 12px 28px #0f172a12;opacity:0;animation:brand-reveal .45s 1.06s cubic-bezier(.2,.8,.2,1) forwards}
.brand-cap svg{display:block;width:52px;height:52px}
@keyframes brand-drop{from{opacity:0;translate:0 -65px;rotate:-12deg}65%{opacity:1;translate:0 3px;rotate:2deg}to{opacity:1;translate:0 0;rotate:0deg}}
@keyframes brand-fold{to{opacity:0;transform:translateY(-8px) scale(.7)}}
@keyframes brand-reveal{from{opacity:0;transform:translateY(8px) scale(.75)}to{opacity:1;transform:translateY(0) scale(1)}}
@media(prefers-reduced-motion:reduce){.brand-books{display:none}.brand-cap{animation:none;opacity:1;transform:none}}
`;

export function renderBrandLoader() {
  return `<style>${brandLoaderStyles}</style><div class="brand-stage" aria-hidden="true"><div class="brand-books"><i class="brand-book"></i><i class="brand-book"></i><i class="brand-book"></i></div><span class="brand-cap"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3L1 9L12 15L21 10.09V17H23V9M5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18Z" fill="#F59E0B"/><path d="M12 15L3 10.09L12 5.18L21 10.09L12 15Z" fill="#FFFFFF" fill-opacity="0.95"/></svg></span></div>`;
}
