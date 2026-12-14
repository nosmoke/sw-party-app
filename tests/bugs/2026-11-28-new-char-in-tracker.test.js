/* bug (fixed in 1.33): a character added during an adventure had no cond/prep/used, and its card in the tracker failed
   ("הכרטיס לא הוצג בגלל שגיאה") until the page was reloaded */
const {start,suite,until,wait,newGame}=require("../harness");
(async()=>{ const T=suite("bug: new character in the tracker"), H=await start();
  const p=await H.device("DM",{user:{uid:"dm",email:"dm@x.test",google:true},hash:"#adv"});
  await newGame(p,"דמות חדשה");
  await p.E(`(()=>{ state.adv.sec=600; schedule(); renderAll(); })()`); await wait(300);
  await p.E(`(()=>{ const c=newChar("חדשה לגמרי"); state.chars.push(c); state.current=c.id; schedule(); renderAll(); })()`); await wait(400);
  T.check("newChar starts with cond, prep and used",await p.E(`(()=>{ const c=newChar("x"); return Array.isArray(c.cond)&&Array.isArray(c.prep)&&c.used&&typeof c.used==="object"; })()`));
  T.check("the tracker shows the new card",await p.E(`[...document.querySelectorAll("#advPane *")].some(e=>e.children.length===0&&e.textContent.trim()==="חדשה לגמרי")`));
  T.check("no failed card",await p.E(`!$("advPane").textContent.includes("הכרטיס לא הוצג")`));
  await T.done(H);
})().catch(e=>{ console.error("✗ the test stopped with an error:",e); process.exit(1); });
