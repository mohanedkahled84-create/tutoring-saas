import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocalePreference} from '../../web/src/i18n/preference.js';

const store = initial => {
  const records = new Map(Object.entries(initial || {}));
  return {getItem:key=>records.get(key) ?? null, setItem:(key,value)=>records.set(key,value)};
};
test('an open Arabic tab remains Arabic when another portal chooses English',()=>{
  const storage=store({centrly_locale:'ar'}),tabStorage=store();
  const teacher=createLocalePreference({storage,tabStorage});assert.equal(teacher.get(),'ar');
  const parent=createLocalePreference({storage,tabStorage:store()});parent.set('en');
  assert.equal(storage.getItem('centrly_locale'),'en');assert.equal(parent.get(),'en');
  assert.equal(teacher.get(),'ar');
  assert.equal(createLocalePreference({storage,tabStorage}).get(),'ar','Reload keeps this tab language');
  assert.equal(createLocalePreference({storage,tabStorage:store()}).get(),'en','A fresh tab uses the saved browser default');
});
test('explicit switching updates this tab and its reload without changing an existing sibling',()=>{
  const storage=store({centrly_locale:'en'}),firstTab=store(),secondTab=store();
  const first=createLocalePreference({storage,tabStorage:firstTab}),second=createLocalePreference({storage,tabStorage:secondTab});
  assert.equal(first.get(),'en');assert.equal(second.get(),'en');first.set('ar');
  assert.equal(first.get(),'ar');assert.equal(second.get(),'en');assert.equal(createLocalePreference({storage,tabStorage:firstTab}).get(),'ar');
});
test('unavailable device storage keeps the current language and allows explicit switching',()=>{
  const blocked={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};
  const pref=createLocalePreference({storage:blocked,tabStorage:blocked});assert.equal(pref.get(),'ar');
  pref.set('en');assert.equal(pref.get(),'en');pref.set('ar');assert.equal(pref.get(),'ar');
});
test('invalid persisted values fall back to a valid browser default, never an unsupported locale',()=>{
  const storage=store({centrly_locale:'en'}),tabStorage=store({centrly_locale_tab_v1:'invalid'});
  const pref=createLocalePreference({storage,tabStorage});assert.equal(pref.get(),'en');
  assert.equal(tabStorage.getItem('centrly_locale_tab_v1'),'en');pref.set('unsupported');assert.equal(pref.get(),'ar');
});
test('session persistence still works when the shared preference store is read-only',()=>{
  const tabStorage=store(),storage={getItem:()=>null,setItem(){throw Error('read-only');}};
  const pref=createLocalePreference({storage,tabStorage});pref.set('en');assert.equal(createLocalePreference({storage,tabStorage}).get(),'en');
});
