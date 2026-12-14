/* the library: a private book is listed for its owner only; shared with an account or opened to everyone, it is listed for them;
   the manager sees everything; deleting removes the book and its pictures.
   (The stand-in has no security rules: this checks what the app asks for and shows. The rules themselves are in firestore.rules.) */
const {start,suite,until,wait,newGame,yes}=require("../harness");
(async()=>{ const T=suite("library"), H=await start();
  const mk=async(name,email,admin)=>{ const p=await H.device(name,{user:{uid:name,email,google:true,admin:!!admin}}); await newGame(p,"משחק של "+name); return p; };
  const own=await mk("owner","owner@x.test"), other=await mk("other","other@x.test"), boss=await mk("admin","admin@x.test",true);
  await own.E(`(async()=>{ const c=document.createElement("canvas"); c.width=40; c.height=30; const img=c.toDataURL();
    await libPut({book:{id:"private-one",title:"ספר פרטי",rooms:[{id:"1",name:"חדר"}],map:{file:"m.png",players:{file:"m.png",regions:{}}}},images:{"m.png":img}},false,()=>{}); })()`);
  const list=async p=>{ await p.E(`QINDEX=null`); return p.E(`qLoadIndex().then(l=>l.map(x=>x.id).join())`); };
  T.check("the owner sees the private book",(await list(own)).includes("private-one"));
  T.check("another DM does not",!(await list(other)).includes("private-one"));
  T.check("the manager sees it",(await list(boss)).includes("private-one"));
  const m=JSON.parse(H.db.D.get("books/private-one")); m.sh=["other@x.test"]; m.readers=["other@x.test"]; H.db.D.set("books/private-one",JSON.stringify(m));
  T.check("shared with the other DM's account: listed for them (1.28)",(await list(other)).includes("private-one"));
  m.sh=[]; m.readers=[]; m.everyone=true; H.db.D.set("books/private-one",JSON.stringify(m));
  T.check("opened to everyone: listed for every DM",(await list(other)).includes("private-one"));
  T.check("its pictures are stored apart from the book",[...H.db.D.keys()].some(k=>k.startsWith("books/private-one/pimg/")));
  await own.E(`libDelete("private-one","ספר פרטי")`); await yes(own); await wait(800);
  T.check("deleting removes the book and its pictures",![...H.db.D.keys()].some(k=>k.startsWith("books/private-one")),[...H.db.D.keys()].filter(k=>k.startsWith("books/")));
  await T.done(H);
})().catch(e=>{ console.error("✗ the test stopped with an error:",e); process.exit(1); });
