import {ANSWERS,classify,sensitive,QUOTE,PHONE,EMAIL} from "./assistant-core.mjs";
import {consultationForm} from './consultation.mjs';
const cfg=document.getElementById("metromaid-assistant-script")?.dataset||{};
const host=document.createElement("div");
host.id="metromaid-assistant-host";
document.body.append(host);
const root=host.attachShadow({mode:"open"});
const bookingURL=(()=>{try{const u=new URL(cfg.booking||"");return u.protocol==="https:"&&["calendar.app.google","calendar.google.com"].includes(u.hostname)?u.href:"";}catch{return "";}})();
const apiURL=(()=>{try{const u=new URL(cfg.api||"");return u.protocol==="https:"&&u.pathname==="/api/chat"&&u.hostname.endsWith(".workers.dev")?u.href:"";}catch{return "";}})();
const aiReady=!!(apiURL&&cfg.sitekey&&cfg.ai==="true");
const style=document.createElement("style");
style.textContent=`
:host{all:initial;position:fixed;inset:auto 20px 18px auto;z-index:1000;font:15px/1.45 system-ui,sans-serif;color:#192b46}
*,*::before,*::after{box-sizing:border-box}button,input,a{font:inherit}button{cursor:pointer}button:focus-visible,input:focus-visible,a:focus-visible{outline:3px solid #60a5fa;outline-offset:2px}button:disabled{opacity:.5;cursor:wait}button{border:0}a{color:#0755ad}button[hidden],[hidden]{display:none!important}
.launch{border-radius:30px;background:#0b5ed7;color:white;padding:13px 18px;box-shadow:0 5px 24px #102d4544;min-height:48px;font-weight:750;max-width:calc(100vw - 32px)}.launch:hover{background:#084baa}
.panel{display:flex;flex-direction:column;width:min(390px,calc(100vw - 28px));height:min(610px,calc(100dvh - 110px));max-height:calc(100dvh - 110px);background:#fff;border:1px solid #cbd9eb;border-radius:20px;overflow:hidden;box-shadow:0 12px 55px #102d4540}
.header{display:flex;align-items:center;gap:10px;padding:14px;background:linear-gradient(116deg,#173a85,#0b5ed7);color:#fff}.mark{display:grid;place-items:center;flex:0 0 40px;height:40px;border-radius:11px;background:#ffffff28;font-weight:800}.heading{flex:1}.heading strong{display:block;font-size:16px}.heading small{color:#e4efff;font-size:12px}.close{color:white;background:#ffffff22;border-radius:10px;min-height:40px;min-width:40px;font-size:21px}
.note{font-size:11px;color:#48627a;background:#eff5fc;padding:9px 13px;border-bottom:1px solid #dfe8f3}.notes a{color:#114a93}
.log{flex:1;min-height:0;overflow:auto;padding:14px;background:#fbfdff;overscroll-behavior:contain}.bubble{font-size:14px;padding:11px 12px;margin:0 0 10px;border-radius:12px;background:#edf2f8;overflow-wrap:anywhere;white-space:pre-wrap}.user{background:#0b5ed7;color:white;max-width:88%;margin-left:auto}.links{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.links a,.chip{font-size:12px;padding:8px 10px;background:white;color:#1554a9;border:1px solid #c4d5ed;border-radius:9px;font-weight:650;text-decoration:none;min-height:35px}.chips{padding:8px 12px;display:flex;flex-wrap:wrap;gap:6px;background:#fff;border-top:1px solid #e3eaf3}
.compose{display:flex;gap:7px;padding:10px 12px;border-top:1px solid #e1e8f2}.compose input{flex:1;min-width:0;border:1px solid #b9c9dc;border-radius:9px;padding:10px;color:#192b46;font-size:16px}.send{background:#0b5ed7;color:white;padding:0 13px;border-radius:9px;font-weight:700}.ai{padding:10px 12px;background:#eff6ff;color:#20416a;font-size:12px;max-height:45%;overflow:auto}.ai p{margin:0 0 8px}.ai button{background:#0b5ed7;color:white;border-radius:7px;padding:8px;font-weight:650}.challenge{margin-top:8px}.small{font-size:11px}
@media(max-width:560px){:host{right:12px;bottom:calc(66px + env(safe-area-inset-bottom))}.panel{width:calc(100vw - 24px);height:min(640px,calc(100dvh - 94px));max-height:calc(100dvh - 94px)}.launch{font-size:14px}.chip{min-height:40px}.note{font-size:11px}}
@media(max-height:440px){.panel{height:calc(100dvh - 18px);max-height:calc(100dvh - 18px)}:host{bottom:8px}.chips{display:none}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto}}
`;
style.textContent+=`.consultation label{display:block;margin:9px 0;font-size:12px;font-weight:650}.consultation input,.consultation select{display:block;width:100%;padding:9px;border:1px solid #b9c9dc;border-radius:8px;background:white;color:#192b46;font-size:16px}.consultation button{padding:10px;margin:5px 0;border-radius:8px;background:#0b5ed7;color:white}.consultation p{font-size:12px}.consultation{margin-top:12px}`;
root.append(style);
const el=(tag,cls,txt)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(txt)node.textContent=txt;return node;};
const makeBtn=(cls,txt,cb)=>{const b=el("button",cls,txt);b.type="button";b.addEventListener("click",cb);return b;};
const launcher=makeBtn("launch","Chat with MetroMaid",()=>show(true));
launcher.setAttribute("aria-expanded","false");launcher.setAttribute("aria-controls","mm-chat");
const panel=el("section","panel");panel.id="mm-chat";panel.hidden=true;panel.setAttribute("role","region");panel.setAttribute("aria-label","MetroMaid automated website assistant");
const header=el("div","header"),heading=el("div","heading");
heading.append(el("strong","","MetroMaid Assistant"),el("small","",aiReady?"Automated website assistant · AI available":"Automated website assistant"));
const close=makeBtn("close","×",()=>show(false));close.setAttribute("aria-label","Close chat");
header.append(el("div","mark","MM"),heading,close);
const note=el("div","note","Please do not enter private details in chat. Use the consultation form for contact details sent via Formspree. Appointments are booked separately through Google Calendar.");
const log=el("div","log");log.setAttribute("role","log");log.setAttribute("aria-live","polite");log.setAttribute("aria-relevant","additions");
const chips=el("div","chips");
const ai=el("div","ai");ai.hidden=true;
const aiMessage=el("p","","This question is not covered by our standard answers. If you choose Ask AI, your question will be sent to Cloudflare for classification. Please remove personal or sensitive information first. Cloudflare also processes browser signals for bot protection.");
const privacy=el("p","small"); link(privacy,"Cloudflare AI data policy","https://developers.cloudflare.com/workers-ai/platform/data-usage/"); privacy.append(document.createTextNode(" · ")); link(privacy,"Bot protection privacy","https://developers.cloudflare.com/turnstile/reference/turnstile-privacy-addendum/");
const aiAsk=makeBtn("","Ask AI",beginAI);const aiCancel=makeBtn("","Cancel",()=>resetAI());
const challenge=el("div","challenge");
ai.append(aiMessage,privacy,aiAsk,document.createTextNode(" "),aiCancel,challenge);
const compose=el("div","compose");compose.setAttribute("role","group");compose.setAttribute("aria-label","Send a chat message");
const input=el("input");input.type="text";input.placeholder="Ask a question…";input.maxLength=300;input.setAttribute("aria-label","Ask MetroMaid a question");input.autocomplete="off";input.enterKeyHint="send";
const send=makeBtn("send","Send",sendQuestion);
compose.append(input,send);
panel.append(header,note,log,chips,ai,compose);root.append(launcher,panel);
let pending="",widgetId=null,loading=null,generation=0;
function show(open){panel.hidden=!open;launcher.hidden=open;launcher.setAttribute("aria-expanded",String(open));(open?input:launcher).focus();}
function link(parent,text,url){const a=el("a","",text);a.href=url; if(url.startsWith("https:")&&url!==QUOTE){a.target="_blank";a.rel="noopener noreferrer";}if(url===QUOTE){a.addEventListener("click",()=>{if(window.location?.origin==="https://metromaidvalettrash.com"&&window.location.pathname==="/"){const field=document.getElementById("quote-source");if(field&&!field.value)field.value="MetroMaid website assistant";show(false);}});}parent.append(a);}
function bubble(text,user=false,labels=[]){const b=el("div",user?"bubble user":"bubble",text);
 if(labels.length){const links=el("div","links");for(const [label,href] of labels)link(links,label,href);b.append(links);}
 log.append(b);log.scrollTop=log.scrollHeight;return b;}
function answer(l){const valid=Object.hasOwn(ANSWERS,l)?l:"UNKNOWN";let text=ANSWERS[valid],links=[];
 if(valid==="BOOKING"){if(bookingURL){links.push(["Choose a consultation",bookingURL]);}else{text="Property managers can request a 30-minute consultation Monday–Friday, 9 a.m.–5 p.m. Central. Online booking is not yet enabled; please contact MetroMaid or request a quote. Property walkthroughs are arranged afterward.";}}
 if(["BOOKING","PRICING","CONTACT","UNKNOWN","PET","MAKE_READY","RESIDENT"].includes(valid))links.push(["Request a quote",QUOTE],["Call MetroMaid",PHONE],["Email MetroMaid",EMAIL]);
 const b=bubble(text,false,links);
 if(valid==='BOOKING'){const request=makeBtn('chip','Request consultation',()=>{request.disabled=true;consultationForm(b);log.scrollTop=log.scrollHeight;});b.append(request);}
}
function resetAI(){generation++;pending="";ai.hidden=true;aiAsk.disabled=false;if(widgetId!==null){try{window.turnstile?.remove(widgetId);}catch{}widgetId=null;}challenge.replaceChildren();}
function ask(q){resetAI();q=q.trim();if(!q)return;
 if(sensitive(q)){bubble("For your privacy, please use the official quote form or contact the manager instead of entering private information in chat.",false,[["Request a quote",QUOTE],["Call MetroMaid",PHONE]]);return;}
 bubble(q,true);const intent=classify(q);if(intent==="UNKNOWN"&&aiReady){pending=q;ai.hidden=false;aiAsk.disabled=false;aiAsk.focus();}else answer(intent);}
function loadTurnstile(){if(window.turnstile)return Promise.resolve();if(loading)return loading;
 loading=new Promise((resolve,reject)=>{const script=document.createElement("script");script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";script.async=true;script.onload=()=>window.turnstile?resolve():reject(Error("unavailable"));script.onerror=()=>reject(Error("unavailable"));document.head.append(script);}).catch(e=>{loading=null;throw e;});return loading;}
async function beginAI(){if(!pending||!aiReady)return;const current=++generation;aiAsk.disabled=true;
 try{await loadTurnstile();if(current!==generation)return;
 widgetId=window.turnstile.render(challenge,{sitekey:cfg.sitekey,action:"metromaid_chat",callback:token=>submitAI(token,current),"error-callback":()=>failAI(current),"expired-callback":()=>failAI(current)});
 }catch{failAI(current);}}
function failAI(current){if(current!==generation)return;resetAI();answer("UNKNOWN");}
async function submitAI(token,current){if(current!==generation||!pending)return;const q=pending;pending="";
 try{const r=await fetch(apiURL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question:q,token}),signal:AbortSignal.timeout(12000),credentials:"omit",cache:"no-store"});const result=await r.json();if(current!==generation)return;resetAI();answer(r.ok?result.label:"UNKNOWN");}catch{failAI(current);}}
for(const [label,q] of [["Services","What services do you offer?"],["Pricing","How much does it cost?"],["Service areas","Where do you provide service?"],["Consultation","Can I schedule a consultation?"],["Contact","How do I contact you?"]])chips.append(makeBtn("chip",label,()=>ask(q)));
function sendQuestion(){const q=input.value.slice(0,300).trim();if(!q)return;input.value="";ask(q);}
input.addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.isComposing&&event.keyCode!==229){event.preventDefault();sendQuestion();}});
root.addEventListener("keydown",event=>{if(event.key==="Escape"&&!panel.hidden){event.preventDefault();show(false);}});
bubble("Hello! I’m MetroMaid’s automated assistant. Ask about our services, pricing, coverage, pickup schedule, or property consultations.");
