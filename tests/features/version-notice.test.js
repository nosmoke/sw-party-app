/* the notice of a newer version (1.38): nothing when the site has the same version, a bar when it has a newer one,
   "later" hides it for this visit, "update now" reloads at a new address */
const {start,suite,until,wait}=require("../harness");
(async()=>{ const T=suite("version notice"), H=await start();
  const cur=await (async()=>{ const p=await H.device("probe"); const v=await p.E("APP_VERSION"); await p.context().close(); return v; })();
  const bump=v=>{ const a=v.split(".").map(Number); a[a.length-1]++; return a.join("."); };
  H.srv.version={v:cur,note:""};
  const p=await H.device("tablet",{w:820,h:1180});
  await p.E("verCheck(true)"); await wait(400);
  T.check("same version on the site: no notice",await p.E(`$("verBar").hidden`));
  H.srv.version={v:"1.9",note:""}; await p.E("verCheck(true)"); await wait(300);
  T.check("an older version on the site: no notice",await p.E(`$("verBar").hidden`));
  const nv=bump(cur); H.srv.version={v:nv,note:"מה חדש בבדיקה"}; await p.E("verCheck(true)");
  T.check("a newer version: the notice with its number and note",await until(()=>p.E(`!$("verBar").hidden&&$("verNum").textContent.includes("${nv}")&&$("verNote").textContent==="מה חדש בבדיקה"`)));
  await p.click("#verLater"); await wait(200);
  T.check("\"later\" hides it",await p.E(`$("verBar").hidden`));
  await p.E("verCheck(true)"); await wait(400);
  T.check("…and it stays hidden for this visit",await p.E(`$("verBar").hidden`));
  T.check("checks are spaced out (no more than one in 5 minutes when coming back to the app)",await p.E(`(()=>{ VER_LAST=Date.now(); let n=0; const f=window.fetch; window.fetch=(...a)=>{ n++; return f(...a); }; verCheck(false); window.fetch=f; return n===0; })()`));
  const p2=await H.device("phone",{w:400,h:820});
  await p2.E("verCheck(true)"); await until(()=>p2.E(`!$("verBar").hidden`));
  await p2.click("#verGo"); await p2.waitForURL(u=>u.toString().includes("v="+nv),{timeout:8000}).catch(()=>{});
  T.check("\"update now\" reloads at a new address",p2.url().includes("?v="+nv),p2.url());
  await T.done(H);
})().catch(e=>{ console.error("✗ the test stopped with an error:",e); process.exit(1); });
