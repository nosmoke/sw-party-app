/* every screen opens without errors: computer and phone, light and dark, player and DM. Screenshots go to tests/shots/ */
const {start,suite,until,wait,newGame,shot}=require("../harness");
(async()=>{ const T=suite("smoke: every screen"), H=await start();
  const VIEWS=["sheet","shop","adv","map"];
  for(const [dev,w,h] of [["desktop",1300,850],["phone",400,820]]) for(const dark of [false,true]){
    const tag=dev+(dark?"-dark":"-light");
    const p=await H.device(tag,{user:{uid:"u-"+tag,email:tag+"@x.test",google:true},w,h,dark});
    await newGame(p,"בדיקת עשן "+tag);
    for(const mode of ["dm","player"]){
      await p.E(`setMode("${mode}")`); await wait(200);
      for(const v of [...VIEWS,...(mode==="dm"?["book"]:[])]){
        await p.evaluate(v=>{ location.hash="#"+v; },v); await wait(450);
        const st=await p.E(`(()=>{ const el=document.getElementById({sheet:"sheetPane",shop:"catalog",adv:"advPane",map:"mapPane",book:"questPane"}["${v}"]);
          const cur=document.querySelector('#topHeader .views a[aria-current=true]'); return JSON.stringify({shown:!!el&&!el.hidden&&el.offsetParent!==null, cur:cur&&cur.dataset.v, err:typeof RENDER_ERR!=="undefined"?RENDER_ERR:null}); })()`);
        const o=JSON.parse(st); T.check(`${tag} · ${mode} · ${v}: shown and marked in the menu`,o.cur===v&&o.shown,o);
        if(mode==="player"||v==="book") await shot(p,`${tag}-${mode}-${v}`);
      }
    }
  }
  await T.done(H);
})().catch(e=>{ console.error("✗ the test stopped with an error:",e); process.exit(1); });
