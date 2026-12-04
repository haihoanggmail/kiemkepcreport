(function(g){'use strict';
const uuid=()=>g.crypto?.randomUUID?.()||'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2);
function stored(kind,key){try{const s=g[kind];let v=s.getItem(key);if(!v){v=uuid();s.setItem(key,v);}return v;}catch{return uuid();}}
const visitorId=stored('localStorage','hachihi-log-visitor-v1'),sessionId=stored('sessionStorage','hachihi-log-session-v1');
let queue=[],timer=0,sending=false,retry=0,disabled=false;
const local=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||location.protocol==='file:';
function schedule(ms=600){if(disabled||timer||sending||!queue.length)return;timer=setTimeout(()=>{timer=0;void flush();},ms);}
async function flush(){if(disabled||sending||!queue.length)return;if(timer){clearTimeout(timer);timer=0;}sending=true;const events=queue.splice(0,20);try{const r=await fetch('/api/log',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({events}),keepalive:true,credentials:'same-origin'});if(r.status===404||r.status===503){disabled=true;queue=[];return;}if(!r.ok){if(r.status>=500||r.status===429)throw Error('retry');retry=0;return;}const x=await r.json();if(!x.ok||x.accepted!==events.length)throw Error('retry');retry=0;}catch{if(retry<2){retry++;queue=events.concat(queue).slice(0,100);}else{retry=0;}}finally{sending=false;schedule(retry?retry*3000:600);}}
function log(action,detail={}){try{if(disabled||local)return;queue.push({id:uuid(),visitorId,sessionId,action,detail,lang:navigator.language||'',screen:`${screen.width}x${screen.height}`});if(queue.length>100)queue.shift();schedule();}catch{/* Logging must never interrupt inventory. */}}
g.HACHIHI_LOG={log,flush};g.addEventListener('pagehide',()=>{void flush();});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')void flush();});
})(window);
