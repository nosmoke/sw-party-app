/* spells and conditions with a duration (1.32): casting adds the effect, it runs down with the clock and with combat rounds,
   undoing the cast removes it, a night's rest ends what is timed; a light spell goes to the lights */
const {start,suite,until,wait,dmWithChar,yes}=require("../harness");
(async()=>{ const T=suite("spells and effects"), H=await start();
  const p=await dmWithChar(H,{name:"קוסמת",cls:"wizard",ab:{int:16},hash:"#adv"});
  await p.E(`(()=>{ const c=cur(); c.hpMax=4; c.hp=4; c.prep=[{lv:1,s:0,id:"shield",cast:false},{lv:1,s:1,id:"light",cast:false}]; state.adv.sec=1; c.level=2; schedule(); renderAll(); })()`);
  await p.E(`castSpell(cur(),1,0)`); await wait(150);
  T.check("casting \"מגן\" adds a 20-minute effect",await p.E(`adv().fx.length===1&&adv().fx[0].name==="מגן"&&adv().fx[0].left===1200`),await p.E(`JSON.stringify(adv().fx)`));
  await p.E(`advTime(600)`); T.check("10 minutes later: 10 left",await p.E(`adv().fx[0].left===600`));
  await p.E(`startCombat([{name:"עכביש",hp:3}])`); await p.E(`(()=>{ for(let i=0;i<6;i++){ nextSide(); nextSide(); } })()`);
  T.check("six combat rounds take a minute off",await p.E(`adv().fx[0].left===540`),await p.E(`adv().fx[0]&&adv().fx[0].left`));
  await p.E(`endCombat()`); await yes(p);
  T.check("ending the 7-round fight: 70 seconds in all, the minute already taken is not taken twice",await p.E(`adv().fx[0].left===530`),await p.E(`adv().fx[0]&&adv().fx[0].left`));
  await p.E(`castSpell(cur(),1,0)`); T.check("undoing the cast removes the effect",await p.E(`adv().fx.length===0`));
  await p.E(`castSpell(cur(),1,1)`); T.check("a light spell goes to the lights, not the effects",await p.E(`adv().lights.some(L=>L.kind==="light")&&adv().fx.length===0`));
  await p.E(`fxAdd({kind:"cond",name:"משותק",who:cur().id,cond:"משותק",left:30})`);
  T.check("a timed condition is put on the character",await p.E(`cur().cond.includes("משותק")`));
  await p.E(`advTime(60)`); T.check("…and comes off when it runs out",await p.E(`!cur().cond.includes("משותק")&&adv().fx.length===0`));
  await p.E(`(()=>{ castSpell(cur(),1,0); fxAdd({kind:"other",name:"קללה",who:cur().id,left:null}); })()`); await p.E(`rest("night")`); await yes(p);
  T.check("a night's rest ends the timed effects and keeps the ones until removed",await p.E(`adv().fx.length===1&&adv().fx[0].name==="קללה"`),await p.E(`adv().fx.map(f=>f.name).join()`));
  T.check("…and the spells are ready again",await p.E(`cur().prep.every(x=>!x.cast)`));
  T.check("spellDur reads the duration texts",await p.E(`spellDur("שעתיים").sec===7200&&spellDur("עד הסרה").k==="until"&&spellDur("מיידי").k==="none"&&spellDur("10 דקות לדרגה",3).sec===1800`));
  await T.done(H);
})().catch(e=>{ console.error("✗ the test stopped with an error:",e); process.exit(1); });
