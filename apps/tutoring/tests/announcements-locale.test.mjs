import assert from 'node:assert/strict';
import test from 'node:test';
import {setLocale} from '../../web/src/i18n/core.js';
import { announcementChannels, announcementClasses, renderAnnouncementsView, registerAnnouncementsActions } from '../../web/src/components/AnnouncementsView.js';

test('announcement navigation, wallet, and composer follow the selected language', async () => {
  let language = 'en';
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => language } });
  const app = { announcementsData: { catalog: [] }, showModal(title, body) { this.modal = title + body; } };
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { centrlyApp: app } });

  try {
    registerAnnouncementsActions(app);
    const data = { wallet: { paid_piasters: 100, gift_piasters: 0 } };
    for (const locale of ['en', 'ar']) {
      language = locale;
      setLocale(locale);
      const page = renderAnnouncementsView(data, app);
      await app.openAnnouncement();
      assert.match(page, locale === 'en' ? /Messages and announcements/ : /الرسائل والإعلانات/);
      assert.match(page, locale === 'en' ? /Wallet/ : /المحفظة/);
      assert.match(app.modal, locale === 'en' ? /Save draft/ : /حفظ المسودة/);
      assert.match(app.modal, /id="annWhatsApp"/);
      assert.match(app.modal, /value="publish"/);
      if (locale === 'en') assert.doesNotMatch(page + app.modal, /\p{Script=Arabic}/u);
    }
  } finally {
    for (const [key, descriptor] of [['localStorage', previousStorage], ['window', previousWindow]]) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});


test('a saved class can be picked before choosing a group, including a two-day timetable', () => {
  const groups = [{ id: 'group', name: 'Physics', day_of_week: 'الأحد، الأربعاء', session_time: '04:00 م / 06:30 م' }];
  const rows = [
    { id: 'class', group_id: 'group', session_date: '2026-11-18' },
    { id: 'unknown', group_id: 'another-group', session_date: '2026-11-18' },
  ];
  assert.deepEqual(announcementClasses(rows, groups), [
    { id: 'class', groupId: 'group', topic: 'Physics', datetime: '2026-11-18T18:30' },
  ]);
});


test('a new group with no recorded classes offers its upcoming timetable', () => {
  const group = { id: 'group', name: 'Physics', day_of_week: 'السبت، الثلاثاء', session_time: '16:00 / 18:00' };
  const first = announcementClasses([], [group], '2026-11-21');
  assert.equal(first.length, 8);
  assert.equal(first[0].datetime, '2026-11-21T16:00');
  assert.equal(first[1].datetime, '2026-11-24T18:00');
  const saved = { id: 'saved', group_id: 'group', session_date: '2026-11-21', session_time: '17:00' };
  const merged = announcementClasses([saved], [group], '2026-11-21');
  assert.equal(merged.length, 8);
  assert.equal(merged[0].id, 'saved');
  assert.equal(merged[0].datetime, '2026-11-21T17:00');
});


test('WhatsApp confirmation stays disabled when the selected recipients exceed the wallet capacity', () => {
  const total = { dataset: { sendEnabled: 'true' } };
  const confirm = { disabled: false };
  const original = globalThis.document;
  globalThis.document = {
    getElementById: id => id === 'annSendTotal' ? total : null,
    querySelectorAll: selector => selector.includes(':checked') ? [{dataset:{annRecipient:'0'}}] : [confirm],
  };
  try {
    const app = { _announcementPreview: { rows:[{phone:'201000000001'}], allowance: { remaining: 0, unit_cost_egp: 1 } } };
    registerAnnouncementsActions(app);
    app.updateAnnouncementTotal();
    assert.equal(confirm.disabled, true);
    app._announcementPreview.allowance.remaining = 1;
    app.updateAnnouncementTotal();
    assert.equal(confirm.disabled, false);
  } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
});


test('selecting a group selects each matching number once and skips opted-out recipients', () => {
  const inputs = [0, 1, 2].map(index => ({ dataset: { annRecipient: index }, disabled: index === 2 }));
  const original = globalThis.document;
  globalThis.document = { querySelectorAll: selector => selector.includes('group') ? [{ value: 'g' }] : inputs };
  try {
    const app = { _announcementPreview: { rows: [{ group_ids: ['g', 'h'] }, { group_ids: ['h'] }, { group_ids: ['g'] }] } };
    registerAnnouncementsActions(app);
    app.updateAnnouncementTotal = () => {};
    app.selectAnnouncementGroups();
    assert.deepEqual(inputs.map(input => input.checked), [true, false, false]);
  } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
});


test('announcement channels keep portal and WhatsApp selections independent', () => {
  assert.deepEqual(announcementChannels(true, false), {publish_on_portal:true, review_whatsapp:false, selected:true});
  assert.deepEqual(announcementChannels(false, true), {publish_on_portal:false, review_whatsapp:true, selected:true});
  assert.deepEqual(announcementChannels(true, true), {publish_on_portal:true, review_whatsapp:true, selected:true});
  assert.equal(announcementChannels(false, false).selected, false);
});


test('class choices accept stored start/end ranges without inventing times for malformed schedules',()=>{
 for(const [value,expected] of [['04:00 م - 06:00 م','16:00'],['٠٤:٠٠ م – ٠٦:٠٠ م','16:00'],['16:00 - 18:00','16:00'],['4:00 pm — 6:00 pm','16:00']]){
  const group={id:'range',name:'Physics',day_of_week:'الأحد، الأربعاء',session_time:value};
  const upcoming=announcementClasses([],[group],'2026-11-29');assert.equal(upcoming.length,8);assert.equal(upcoming[0].datetime,'2026-11-29T'+expected);
  const saved=announcementClasses([{id:'saved-range',group_id:group.id,session_date:'2026-11-29'}],[group]);assert.equal(saved[0].datetime,'2026-11-29T'+expected);
 }
 for(const value of ['04:00 م - unknown','25:00 - 26:00','16:99 - 18:00','16:00 - 18:00 - 19:00'])assert.deepEqual(announcementClasses([],[{id:'invalid',name:'Invalid',day_of_week:'الأحد',session_time:value}],'2026-11-29'),[]);
 const twoDays={id:'two',name:'Physics',day_of_week:'الأحد، الأربعاء',session_time:'04:00 م - 06:00 م / 07:00 م - 09:00 م'};
 const rows=announcementClasses([],[twoDays],'2026-11-29');assert.equal(rows[0].datetime,'2026-11-29T16:00');assert.equal(rows[1].datetime,'2026-12-02T19:00');
});
