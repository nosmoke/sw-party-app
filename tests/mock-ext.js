/* tests only: stands in for ext.js (Firebase). The data lives in the test runner (window.__db, set up by harness.js),
   so several pages – a DM and players – share one "server". Knobs a test can turn in the page:
   window.__offline=true  → the server can't be reached (reads from the server fail, live updates stop)
   SW_EXT.__kill()         → the live connection dies quietly (no updates, no error), like a device waking from sleep
   SW_EXT.reconnect()      → a new connection (clears __kill) */
(function(){
const X=window.SW_EXT, U=Object.assign({uid:"anon-"+Math.random().toString(36).slice(2,9),email:"",google:false,admin:false},window.__user||{});
const call=(op,a)=>window.__db(op,JSON.stringify(a)).then(r=>JSON.parse(r));
const clone=d=>d==null?undefined:JSON.parse(JSON.stringify(d));
const RC={}; X.reads=()=>Object.assign({},RC); X.lastNet=0; X.ac={state:"off",code:""};
let DEAD=false; X.__kill=()=>{ DEAD=true; }; X.reconnect=async()=>{ DEAD=false; X.__reconnects=(X.__reconnects||0)+1; };
const off=()=>!!window.__offline, unav=()=>Object.assign(new Error("Failed to get document because the client is offline."),{code:"unavailable"});
const snap=(p,d)=>({id:p.split("/").pop(),exists:d!=null,data:()=>clone(d),metadata:{fromCache:false,hasPendingWrites:false}});
const kind=p=>{ const a=String(p).split("/"); return a.length>2?a[0]+"/…/"+a[a.length-2]:a[0]; };
const dref=p=>({id:p.split("/").pop(),path:p,
  get:async o=>{ if(off()) throw unav(); const d=await call("get",{p}); RC[kind(p)]=(RC[kind(p)]||0)+1; X.lastNet=Date.now(); return snap(p,d); },
  set:d=>call("set",{p,d:clone(d)}), update:d=>call("update",{p,d:clone(d)}), delete:()=>call("del",{p}),
  onSnapshot:(next,err)=>{ let last, stop=false;
    const tick=async()=>{ if(stop) return; try{ if(!DEAD&&!off()){ const d=await call("get",{p}); const j=JSON.stringify(d===undefined?null:d);
      if(j!==last){ last=j; X.lastNet=Date.now(); next(snap(p,d)); } } }catch(e){} setTimeout(tick,200); };
    tick(); return ()=>{ stop=true; }; },
  collection:c=>cref(p+"/"+c)});
const qref=(p,cons)=>({
  where:(f,op,v)=>qref(p,[...cons,["where",f,op,v]]), orderBy:(f,d)=>qref(p,[...cons,["orderBy",f,d||"asc"]]), limit:n=>qref(p,[...cons,["limit",n]]),
  get:async o=>{ if(off()) throw unav(); const rows=await call("list",{p,cons}); X.lastNet=Date.now(); const docs=rows.map(([id,d])=>snap(p+"/"+id,d));
    return {docs,size:docs.length,empty:!docs.length,fromCache:false}; }});
const cref=p=>Object.assign(qref(p,[]),{path:p,doc:id=>dref(p+"/"+(id||Math.random().toString(36).slice(2,12)))});
const batch=()=>{ const ops=[]; return {set:(r,d)=>ops.push(["set",r.path,clone(d)]), update:(r,d)=>ops.push(["update",r.path,clone(d)]), delete:r=>ops.push(["del",r.path]), commit:()=>call("batch",{ops})}; };
const db={doc:dref,collection:cref,batch};
X.uid=()=>U.uid; X.email=()=>U.google?U.email:""; X.isGoogle=()=>!!U.google; X.isAdmin=()=>!!(U.google&&U.admin);
const told=()=>{ for(const f of X._l){ try{ f(); }catch(e){} } };
X.signInGoogle=async()=>{ U.google=true; told(); }; X.signOutGoogle=async()=>{ U.google=false; told(); };
X.ready=true; X._res({db,user:{id:async()=>U.uid}}); setTimeout(told,0);
})();
