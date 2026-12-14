/* leftovers on a device: a device left "minimized" (1.37 removed that mode) must not stay stuck;
   the "יש הרפתקה פעילה" note belongs to the sheet and the shop only (1.37) */
const {start,suite,until,wait,newGame}=require("../harness");
(async()=>{ const T=suite("bug: old device state"), H=await start();
  const p=await H.device("old device",{user:{uid:"dm",email:"dm@x.test",google:true}});
  await p.addInitScript(()=>{ try{ localStorage.setItem("sw-shop-compact","1"); }catch(e){} }); await p.reload(); await p.waitForFunction(()=>typeof window.__e==="function"); await wait(300);
  T.check("a device left minimized opens normally",await p.E(`!document.querySelector(".app").classList.contains("compact")`));
  await newGame(p,"הערה");
  await p.E(`(()=>{ state.adv.sec=600; schedule(); setMode("player"); })()`); await wait(300);
  for(const [v,show] of [["sheet",true],["shop",true],["adv",false],["map",false]]){
    await p.evaluate(v=>{ location.hash="#"+v; },v); await wait(350);
    T.check(`the active-adventure note ${show?"shows":"does not show"} on ${v}`,(await p.isVisible("#frozenNote"))===show);
  }
  await T.done(H);
})().catch(e=>{ console.error("✗ the test stopped with an error:",e); process.exit(1); });
