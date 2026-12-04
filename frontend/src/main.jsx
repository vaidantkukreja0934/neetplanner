import React,{useEffect,useState} from "react";
import {createRoot} from "react-dom/client";
import "./style.css";

const API="/api";
const SUBJECTS=["Physics","Chemistry","Biology"];
const ACTIVITIES=["Lecture","DPP","PYQ","NCERT","Revision","Questions","Test","Notes","Other"];

const MOTIVATION_QUOTES=[
  "One chapter at a time.",
  "Small steps. Big results.",
  "Consistency beats intensity.",
  "Focus. Learn. Repeat.",
  "Keep going. You are getting there.",
  "Today’s effort builds tomorrow’s result.",
  "Trust the process. Do the work.",
  "Your goal is worth the effort."
];

const IST="Asia/Kolkata";
const todayISO=()=>new Intl.DateTimeFormat("en-CA",{timeZone:IST,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const addDays=(iso,n)=>{const [y,m,d]=iso.split("-").map(Number);const x=new Date(Date.UTC(y,m-1,d+n));return x.toISOString().slice(0,10)};
const fmt=(iso,opt={weekday:"short",day:"numeric",month:"short"})=>new Intl.DateTimeFormat("en-IN",{...opt,timeZone:IST}).format(new Date(`${iso}T00:00:00+05:30`));
const daysBetween=(a,b)=>{const [ay,am,ad]=a.split("-").map(Number),[by,bm,bd]=b.split("-").map(Number);return Math.floor((Date.UTC(by,bm-1,bd)-Date.UTC(ay,am-1,ad))/86400000)+1};

const istShortDate=()=>new Intl.DateTimeFormat("en-IN",{timeZone:IST,weekday:"short",day:"2-digit",month:"short",year:"numeric"}).format(new Date());
const istClock=()=>new Intl.DateTimeFormat("en-IN",{timeZone:IST,weekday:"short",day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:true}).format(new Date());

async function api(path,opts={}){const r=await fetch(API+path,{credentials:"same-origin",...opts});const data=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(data.error||"Request failed");e.status=r.status;throw e}return data}
const json=(method,body)=>({method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
const safeLink=url=>{if(!url)return "";try{const u=new URL(url,window.location.origin);return ["http:","https:"].includes(u.protocol)?u.href:""}catch{return ""}};

function Login({onLogin}){
 const [username,setUsername]=useState(""),[password,setPassword]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const submit=async e=>{e.preventDefault();setBusy(true);setError("");try{const r=await api("/auth/login",json("POST",{username,password}));onLogin(r.user)}catch(err){setError(err.message)}finally{setBusy(false)}};
 return <div className="loginScreen"><div className="loginCard"><div className="brand loginBrand">
<div className="brand-logo">
<svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true">
<defs>
<linearGradient id="lgLogin" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
<stop offset="0" stopColor="#7652b8"/>
<stop offset="1" stopColor="#4b2d78"/>
</linearGradient>
</defs>
<circle cx="22" cy="27" r="16" stroke="url(#lgLogin)" strokeWidth="4.5"/>
<circle cx="22" cy="27" r="7.5" stroke="url(#lgLogin)" strokeWidth="4.5"/>
<path d="M22 27 L38 11" stroke="url(#lgLogin)" strokeWidth="4" strokeLinecap="round"/>
<path d="M36 14 L36 5 L45 14 Z" fill="url(#lgLogin)"/>
</svg>
</div>
<div>
<div className="brand-name">NEET <span>Planner</span></div>
<div className="brand-sub">NEET 2027</div>
</div>
</div><span className="eyebrow">PRIVATE PLANNER</span><h1>Welcome back</h1><p>Sign in to access your personal NEET study plan.</p><form onSubmit={submit}><div className="field"><span>Username</span><input autoFocus autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)} placeholder="Your username"/></div><div className="field"><span>Password</span><input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/></div>{error&&<div className="formHint errorHint">{error}</div>}<button className="primary loginButton" disabled={busy||!username||!password}>{busy?"Signing in…":"Sign in"}</button></form><small>Private access · Your session stays signed in on this device.</small><small>First time? Create the first account on the server with <code>npm run create-user</code>.</small></div></div>
}

function App(){
 const [mobileMore,setMobileMore]=useState(false);
 const [user,setUser]=useState(null),[authChecking,setAuthChecking]=useState(true);
 const [sidebarCollapsed,setSidebarCollapsed]=useState(()=>localStorage.getItem("neet-planner-sidebar-collapsed")==="true");
 const toggleSidebar=()=>setSidebarCollapsed(v=>{
   const next=!v;
   localStorage.setItem("neet-planner-sidebar-collapsed",String(next));
   return next;
 });
 const [page,setPage]=useState("today"),[date,setDate]=useState(todayISO()),[clock,setClock]=useState(istClock()),[chapters,setChapters]=useState([]),[resources,setResources]=useState([]),[dash,setDash]=useState(null),[week,setWeek]=useState(null),[weeks,setWeeks]=useState([]),[progress,setProgress]=useState(null),[revisions,setRevisions]=useState([]),[tests,setTests]=useState([]),[toast,setToast]=useState(""),[modal,setModal]=useState(null),[loading,setLoading]=useState(true);

 const show=(m)=>{setToast(m);setTimeout(()=>setToast(""),3000)};
 const refresh=async()=>{
   setLoading(true);
   try{
    const [c,r,d,rv,t,p,wk]=await Promise.all([
      api("/chapters"),api("/resources"),api(`/dashboard?date=${date}`),api("/revisions"),api("/tests"),api("/progress"),
      api(`/week?start=${date}&end=${addDays(date,6)}`)
    ]);
    setChapters(c);setResources(r);setDash({...d,streak:p.streak});setRevisions(rv);setTests(t);setProgress(p);setWeek(wk);
    setWeeks(await api("/weeks"));
   }catch(e){show(e.message)}finally{setLoading(false)}
 };
 useEffect(()=>{api("/auth/me").then(r=>setUser({...r})).catch(()=>setUser(null)).finally(()=>setAuthChecking(false))},[]);
 useEffect(()=>{if(user)refresh()},[date,user]);
 useEffect(()=>{if(!user||!chapters.length)return;const q=new URLSearchParams(window.location.search),u=q.get("resource_url")||"";if(!u)return;window.history.replaceState({},"",window.location.pathname);if(!/^https?:/i.test(u))return;setModal({type:"resource",prefill:{title:(q.get("resource_title")||"").slice(0,200),url:u}})},[user,chapters.length]);
 useEffect(()=>{const id=setInterval(()=>setClock(istClock()),1000);return()=>clearInterval(id)},[]);
 if(authChecking)return <div className="loading">Checking your private planner…</div>;
 if(!user)return <Login onLogin={setUser}/>;

 const complete=async t=>{
   await api(`/tasks/${t.id}`,json("PATCH",{completed:!t.completed,completed_quantity:t.completed?0:t.quantity}));
   refresh();
 };
 const moveTask=async(t,newDate)=>{
   if(!/^\d{4}-\d{2}-\d{2}$/.test(newDate))return show("Enter a date as YYYY-MM-DD");
   await api(`/tasks/${t.id}`,json("PATCH",{date:newDate}));
   refresh();show(`Moved to ${fmt(newDate)}`);
 };
 const deleteTask=async t=>{if(confirm("Delete this study task?")){await api(`/tasks/${t.id}`,{method:"DELETE"});refresh()}};

 const createWeek=async data=>{
   if(!data.start_date||!data.end_date||data.end_date<data.start_date){show("Please choose a valid week range");return}
   try{await api("/weeks",json("POST",data));show("Your custom week is ready");await refresh();setModal(null)}catch(e){show(e.message)}
 };

 const pages={
  today:<Today dash={dash} date={date} setDate={setDate} complete={complete} deleteTask={deleteTask} moveTask={moveTask} setModal={setModal} chapters={chapters} resources={resources} loading={loading} show={show}/>,
  week:<Week week={week} weeks={weeks} chapters={chapters} resources={resources} setModal={setModal} moveTask={moveTask} deleteTask={deleteTask} show={show} refresh={refresh}/>,
  chapters:<Chapters chapters={chapters} resources={resources} setModal={setModal} refresh={refresh}/>,
  revision:<Revision revisions={revisions} chapters={chapters} resources={resources} setModal={setModal} refresh={refresh}/>,
  tests:<Tests tests={tests} setModal={setModal}/>,
  progress:<Progress progress={progress}/>,
  tools:<Tools chapters={chapters} setModal={setModal} setPage={setPage}/>,
  settings:<Settings user={user} setUser={setUser} show={show}/>
 };
 return <div className={sidebarCollapsed?"app sidebarCollapsed":"app"}>
   <aside className="sidebar">
    <button className="sidebarToggle sidebarToggleInside" onClick={toggleSidebar} title={sidebarCollapsed?"Show sidebar":"Hide sidebar"} aria-label={sidebarCollapsed?"Show sidebar":"Hide sidebar"}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3.5" y="4" width="17" height="16" rx="2.5"/>
        <path d="M9 4v16"/>
        <path d="m13 9 3 3-3 3"/>
      </svg>
    </button>
    <div className="brand">
      <div className="brand-logo">
        <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="lgSidebar" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#7652b8"/>
              <stop offset="1" stopColor="#4b2d78"/>
            </linearGradient>
          </defs>
          <circle cx="22" cy="27" r="16" stroke="url(#lgSidebar)" strokeWidth="4.5"/>
          <circle cx="22" cy="27" r="7.5" stroke="url(#lgSidebar)" strokeWidth="4.5"/>
          <path d="M22 27 L38 11" stroke="url(#lgSidebar)" strokeWidth="4" strokeLinecap="round"/>
          <path d="M36 14 L36 5 L45 14 Z" fill="url(#lgSidebar)"/>
        </svg>
      </div>
      <div>
        <div className="brand-name">NEET <span>Planner</span></div>
        <div className="brand-sub">NEET 2027</div>
      </div>
    </div>
    <div className="motivationQuote">“{MOTIVATION_QUOTES[Math.floor(new Date().setHours(0,0,0,0)/86400000)%MOTIVATION_QUOTES.length]}”</div>
    <nav>{[
 ["today","Today","home"],
 ["week","My Week","calendar"],
 ["chapters","Chapters","book"],
 ["revision","Revision","refresh"],
 ["tests","Tests","check"],
 ["progress","Progress","chart"],
 ["tools","Tools","spark"],
 ["settings","Settings","settings"]
].map(([id,l,i])=><button className={page===id?"nav active":"nav"} onClick={()=>setPage(id)} key={id}><NavIcon type={i}/><span>{l}</span></button>)}</nav>
    <div className="sidebarBottom"><div className="profileMini"><button className="profileIdentity" onClick={()=>setPage("settings")} title="Open profile"><div className="profileAvatar">{user.avatar_path?<img src={`/api/auth/avatar?v=${encodeURIComponent(user.avatar_path||"")}`} alt="Profile" />:(user.display_name||user.username||"V").slice(0,1).toUpperCase()}</div><div><b>{user.display_name||user.username}</b><span>@{user.username}</span></div></button><button className="profileSettings" title="Profile & security" onClick={()=>setPage("settings")} aria-label="Profile & security"><NavIcon type="settings"/></button><button className="profileLogout" title="Log out" aria-label="Log out" onClick={async()=>{await api("/auth/logout",{method:"POST"});setUser(null)}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M21 3v18"/></svg></button></div><div className="tiny">NEET 2027 · Personal planner</div></div>
   </aside>
   <main className="main">
    <button className="sidebarToggle sidebarToggleOutside" onClick={toggleSidebar} title={sidebarCollapsed?"Show sidebar":"Hide sidebar"} aria-label={sidebarCollapsed?"Show sidebar":"Hide sidebar"}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3.5" y="4" width="17" height="16" rx="2.5"/>
        <path d="M9 4v16"/>
        <path d={sidebarCollapsed?"M11.5 9 8.5 12l3 3":"M16 9l-3 3 3 3"}/>
      </svg>
    </button>
    <header className="topbar">

  <div className="mobileBrand">
    <div className="mobileBrandMark">
      <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="mobileBrandGradient" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#7652b8"/>
            <stop offset="1" stopColor="#4b2d78"/>
          </linearGradient>
        </defs>
        <circle cx="22" cy="27" r="16"
          stroke="url(#mobileBrandGradient)" strokeWidth="4.5"/>
        <circle cx="22" cy="27" r="7.5"
          stroke="url(#mobileBrandGradient)" strokeWidth="4.5"/>
        <path d="M22 27 L38 11"
          stroke="url(#mobileBrandGradient)"
          strokeWidth="4"
          strokeLinecap="round"/>
        <path d="M36 14 L36 5 L45 14 Z"
          fill="url(#mobileBrandGradient)"/>
      </svg>
    </div>
    <div className="mobileBrandName">
      <b>NEET <span>Planner</span></b>
    </div>
  </div>

  <button
    className="mobileNewWeek"
    onClick={()=>setModal({type:"week"})}
    aria-label="New Week"
  >
    ＋
  </button>
<div><div className="eyebrow">{page==="today"?"YOUR DAY":page==="week"?"YOUR PLAN":"NEET PREPARATION"}</div><h1>{page==="today"?"Today":page==="week"?"My Week":page[0].toUpperCase()+page.slice(1)}</h1><div className="liveClock"><span className="desktopClock">● {clock} · India</span><span className="compactClock">{istShortDate()} · India</span></div></div><div className="topActions"><button className="iconBtn" onClick={refresh}>↻</button><button className="primary" onClick={()=>setModal({type:"week"})}>＋ New Week</button></div></header>
    
<div className="mobileDailyQuote">
  “{MOTIVATION_QUOTES[
    Math.floor(new Date().setHours(0,0,0,0)/86400000)
    % MOTIVATION_QUOTES.length
  ]}”
</div>

{pages[page]}
   </main>
   
    <nav className="mobileTabBar" aria-label="Mobile navigation">

      {[
        ["today","home","Today"],
        ["week","calendar","Week"],
        ["chapters","book","Chapters"],
        ["revision","refresh","Revision"],
        ["tests","check","Tests"]
      ].map(([id,icon,label])=>(
        <button
          key={id}
          className={`mobileTab ${page===id?"active":""}`}
          onClick={()=>setPage(id)}
          aria-label={label}
        >
          <span className="mobileTabIcon">
            <NavIcon type={icon}/>
          </span>
        </button>
      ))}

      <button
        className={`mobileTab ${mobileMore?"active":""}`}
        onClick={()=>setMobileMore(true)}
        aria-label="More"
      >
        <span className="mobileTabIcon">
          <span className="moreDots">•••</span>
        </span>
      </button>

    </nav>

    {mobileMore && (
      <div
        className="mobileMoreOverlay"
        onClick={()=>setMobileMore(false)}
      >
        <div
          className="mobileMoreSheet"
          onClick={e=>e.stopPropagation()}
        >

          <div className="mobileSheetHandle"></div>

          <div className="mobileSheetHeader">
            <div>
              <span className="eyebrow">MORE</span>
              <h3>Planner</h3>
            </div>

            <button
              className="mobileSheetClose"
              onClick={()=>setMobileMore(false)}
            >
              ×
            </button>
          </div>

          {[
            ["progress","chart","Progress"],
            ["tools","spark","Tools"],
            ["settings","settings","Settings"]
          ].map(([id,icon,label])=>(
            <button
              key={id}
              className="mobileMoreItem"
              onClick={()=>{
                setPage(id);
                setMobileMore(false);
              }}
            >
              <NavIcon type={icon}/>
              <span>{label}</span>
            </button>
          ))}

          <div className="mobileProfileDivider"></div>

          <button
            className="mobileProfile"
            onClick={()=>{
              setPage("settings");
              setMobileMore(false);
            }}
          >
            <div className="profileAvatar">
              {(user.display_name||user.username||"V").slice(0,1).toUpperCase()}
            </div>

            <div>
              <b>{user.display_name||user.username}</b>
              <span>@{user.username}</span>
            </div>
          </button>

          <button
            className="mobileLogout"
            onClick={async()=>{
              await api("/auth/logout",{method:"POST"});
              setUser(null);
              setMobileMore(false);
            }}
          >
            Log out
          </button>

        </div>
      </div>
    )}

{modal&&<Modal modal={modal} close={()=>setModal(null)} chapters={chapters} resources={resources} weeks={weeks} date={date} show={show} refresh={refresh} createWeek={createWeek}/>}
   {toast&&<div className="toast">{toast}</div>}
 </div>
}

function NavIcon({type}){
 const common={viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round"};
 const paths={
  home:<><path d="m3.5 10 8.5-7 8.5 7"/><path d="M5.5 9.5V21h13V9.5"/><path d="M9.5 21v-6h5v6"/></>,
  calendar:<><rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17"/><path d="M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01"/></>,
  book:<><path d="M4.5 5.5A3.5 3.5 0 0 1 8 2h12v18H8a3.5 3.5 0 0 0-3.5 3.5z"/><path d="M4.5 5.5v18"/><path d="M8 6h8M8 10h8"/></>,
  refresh:<><path d="M20 11a8 8 0 0 0-14.8-4L3 10"/><path d="M3 5v5h5"/><path d="M4 13a8 8 0 0 0 14.8 4L21 14"/><path d="M21 19v-5h-5"/></>,
  check:<><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 7h8M8 11h5"/><path d="m8 16 2.2 2.2L16 12.5"/></>,
  chart:<><path d="M4 20V4M4 20h17"/><path d="m7 16 4-5 3 2 5-7"/><circle cx="19" cy="6" r="1"/></>,
  spark:<><path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></>,
  settings:<><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.51a2 2 0 0 1 1-1.72l.15-.1a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z"/><circle cx="12" cy="12" r="3"/></>
 };
 return <svg className="navIcon" {...common}>{paths[type]}</svg>;
}

function Today({dash,date,setDate,complete,deleteTask,moveTask,setModal,loading}){
 if(loading&&!dash)return <div className="loading">Loading your planner…</div>;
 const pct=dash?.percent||0;
 return <section>
  <div className="dateBar"><button onClick={()=>setDate(addDays(date,-1))}>‹</button><input aria-label="Study date" type="date" value={date} onChange={e=>setDate(e.target.value)}/><button onClick={()=>setDate(addDays(date,1))}>›</button><button className="todayBtn" onClick={()=>setDate(todayISO())}>Today</button>{date!==todayISO()&&<span className="dateContext">Viewing {date<todayISO()?"a past day":"a future day"} · fully editable</span>}</div>
  <div className="hero">
   <div><div className="script">Let’s make today count</div><h2>{fmt(date,{weekday:"long",day:"numeric",month:"long"})}</h2><p>{dash?.total?`${dash.completed} of ${dash.total} planned units completed.`:"Nothing planned yet — build your day."}</p></div>
   <div className="ring" style={{"--p":`${pct*3.6}deg`}}><div><strong>{pct}%</strong><span>done</span></div></div>
  </div>
  <div className="stats"><Stat label="Planned" value={dash?.total||0}/><Stat label="Completed" value={dash?.completed||0}/><Stat label="Revisions" value={dash?.revisions?.length||0}/><Stat label="Remaining" value={Math.max(0,(dash?.total||0)-(dash?.completed||0))}/></div>
  <div className="polishGrid"><div className="polishCard"><span className="eyebrow">STREAK</span><strong>{dash?.streak?.current||0} day{(dash?.streak?.current||0)===1?"":"s"}</strong><small>Study streak</small></div><div className="polishCard"><span className="eyebrow">NEXT 7 DAYS</span><strong>{(dash?.reminders?.tasks?.length||0)+(dash?.reminders?.revisions?.length||0)}</strong><small>tasks + revisions</small></div><div className="polishCard"><span className="eyebrow">UPCOMING TESTS</span><strong>{dash?.reminders?.tests?.length||0}</strong><small>next 7 days</small></div></div>
  {((dash?.reminders?.tasks?.length||0)+(dash?.reminders?.revisions?.length||0)+(dash?.reminders?.tests?.length||0))>0&&<div className="reminderPanel"><div className="sectionHead"><div><span className="eyebrow">REMINDERS</span><h3>Coming up</h3></div></div><div className="reminderList">{(dash.reminders.tasks||[]).slice(0,4).map(t=><div className="reminderRow" key={'t'+t.id}><span>□</span><div><b>{t.title}</b><small>{t.date} · {t.chapter||t.subject}</small></div></div>)}{(dash.reminders.revisions||[]).slice(0,4).map(r=><div className="reminderRow" key={'r'+r.id}><span>↻</span><div><b>{r.chapter||r.resource_title||'Revision'}</b><small>Revision · {r.due_date}</small></div></div>)}{(dash.reminders.tests||[]).slice(0,3).map(t=><div className="reminderRow" key={'x'+t.id}><span>✓</span><div><b>{t.name}</b><small>Mock test · {t.date}</small></div></div>)}</div></div>}
  <div className="sectionHead">
   <div><span className="eyebrow">YOUR LIST</span><h3>Study today</h3></div>
   <div style={{display:"flex",gap:"8px"}}>
    <button className="secondary" onClick={()=>setModal({type:"task",defaultDate:date,quick:true})}>⚡ Quick Study</button>
    <button className="secondary" onClick={()=>setModal({type:"task",defaultDate:date})}>＋ Add study</button>
   </div>
  </div>

  <div style={{marginBottom:"14px",padding:"14px 16px",borderRadius:"16px",background:"linear-gradient(135deg,rgba(88,49,135,.25),rgba(255,255,255,.025))",border:"1px solid rgba(180,130,255,.14)"}}>
   {(()=>{
    const next=dash?.tasks?.find(t=>!t.completed);
    return next ? (
     <div style={{display:"flex",alignItems:"center",gap:"14px"}}>
      <div style={{fontSize:"20px"}}>🎯</div>
      <div style={{flex:1,minWidth:0}}>
       <div style={{fontSize:"10px",fontWeight:"800",letterSpacing:"1.3px",opacity:.55}}>NEXT UP</div>
       <b style={{display:"block",marginTop:"3px"}}>{next.title}</b>
       <small style={{opacity:.5}}>{next.subject} · {next.chapter||"General study"} · {next.task_type}</small>
      </div>
      <button className="secondary" onClick={()=>complete(next)}>✓ Complete</button>
     </div>
    ) : (
     <div style={{display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center",gap:"10px"}}>
      <div style={{fontSize:"22px"}}>🎯</div>
      <div>
       <div style={{fontSize:"10px",fontWeight:"800",letterSpacing:"1.3px",opacity:.55}}>NEXT UP</div>
       <b style={{display:"block",marginTop:"4px"}}>{[
        "LET'S GO! 🔥 All tasks completed!",
        "You crushed it! 💪 Day complete.",
        "Boom! 💥 Everything is done.",
        "Mission complete! 🎯 Great work.",
        "That's a wrap! ✨ You finished everything.",
        "Clean sweep! 🏆 All tasks completed.",
        "Day conquered! 🚀 Nice work.",
        "Perfect finish! 🔥 Everything planned is done."
       ][date.split("-").reduce((a,n)=>a+Number(n),0)%8]}</b>
       <small style={{opacity:.5}}>Come back tomorrow and do it again.</small>
      </div>
      <button className="secondary" disabled style={{opacity:.9,cursor:"default"}}>✓ Complete</button>
     </div>
    );
   })()}
  </div>

  <div className="taskList">
   {dash?.tasks?.length?dash.tasks.map(t=><TaskCard key={t.id} t={t} complete={complete} deleteTask={deleteTask} moveTask={moveTask}/>):<Empty title="Your day is clear" text="Add a study task for this date, or open My Week to plan several days at once." action={()=>setModal({type:"task",defaultDate:date})}/>}
  </div>
  {dash?.revisions?.length>0&&<><div className="sectionHead"><div><span className="eyebrow">DUE</span><h3>Revision queue</h3></div></div><div className="revisionGrid">{dash.revisions.map(r=><div className="revisionCard" key={r.id}><span>↻ Revision</span><b>{r.chapter||r.resource_title||"Revision"}</b><small>{r.due_date<date?"Overdue":"Due today"} · {r.interval_days||"manual"} days</small></div>)}</div></>}
 </section>
}

function TaskCard({t,complete,deleteTask,moveTask}){
 const cls=t.completed?"task done":"task";
 return <div className={cls}>
   <button className="check" onClick={()=>complete(t)}>{t.completed?"✓":""}</button>
   <div className="taskMain"><div className="taskMeta"><span className={`pill ${String(t.subject).toLowerCase()}`}>{t.subject}</span><span>{t.task_type}</span>{t.fixed?<span>Fixed</span>:null}</div><h4>{t.title}</h4><p>{t.chapter||"General study"}{t.quantity>1?` · ×${t.quantity}`:""}</p></div>
   <div className="taskActions"><button onClick={()=>{const d=prompt("Move to date (YYYY-MM-DD)",t.date);if(d)moveTask(t,d)}}>Move</button><button onClick={()=>deleteTask(t)}>Delete</button></div>
 </div>
}

function Week({week,weeks,setModal,deleteTask,show,refresh}){
 const [start,setStart]=useState(week?.start||todayISO()),[end,setEnd]=useState(week?.end||addDays(start,6));
 useEffect(()=>{if(week?.start){setStart(week.start);setEnd(week.end||addDays(week.start,6))}},[week?.start,week?.end]);
 const days=Array.from({length:Math.max(1,daysBetween(start,end))},(_,i)=>addDays(start,i));
 const tasks=week?.tasks||[];
 const dayTasks=d=>tasks.filter(t=>t.date===d);
 const editRange=async()=>{
   if(!start||!end||end<start){show("Week end date must be on or after the start date");return}
   const found=weeks.find(w=>w.start_date===start);
   if(found){await api(`/weeks/${found.id}`,json("PATCH",{start_date:start,end_date:end}));refresh();show("Week dates updated")}
   else {await api("/weeks",json("POST",{start_date:start,end_date:end,title:"Study Week"}));refresh();show("Week created")}
 };
 return <section>
  <div className="weekControls"><div><label>Week starts</label><input type="date" value={start} onChange={e=>setStart(e.target.value)}/></div><div className="arrow">→</div><div><label>Week ends</label><input type="date" value={end} onChange={e=>setEnd(e.target.value)}/></div><button className="secondary" onClick={editRange}>Save dates</button><button className="primary" onClick={()=>setModal({type:"target",start,end})}>＋ Add weekly target</button></div>
  <div className="weekNote"><span>✦</span> This is <b>your</b> week. Choose any dates you want — no Monday/Sunday lock. Past and future dates stay editable.</div>
  <div className="weekBoard" style={{gridTemplateColumns:`repeat(${Math.min(days.length,7)},minmax(180px,1fr))`}}>
   {days.map(d=><div className={`dayCol ${d===todayISO()?"isToday":""}`} key={d}><div className="dayHead"><span>{fmt(d,{weekday:"short"})}</span><b>{fmt(d,{day:"numeric",month:"short"})}</b><button onClick={()=>setModal({type:"task",defaultDate:d})}>＋</button></div>{dayTasks(d).map(t=><div className={`miniTask ${t.completed?"done":""}`} key={t.id}><span className={`dot ${String(t.subject).toLowerCase()}`}></span><div><b>{t.title}</b><small>{t.chapter||"Study"} · {t.task_type}</small></div><button onClick={()=>deleteTask(t)}>×</button></div>)}{!dayTasks(d).length&&<div className="dayEmpty">Nothing planned yet<br/><small>Add a study task for this day</small></div>}<button className="dayAdd" onClick={()=>setModal({type:"task",defaultDate:d})}>＋ Add study</button></div>)}
  </div>
 </section>
}

const RESOURCE_PROVIDERS=["Local Upload","YouTube","GoodNotes","Nextcloud","Google Drive","External Link","Other"];
const RESOURCE_KINDS=["Lecture","PDF","Notes","DPP","PYQ","NCERT","Worksheet","Question Paper","Formula Sheet","Image/File","Other"];

function Chapters({chapters,resources,setModal,refresh}){
 const DIVISIONS={
   Chemistry:["Physical Chemistry","Inorganic Chemistry","Organic Chemistry"],
   Biology:["Botany","Zoology"]
 };

 const [subject,setSubject]=useState("Physics");
 const [section,setSection]=useState("");
 const [selected,setSelected]=useState(null);

 const subjectList=chapters
   .filter(c=>c.subject===subject)
   .sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)||a.id-b.id);

 const sections=subject==="Physics"
   ? ["Physics"]
   : (DIVISIONS[subject]||[]).filter(s=>subjectList.some(c=>c.unit===s));

 const activeSection=subject==="Physics"
   ? "Physics"
   : (sections.includes(section)?section:(sections[0]||""));

 const list=subject==="Physics"
   ? subjectList
   : subjectList.filter(c=>c.unit===activeSection);

 const chapter=list.find(c=>c.id===selected)||list[0];
 const rs=resources.filter(r=>r.chapter_id===chapter?.id);

 useEffect(()=>{
   const available=subject==="Physics"
     ? ["Physics"]
     : (DIVISIONS[subject]||[]).filter(s=>chapters.some(c=>c.subject===subject&&c.unit===s));

   const next=available.includes(section)?section:(available[0]||"");
   setSection(next);
   setSelected(null);
 },[subject,chapters.length]);

 useEffect(()=>{
   if(list.length&&!list.some(c=>c.id===selected)){
     setSelected(list[0].id);
   }
 },[activeSection,subject,chapters.length]);

 return <section>
  <div className="plannerGuide">
   <div>
    <span className="eyebrow">SIMPLE WORKFLOW</span>
    <h3>Plan your NEET study in 5 steps</h3>
    <p>
     <b>1</b> Pick subject <span>→</span>
     <b>2</b> Pick section <span>→</span>
     <b>3</b> Pick chapter <span>→</span>
     <b>4</b> Add lecture/PDF <span>→</span>
     <b>5</b> Add study to your week
    </p>
   </div>
   <div className="plannerGuideTip">
    Use <b>Today</b> to tick off work. Use <b>My Week</b> to arrange your days.
    You don't need to fill everything at once.
   </div>
  </div>

  <div className="subjectTabs">
   {SUBJECTS.map(s=>
    <button
     className={subject===s?"selected":""}
     onClick={()=>{
       setSubject(s);
       setSection("");
       setSelected(null);
     }}
     key={s}
    >
     {s}
     <small>{chapters.filter(c=>c.subject===s).length} chapters</small>
    </button>
   )}
  </div>

  {subject!=="Physics"&&
   <div className="sectionTabs">
    {sections.map(s=>
     <button
      className={activeSection===s?"selected":""}
      onClick={()=>{
        setSection(s);
        setSelected(null);
      }}
      key={s}
     >
      {s}
      <small>{subjectList.filter(c=>c.unit===s).length}</small>
     </button>
    )}
   </div>
  }

  <div className="chapterLayout">
   <div className="chapterList">
    <div className="chapterListHead">
     <div>
      <b>{subject}</b>
      <span>{subject==="Physics"?"Complete chapter list":activeSection}</span>
     </div>
     <em>{list.length} chapters</em>
    </div>

    {list.map(c=>
     <button
      className={chapter?.id===c.id?"chapterItem selected":"chapterItem"}
      onClick={()=>setSelected(c.id)}
      key={c.id}
     >
      <span>{c.sort_order}</span>
      <div>
       <b>{c.name}</b>
       <small>{c.unit}</small>
      </div>
      <em>{resources.filter(r=>r.chapter_id===c.id).length}</em>
     </button>
    )}
   </div>

   <div className="chapterDetail">
    {chapter?
     <>
      <div className="detailHero">
       <div>
        <span className={`pill ${subject.toLowerCase()}`}>{subject}</span>
        <div className="script">{chapter.unit}</div>
        <h2>{chapter.name}</h2>
        <p>Chapter {chapter.sort_order} · Add the resources you actually use.</p>
       </div>
       <button
        className="primary"
        onClick={()=>setModal({type:"resource",chapterId:chapter.id})}
       >
        ＋ Add resource
       </button>
      </div>

      <div className="resourceHeader">
       <h3>Resources</h3>
       <span>{rs.length} items</span>
      </div>

      <div className="resourceGrid">
       {rs.map(r=>
        <ResourceCard r={r} key={r.id} refresh={refresh} show={undefined}/>
       )}
      </div>

      {!rs.length&&
       <Empty
        title="No resources yet"
        text="Add PDFs, DPPs, notes, question papers or other study material here."
        action={()=>setModal({type:"resource",chapterId:chapter.id})}
       />
      }
     </>
     :
     <Empty
      title="Choose a chapter"
      text="Pick a subject and section first, then select the chapter you want to plan."
     />
    }
   </div>
  </div>
 </section>
}
function ResourceCard({r,refresh,show}){
 const kind=r.resource_kind||r.type||"Other";
 const icon=kind==="Lecture"?"🎥":kind==="Notes"?"📝":kind==="DPP"?"📋":kind==="DPP Solution"?"✅":kind==="PDF"?"📄":kind==="PYQ"?"📚":"🔗";
 const openUrl=safeLink(r.url || r.path || "");

 const remove=async()=>{
   const ok=window.confirm(
     `Remove "${r.title}" from this chapter?\n\nThis removes it from your resource library. Any scheduled tasks/revisions using it will keep their study entry but lose the linked resource.`
   );
   if(!ok)return;

   try{
     await api(`/resources/${r.id}`,{method:"DELETE"});
     refresh();
     if(show)show("Resource removed");
   }catch(e){
     if(show)show(e.message||"Could not remove resource");
     else alert(e.message||"Could not remove resource");
   }
 };

 return <div className="resourceCard">
  <div className="resourceIcon">{icon}</div>
  <div>
   <span>{r.provider||r.source||"RESOURCE"} · {kind}</span>
   <h4>{r.title}</h4>
   <p>{r.teacher||""}{r.lecture_no?` · Lecture ${r.lecture_no}`:""}{r.duration?` · ${r.duration} min`:""}</p>
  </div>
  <div className="resourceButtons">
   {openUrl&&<a href={openUrl} target="_blank" rel="noreferrer">Open ↗</a>}
   <button className="resourceRemove" onClick={remove}>Remove</button>
  </div>
 </div>
}

function Revision({revisions,setModal,refresh}){
 return <section><div className="sectionHead"><div><span className="eyebrow">SPACED REVISION</span><h3>Revision queue</h3></div><button className="primary" onClick={()=>setModal({type:"revision"})}>＋ Schedule revision</button></div><div className="revisionList">{revisions.map(r=><div className="revRow" key={r.id}><div className="revIcon">↻</div><div><b>{r.chapter||r.resource_title||"Revision"}</b><small>{r.resource_title||"Chapter review"} · {r.interval_days?`${r.interval_days} day interval`:"Manual"}</small></div><strong className={r.status==="done"?"complete":""}>{r.status==="done"?"Done":r.due_date}</strong><button onClick={async()=>{await api(`/revisions/${r.id}`,json("PATCH",{status:"done"}));refresh()}}>✓</button></div>)}{!revisions.length&&<Empty title="No revisions scheduled" text="Schedule 2-day, 7-day, 21-day or custom revisions from your resources." action={()=>setModal({type:"revision"})}/>}</div></section>
}

function Tests({tests,setModal}){return <section><div className="sectionHead"><div><span className="eyebrow">ASSESSMENT</span><h3>Tests</h3></div><button className="primary" onClick={()=>setModal({type:"test"})}>＋ Add test</button></div><div className="testGrid">{tests.map(t=><div className="testCard" key={t.id}><span>{t.date}</span><h3>{t.name}</h3><div className="score">{t.score}</div><p>{t.correct}/{t.total_questions} correct · {t.attempted} attempted</p>{safeLink(t.pdf_path)&&<a href={safeLink(t.pdf_path)} target="_blank" rel="noreferrer">Open test PDF</a>}<small>Physics {t.physics} · Chemistry {t.chemistry} · Biology {t.biology}</small></div>)}{!tests.length&&<Empty title="No tests recorded" text="Add your mock tests and keep the analysis with the result." action={()=>setModal({type:"test"})}/>}</div></section>}

function Progress({progress}){const st=progress?.streak||{};const chapters=progress?.chapter||[];const total=chapters.reduce((a,c)=>a+(c.quantity||0),0),done=chapters.reduce((a,c)=>a+(c.done||0),0);return <section><div className="stats bigStats"><Stat label="Tests" value={progress?.tests?.count||0}/><Stat label="Average score" value={Math.round(progress?.tests?.avg||0)}/><Stat label="Current streak" value={`${st.current||0}d`}/><Stat label="Best streak" value={`${st.best||0}d`}/>{(progress?.subject||[]).map(s=><Stat key={s.subject} label={s.subject} value={`${s.done||0}/${s.quantity||0}`}/>)}</div><div className="analyticsCards"><div><span>LAST 7 DAYS</span><b>{st.last7||0}</b><small>completed units</small></div><div><span>LAST 30 DAYS</span><b>{st.last30||0}</b><small>completed units</small></div><div><span>TRACKED COMPLETION</span><b>{Math.round(done/Math.max(1,total)*100)}%</b><small>across planned work</small></div></div><div className="activityStrip">{(st.days||[]).map(d=><div key={d.date} title={`${d.date}: ${d.done} units`} className={d.active?"active":""}></div>)}</div><div className="progressRows">{chapters.map(c=>{const p=c.quantity?Math.round(c.done/c.quantity*100):0;return <div className="progressRow" key={c.id}><div><span>{c.subject}</span><b>{c.name}</b></div><div className="bar"><i style={{width:p+"%"}}></i></div><strong>{p}%</strong></div>})}</div></section>}

function Tools({setModal,chapters,setPage}){
 const [focusMin,setFocusMin]=useState(50),[breakMin,setBreakMin]=useState(10),[longBreakMin,setLongBreakMin]=useState(20);
 const [seconds,setSeconds]=useState(50*60),[running,setRunning]=useState(false),[phase,setPhase]=useState("Focus"),[sessions,setSessions]=useState(0);
 const [calc,setCalc]=useState(""),[calcResult,setCalcResult]=useState("");
 const [countdown,setCountdown]=useState(10),[countdownLeft,setCountdownLeft]=useState(10*60),[countdownRunning,setCountdownRunning]=useState(false);
 const applyPhase=(name)=>{setRunning(false);setPhase(name);setSeconds((name==="Focus"?focusMin:name==="Short break"?breakMin:longBreakMin)*60)};
 useEffect(()=>{if(!running)return;const id=setInterval(()=>setSeconds(v=>{if(v<=1){setRunning(false);if(phase==="Focus"){setSessions(x=>x+1);const next=(sessions+1)%4===0?longBreakMin:breakMin;setPhase((sessions+1)%4===0?"Long break":"Short break");return next*60}setPhase("Focus");return focusMin*60}return v-1}),1000);return()=>clearInterval(id)},[running,phase,focusMin,breakMin,longBreakMin,sessions]);
 useEffect(()=>{if(!countdownRunning)return;const id=setInterval(()=>setCountdownLeft(v=>{if(v<=1){setCountdownRunning(false);return 0}return v-1}),1000);return()=>clearInterval(id)},[countdownRunning]);
 const fmt=(v)=>`${String(Math.floor(v/60)).padStart(2,"0")}:${String(v%60).padStart(2,"0")}`;
 const setFocus=(n)=>{const v=Math.max(1,Math.min(180,Number(n)||1));setFocusMin(v);if(phase==="Focus"&&!running)setSeconds(v*60)};
 const setBreak=(n)=>{const v=Math.max(1,Math.min(60,Number(n)||1));setBreakMin(v);if(phase==="Short break"&&!running)setSeconds(v*60)};
 const setLong=(n)=>{const v=Math.max(1,Math.min(120,Number(n)||1));setLongBreakMin(v);if(phase==="Long break"&&!running)setSeconds(v*60)};
 const evaluate=()=>{try{if(!/^[0-9+\-*/().%\s]+$/.test(calc))throw Error();const v=Function("return ("+calc+")")();if(!Number.isFinite(v))throw Error();setCalcResult(String(v))}catch{setCalcResult("Invalid")}};
 const randomChapter=()=>{if(!chapters?.length)return;const c=chapters[Math.floor(Math.random()*chapters.length)];alert(`Try next:\n${c.subject} — ${c.name}`)};
 return <section>
  <div className="toolGrid">
   <div className="toolCard focus customFocus"><span>{phase.toUpperCase()}</span><strong>{fmt(seconds)}</strong><div className="toolButtons"><button onClick={()=>setRunning(!running)}>{running?"Pause":"Start"}</button><button onClick={()=>applyPhase("Focus")}>Focus</button><button onClick={()=>applyPhase("Short break")}>Short break</button><button onClick={()=>applyPhase("Long break")}>Long break</button></div><small>{sessions} focus session{sessions===1?"":"s"} completed</small><div className="timerSettings"><label>Focus <input type="number" min="1" max="180" value={focusMin} onChange={e=>setFocus(e.target.value)}/> min</label><label>Break <input type="number" min="1" max="60" value={breakMin} onChange={e=>setBreak(e.target.value)}/> min</label><label>Long <input type="number" min="1" max="120" value={longBreakMin} onChange={e=>setLong(e.target.value)}/> min</label></div></div>
   <div className="toolCard"><span>COUNTDOWN</span><strong className="toolValue">{fmt(countdownLeft)}</strong><div className="toolInline"><input type="number" min="1" max="999" value={countdown} onChange={e=>{const v=Math.max(1,Math.min(999,Number(e.target.value)||1));setCountdown(v);if(!countdownRunning)setCountdownLeft(v*60)}}/><span>minutes</span></div><div className="toolButtons"><button onClick={()=>setCountdownRunning(!countdownRunning)}>{countdownRunning?"Pause":"Start"}</button><button onClick={()=>{setCountdownRunning(false);setCountdownLeft(countdown*60)}}>Reset</button></div></div>
   <div className="toolCard"><span>QUICK CALCULATOR</span><p>Simple calculations without leaving your planner.</p><input className="toolInput" value={calc} onChange={e=>setCalc(e.target.value)} onKeyDown={e=>e.key==="Enter"&&evaluate()} placeholder="e.g. 180/6 + 12"/><strong className="calcResult">{calcResult||"—"}</strong><button className="primary" onClick={evaluate}>Calculate</button></div>
   <div className="toolCard"><span>QUICK NOTE</span><p>Keep a small note without leaving your study flow.</p><button className="primary" onClick={()=>setModal({type:"note"})}>＋ New note</button></div>
   <div className="toolCard"><span>WHAT NEXT?</span><p>Pick a chapter from your syllabus when you don't know what to study.</p><button className="secondary" onClick={randomChapter}>🎯 Pick a chapter</button></div>
   <div className="toolCard"><span>REVISION CHECK</span><p>Jump straight to your revision queue and see what's due.</p><button className="secondary" onClick={()=>setPage("revision")}>↻ Open Revision</button></div>
  </div>
 </section>}

function Settings({user,setUser,show}){
 const [name,setName]=useState(user.display_name||"");
 const [currentPassword,setCurrentPassword]=useState("");
 const [newPassword,setNewPassword]=useState("");
 const [confirmPassword,setConfirmPassword]=useState("");
 const [busy,setBusy]=useState(false);
 const [avatarBusy,setAvatarBusy]=useState(false);
 const uploadAvatar=async(file)=>{
  if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type))return show("Please choose a JPG, PNG or WebP image");
  if(file.size>5*1024*1024)return show("Profile photo must be 5 MB or smaller");
  setAvatarBusy(true);
  try{
   const reader=new FileReader();
   reader.onload=async()=>{
    try{
     const r=await api("/auth/avatar",json("POST",{data:reader.result}));
     setUser(r.user);
     show("Profile photo updated");
    }catch(e){show(e.message)}
    finally{setAvatarBusy(false)}
   };
   reader.readAsDataURL(file);
  }catch(e){setAvatarBusy(false);show(e.message)}
 };
 const removeAvatar=async()=>{
  setAvatarBusy(true);
  try{
   const r=await api("/auth/avatar",{method:"DELETE"});
   setUser(r.user);
   show("Profile photo removed");
  }catch(e){show(e.message)}
  finally{setAvatarBusy(false)}
 };
 const [sessions,setSessions]=useState([]);
 const [loadingSessions,setLoadingSessions]=useState(true);
 useEffect(()=>{api("/auth/sessions").then(r=>setSessions(r.sessions||[])).catch(()=>{}).finally(()=>setLoadingSessions(false))},[]);
 const saveProfile=async()=>{if(!name.trim())return show("Profile name cannot be empty");setBusy(true);try{const r=await api("/auth/profile",json("POST",{display_name:name.trim()}));setUser(r.user);show("Profile updated")}catch(e){show(e.message)}finally{setBusy(false)}};
 const changePassword=async()=>{if(!currentPassword||!newPassword)return show("Fill in all password fields");if(newPassword!==confirmPassword)return show("New passwords do not match");setBusy(true);try{const r=await api("/auth/change-password",json("POST",{current_password:currentPassword,new_password:newPassword}));setCurrentPassword("");setNewPassword("");setConfirmPassword("");show(r.message);const x=await api("/auth/sessions");setSessions(x.sessions||[])}catch(e){show(e.message)}finally{setBusy(false)}};
 const logoutOthers=async()=>{setBusy(true);try{await api("/auth/logout-other",{method:"POST"});const x=await api("/auth/sessions");setSessions(x.sessions||[]);show("All other devices have been signed out")}catch(e){show(e.message)}finally{setBusy(false)}};
 const logout=async()=>{await api("/auth/logout",{method:"POST"});setUser(null)};
 return <section><div className="settingsCard accountCard">
  <div className="accountHero"><div className="profileAvatar large">{user.avatar_path?<img src={`/api/auth/avatar?v=${encodeURIComponent(user.avatar_path||"")}`} alt="Profile" />:(user.display_name||user.username||"V").slice(0,1).toUpperCase()}</div><div><span className="eyebrow">YOUR ACCOUNT</span><h3>{user.display_name||user.username}</h3><p>@{user.username} · Private planner account</p></div><button className="secondary accountLogout" onClick={logout}>Log out</button></div>
  <div className="accountSection"><span className="eyebrow">PROFILE</span><h3>Personal details</h3><p>Update the name shown around your planner. Your username stays fixed for this account.</p>
  <div className="profilePhotoActions">
   <label className="secondary profilePhotoButton">{avatarBusy?"Uploading…":"Upload photo"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={avatarBusy} style={{display:"none"}} onChange={e=>{const f=e.target.files?.[0];if(f)uploadAvatar(f);e.target.value=""}}/></label>
   {user.avatar_path&&<button className="secondary" disabled={avatarBusy} onClick={removeAvatar}>Remove photo</button>}
   <span>JPG, PNG or WebP · max 5 MB</span>
  </div>
  <div className="field"><span>Profile name</span><input value={name} onChange={e=>setName(e.target.value)} maxLength={80}/></div><button className="primary" disabled={busy||!name.trim()} onClick={saveProfile}>Save profile</button></div>
  <div className="accountSection"><span className="eyebrow">PASSWORD</span><h3>Change password</h3><p>Changing your password automatically signs out your other devices.</p><div className="formGrid"><div className="field"><span>Current password</span><input type="password" autoComplete="current-password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/></div><div></div><div className="field"><span>New password</span><input type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="At least 6 characters"/></div><div className="field"><span>Confirm new password</span><input type="password" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/></div></div><button className="primary" disabled={busy||!currentPassword||!newPassword||!confirmPassword} onClick={changePassword}>Change password</button></div>
  <div className="accountSection"><span className="eyebrow">DEVICES & SESSIONS</span><h3>Signed-in devices</h3><p>Your planner stays signed in on trusted browsers for up to 30 days.</p><div className="sessionList">{loadingSessions?<div className="sessionEmpty">Checking active sessions…</div>:sessions.map(s=><div className="sessionRow" key={s.id}><div className="sessionDot">{s.current?"✓":"•"}</div><div><b>{s.current?"This device":"Other signed-in device"}</b><span>Signed in {s.created_at ? new Date(s.created_at.replace(" ","T")+"Z").toLocaleString("en-IN") : "recently"}</span></div><em>{s.current?"CURRENT":"ACTIVE"}</em></div>)}</div><button className="secondary" disabled={busy||sessions.length<2} onClick={logoutOthers}>Log out all other devices</button></div>
  <div className="accountSection"><span className="eyebrow">HOW TO USE</span><h3>Your simple study workflow</h3><p>You do not need to fill everything at once. Start with your week, then build the study work inside it.</p><div className="guideSteps"><div><b>1 · Create your week</b><span>Choose any start and end date. Past weeks can be edited.</span></div><div><b>2 · Open Chapters</b><span>Pick a chapter and add PDFs, DPPs, notes or other study material.</span></div><div><b>3 · Add study work</b><span>Use <b>Add Study</b> for a single task or a weekly target to distribute work across days.</span></div><div><b>4 · Track the day</b><span>Open <b>Today</b>, tick work off as you finish it, and move tasks when your plan changes.</span></div><div><b>5 · Use Revision & Tests</b><span>Schedule revision dates and keep mock-test scores and analysis together.</span></div></div></div>
  <div className="settingLine"><b>Default revision cycle</b><span>2 · 7 · 21 · 45 days</span></div><div className="settingLine"><b>Current time</b><span>India · Asia/Kolkata</span></div><div className="settingLine"><b>Storage</b><span>Local planner uploads</span></div><div className="settingLine"><b>Access</b><span>Private · self-hosted</span></div><div className="accountSection"><span className="eyebrow">BACKUP</span><h3>Protect your planner</h3><p>Export a complete planner backup. Importing replaces planner data on this server; login credentials are not included.</p><div className="modalActions" style={{justifyContent:"flex-start"}}><button className="secondary" onClick={()=>window.open("/api/backup/export","_blank")}>↓ Export backup</button><label className="secondary" style={{display:"inline-flex",alignItems:"center",cursor:"pointer"}}>↑ Import backup<input type="file" accept="application/json,.json" style={{display:"none"}} onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{const data=JSON.parse(await f.text());if(!confirm("Import this backup? Existing planner data will be replaced."))return;await api("/backup/import",json("POST",data));show("Backup imported. Refreshing…");setTimeout(()=>window.location.reload(),500)}catch(err){show(err.message||"Invalid backup")}}}/></label></div></div>
 </div></section>}

function Modal({modal,close,chapters,resources,date,show,refresh,createWeek}){
 if(modal.type==="week")return <WeekModal close={close} createWeek={createWeek}/>;
 if(modal.type==="resource")return <ResourceModal close={close} chapters={chapters} defaultChapter={modal.chapterId} refresh={refresh} show={show} prefill={modal.prefill}/>;
 if(modal.type==="task")return <TaskModal close={close} chapters={chapters} defaultDate={modal.defaultDate||date} refresh={refresh} show={show}/>;
 if(modal.type==="target")return <TargetModal close={close} chapters={chapters} start={modal.start} end={modal.end} refresh={refresh} show={show}/>;
 if(modal.type==="revision")return <RevisionModal close={close} chapters={chapters} resources={resources} refresh={refresh}/>;
 if(modal.type==="test")return <TestModal close={close} refresh={refresh}/>;
 if(modal.type==="note")return <NoteModal close={close} chapters={chapters}/>;
 return null;
}

function ModalShell({title,sub,close,children}){return <div className="overlay"><div className="modal"><div className="modalHead"><div><span className="eyebrow">PLANNER</span><h2>{title}</h2>{sub&&<p>{sub}</p>}</div><button onClick={close}>×</button></div>{children}</div></div>}
function Field({label,children}){return <label className="field"><span>{label}</span>{children}</label>}
function Select({value,onChange,children}){return <select value={value} onChange={onChange}>{children}</select>}

function WeekModal({close,createWeek}){
 const [start,setStart]=useState(todayISO()),[end,setEnd]=useState(addDays(todayISO(),6)),[title,setTitle]=useState("My Study Week");
 const valid=start&&end&&end>=start;
 return <ModalShell title="Create your study week" sub="Pick any start and end date. Your planner does not force Monday–Sunday. Past dates are allowed too." close={close}><div className="formGrid"><Field label="Start date"><input type="date" value={start} onChange={e=>setStart(e.target.value)}/></Field><Field label="End date"><input type="date" value={end} onChange={e=>setEnd(e.target.value)}/></Field><Field label="Week name"><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. First comeback week"/></Field></div>{!valid&&<div className="formHint errorHint">Choose an end date on or after the start date.</div>}<div className="modalActions"><button className="secondary" onClick={close}>Cancel</button><button className="primary" disabled={!valid||!title.trim()} onClick={()=>createWeek({start_date:start,end_date:end,title:title.trim()})}>Create week</button></div></ModalShell>
}

function TaskModal({close,chapters,defaultDate,refresh,show}){
 const [subject,setSubject]=useState("Physics"),[section,setSection]=useState(""),[chapter,setChapter]=useState(""),[activity,setActivity]=useState("Lecture"),[title,setTitle]=useState(""),[date,setDate]=useState(defaultDate),[fixed,setFixed]=useState(false),[locked,setLocked]=useState(false),[notes,setNotes]=useState("");
 const subjectList=chapters.filter(c=>c.subject===subject),sections=[...new Set(subjectList.map(c=>c.unit))],activeSection=subject==="Physics"?"Physics":(section&&sections.includes(section)?section:sections[0]||""),list=subjectList.filter(c=>subject==="Physics"||c.unit===activeSection);

 useEffect(()=>{setSection(subject==="Physics"?"Physics":sections[0]||"");setChapter("")},[subject]);
 useEffect(()=>{if(list[0]&&!list.some(c=>String(c.id)===String(chapter)))setChapter(String(list[0].id))},[activeSection,subject,chapters.length]);

 const save=async()=>{
  const cleanTitle=title.trim();
  if(!cleanTitle||!chapter)return;
  await api("/tasks",json("POST",{date,title:cleanTitle,subject,chapter_id:chapter,resource_id:null,task_type:activity,quantity:1,estimated_minutes:0,fixed,locked,notes}));
  refresh();close();show("Study added to your plan")
 };

 return <ModalShell title="Add study" sub="Choose the chapter and write exactly what you want to do." close={close}>
  <div className="formGrid">
   <Field label="Date"><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></Field>
   <Field label="Subject"><Select value={subject} onChange={e=>setSubject(e.target.value)}>{SUBJECTS.map(s=><option key={s}>{s}</option>)}</Select></Field>
   {subject!=="Physics"&&<Field label="Section"><Select value={activeSection} onChange={e=>{setSection(e.target.value);setChapter("")}}>{sections.map(s=><option value={s} key={s}>{s}</option>)}</Select></Field>}
   <Field label="Chapter"><Select value={chapter} onChange={e=>setChapter(e.target.value)}>{list.map(c=><option value={c.id} key={c.id}>{c.sort_order}. {c.name}</option>)}</Select></Field>
   <Field label="What will you do?"><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Lecture 1 – Basic Maths"/></Field>
   <Field label="Type"><Select value={activity} onChange={e=>setActivity(e.target.value)}>{ACTIVITIES.map(a=><option key={a}>{a}</option>)}</Select></Field>
   <Field label="Notes"><input value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Optional"/></Field>
  </div>
  <div className="checks">
   <label><input type="checkbox" checked={fixed} onChange={e=>setFixed(e.target.checked)}/> Fixed — don't move during rebalance</label>
   <label><input type="checkbox" checked={locked} onChange={e=>setLocked(e.target.checked)}/> Lock this task</label>
  </div>
  <div className="modalActions">
   <button className="secondary" onClick={close}>Cancel</button>
   <button className="primary" disabled={!chapter||!title.trim()} onClick={save}>Add to day</button>
  </div>
 </ModalShell>
}

function ResourceModal({close,chapters,defaultChapter,refresh,show,prefill}){
 const initial=chapters.find(c=>c.id===defaultChapter)||chapters[0];
 const [chapter,setChapter]=useState(String(initial?.id||""));
 const [provider,setProvider]=useState(prefill?.provider||"Local Upload");
 const [kind,setKind]=useState(prefill?.kind||"PDF");
 const [title,setTitle]=useState(prefill?.title||"");
 const [url,setUrl]=useState(prefill?.url||"");
 const [teacher,setTeacher]=useState("");
 const [lecture,setLecture]=useState("");
 const [duration,setDuration]=useState("");
 const [notes,setNotes]=useState("");
 const [file,setFile]=useState(null);

 const save=async()=>{
  const fd=new FormData();

  Object.entries({
   chapter_id:chapter,
   title:title.trim(),
   type:kind,
   resource_kind:kind,
   provider,
   source:provider,
   url:url.trim(),
   teacher:teacher.trim(),
   lecture_no:lecture,
   duration,
   notes:notes.trim()
  }).forEach(([k,v])=>fd.append(k,v));

  if(file)fd.append("file",file);

  try{
   await api("/resources",{method:"POST",body:fd});
   refresh();
   close();
   show("Study material added to your library");
  }catch(e){
   show(e.message||"Could not save resource");
  }
 };

 return <ModalShell
  title="Add study resource"
  sub="Save lectures, PDFs, notes, DPPs, question papers, worksheets, files or useful links for a chapter."
  close={close}
 >
  <div className="formGrid">

   <Field label="Chapter">
    <Select value={chapter} onChange={e=>setChapter(e.target.value)}>
     {SUBJECTS.flatMap(s=>[...new Set(
      chapters.filter(c=>c.subject===s).map(c=>c.unit)
     )].map(u=>
      <optgroup label={`${s} · ${u}`} key={`${s}-${u}`}>
       {chapters.filter(c=>c.subject===s&&c.unit===u).map(c=>
        <option value={c.id} key={c.id}>
         {c.sort_order}. {c.name}
        </option>
       )}
      </optgroup>
     ))}
    </Select>
   </Field>

   <Field label="Resource type">
    <Select value={kind} onChange={e=>setKind(e.target.value)}>
     {RESOURCE_KINDS.map(k=>
      <option key={k}>{k}</option>
     )}
    </Select>
   </Field>

   <Field label="Resource title">
    <input
     value={title}
     onChange={e=>setTitle(e.target.value)}
     placeholder={kind==="Lecture"?"e.g. Kinematics — Lecture 04":"e.g. Kinematics DPP 03"}
    />
   </Field>

   <Field label="Source">
    <Select value={provider} onChange={e=>setProvider(e.target.value)}>
     {RESOURCE_PROVIDERS.map(p=>
      <option key={p}>{p}</option>
     )}
    </Select>
   </Field>

   <Field label="Link (optional)">
    <input
     value={url}
     onChange={e=>setUrl(e.target.value)}
     placeholder="Paste an external study-material link"
    />
   </Field>

   {kind==="Lecture"&&<>
    <Field label="Teacher">
     <input
      value={teacher}
      onChange={e=>setTeacher(e.target.value)}
      placeholder="Optional"
     />
    </Field>

    <Field label="Lecture number">
     <input
      type="number"
      min="1"
      value={lecture}
      onChange={e=>setLecture(e.target.value)}
      placeholder="e.g. 1"
     />
    </Field>

    <Field label="Duration (minutes)">
     <input
      type="number"
      min="0"
      value={duration}
      onChange={e=>setDuration(e.target.value)}
      placeholder="e.g. 60"
     />
    </Field>
   </>}

   <Field label="Upload PDF / file">
    <input
     type="file"
     onChange={e=>setFile(e.target.files?.[0]||null)}
    />
   </Field>

  </div>

  <Field label="Notes">
   <textarea
    value={notes}
    onChange={e=>setNotes(e.target.value)}
    placeholder="Optional notes about this material"
   />
  </Field>

  <div className="uploadHint">
   Resources are separate from your study tasks. Add the material here, then write your actual study work in Add Study.
  </div>

  <div className="modalActions">
   <button className="secondary" onClick={close}>Cancel</button>
   <button
    className="primary"
    disabled={!title.trim()||!chapter}
    onClick={save}
   >
    Save material
   </button>
  </div>
 </ModalShell>
}

function TargetModal({close,chapters,start,end,refresh,show}){
 const [subject,setSubject]=useState("Physics"),[section,setSection]=useState(""),[chapter,setChapter]=useState(""),[activity,setActivity]=useState("Lecture"),[title,setTitle]=useState(""),[amount,setAmount]=useState(5),[mins,setMins]=useState(60),[selected,setSelected]=useState(Array.from({length:daysBetween(start,end)},(_,i)=>addDays(start,i)));

 const subjectList=chapters.filter(c=>c.subject===subject),sections=[...new Set(subjectList.map(c=>c.unit))],activeSection=subject==="Physics"?"Physics":(section&&sections.includes(section)?section:sections[0]||""),list=subjectList.filter(c=>subject==="Physics"||c.unit===activeSection);

 useEffect(()=>{setSection(subject==="Physics"?"Physics":sections[0]||"");setChapter("")},[subject]);
 useEffect(()=>{if(list[0]&&!list.some(c=>String(c.id)===String(chapter)))setChapter(String(list[0].id))},[activeSection,subject,chapters.length]);

 const toggle=d=>setSelected(s=>s.includes(d)?s.filter(x=>x!==d):[...s,d].sort());

 const save=async()=>{
  const cleanTitle=title.trim();
  if(!cleanTitle||!chapter||!selected.length)return;

  await api("/weekly-targets",json("POST",{
   week_start:start,
   week_end:end,
   subject,
   chapter_id:chapter,
   resource_id:null,
   title:cleanTitle,
   task_type:activity,
   target_amount:amount,
   unit:activity,
   dates:selected,
   estimated_minutes:mins
  }));

  refresh();
  close();
  show("Weekly target distributed across your selected days")
 };

 return <ModalShell title="Build a weekly target" sub="Choose the chapter, write the study work, then select the days." close={close}>
  <div className="formGrid">
   <Field label="Subject"><Select value={subject} onChange={e=>setSubject(e.target.value)}>{SUBJECTS.map(s=><option key={s}>{s}</option>)}</Select></Field>
   {subject!=="Physics"&&<Field label="Section"><Select value={activeSection} onChange={e=>{setSection(e.target.value);setChapter("")}}>{sections.map(s=><option value={s} key={s}>{s}</option>)}</Select></Field>}
   <Field label="Chapter"><Select value={chapter} onChange={e=>setChapter(e.target.value)}>{list.map(c=><option value={c.id} key={c.id}>{c.sort_order}. {c.name}</option>)}</Select></Field>
   <Field label="What will you do?"><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Lecture 1–5 – Basic Maths"/></Field>
   <Field label="Type"><Select value={activity} onChange={e=>setActivity(e.target.value)}>{ACTIVITIES.map(a=><option key={a}>{a}</option>)}</Select></Field>
   <Field label="Weekly quantity"><input type="number" min="1" value={amount} onChange={e=>setAmount(Number(e.target.value))}/></Field>
   <Field label="Minutes each"><input type="number" min="0" value={mins} onChange={e=>setMins(Number(e.target.value))}/></Field>
  </div>

  <div className="dayPicker">
   <span>Schedule on</span>
   <div>
    {Array.from({length:daysBetween(start,end)},(_,i)=>addDays(start,i)).map(d=>
     <button className={selected.includes(d)?"on":""} key={d} onClick={()=>toggle(d)}>
      <b>{fmt(d,{weekday:"short"})}</b>
      <small>{fmt(d,{day:"numeric",month:"short"})}</small>
     </button>
    )}
   </div>
  </div>

  <div className="distributionPreview">
   {selected.length?`About ${Math.floor(amount/selected.length)}–${Math.ceil(amount/selected.length)} per selected day`:"Choose at least one day"}
  </div>

  <div className="modalActions">
   <button className="secondary" onClick={close}>Cancel</button>
   <button className="primary" disabled={!selected.length||!chapter||!title.trim()} onClick={save}>Create weekly plan</button>
  </div>
 </ModalShell>
}

function RevisionModal({close,chapters,resources,refresh}){
 const [chapter,setChapter]=useState(""),[resource,setResource]=useState(""),[interval,setInterval]=useState(7),[due,setDue]=useState(addDays(todayISO(),7));
 const rs=resources.filter(r=>r.chapter_id===Number(chapter));
 useEffect(()=>{if(chapters[0]&&!chapter)setChapter(String(chapters[0].id))},[chapters]);
 useEffect(()=>{if(rs[0]&&!rs.some(r=>String(r.id)===String(resource)))setResource(String(rs[0].id))},[chapter]);
 const save=async()=>{await api("/revisions",json("POST",{chapter_id:chapter,resource_id:resource||null,due_date:due,interval_days:interval}));refresh();close()};
 return <ModalShell title="Schedule revision" sub="Make revision dates explicit instead of remembering them yourself." close={close}><div className="formGrid"><Field label="Chapter"><Select value={chapter} onChange={e=>setChapter(e.target.value)}>{SUBJECTS.flatMap(s=>[...new Set(chapters.filter(c=>c.subject===s).map(c=>c.unit))].map(u=><optgroup label={`${s} · ${u}`} key={`${s}-${u}`}>{chapters.filter(c=>c.subject===s&&c.unit===u).map(c=><option value={c.id} key={c.id}>{c.sort_order}. {c.name}</option>)}</optgroup>))}</Select></Field><Field label="Resource"><Select value={resource} onChange={e=>setResource(e.target.value)}><option value="">Chapter revision</option>{rs.map(r=><option value={r.id} key={r.id}>{r.title}</option>)}</Select></Field><Field label="Interval"><Select value={interval} onChange={e=>{const n=Number(e.target.value);setInterval(n);setDue(addDays(todayISO(),n))}}>{[2,7,21,45].map(n=><option value={n} key={n}>{n} days</option>)}</Select></Field><Field label="Due date"><input type="date" value={due} onChange={e=>setDue(e.target.value)}/></Field></div><div className="modalActions"><button className="secondary" onClick={close}>Cancel</button><button className="primary" onClick={save}>Schedule</button></div></ModalShell>
}

function TestModal({close,refresh}){
 const [name,setName]=useState(""),[date,setDate]=useState(todayISO()),[total,setTotal]=useState(180),[attempted,setAttempted]=useState(""),[correct,setCorrect]=useState(""),[score,setScore]=useState(""),[physics,setPhysics]=useState(""),[chemistry,setChemistry]=useState(""),[biology,setBiology]=useState(""),[analysis,setAnalysis]=useState(""),[file,setFile]=useState(null);
 const save=async()=>{const fd=new FormData();Object.entries({name,date,total_questions:total,attempted,correct,score,physics,chemistry,biology,analysis}).forEach(([k,v])=>fd.append(k,v));if(file)fd.append("file",file);await api("/tests",{method:"POST",body:fd});refresh();close()};
 return <ModalShell title="Add test" sub="Keep the score, subject split and analysis together." close={close}><div className="formGrid"><Field label="Test name"><input value={name} onChange={e=>setName(e.target.value)} placeholder="Full syllabus mock 01"/></Field><Field label="Date"><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></Field><Field label="Total questions"><input type="number" value={total} onChange={e=>setTotal(e.target.value)}/></Field><Field label="Attempted"><input type="number" value={attempted} onChange={e=>setAttempted(e.target.value)}/></Field><Field label="Correct"><input type="number" value={correct} onChange={e=>setCorrect(e.target.value)}/></Field><Field label="Score"><input type="number" value={score} onChange={e=>setScore(e.target.value)}/></Field><Field label="Physics marks"><input type="number" value={physics} onChange={e=>setPhysics(e.target.value)}/></Field><Field label="Chemistry marks"><input type="number" value={chemistry} onChange={e=>setChemistry(e.target.value)}/></Field><Field label="Biology marks"><input type="number" value={biology} onChange={e=>setBiology(e.target.value)}/></Field><Field label="Test PDF"><input type="file" onChange={e=>setFile(e.target.files?.[0]||null)}/></Field></div><Field label="Analysis"><textarea value={analysis} onChange={e=>setAnalysis(e.target.value)} placeholder="Mistakes, weak chapters, silly mistakes…"/></Field><div className="modalActions"><button className="secondary" onClick={close}>Cancel</button><button className="primary" disabled={!name} onClick={save}>Save test</button></div></ModalShell>
}

function NoteModal({close,chapters}){const [title,setTitle]=useState(""),[body,setBody]=useState(""),[chapter,setChapter]=useState("");return <ModalShell title="Quick note" close={close}><Field label="Title"><input value={title} onChange={e=>setTitle(e.target.value)}/></Field><Field label="Chapter (optional)"><Select value={chapter} onChange={e=>setChapter(e.target.value)}><option value="">No chapter</option>{chapters.map(c=><option value={c.id} key={c.id}>{c.subject} · {c.name}</option>)}</Select></Field><Field label="Note"><textarea value={body} onChange={e=>setBody(e.target.value)}/></Field><div className="modalActions"><button className="secondary" onClick={close}>Cancel</button><button className="primary" onClick={async()=>{await api("/notes",json("POST",{title,body,chapter_id:chapter||null}));close()}}>Save note</button></div></ModalShell>}

function Stat({label,value}){return <div className="stat"><span>{label}</span><strong>{value}</strong></div>}
function Empty({title,text,action}){return <div className="empty"><div className="emptyIcon">＋</div><h3>{title}</h3><p>{text}</p>{action&&<button className="secondary" onClick={action}>Get started</button>}</div>}

createRoot(document.getElementById("root")).render(<App/>);
