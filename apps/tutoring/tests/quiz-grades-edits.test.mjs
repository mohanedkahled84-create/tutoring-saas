import test from 'node:test';
import assert from 'node:assert/strict';
import {QuizzesService,FakeQuizzesRepository,SupabaseQuizzesRepository} from '../dist/features/quizzes/index.js';

test('historic manual quizzes load using the deployed quizzes schema',async()=>{
 const calls=[],builder={select(){return this;},eq(...args){calls.push(args);return this;},order(){return this;},then(resolve){return Promise.resolve({data:[{id:'historic',quiz_number:7}],error:null}).then(resolve);}};
 const repo=new SupabaseQuizzesRepository({from:table=>{assert.equal(table,'quizzes');return builder;}});
 assert.equal((await repo.listQuizzes('tenant','group'))[0].id,'historic');
 assert.deepEqual(calls,[['tenant_id','tenant'],['group_id','group']]);
});

test('scores use the chosen maximum and invalid scores or all-groups never reach persistence',async()=>{
 const service=new QuizzesService(new FakeQuizzesRepository());
 const params={group_id:'group',quiz_number:7,max_score:20,scores:{student:15}};
 assert.equal((await service.saveScores('tenant',params)).savedCount,1);
 assert.equal((await service.listGroupQuizzesData('tenant','group')).scores_map[7].student,15);
 await assert.rejects(service.saveScores('tenant',{...params,group_id:'all'}),RangeError);
 await assert.rejects(service.saveScores('tenant',{...params,scores:{student:21}}),RangeError);
 await assert.rejects(service.saveScores('tenant',{...params,max_score:NaN}),RangeError);
});
test('a failed score write cannot report successful persistence',async()=>{
 const repo=new SupabaseQuizzesRepository({from:()=>({upsert:async()=>({error:{message:'fixture rejected write'}})})});
 repo.upsertQuiz=async()=>({id:'quiz'});
 await assert.rejects(repo.saveQuizScores('tenant',{group_id:'group',quiz_number:1,max_score:20,scores:{student:15}}),/fixture rejected write/);
});
