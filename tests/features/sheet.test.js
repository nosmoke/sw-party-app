/* the character sheet: abilities and their modifiers, class, level and XP, hit points and their limits */
const {start,suite,until,wait,dmWithChar,shot}=require("../harness");
(async()=>{ const T=suite("character sheet"), H=await start();
  const p=await dmWithChar(H,{name:"גרום",cls:"fighter"});
  await p.fill("#ab-str","18"); await wait(200);
  T.check("typing an ability stores it",await p.E(`cur().str===18`));
  T.check("the modifier is shown next to it",await p.E(`$("abm-str").textContent.trim().length>0`),await p.E(`$("abm-str").textContent`));
  const h18=await p.E(`mods(cur()).hit`); await p.fill("#ab-str","3"); await wait(150); const h3=await p.E(`mods(cur()).hit`);
  T.check("a higher strength gives a better hit bonus (ש 20)",h18>h3,{h18,h3});
  await p.fill("#shName","גרום הגדול"); await wait(150);
  T.check("the name goes to the character and to the menu",await p.E(`cur().name==="גרום הגדול"&&$("charTabs").textContent.includes("גרום הגדול")`));
  for(const cls of ["fighter","cleric","wizard","thief"]){
    await p.selectOption("#shClass",cls); await wait(200);
    T.check(`class ${cls}: chosen and its abilities listed`,await p.E(`cur().cls==="${cls}"&&$("shAbilities").children.length>0`));
  }
  await p.selectOption("#shClass","fighter"); await wait(150);
  T.check("the class's saving throw is shown",await p.E(`$("shSaves").textContent.trim().length>0`));
  await p.E(`(()=>{ const c=cur(); c.hpMax=8; c.hp=8; schedule(); renderAll(); })()`); await wait(150);
  await p.click("#hpPlus"); await wait(150);
  T.check("hit points do not go above the maximum",await p.E(`cur().hp===8`),await p.E("cur().hp"));
  await p.click("#hpMinus"); await p.click("#hpMinus"); await wait(150);
  T.check("− lowers the hit points",await p.E(`cur().hp===6`),await p.E("cur().hp"));
  await p.fill("#shXP","2500"); await wait(200);
  T.check("XP: a fighter with 2500 is ready for level 2 (ש 28)",await p.E(`(()=>{ const I=lvInfo(cur()); return !!I&&I.ready; })()`),await p.E(`JSON.stringify(lvInfo(cur()))`));
  await shot(p,"sheet");
  await T.done(H);
})().catch(e=>{ console.error("✗ the test stopped with an error:",e); process.exit(1); });
