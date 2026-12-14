/* the players' screen keeps getting the DM's updates after the device slept (version 1.39; reported on a tablet running the web app from the home screen) */
const {start,suite,until,wait}=require("../harness");
(async()=>{ const T=suite("live updates after sleep"), H=await start();
  const dm=await H.device("DM",{user:{uid:"dm1",email:"dm@x.test",google:true}});
  await dm.E(`(()=>{ $("backupBtn").click(); })()`); await wait(300);
  await dm.E(`(()=>{ $("gmNewName").value="משחק בדיקה"; gmCreate(); })()`);
  const code=await until(()=>dm.E("GAME")); T.check("the DM creates a game",!!code,code);
  await dm.E(`(()=>{ state.adv.sec=600; state.adv.name="ההרפתקה הראשונה"; schedule(); renderAll(); })()`); await wait(1200);
  const pl=await H.device("player (tablet)",{user:{uid:"pl1"},w:820,h:1180,hash:"#adv"});
  await pl.E(`gmJoin("${code}")`); await until(()=>pl.E("GAME"));
  T.check("the player joins and follows the adventure",await until(()=>pl.E(`frozen()&&$("advName").value==="ההרפתקה הראשונה"`)));
  T.check("the status line shows the connection",await until(()=>pl.E(`!$("netLine").hidden&&$("netTxt").textContent.startsWith("מחובר")`)),await pl.E(`$("netTxt").textContent`));
  /* the device sleeps: the live connection dies quietly, and the DM changes things meanwhile */
  await pl.E(`SW_EXT.__kill()`);
  await dm.E(`(()=>{ state.adv.name="שם חדש בזמן השינה"; schedule(); renderAll(); })()`); await wait(1500);
  T.check("while asleep the update does not arrive (the problem itself)",await pl.E(`$("advName").value==="ההרפתקה הראשונה"`));
  /* it wakes: hidden for a while, then visible */
  await pl.E(`(()=>{ NET_HID=Date.now()-60000; Object.defineProperty(document,"visibilityState",{value:"visible",configurable:true}); document.dispatchEvent(new Event("visibilitychange")); })()`);
  T.check("on waking the update arrives",await until(()=>pl.E(`$("advName").value==="שם חדש בזמן השינה"`),8000),await pl.E(`$("advName").value`));
  T.check("on waking the connection was reopened",await pl.E(`(SW_EXT.__reconnects||0)>=1`));
  await dm.E(`(()=>{ state.adv.name="ושוב"; schedule(); renderAll(); })()`);
  T.check("live updates go on after waking",await until(()=>pl.E(`$("advName").value==="ושוב"`)));
  /* dead quietly without a wake-up: the periodic check finds the newer copy */
  await pl.E(`SW_EXT.__kill()`); await dm.E(`(()=>{ state.adv.name="בלי השכמה"; schedule(); renderAll(); })()`); await wait(1200);
  await pl.E(`(()=>{ NET_OK=0; SW_EXT.lastNet=0; netCheck("idle"); })()`);
  T.check("the periodic check brings the update",await until(()=>pl.E(`$("advName").value==="בלי השכמה"`)));
  /* no server at all */
  await pl.E(`(()=>{ window.__offline=true; netCheck("idle"); })()`);
  T.check("no server: a clear warning with a reconnect button",await until(()=>pl.E(`$("netLine").classList.contains("bad")&&!$("netGo").hidden`)),await pl.E(`$("netTxt").textContent`));
  await pl.screenshot({path:__dirname+"/../shots/net-bad.png"}).catch(()=>{});
  /* the button is pressed while still offline (back online, the live connection clears the warning by itself and the button goes) */
  const r0=await pl.E(`SW_EXT.__reconnects||0`); await pl.click("#netGo",{timeout:5000});
  T.check("the reconnect button works for a player (not blocked like the rest of the tracker)",await until(()=>pl.E(`(SW_EXT.__reconnects||0)>${r0}`)),await pl.E(`SW_EXT.__reconnects`));
  await pl.E(`window.__offline=false`);
  T.check("back online: the warning goes away",await until(()=>pl.E(`!$("netLine").classList.contains("bad")`)),await pl.E(`$("netTxt").textContent`));
  T.check("the DM's own screen has no status line",await dm.E(`$("netLine").hidden`));
  await T.done(H);
})().catch(e=>{ console.error("✗ the test stopped with an error:",e); process.exit(1); });
