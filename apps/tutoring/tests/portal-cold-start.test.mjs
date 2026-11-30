import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';

const html=await readFile(new URL('../../web/index.html',import.meta.url),'utf8');
const opening=await readFile(new URL('../../web/src/portalOpening.js',import.meta.url),'utf8');
test('cold HTML installs the opening renderer before the independent portal entry',()=>{
 const scripts=[...html.matchAll(/<script\b([^>]*)src=["']([^"']+)["']([^>]*)>/g)].map(m=>({attrs:m[1]+m[3],src:m[2]}));
 const renderer=scripts.findIndex(s=>/\/portalOpening\.js\?v=/.test(s.src));
 const entry=scripts.findIndex(s=>/\/parentPortalEntry\.js\?v=/.test(s.src));
 assert.ok(renderer>=0 && entry>renderer);
 assert.doesNotMatch(scripts[renderer].attrs,/async|defer|module/);
 assert.match(scripts[entry].attrs,/type="module"/);
 assert.ok(!scripts.some(s=>/\/app\.js/.test(s.src)),'public entries must not eagerly initialize the teacher SPA');
 let timeout;
 const button={addEventListener(){}},paragraph={};const root={innerHTML:'',firstElementChild:{},querySelector(selector){return selector==='button'?button:selector==='p'?paragraph:this.innerHTML.includes('aria-busy="true"');}},window={};
 vm.runInNewContext(opening,{window,setTimeout:fn=>{timeout=fn;},clearTimeout(){},document:{getElementById:id=>id==='app'?root:null}});
 assert.equal(typeof window.renderPortalOpening,'function');assert.match(root.innerHTML,/role="status"/);assert.match(root.innerHTML,/prefers-reduced-motion/);
 root.innerHTML='';window.renderPortalOpening(root);assert.equal((root.innerHTML.match(/class="brand-book"/g)||[]).length,3);assert.match(root.innerHTML,/fill="#F59E0B"/);assert.match(root.innerHTML,/fill="#FFFFFF"/);
 assert.doesNotMatch(root.innerHTML,/<img|favicon|data:image/);
 timeout();
 assert.equal(button.textContent,'إعادة المحاولة');assert.match(paragraph.textContent,/تعذر فتح الصفحة/);
 root.innerHTML='<form>login</form>';
 timeout();
 assert.equal(root.innerHTML,'<form>login</form>');
 assert.doesNotThrow(()=>window.renderPortalOpening(null));
});

test('cold family route mounts the family-aware parent entry without teacher or student startup',async()=>{
 const code=await readFile(new URL('../../web/src/portalBootstrap.js',import.meta.url),'utf8');
 const mounts=[],loads=[];
 // Run the real route selection with module transports replaced; no browser
 // session, provider request or staff application is initialized by this test.
 const executable=code.replace(/^import .*;\r?\n/gm,'').replace(/import\(['"]([^'"]+)['"]\)/g,(_m,url)=>`load(${JSON.stringify(url)})`);
 const empty={getItem:()=>null};
 const context={URLSearchParams,location:{pathname:'/family',search:'',hash:'',hostname:'centerly-eg.com'},localStorage:empty,sessionStorage:empty,load:async url=>{loads.push(url);return {mountParentPortal:async()=>mounts.push('parent'),mountStudentPortal:async()=>mounts.push('student')};}};
 await vm.runInNewContext(executable,context);
 assert.deepEqual(mounts,['parent']);assert.equal(loads.length,1);assert.match(loads[0],/\/parentPortal\.js/);
});

test('parent session restore keeps the explicit route and recovers if the session changes while opening', async () => {
  const source = await readFile(new URL('../../web/src/parentPortal.js', import.meta.url), 'utf8');
  const executable = source.replace(/^import .*;\r?\n/gm, '').replace(/^export /gm, '');
  const location = { pathname: '/portal', search: '?role=parent', hash: '' };
  const replacements = [];
  const history = { replaceState: (_state, _title, path) => replacements.push(path) };
  const root = { querySelector: selector => selector === '.portal-opening' };
  const storage = { setItem() {} };
  const context = {
    window: { location, history, renderPortalOpening() {} },
    localStorage: storage, sessionStorage: storage,
    portalCache: {
      read: async () => null,
      load: async () => { throw Object.assign(new Error('changed'), { code: 'PORTAL_SESSION_CHANGED' }); },
    },
    portalRequest: async () => { throw new Error("unexpected request"); },
    preparePortalDestination: async () => false,
  };
  const app = { getAppEl: () => root, renderPortalLogin: message => { app.message = message; } };
  vm.runInNewContext(executable, context);
  context.registerParentPortalActions(app);
  assert.equal(await app.loadParentPortal('fixture-token'), false);
  assert.deepEqual(replacements, []);
  assert.match(app.message, /كلمة مرور المدرس/);
});
