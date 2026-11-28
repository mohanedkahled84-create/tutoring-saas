// Four body variables; the URL is resolved from the verified tenant context at
// send time, never stored as a reusable account credential or a fixed hostname.
export const portalAccessTemplates = [
  {name:'centerly_student_access_v2',category:'UTILITY',language:'ar',components:[
    {type:'BODY',text:'تم تسجيل الطالب {{1}} في مادة {{2}} لدى مستر {{3}}.\n\nلمتابعة الحضور والواجبات والدرجات الخاصة بهذا التسجيل، رابط حساب الطالب المباشر هو:\n{{4}}\n\nلعرض تفاصيل الدخول للتسجيل الحالي، اضغط «بيانات الدخول».',example:{body_text:[['أحمد','الفيزياء','عمر','https://mr-omar.centerly-eg.com/login']]}},
    {type:'BUTTONS',buttons:[{type:'QUICK_REPLY',text:'بيانات الدخول'}]},
  ]},
  {name:'centerly_parent_access_v2',category:'UTILITY',language:'ar',components:[
    {type:'BODY',text:'تم تفعيل متابعة الطالب {{1}} لمادة {{2}} مع مستر {{3}}.\n\nرابط الدخول المباشر لحساب ولي الأمر:\n{{4}}\n\nللحصول على بيانات حساب الأسرة، اضغط «بيانات الدخول».',example:{body_text:[['أحمد','الفيزياء','عمر','https://mr-omar.centerly-eg.com/family']]}},
    {type:'BUTTONS',buttons:[{type:'QUICK_REPLY',text:'بيانات الدخول'}]},
  ]},
];
