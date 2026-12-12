/* Firebase behind the app's storage calls: anonymous sign-in for everyone, Google sign-in for the manager */
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInAnonymously,GoogleAuthProvider,signInWithPopup,signOut} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {initializeAppCheck,ReCaptchaEnterpriseProvider,getToken as acToken,onTokenChanged as acChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check.js";
import {initializeFirestore,doc,collection,getDoc,getDocFromServer,getDocs,getDocsFromServer,enableNetwork,disableNetwork,setDoc,updateDoc,deleteDoc,onSnapshot,query,where,orderBy,limit,writeBatch} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const X=window.SW_EXT, CFG=window.SW_FB||{};
const fail=()=>{ if(!X.ready){ X.failed=true; X._res(null); } };
try{
  const app=initializeApp(CFG.config);
  /* App Check: proves to Firebase that requests come from this site (reCAPTCHA Enterprise, invisible). Off until a site key is set in config.js */
  /* X.ac tells the app whether this browser got its proof; when it can't (a blocker that stops Google's reCAPTCHA, a very old browser),
     the server turns this browser's requests away once App Check is enforced, so the app says so plainly (event "sw-appcheck") */
  X.ac={state:"off",code:""};
  const acSet=(state,e)=>{ const code=e?String(e.code||e.message||e).slice(0,120):""; if(X.ac.state===state&&X.ac.code===code) return;
    X.ac={state,code}; try{ window.dispatchEvent(new CustomEvent("sw-appcheck",{detail:X.ac})); }catch(_){} };
  if(CFG.appCheck){ try{ const ac=initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(CFG.appCheck),isTokenAutoRefreshEnabled:true}); X.ac.state="pending";
    acChanged(ac,()=>acSet("ok"),e=>acSet("fail",e));
    const first=()=>acToken(ac).then(()=>acSet("ok"),e=>{ console.warn("App Check",e); acSet("fail",e); });
    first(); X.acRetry=()=>acToken(ac,true).then(()=>{ acSet("ok"); return true; },e=>{ acSet("fail",e); return false; });
  }catch(e){ console.warn("App Check",e); acSet("fail",e); } }
  const auth=getAuth(app);
  const fs=initializeFirestore(app,{ignoreUndefinedProperties:true});
  const ADMIN=String(CFG.admin||"").toLowerCase();
  /* reads counted on this device by kind (collection, or collection/…/subcollection), shown to the manager in the stats tab */
  const RC={}, cnt=(p,n)=>{ const a=String(p).split("/"), k=a.length>2?a[0]+"/…/"+a[a.length-2]:a[0]; RC[k]=(RC[k]||0)+n; };
  X.reads=()=>Object.assign({},RC);
  /* X.lastNet: when something last came from the server (a live update or a read). X.reconnect(): drops the connection and opens a new one,
     so the live updates resume at once after the device slept (a web app on the home screen can wake with a dead connection) */
  X.lastNet=0; const net=()=>{ X.lastNet=Date.now(); };
  let RECON=null; X.reconnect=()=>RECON||(RECON=(async()=>{ try{ await disableNetwork(fs); await enableNetwork(fs); }finally{ RECON=null; } })());
  const wrapSnap=s=>({id:s.id,exists:s.exists(),data:()=>s.exists()?s.data():undefined,metadata:{fromCache:s.metadata.fromCache,hasPendingWrites:s.metadata.hasPendingWrites}});
  const dref=p=>{ const r=doc(fs,p); return {id:r.id,path:p,
    get:async o=>{ const s=await (o&&o.server?getDocFromServer(r):getDoc(r)); if(!s.metadata.fromCache){ cnt(p,1); net(); } return wrapSnap(s); }, set:d=>setDoc(r,d), update:d=>updateDoc(r,d), delete:()=>deleteDoc(r),
    onSnapshot:(next,err)=>onSnapshot(r,{includeMetadataChanges:false},s=>{ if(!s.metadata.fromCache){ cnt(p,1); net(); } next(wrapSnap(s)); },e=>err&&err({code:"unavailable",message:String(e&&e.message)})),
    collection:c=>cref(p+"/"+c)}; };
  const qref=(p,cons)=>({
    where:(f,op,v)=>qref(p,[...cons,where(f,op,v)]), orderBy:(f,d)=>qref(p,[...cons,orderBy(f,d||"asc")]), limit:n=>qref(p,[...cons,limit(n)]),
    /* get({server:true}) fails when the server can't be reached, instead of quietly answering from what this page already holds */
    get:async o=>{ const qq=cons.length?query(collection(fs,p),...cons):collection(fs,p), q=await (o&&o.server?getDocsFromServer(qq):getDocs(qq)); const docs=q.docs.map(wrapSnap);
      if(!q.metadata.fromCache){ cnt(p,Math.max(1,docs.length)); net(); } return {docs,size:docs.length,empty:!docs.length,fromCache:q.metadata.fromCache}; }});
  const cref=p=>Object.assign(qref(p,[]),{path:p, doc:id=>dref(id?p+"/"+id:doc(collection(fs,p)).path)});
  /* several writes that succeed or fail together; the rules see them as one (getAfter / existsAfter) */
  const batch=()=>{ const b=writeBatch(fs); return {set:(r,d)=>{ b.set(doc(fs,r.path),d); }, update:(r,d)=>{ b.update(doc(fs,r.path),d); }, delete:r=>{ b.delete(doc(fs,r.path)); }, commit:()=>b.commit()}; };
  const db={doc:dref,collection:cref,batch};
  let user=null;
  X.uid=()=>user?user.uid:"";
  X.email=()=>user&&!user.isAnonymous?(user.email||""):"";
  X.isGoogle=()=>!!(user&&!user.isAnonymous&&user.emailVerified&&user.providerData.some(p=>p.providerId==="google.com"));
  X.isAdmin=()=>!!(user&&!user.isAnonymous&&user.emailVerified&&ADMIN&&String(user.email||"").toLowerCase()===ADMIN);
  X.signInGoogle=async()=>{ await signInWithPopup(auth,new GoogleAuthProvider()); };
  X.signOutGoogle=async()=>{ await signOut(auth); await signInAnonymously(auth); };
  onAuthStateChanged(auth,u=>{
    if(!u){ signInAnonymously(auth).catch(fail); return; }
    user=u;
    if(!X.ready){ X.ready=true; X._res({db,user:{id:async()=>user?user.uid:null}}); }
    for(const f of X._l){ try{ f(); }catch(e){} }
  });
}catch(e){ console.error(e); fail(); }
