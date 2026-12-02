// Build metadata only from the already authorized child's account payload.
// A parent can learn that a note exists without receiving its file or exercise content.
const dateOf=(row:any)=>{
  const value=row?.updated_at || row?.published_at || row?.created_at || row?.created_date || row?.date || row?.quiz_date;
  if(typeof value!=='string' || !Number.isFinite(Date.parse(value)))return '';
  if(/^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(value).toISOString().slice(0,10)!==value)return '';
  return value;
};
const newest=(rows:any[])=>[...rows].sort((a,b)=>(Date.parse(dateOf(b)) || 0)-(Date.parse(dateOf(a)) || 0))[0];
export function parentRecentUpdates(data:any) {
  const materials=(Array.isArray(data.materials)?data.materials:[]).filter((row:any)=>row && row.is_current_assignment!==false && !row.is_archived && !row.is_draft);
  const grade=newest((Array.isArray(data.quizzes)?data.quizzes:[]).filter((row:any)=>row && row.score!==null && row.score!==undefined && row.score!=='' && Number.isFinite(Number(row.score))));
  const homework=newest(materials.filter((row:any)=>row.is_homework || row.type==='homework'));
  const note=newest(materials.filter((row:any)=>!row.is_homework && !['homework','video','online_quiz'].includes(row.type)));
  const entries:any[]=[];
  const add=(kind:string,row:any)=>{if(row)entries.push({kind,title:String(row.title || ''),date:dateOf(row),...(kind==='grade'?{score:row.score,max_score:row.max_score}:{} )});};
  add('grade',grade);add('homework',homework);add('material',note);
  return entries.sort((a,b)=>(Date.parse(b.date) || 0)-(Date.parse(a.date) || 0));
}
