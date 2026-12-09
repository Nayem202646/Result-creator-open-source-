(() => {
  "use strict";
  const AI_ASSISTANT_API = "https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/chat";
  const KEY = "resultCreatorAiChat_v1";
  const el = (tag, cls, txt) => { const n=document.createElement(tag); if(cls)n.className=cls; if(txt)n.textContent=txt; return n; };
  const css = document.createElement("style");
  css.textContent =
    "#rc-ai-launch{position:fixed;right:18px;bottom:18px;z-index:9998;border:0;border-radius:999px;background:#167a43;color:#fff;padding:14px 18px;font:700 14px system-ui;box-shadow:0 8px 28px #123b2850;cursor:pointer}" +
    "#rc-ai-panel{position:fixed;right:14px;bottom:78px;z-index:9999;width:min(390px,calc(100vw - 24px));height:min(590px,calc(100dvh - 100px));display:none;flex-direction:column;background:#fff;border:1px solid #dbe7df;border-radius:18px;box-shadow:0 18px 60px #102d1f35;overflow:hidden;font:14px system-ui;color:#18271e}" +
    "#rc-ai-panel.rc-open{display:flex}#rc-ai-panel *{box-sizing:border-box}" +
    ".rc-head{display:flex;align-items:center;justify-content:space-between;padding:13px 15px;background:#167a43;color:white}.rc-head small{display:block;opacity:.82;font-size:11px}" +
    "#rc-ai-log{flex:1;overflow:auto;padding:14px;background:#f6faf7;display:flex;flex-direction:column;gap:10px}" +
    ".rc-msg{max-width:88%;padding:10px 12px;border-radius:13px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}.rc-user{align-self:flex-end;background:#dff2e5;color:#17482c}.rc-model{align-self:flex-start;background:white;border:1px solid #e2ebe4}" +
    "#rc-status{font-size:12px;color:#637368;padding:6px 12px}#rc-controls{padding:10px;border-top:1px solid #e5ece7}" +
    "#rc-compose{display:flex;gap:7px}#rc-input{min-width:0;flex:1;resize:none;max-height:100px;border:1px solid #d6e2d9;border-radius:12px;padding:10px;font:14px system-ui}" +
    ".rc-send{border:0;border-radius:10px;padding:10px 12px;background:#167a43;color:#fff;font-weight:700;cursor:pointer}.rc-tools{display:flex;gap:7px;margin-top:8px;flex-wrap:wrap}.rc-tools button,.rc-head button{border:1px solid #dce7df;background:#fff;color:#355342;border-radius:9px;padding:7px 9px;font-size:12px;cursor:pointer}.rc-head button{background:#ffffff22;color:#fff;border:0}.rc-tools .active{background:#e4f4e9;border-color:#8fc4a0}";
  document.head.appendChild(css);
  const launch=el("button","","✦ AI Assistant"); launch.id="rc-ai-launch";
  const panel=el("section",""); panel.id="rc-ai-panel";
  const head=el("div","rc-head"), title=el("div","");
  title.append(el("strong","","AI Assistant"),el("small","","Text chat · Voice conversation"));
  const clear=el("button","","New chat"),close=el("button","","✕"); const actions=el("div","");actions.append(clear,close);head.append(title,actions);
  const log=el("div","");log.id="rc-ai-log";
  const status=el("div","");status.id="rc-status";status.textContent="প্রশ্ন লিখুন অথবা মাইক্রোফোন ব্যবহার করুন।";
  const controls=el("div","");controls.id="rc-controls";
  const compose=el("div","");compose.id="rc-compose";
  const input=el("textarea","");input.id="rc-input";input.rows=1;input.placeholder="এখানে প্রশ্ন লিখুন…";
  const send=el("button","rc-send","Send");compose.append(input,send);
  const tools=el("div","rc-tools"),mic=el("button","","🎙 কথা বলুন"),voice=el("button","","🔊 Voice reply: Off");tools.append(mic,voice);
  controls.append(compose,tools);panel.append(head,log,status,controls);document.body.append(launch,panel);
  let messages=[],busy=false,voiceReply=false,recognition=null;
  try{const saved=JSON.parse(localStorage.getItem(KEY)||"[]");if(Array.isArray(saved))messages=saved.filter(x=>x&&["user","model"].includes(x.role)&&typeof x.text==="string").slice(-16)}catch(_){}
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(messages.slice(-16)))}catch(_){}};
  function add(role,text){const b=el("div","rc-msg "+(role==="user"?"rc-user":"rc-model"),text);log.appendChild(b);log.scrollTop=log.scrollHeight}
  function render(){log.replaceChildren();if(!messages.length)add("model","আসসালামু আলাইকুম! আমি আপনার AI Assistant। কী জানতে চান?");else messages.forEach(m=>add(m.role,m.text))}
  function speak(text){if(!voiceReply||!("speechSynthesis"in window))return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="bn-BD";window.speechSynthesis.speak(u)}
  async function submit(raw){
    const text=String(raw||"").trim();if(!text||busy)return;
    if(AI_ASSISTANT_API.includes("YOUR-WORKER")){status.textContent="Backend এখনো সেটআপ হয়নি। AI-SETUP.md অনুযায়ী Worker URL বসাতে হবে।";return}
    messages.push({role:"user",text});add("user",text);input.value="";persist();busy=true;send.disabled=true;mic.disabled=true;send.textContent="…";status.textContent="AI উত্তর তৈরি করছে…";
    try{
      const r=await fetch(AI_ASSISTANT_API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:messages.slice(-16)})});
      const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||"Request failed ("+r.status+")");
      const answer=String(data.reply||"").trim();if(!answer)throw new Error("AI থেকে উত্তর পাওয়া যায়নি।");
      messages.push({role:"model",text:answer});messages=messages.slice(-16);add("model",answer);persist();status.textContent="উত্তর পাওয়া গেছে।";speak(answer);
    }catch(e){status.textContent=e.message||"সংযোগে সমস্যা হয়েছে।";messages.pop();persist()}
    finally{busy=false;send.disabled=false;mic.disabled=false;send.textContent="Send";input.focus()}
  }
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(SR){recognition=new SR();recognition.lang="bn-BD";recognition.continuous=false;recognition.interimResults=false;
    recognition.onstart=()=>{mic.classList.add("active");mic.textContent="শুনছি…";status.textContent="আপনার কথা বলুন।"};
    recognition.onend=()=>{mic.classList.remove("active");mic.textContent="🎙 কথা বলুন"};
    recognition.onerror=e=>{status.textContent="মাইক্রোফোন সমস্যা: "+e.error};
    recognition.onresult=e=>{const t=e.results?.[0]?.[0]?.transcript||"";input.value=t;if(t.trim())submit(t)};
  }else{mic.disabled=true;mic.title="এই ব্রাউজারে Speech Recognition সমর্থিত নয়। Chrome ব্যবহার করুন।"}
  launch.onclick=()=>{panel.classList.add("rc-open");input.focus()};close.onclick=()=>panel.classList.remove("rc-open");
  send.onclick=()=>submit(input.value);
  input.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();submit(input.value)}};
  mic.onclick=()=>{if(recognition&&!busy){try{recognition.start()}catch(_){status.textContent="মাইক্রোফোন চালু করা যাচ্ছে না।"}}};
  voice.onclick=()=>{voiceReply=!voiceReply;voice.textContent=voiceReply?"🔊 Voice reply: On":"🔊 Voice reply: Off";voice.classList.toggle("active",voiceReply);if(!voiceReply&&"speechSynthesis"in window)speechSynthesis.cancel()};
  clear.onclick=()=>{if(!confirm("এই কথোপকথন মুছে নতুন Chat শুরু করবেন?"))return;messages=[];persist();render();status.textContent="নতুন কথোপকথন শুরু হয়েছে।";if("speechSynthesis"in window)speechSynthesis.cancel()};
  render();
})();