/* the adventure book from the library: upload, open a room, mark it, fight its monsters (defeats written back), share its
   treasure between characters; the players' dungeon map shows only the rooms that were visited */
const {start,suite,until,wait,dmWithChar,yes,join,shot}=require("../harness");
(async()=>{ const T=suite("adventure book and maps"), H=await start();
  const p=await dmWithChar(H,{name:"אבירה",cls:"fighter",hash:"#book"});
  await p.E(`(()=>{ const b=newChar("גנב"); b.cls="thief"; state.chars.push(b); for(const c of state.chars){ c.hpMax=8; c.hp=8; } schedule(); renderAll(); })()`);
  /* a small book with a players' map of two rooms, uploaded through the app's own library code */
  const title=await p.E(`(async()=>{ const c=document.createElement("canvas"); c.width=600; c.height=400; const g=c.getContext("2d"); g.fillStyle="#f4ead5"; g.fillRect(0,0,600,400);
      g.fillStyle="#c33"; g.fillRect(50,50,200,150); g.fillStyle="#33c"; g.fillRect(350,200,200,150); const img=c.toDataURL("image/png");
    const book={id:"test-temple",title:"מקדש הבדיקה",time:{roomMin:10},rooms:[
      {id:"1",name:"כניסה",read:"דלת עץ כבדה.",monsters:[{name:"גובלין",count:2,hp:3,ac:13,xp:5}],treasure:[{name:"חיצים",ref:"arrows",qty:20},{name:"שק מטבעות",gp:10}]},
      {id:"2",name:"אולם",read:"אולם חשוך."}],
      map:{file:"map.png",players:{file:"pmap.png",regions:{"1":[[[8,12],[42,12],[42,50],[8,50]]],"2":[[[58,50],[92,50],[92,88],[58,88]]]}}}};
    return await libPut({book,images:{"map.png":img,"pmap.png":img}},false,()=>{}); })()`);
  T.check("a book is uploaded to the library",title==="מקדש הבדיקה"&&H.db.D.has("books/test-temple")&&JSON.parse(H.db.D.get("books/test-temple")).ready===true,title);
  await p.evaluate(()=>{ location.hash="#book"; }); await wait(300); await p.E(`(()=>{ QINDEX=null; renderQuest(); })()`); await until(()=>p.E(`!!document.querySelector('[data-qc="active"]')&&[...document.querySelectorAll('[data-qc="active"] option')].some(o=>o.value==="test-temple")`));
  await p.selectOption('[data-qc="active"]',"test-temple");
  T.check("the book opens from the list",await until(()=>p.E(`!!document.querySelector('[data-q="room"][data-id="1"]')`)));
  T.check("the tracker takes the adventure's name",await p.E(`adv().name==="מקדש הבדיקה"`));
  await p.click('[data-q="room"][data-id="1"]'); await wait(200);
  T.check("opening a room shows it, without marking it visited",await p.E(`$("qDetail").textContent.includes("דלת עץ כבדה")&&!roomSt("test-temple","1").st`));
  await p.E(`state.adv.sec=1`); await p.click('[data-q="st"][data-v="seen"]'); await wait(200);
  T.check("\"ביקרו\" marks it, and the first mark takes the room's time (10 minutes)",await p.E(`roomSt("test-temple","1").st==="seen"&&adv().sec===601`),await p.E(`adv().sec`));
  /* the treasure: arrows split between two characters, coins shared by all */
  const ids=await p.E(`JSON.stringify(state.chars.map(c=>c.id))`).then(JSON.parse);
  await p.selectOption('select[data-qc="who"][data-i="0"]',ids[0]); await p.fill('input[data-qc="n"][data-i="0"]',"12"); await p.click('[data-q="take"][data-i="0"]'); await wait(200);
  await p.selectOption('select[data-qc="who"][data-i="0"]',ids[1]); await p.click('[data-q="take"][data-i="0"]'); await wait(200);
  T.check("20 arrows split 12 / 8 between two characters (1.30)",await p.E(`itemCount(state.chars[0],"arrows")===12&&itemCount(state.chars[1],"arrows")===8&&tookSplit(roomSt("test-temple","1").took[0]).n===20`),
    await p.E(`JSON.stringify([itemCount(state.chars[0],"arrows"),itemCount(state.chars[1],"arrows"),roomSt("test-temple","1").took[0]])`));
  await p.click('[data-q="gold"][data-i="1"]'); await yes(p);
  T.check("the coins are shared by the party",await p.E(`state.chars.every(c=>c.gain===toC(5))&&roomSt("test-temple","1").took[1]==="חולק לחבורה"`));
  /* the fight: from the room to the tracker, and back */
  await p.click('[data-q="fight"]'); await wait(400);
  T.check("\"קרב\" starts the room's fight in the tracker",await p.E(`location.hash==="#adv"&&adv().combat&&adv().combat.mons.length===2&&adv().combat.room.room==="1"`));
  T.check("the room's picture is above the fight",await until(()=>p.E(`$("cbRoom")&&!$("cbRoom").hidden&&!!$("cbRoom").querySelector("canvas")`)));
  await p.E(`(()=>{ changeMon(adv().combat.mons[0],-5); renderAdv(); endCombat(); })()`); await yes(p);
  T.check("ending the fight writes the defeat back to the room",await p.E(`roomSt("test-temple","1").killed["גובלין"]===1`));
  await p.evaluate(()=>{ location.hash="#book"; }); await wait(300); await p.click('[data-q="room"][data-id="1"]'); await wait(200);
  await p.click('[data-q="fight"]'); await wait(300);
  T.check("a second fight in the room has only the monster left",await p.E(`adv().combat&&adv().combat.mons.length===1`),await p.E(`adv().combat&&adv().combat.mons.length`));
  /* the players' dungeon map */
  const code=await p.E("GAME"); const pl=await H.device("player",{user:{uid:"pl"},hash:"#map",w:820,h:1180});
  await join(pl,code); await pl.evaluate(()=>{ location.hash="#map"; }); await wait(1500);
  const seen=await until(()=>pl.E(`(()=>{ const c=document.querySelector("#mapPane canvas"); if(!c||!c.width) return null; const d=c.getContext("2d").getImageData(0,0,c.width,c.height).data; let r=0,b=0;
      for(let i=0;i<d.length;i+=16){ if(d[i]>180&&d[i+2]<90) r++; if(d[i+2]>180&&d[i]<90) b++; } return JSON.stringify({r,b}); })()`),10000);
  const o=seen?JSON.parse(seen):null;
  T.check("the players' map shows the visited room and hides the other",!!o&&o.r>100&&o.b===0,o);
  await shot(pl,"players-map");
  T.check("a player gets only the players' part of the book (no room texts)",await pl.E(`(async()=>{ const b=await qLoadBook("test-temple"); return !!b&&b._pub===true&&!JSON.stringify(b).includes("דלת עץ כבדה"); })()`));
  await T.done(H);
})().catch(e=>{ console.error("✗ the test stopped with an error:",e); process.exit(1); });
