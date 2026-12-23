export const SOURCE='Website AI Chatbot';
export const SERVICES=['Valet trash','Pet waste station service','Make-ready cleaning','Multiple services'];
const submitLocks=new WeakMap();
const memoryReceipts=new Map();
const memoryStorage={getItem:key=>memoryReceipts.get(key)||null,setItem:(key,value)=>memoryReceipts.set(key,value)};
function receiptStorage(){try{return globalThis.sessionStorage||memoryStorage;}catch{return memoryStorage;}}
export function payload(fields,requestId,now=new Date()){
 const clean=(v,n)=>{if(typeof v!=='string')throw Error('Please complete all fields using plain text.');v=v.normalize('NFKC').trim();if(!v||v.length>n||/[\x00-\x1f\x7f<>\u2028\u2029\u202a-\u202e\u2066-\u2069]/.test(v))throw Error('Please complete all fields using plain text.');return v;};
 const x={schema:'mm-consultation-v1',requestId,contactName:clean(fields.contactName,120),propertyName:clean(fields.propertyName,180),email:clean(fields.email,254).toLowerCase(),phone:clean(fields.phone,30),location:clean(fields.location,240),units:Number(fields.units),service:fields.service,inquiryDate:now.toISOString(),source:SOURCE};
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.email)||!/^\+?[\d ()\-.]+$/.test(x.phone)||x.phone.replace(/\D/g,'').length<10||x.phone.replace(/\D/g,'').length>15||!Number.isInteger(x.units)||x.units<1||x.units>100000||!SERVICES.includes(x.service))throw Error('Please check your email, phone, unit count and service.');return x;
}
export function createSubmitter({transport=fetch,storage=receiptStorage(),analytics=()=>window.metroMaidAnalytics?.consultationSucceeded(),uuid=()=>crypto.randomUUID(),now=()=>new Date()}={}){
 const key='mm-consultation-receipt-v1';let state={requestId:uuid(),accepted:false},busy=false;
 const lock=submitLocks.get(storage)||{busy:false};submitLocks.set(storage,lock);
 try{const old=JSON.parse(storage.getItem(key));if(old&&/^[0-9a-f-]{36}$/i.test(old.requestId)&&typeof old.accepted==='boolean')state=old;}catch{}
 const save=()=>{try{storage.setItem(key,JSON.stringify(state));}catch{}};
 save();
 return {accepted:()=>state.accepted,async submit(fields){try{const saved=JSON.parse(storage.getItem(key));if(saved?.requestId===state.requestId&&saved.accepted===true)state.accepted=true;}catch{}if(state.accepted)return {status:'already-accepted'};if(busy||lock.busy)return {status:'busy'};const x=payload(fields,state.requestId,now());busy=true;lock.busy=true;save();
  try{const r=await transport('https://formspree.io/f/meebzqvp',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({name:x.contactName,email:x.email,phone:x.phone,community:x.propertyName,message:'Consultation requested: '+x.service,'quote-source':SOURCE,'MetroMaid website':'https://www.metromaidvalettrash.com/',mm_consultation:JSON.stringify(x)}),credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});const result=await r.json();if(!r.ok||result.ok!==true)throw Error('not accepted');state.accepted=true;save();try{analytics();}catch{}return {status:'accepted'};}catch{throw Error('We could not confirm your request. Retry or call MetroMaid; a retry may already have been received.');}finally{busy=false;lock.busy=false;}
 },newInquiry(){if(busy||lock.busy)return;state={requestId:uuid(),accepted:false};save();}};
}
export function consultationForm(container){
 const submitter=createSubmitter();const form=document.createElement('form');form.className='consultation';
 const heading=document.createElement('strong');heading.textContent='Request a property consultation';form.append(heading);
 const notice=document.createElement('p');notice.textContent='Your details go to Formspree and MetroMaid to review your inquiry. This requests a consultation; it does not book an appointment. Do not include access codes or sensitive information.';form.append(notice);
 const inputs={};
 for(const [key,label,type,max] of [['contactName','Contact name','text',120],['propertyName','Property or company name','text',180],['email','Email','email',254],['phone','Phone','tel',30],['location','Property location (address and city)','text',240],['units','Number of apartment units','number',6],['service','Requested service','select',0]]){const wrapper=document.createElement('label');wrapper.textContent=label;const input=document.createElement(type==='select'?'select':'input');input.name=key;input.required=true;if(type==='select'){const empty=document.createElement('option');empty.value='';empty.textContent='Choose a service';input.append(empty);for(const v of SERVICES){const o=document.createElement('option');o.value=v;o.textContent=v;input.append(o);}}else{input.type=type;input.maxLength=max;if(type==='number'){input.min='1';input.max='100000';input.step='1';}}wrapper.append(input);form.append(wrapper);inputs[key]=input;}
 const status=document.createElement('p');status.setAttribute('role','status');const button=document.createElement('button');button.type='submit';button.textContent='Send consultation request';const reset=document.createElement('button');reset.type='button';reset.textContent='Start a new inquiry';reset.hidden=true;form.append(button,reset,status);
 const accepted=()=>{button.disabled=true;status.textContent='Your consultation request was accepted. MetroMaid will review it. No appointment is booked yet.';reset.hidden=false;};if(submitter.accepted())accepted();
 reset.addEventListener('click',()=>{submitter.newInquiry();form.reset();button.disabled=false;reset.hidden=true;status.textContent='';});
 form.addEventListener('submit',async e=>{e.preventDefault();if(button.disabled||!form.reportValidity())return;button.disabled=true;status.textContent='Sending…';try{const r=await submitter.submit(Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value])));if(['accepted','already-accepted'].includes(r.status)){form.reset();accepted();}}catch(e){status.textContent=e.message;}finally{if(!submitter.accepted())button.disabled=false;}});
 container.append(form);return form;
}
