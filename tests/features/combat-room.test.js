/* a fight that started from a room in the book shows that room alone, cut from the players' map, above the monsters (1.38) */
const {start,suite,until,wait,newGame,shot}=require("../harness");
(async()=>{ const T=suite("combat room picture"), H=await start();
  for(const [tag,w,h] of [["desktop",1300,850],["phone",400,820]]) for(const mode of ["dm","player"]){
    const p=await H.device(tag+"-"+mode,{user:{uid:"u-"+tag+mode,email:tag+mode+"@x.test",google:true},w,h,hash:"#adv"});
    await newGame(p,"קרב בחדר");
    /* a book with a players' map: two rooms, each with its area */
    await p.E(`(()=>{ const c=document.createElement('canvas'); c.width=800; c.height=600; const g=c.getContext('2d'); g.fillStyle='#f4ead5'; g.fillRect(0,0,800,600);
      g.fillStyle='#c33'; g.fillRect(100,100,250,180); g.fillStyle='#33c'; g.fillRect(450,300,250,200); const url=c.toDataURL();
      window.__book={id:'tb',title:'ספר בדיקה',rooms:[{id:'1',name:'חדר 1'},{id:'2',name:'חדר 2'}],map:{file:url,players:{file:url,regions:{'1':[[[12.5,16.7],[43.75,16.7],[43.75,46.7],[12.5,46.7]]],'2':[[[56.25,50],[87.5,50],[87.5,83.3],[56.25,83.3]]]}}}};
      QINDEX=QINDEX||[]; qLoadBook=async id=>id==='tb'?window.__book:null; })()`);
    await p.E(`(()=>{ setMode("${mode}"==="dm"?"dm":"dm"); startCombat([],'קרב בחדר 2'); adv().combat.room={book:'tb',room:'2'}; ${mode==="player"?'MODE="player";':''} location.hash='#adv'; renderAll(); })()`);
    const got=await until(()=>p.E(`(()=>{ const s=$("cbRoom"), c=s&&s.querySelector("canvas"); return s&&!s.hidden&&c?[c.width,c.height]:null; })()`));
    T.check(`${tag} · ${mode}: the room's picture is above the fight`,!!got,got);
    /* what it shows: room 2 (blue), not room 1 (red) */
    const col=await p.E(`(()=>{ const c=$("cbRoom").querySelector("canvas"), g=c.getContext("2d"), d=g.getImageData(0,0,c.width,c.height).data; let r=0,b=0;
      for(let i=0;i<d.length;i+=4){ if(d[i]>180&&d[i+2]<90) r++; if(d[i+2]>180&&d[i]<90) b++; } return JSON.stringify({r,b}); })()`);
    const o=JSON.parse(col); T.check(`${tag} · ${mode}: only that room (the other stays hidden)`,o.b>1000&&o.r===0,o);
    const above=await p.E(`(()=>{ const s=$("cbRoom"), m=document.querySelector("#advPane .pcmb-m, #advPane .cb-side, #advPane .mon"); return !m||(s.compareDocumentPosition(m)&Node.DOCUMENT_POSITION_FOLLOWING)>0; })()`);
    T.check(`${tag} · ${mode}: placed before the monsters`,above);
    await p.E(`renderAll()`); await wait(300);
    T.check(`${tag} · ${mode}: not drawn again on every refresh`,await p.E(`$("cbRoom").querySelector("canvas")===CBR.cv`));
    await shot(p,`combat-room-${tag}-${mode}`);
    await p.E(`(()=>{ adv().combat.room=null; renderAll(); })()`); await wait(300);
    T.check(`${tag} · ${mode}: a fight not from the book has no picture`,await p.E(`!$("cbRoom")||$("cbRoom").hidden`));
    await p.context().close();
  }
  await T.done(H);
})().catch(e=>{ console.error("✗ the test stopped with an error:",e); process.exit(1); });
