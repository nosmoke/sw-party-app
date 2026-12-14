/* bug (fixed in 1.31): after moving to another game, the tracker showed characters and the log of the previous game;
   also: after joining a game, the settings stay open (asked to close them, 1.31) */
const {start,suite,until,wait,newGame,join}=require("../harness");
(async()=>{ const T=suite("bug: moving between games"), H=await start();
  const dm=await H.device("DM",{user:{uid:"dm",email:"dm@x.test",google:true},hash:"#adv"});
  const A=await newGame(dm,"משחק א"); await dm.E(`(()=>{ state.chars=[newChar("אלף")]; state.current=state.chars[0].id; alog("יומן של א"); schedule(); renderAll(); })()`); await wait(1200);
  const B=await newGame(dm,"משחק ב"); await dm.E(`(()=>{ state.chars=[newChar("בית")]; state.current=state.chars[0].id; alog("יומן של ב"); schedule(); renderAll(); })()`); await wait(1200);
  const pl=await H.device("player",{user:{uid:"pl"},hash:"#adv"});
  await pl.E(`(()=>{ $("backupBtn").click(); })()`); await wait(200);
  await join(pl,A); await wait(800);
  T.check("after joining, the settings close",await pl.E(`$("backupPanel").hidden`));
  T.check("game A: only A's character",await until(()=>pl.E(`state.chars.map(c=>c.name).join()==="אלף"`)),await pl.E(`state.chars.map(c=>c.name).join()`));
  await join(pl,B); await wait(800);
  T.check("game B: only B's character (nothing left from A)",await until(()=>pl.E(`state.chars.map(c=>c.name).join()==="בית"`)),await pl.E(`state.chars.map(c=>c.name).join()`));
  T.check("game B: the tracker shows B, not A",await until(()=>pl.E(`$("advPane").textContent.includes("בית")&&!$("advPane").textContent.includes("אלף")`)));
  T.check("the screen marked in the menu is the one shown",await pl.E(`document.querySelector('#topHeader .views a[aria-current=true]').dataset.v==="adv"&&!$("advPane").hidden`));
  await T.done(H);
})().catch(e=>{ console.error("✗ the test stopped with an error:",e); process.exit(1); });
