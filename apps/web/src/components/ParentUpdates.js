import {html,markup,t} from '../i18n/index.js?v=9.99.65';
import {escapeHtml as esc} from '../utils/escapeHtml.js?v=9.99.65';
import {getIcon} from '../utils/icons.js?v=9.99.65';

export function renderParentUpdates(data={}) {
  const labels={grade:['آخر درجة مسجلة','reports','اختبار'],homework:['آخر واجب مضاف','homework','واجب'],material:['آخر مذكرة مضافة','students','مذكرة']};
  const seen=new Set();
  const rows=[...(Array.isArray(data.updates)?data.updates:[])].sort((a,b)=>(Date.parse(b?.date) || 0)-(Date.parse(a?.date) || 0)).filter(row=>{
    if(!row || !Object.hasOwn(labels,row.kind) || seen.has(row.kind))return false;
    seen.add(row.kind);return true;
  }).slice(0,3);
  return html`<section class="pp-card pp-updates" aria-labelledby="parent-updates-heading"><div><h2 id="parent-updates-heading">آخر المستجدات</h2><p class="pp-subtitle">الأحدث في كل قسم</p></div>${rows.length?rows.map(row=>{
    const [label,icon,fallback]=labels[row.kind],date=typeof row.date==='string' && Number.isFinite(Date.parse(row.date))?row.date:'';
    const action=row.kind==='grade'?html`<button type="button" class="pp-update-open" onclick="window.switchParentPortalTab('quizzes')">عرض الدرجات</button>`:row.kind==='homework'?html`<button type="button" class="pp-update-open" onclick="window.switchParentPortalTab('homework')">عرض الواجبات</button>`:markup('<small class="pp-update-availability">متاحة في حساب الطالب</small>');
    return `<article class="pp-update" data-parent-update="${esc(row.kind)}"><span class="pp-update-icon" aria-hidden="true">${getIcon(icon,20)}</span><div class="pp-update-copy"><small>${esc(t(label))}</small><h3>${esc(row.title || t(fallback))}</h3>${row.kind==='grade'?`<bdi class="pp-update-score">${esc(row.score ?? '—')} / ${esc(row.max_score ?? '—')}</bdi>`:''}${date?`<small>${esc(t(row.kind==='grade'?'تاريخ الاختبار':'تاريخ الإضافة'))}: <time datetime="${esc(date)}">${esc(date.slice(0,10))}</time></small>`:''}</div>${action}</article>`;
  }).join(''):markup('<p class="pp-subtitle" data-parent-updates-empty>أول ما تظهر درجة أو ينزل واجب أو مذكرة، هتلاقي آخر المستجدات هنا.</p>')}</section>`;
}
