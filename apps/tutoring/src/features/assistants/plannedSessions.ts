import {isPayDate,type PayPeriod,type PaySession} from './payroll.js';
export interface PayGroup {id:string;name?:string;teacher_id?:string|null;day_of_week?:string|null;schedule?:string|null;created_at?:string;archived_at?:string|null}
const dayNames=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const normalized=(value:string)=>value.normalize('NFKC').replace(/[أإآ]/g,'ا').replace(/\s+/g,' ');
export function payGroupWeekdays(group:PayGroup){
 const schedule=normalized(group.day_of_week || group.schedule || '');
 return dayNames.flatMap((name,index)=>schedule.includes(normalized(name))?[index]:[]);
}
/** Expand the real calendar month; saved cancellations/moves replace their
 * original weekly occurrence. Extra classes remain separate paid classes. */
export function plannedMonthSessions(groups:PayGroup[],saved:PaySession[],period:PayPeriod):PaySession[]{
 const result:PaySession[]=[],overrides=new Set<string>(),seen=new Set<string>();
 for(const session of saved){
  if(seen.has(session.id))continue;seen.add(session.id);
  if(!session.is_extra){
   for(const date of [session.original_session_date || session.session_date,session.session_date])overrides.add(`${session.group_id}:${date}`);
  }
  const effective=session.rescheduled_to_date || session.session_date;
  if(!isPayDate(effective) || effective<period.from || effective>period.to || !['scheduled','in_progress','ended','rescheduled'].includes(session.status || ''))continue;
  result.push({...session,session_date:effective,group_name:session.group_name || groups.find(g=>g.id===session.group_id)?.name});
 }
 for(const group of groups){
  if(group.archived_at)continue;
  const weekdays=payGroupWeekdays(group);
  for(let day=1;day<=Number(period.to.slice(-2));day++){
   const date=`${period.from.slice(0,8)}${String(day).padStart(2,'0')}`;
   if(!weekdays.includes(new Date(date+'T12:00:00Z').getUTCDay()) || date<(group.created_at || '').slice(0,10) || overrides.has(`${group.id}:${date}`))continue;
   result.push({id:`planned:${group.id}:${date}`,group_id:group.id,group_name:group.name,teacher_id:group.teacher_id,session_date:date,status:'scheduled'});
  }
 }
 return result.sort((a,b)=>a.session_date.localeCompare(b.session_date) || a.id.localeCompare(b.id));
}
