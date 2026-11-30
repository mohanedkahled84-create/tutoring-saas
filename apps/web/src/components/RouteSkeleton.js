import { renderBrandLoader } from './BrandLoader.js?v=9.99.56';

export function renderRouteSkeleton(route = '', en = false) {
  return `<section class="route-skeleton" role="status" aria-busy="true" aria-label="${en?'Loading page':'جار تحميل الصفحة'}"><div class="brand-loading">${renderBrandLoader()}</div></section>`;
}
