import test from 'node:test';import assert from 'node:assert/strict';
import {isUserPro} from '../../web/src/utils/proGating.js';
import {renderSidebar} from '../../web/src/components/Sidebar.js';
test('active Pro and Max hide upgrade badges; Basic, inactive and expired plans keep them',()=>{
 const user={id:'teacher',role:'teacher',subscription_tier:'basic_v1'};
 for(const tier of ['pro_v1','max_v1']){
  const billing={subscription_status:'active',subscription_tier:tier,commercial:{limits:{plan_id:tier,active:true,teaching_platform:true}}};
  assert.equal(isUserPro(user,billing),true);const sidebar=renderSidebar('sessions',user,{},null,billing);assert.doesNotMatch(sidebar,/class="nav-pro-badge"/);assert.doesNotMatch(sidebar,/\(PRO\)/);
 }
 for(const billing of [{subscription_tier:'basic_v1'},{commercial:{limits:{active:false,teaching_platform:true}}},{subscription_status:'expired',commercial:{limits:{active:true,teaching_platform:true}}}])assert.match(renderSidebar('sessions',user,{},null,billing),/class="nav-pro-badge"/);
 assert.equal(isUserPro({...user,is_pro:true},{subscription_tier:'basic_v1'}),false);
 assert.equal(isUserPro(user,{subscription_tier:'max_v1',subscription_status:'active',commercial:{limits:{plan_id:'basic_v1',active:true,teaching_platform:false}}}),true,'A new status must not inherit the old plan cache');
});
