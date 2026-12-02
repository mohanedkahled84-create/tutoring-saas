import {localize as L} from '../i18n/index.js?v=9.99.57';
export function prepareHomeworkImage(file,compress){return new Promise(resolve=>{const timer=setTimeout(()=>resolve(null),20000);Promise.resolve().then(()=>compress(file)).then(value=>{clearTimeout(timer);resolve(value);},()=>{clearTimeout(timer);resolve(null);});});}
export function homeworkUploadExplanation(error={}){
 if(error.code==='HOMEWORK_CLOSED' || error.status===409)return L('انتهى موعد التسليم أو أغلق المعلم الواجب. تواصل معه لتمديد الموعد.','The deadline passed or the teacher closed this homework. Ask your teacher to extend it.');
 if(error.status===401)return L('انتهت جلسة الطالب. افتح رابط الطالب وسجّل دخولك من جديد ثم ارفع الملف.','Your student session expired. Open your student link, sign in again, then upload the file.');
 if(error.status===413)return L('الملف أكبر من ٢٥ ميجابايت. اضغط ملف PDF أو قلّل حجم الصور ثم اختر الملف مجددًا.','The file exceeds 25 MB. Compress the PDF or reduce the image size, then choose it again.');
 if(error.status===429)return L('محاولات الرفع متقاربة. انتظر دقيقة ثم حاول مرة واحدة.','Too many upload attempts. Wait a minute, then try once.');
 if(error.status===403 || error.status===404)return L('الواجب غير متاح لحسابك أو مجموعتك حاليًا. تواصل مع المعلم.','This homework is unavailable for your account or group. Contact your teacher.');
 if(error.status===400)return L('تعذر قبول الملف. اختر PDF سليمًا أو صورة JPG أو PNG أو WEBP واضحة، ثم حاول مجددًا.','The file was rejected. Choose a valid PDF or a clear JPG, PNG or WEBP image, then try again.');
 if(error.uncertain)return L('تعذر تأكيد حفظ الواجب. راجع اتصال الإنترنت واضغط «تحديث حالة التسليم» قبل إعادة الرفع؛ قد يكون الملف وصل بالفعل.','The save could not be confirmed. Check your connection and refresh the submission status before uploading again; the file may already have arrived.');
 return error.message || L('تعذر قراءة الملف. نزّله على جهازك أولًا ثم اختره مجددًا.','The file could not be read. Download it to your device first, then select it again.');
}
export function readHomeworkFile(file){return new Promise((resolve,reject)=>{const reader=new FileReader();const timer=setTimeout(()=>{reader.abort();reject(Error(L('تعذر قراءة الملف خلال الوقت المتاح. نزّله على جهازك أولًا ثم اختره مجددًا.','The file could not be read in time. Download it to your device first, then select it again.')));},30000);reader.onload=()=>{clearTimeout(timer);resolve(reader.result);};reader.onerror=()=>{clearTimeout(timer);reject(Error(L('تعذر قراءة الملف من جهازك. تأكد أنه متاح محليًا وليس داخل رابط سحابي.','The file could not be read. Make sure it is stored on your device rather than only in the cloud.')));};reader.onabort=()=>clearTimeout(timer);reader.readAsDataURL(file);});}
export function sendHomeworkFile({url,body,size,onProgress=()=>{},onSent=()=>{},xhrFactory=()=>new XMLHttpRequest()}){
 return new Promise((resolve,reject)=>{
  const xhr=xhrFactory();xhr.open('POST',url);xhr.setRequestHeader('Content-Type','application/json');
  const uncertain=()=>reject(Object.assign(Error('UNCONFIRMED_UPLOAD'),{uncertain:true}));
  xhr.timeout=Math.min(600000,Math.max(180000,Math.round(size/(25*1024)*1000)+120000));
  xhr.upload.onprogress=event=>{if(event.lengthComputable)onProgress(Math.min(99,Math.round(event.loaded/event.total*100)),event.loaded,event.total);};
  xhr.upload.onload=onSent;xhr.onerror=uncertain;xhr.ontimeout=uncertain;xhr.onabort=uncertain;
  xhr.onload=()=>{let data;try{data=JSON.parse(xhr.responseText);}catch{return uncertain();}if(xhr.status>=200 && xhr.status<300 && data?.success===true)return resolve(data);reject(Object.assign(Error('UPLOAD_FAILED'),{status:xhr.status,code:data?.error?.code,uncertain:xhr.status===0 || xhr.status>=500}));};
  xhr.send(JSON.stringify(body));
 });
}
export function showHomeworkUploadFeedback(materialId,text,{success=false,refresh}={}){
 const button=document.getElementById('hw-upload-btn-'+materialId);if(!button)return;
 let region=document.getElementById('hw-upload-feedback-'+materialId);
 if(!region){region=document.createElement('div');region.id='hw-upload-feedback-'+materialId;button.insertAdjacentElement('afterend',region);}
 region.setAttribute('role',success?'status':'alert');region.tabIndex=-1;region.style.cssText=`margin-top:12px;padding:12px;border-radius:10px;line-height:1.8;overflow-wrap:anywhere;color:${success?'#166534':'#9f1239'};background:${success?'#f0fdf4':'#fff1f2'}`;region.replaceChildren();const description=document.createElement('p');description.textContent=text;description.style.margin='0';region.append(description);
 if(refresh){const action=document.createElement('button');action.type='button';action.className='bs-button';action.style.marginTop='8px';action.textContent=L('تحديث حالة التسليم','Refresh submission status');action.onclick=async()=>{action.disabled=true;try{await refresh();}catch{description.textContent=L('تعذر تحديث الحالة. تأكد من الإنترنت ثم اضغط تحديث مرة أخرى.','Could not refresh the status. Check your connection and refresh again.');}finally{action.disabled=false;}};region.append(action);}
 region.focus({preventScroll:true});region.scrollIntoView({block:'nearest'});
}
