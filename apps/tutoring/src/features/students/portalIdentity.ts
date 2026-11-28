export type PortalRole='student'|'parent';
export function portalPhone(value:string):string {
 let phone=value.replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[\s()+.\-]/g,'');
 if(phone.startsWith('00'))phone=phone.slice(2);
 if(/^01[0125]\d{8}$/.test(phone))phone='2'+phone;
 return /^[1-9]\d{7,14}$/.test(phone)?phone:'';
}
export function portalIdentifierMatches(student:{code?:string|null;student_code?:string|null;student_phone?:string|null;parent_phone?:string|null},identifier:string,role?:PortalRole):boolean {
 if(student.code===identifier || student.student_code===identifier)return true;
 const phone=portalPhone(identifier);if(!phone)return false;
 return (role!=='parent' && portalPhone(student.student_phone || '')===phone) || (role!=='student' && portalPhone(student.parent_phone || '')===phone);
}
export function portalIdentifierFilter(identifier:string,role?:PortalRole):string {
 // PostgREST OR values are quoted; commas, quotes and operators remain data.
 const quoted=(value:string)=>'"'+value.replace(/\\/g,'\\\\').replace(/"/g,'\\"')+'"';
 const filters=[`code.eq.${quoted(identifier)}`,`student_code.eq.${quoted(identifier)}`];
 const phone=portalPhone(identifier);
 if(phone)for(const field of role==='student'?['student_phone']:role==='parent'?['parent_phone']:['student_phone','parent_phone']){
  for(const value of [phone,'+'+phone,'00'+phone,...(/^201[0125]\d{8}$/.test(phone)?['0'+phone.slice(2)]:[])])filters.push(`${field}.eq.${quoted(value)}`);
 }
 return filters.join(',');
}
export function sameParentHousehold(matches:Array<{tenant_id:string;parent_phone?:string|null}>,identifier:string,role?:PortalRole):boolean {
 const phone=portalPhone(identifier);
 return role!=='student' && !!phone && matches.length>0 && matches.every(s=>s.tenant_id===matches[0].tenant_id && portalPhone(s.parent_phone || '')===phone);
}
