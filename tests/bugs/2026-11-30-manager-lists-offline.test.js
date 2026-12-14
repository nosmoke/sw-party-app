/* bugs (fixed in 1.36): on a browser that could not reach Firebase, the visits list kept only today's visits as if it were
   the whole month, and the errors list stayed on "טוען…"; the errors' refresh button passed the click as the list size */
const {start,suite,until,wait,newGame,openSet}=require("../harness");
(async()=>{ const T=suite("bug: manager lists without a connection"), H=await start();
  const old=new Date(Date.now()-5*864e5).toISOString(), endOld=new Date(Date.now()-5*864e5+3600e3).toISOString();
  for(let i=0;i<12;i++) H.db.D.set("visits/v"+i,JSON.stringify({t:old,end:endOld,dev:"d"+(i%4),uid:"u"+i,game:"",mode:"player",kind:"מחשב",br:"Chrome",email:""}));
  H.db.D.set("errs/e1",JSON.stringify({t:new Date().toISOString(),where:"בדיקה",msg:"שגיאה לדוגמה",dev:"d1",ver:"1.0",uid:"u1"}));
  const p=await H.device("manager",{user:{uid:"admin",email:"admin@x.test",google:true,admin:true}});
  await newGame(p,"ניהול");
  await p.E(`window.__offline=true`); await openSet(p,"stats"); await wait(800);
  T.check("visits, no connection: a clear message",await until(()=>p.E(`$("gmStats").textContent.includes("לא הצלחתי")`)),await p.E(`$("gmStats").textContent.slice(0,120)`));
  T.check("…and nothing partial is kept",await p.E(`localStorage.getItem("sw-stats-cache")==null`));
  await p.E(`window.__offline=false`); await p.E(`$("stRefresh").click()`);
  T.check("back online: all the visits are there",await until(()=>p.E(`Array.isArray(STATS)&&STATS.length>=12`)),await p.E(`Array.isArray(STATS)?STATS.length:STATS`));
  T.check("there is a \"full reload\" button",await p.E(`!!$("stFull")`));
  await p.E(`window.__offline=true`); await openSet(p,"errs");
  T.check("errors, no connection: a message, not \"טוען…\" forever",await until(()=>p.E(`$("gmErrs").textContent.includes("לא הצלחתי")`),25000),await p.E(`$("gmErrs").textContent.slice(0,120)`));
  await p.E(`window.__offline=false`); await p.click("#erRefresh");
  T.check("the errors' refresh button loads the list",await until(()=>p.E(`$("gmErrs").textContent.includes("שגיאה לדוגמה")`)),await p.E(`$("gmErrs").textContent.slice(0,120)`));
  await T.done(H);
})().catch(e=>{ console.error("✗ the test stopped with an error:",e); process.exit(1); });
