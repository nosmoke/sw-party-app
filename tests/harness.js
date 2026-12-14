/* tests only: a local server for the built page (index.html) with the Firebase stand-in, a shared in-memory "server" for the data,
   and helpers. Used by every file in tests/. */
const {chromium}=require("playwright"); const fs=require("fs"), http=require("http"), path=require("path");
const ROOT=path.resolve(__dirname,".."), LOCAL="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
/* the browser: SW_CHROME if set; else the one in Claude's workspace; else Playwright's own (GitHub: npx playwright install chromium) */
const CHROME=process.env.SW_CHROME||(fs.existsSync(LOCAL)?LOCAL:undefined);
function makeDB(){ const D=new Map();
  const get=p=>D.has(p)?JSON.parse(D.get(p)):null;
  const setp=(o,k,v)=>{ const a=k.split("."); let x=o; for(let i=0;i<a.length-1;i++){ x=x[a[i]]=x[a[i]]&&typeof x[a[i]]==="object"?x[a[i]]:{}; } x[a[a.length-1]]=v; };
  const op={ get:a=>get(a.p), set:a=>{ D.set(a.p,JSON.stringify(a.d)); return null; },
    update:a=>{ const o=get(a.p); if(!o) throw new Error("not-found "+a.p); for(const [k,v] of Object.entries(a.d)) setp(o,k,v); D.set(a.p,JSON.stringify(o)); return null; },
    del:a=>{ D.delete(a.p); return null; },
    list:a=>{ const pre=a.p+"/"; let rows=[...D.keys()].filter(k=>k.startsWith(pre)&&!k.slice(pre.length).includes("/")).map(k=>[k.slice(pre.length),get(k)]);
      for(const c of a.cons){ if(c[0]==="where"){ const [,f,o,v]=c; rows=rows.filter(([,d])=>{ const x=d[f];
          return o==="=="?x===v:o===">="?x>=v:o==="<="?x<=v:o===">"?x>v:o==="<"?x<v:o==="array-contains"?Array.isArray(x)&&x.includes(v):false; }); }
        else if(c[0]==="orderBy"){ const [,f,d]=c; rows.sort((p,q)=>(p[1][f]>q[1][f]?1:p[1][f]<q[1][f]?-1:0)*(d==="desc"?-1:1)); }
        else if(c[0]==="limit") rows=rows.slice(0,c[1]); }
      return rows; },
    batch:a=>{ for(const [o,p,d] of a.ops) op[o]({p,d}); return null; } };
  return {D,call:(o,a)=>JSON.stringify(op[o](JSON.parse(a))??null)}; }
async function start(){
  /* a file that hangs (a promise that never settles) fails instead of holding up the run */
  const lim=Number(process.env.SW_FILE_LIMIT||200)*1000; setTimeout(()=>{ console.log("✗ the file did not finish within "+lim/1000+" seconds"); process.exit(1); },lim).unref();
  const mock=fs.readFileSync(path.join(__dirname,"mock-ext.js"));
  const srv=http.createServer((rq,r)=>{ let u=decodeURIComponent(rq.url.split("?")[0]); if(u==="/") u="/index.html";
    if(u==="/ext.js"){ r.writeHead(200,{"content-type":"text/javascript"}); r.end(mock); return; }
    if(u==="/version.json"&&srv.version){ r.writeHead(200,{"content-type":"application/json"}); r.end(JSON.stringify(srv.version)); return; }
    fs.readFile(path.join(ROOT,u),(e,d)=>{ if(e){ r.writeHead(404); r.end(); return; }
      if(u==="/index.html") d=d.toString().replace("})();\n})();\n</script>","window.__e=s=>eval(s);\n})();\n})();\n</script>");   /* a way into the app's own scope */
      r.writeHead(200,{"content-type":u.endsWith(".html")?"text/html":u.endsWith(".js")?"text/javascript":u.endsWith(".json")?"application/json":""}); r.end(d); }); });
  await new Promise(r=>srv.listen(0,r)); const url="http://localhost:"+srv.address().port+"/";
  const browser=await chromium.launch({executablePath:CHROME}); const db=makeDB(), errors=[];
  /* one "device": its own browser context (own storage), a user, and a screen size */
  async function device(name,{user={},w=1300,h=850,dark=false,hash="#sheet"}={}){
    const ctx=await browser.newContext({viewport:{width:w,height:h},colorScheme:dark?"dark":"light"}); const p=await ctx.newPage();
    p.on("pageerror",e=>errors.push(name+": "+e.message)); p.on("console",m=>{ if(m.type()==="error"&&!/favicon|404/.test(m.text())) errors.push(name+" (console): "+m.text()); });
    await p.exposeFunction("__db",(o,a)=>db.call(o,a));
    await p.addInitScript(u=>{ window.__user=u; try{ localStorage.setItem("sw-guide","1"); }catch(e){} },user);
    await p.goto(url+hash); await p.waitForFunction(()=>typeof window.__e==="function"); await p.waitForTimeout(400);
    p.E=s=>p.evaluate(s=>window.__e(s),s); return p; }
  return {url,db,errors,device,srv,close:async()=>{ await browser.close(); srv.close(); }}; }
/* a tiny runner: each test prints ✓ / ✗ and the file exits non-zero when any failed */
function suite(title){ const R=[]; return {
  check(name,ok,info){ R.push([name,!!ok,info]); console.log((ok?"  ✓ ":"  ✗ ")+name+(ok||info==null?"":"  → "+(typeof info==="string"?info:JSON.stringify(info)))); },
  async done(H){ if(H){ if(H.errors.length) R.push(["no page errors",false]),console.log("  ✗ page errors:\n    "+H.errors.join("\n    ")); await H.close(); }
    const bad=R.filter(r=>!r[1]).length; console.log((bad?"✗ ":"✓ ")+title+": "+(R.length-bad)+"/"+R.length); process.exitCode=bad?1:0; } }; }
const wait=ms=>new Promise(r=>setTimeout(r,ms));
/* game helpers (through the app's own functions, the way its buttons call them) */
async function newGame(p,name){ const before=await p.E("GAME"); await p.E(`(()=>{ if($("backupPanel").hidden) $("backupBtn").click(); })()`); await wait(250);
  await p.E(`(()=>{ $("gmNewName").value=${JSON.stringify(name)}; gmCreate(); })()`); const code=await until(()=>p.E("GAME").then(g=>g&&g!==before&&g)); await p.E(`(()=>{ setMode("dm"); $("backupPanel").hidden=true; $("backupBtn").setAttribute("aria-expanded","false"); })()`); await wait(300); return code; }
async function join(p,code){ await p.E(`gmJoin("${code}")`); return until(()=>p.E(`GAME==="${code}"`)); }
async function openSet(p,tab){ await p.E(`(()=>{ if($("backupPanel").hidden) $("backupBtn").click(); })()`); await wait(200);
  if(tab){ await p.E(`(()=>{ const b=document.querySelector('[data-st="${tab}"]'); if(b) b.click(); })()`); await wait(300); } }
/* answers yes in the app's confirm dialog (ask) */
async function yes(p){ await until(()=>p.E(`!$("scrim").hidden`),3000); await p.E(`$("dlgYes").click()`); await wait(150); }
/* a DM with a game and one character of the given class (and ability scores), on the given screen */
async function dmWithChar(H,{name="דמות בדיקה",cls="fighter",ab={},hash="#sheet",w,h,dark}={}){
  const p=await H.device("DM",{user:{uid:"dm-"+Math.random().toString(36).slice(2,7),email:"dm@x.test",google:true},hash,w,h,dark});
  await newGame(p,"בדיקה"); await p.E(`(()=>{ const c=newChar(${JSON.stringify(name)}); c.cls=${JSON.stringify(cls)}; Object.assign(c,${JSON.stringify(Object.assign({str:12,dex:12,con:12,int:12,wis:12,cha:12},ab))});
    state.chars=[c]; state.current=c.id; schedule(); renderAll(); })()`); await wait(250); return p; }
async function shot(p,name){ try{ require("fs").mkdirSync(__dirname+"/shots",{recursive:true}); await p.screenshot({path:__dirname+"/shots/"+name+".png"}); }catch(e){} }
async function until(fn,ms=6000,step=150){ const t=Date.now(); for(;;){ try{ const v=await fn(); if(v) return v; }catch(e){} if(Date.now()-t>ms) return false; await wait(step); } }
module.exports={start,suite,wait,until,newGame,join,openSet,shot,yes,dmWithChar};
