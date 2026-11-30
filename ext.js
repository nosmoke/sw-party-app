/* Firebase behind the app's storage calls: anonymous sign-in for everyone, Google sign-in for the manager */
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInAnonymously,GoogleAuthProvider,signInWithPopup,signOut} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {initializeAppCheck,ReCaptchaEnterpriseProvider} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check.js";
import {initializeFirestore,doc,collection,getDoc,getDocs,getDocsFromServer,setDoc,updateDoc,deleteDoc,onSnapshot,query,where,orderBy,limit,writeBatch} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const X=window.SW_EXT, CFG=window.SW_FB||{};
const fail=()=>{ if(!X.ready){ X.failed=true; X._res(null); } };
try{
  const app=initializeApp(CFG.config);
  /* App Check: proves to Firebase that requests come from this site (reCAPTCHA Enterprise, invisible). Off until a site key is set in config.js */
  if(CFG.appCheck){ try{ initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(CFG.appCheck),isTokenAutoRefreshEnabled:true}); }catch(e){ console.warn("App Check",e); } }
  const auth=getAuth(app);
  const fs=initializeFirestore(app,{ignoreUndefinedProperties:true});
  const ADMIN=String(CFG.admin||"").toLowerCase();
  /* reads counted on this device by kind (collection, or collection/…/subcollection), shown to the manager in the stats tab */
  const RC={}, cnt=(p,n)=>{ const a=String(p).split("/"), k=a.length>2?a[0]+"/…/"+a[a.length-2]:a[0]; RC[k]=(RC[k]||0)+n; };
  X.reads=()=>Object.assign({},RC);
  const wrapSnap=s=>({id:s.id,exists:s.exists(),data:()=>s.exists()?s.data():undefined,metadata:{fromCache:s.metadata.fromCache,hasPendingWrites:s.metadata.hasPendingWrites}});
  const dref=p=>{ const r=doc(fs,p); return {id:r.id,path:p,
    get:async()=>{ const s=await getDoc(r); if(!s.metadata.fromCache) cnt(p,1); return wrapSnap(s); }, set:d=>setDoc(r,d), update:d=>updateDoc(r,d), delete:()=>deleteDoc(r),
    onSnapshot:(next,err)=>onSnapshot(r,{includeMetadataChanges:false},s=>{ if(!s.metadata.fromCache) cnt(p,1); next(wrapSnap(s)); },e=>err&&err({code:"unavailable",message:String(e&&e.message)})),
    collection:c=>cref(p+"/"+c)}; };
  const qref=(p,cons)=>({
    where:(f,op,v)=>qref(p,[...cons,where(f,op,v)]), orderBy:(f,d)=>qref(p,[...cons,orderBy(f,d||"asc")]), limit:n=>qref(p,[...cons,limit(n)]),
    /* get({server:true}) fails when the server can't be reached, instead of quietly answering from what this page already holds */
    get:async o=>{ const qq=cons.length?query(collection(fs,p),...cons):collection(fs,p), q=await (o&&o.server?getDocsFromServer(qq):getDocs(qq)); const docs=q.docs.map(wrapSnap);
      if(!q.metadata.fromCache) cnt(p,Math.max(1,docs.length)); return {docs,size:docs.length,empty:!docs.length,fromCache:q.metadata.fromCache}; }});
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
