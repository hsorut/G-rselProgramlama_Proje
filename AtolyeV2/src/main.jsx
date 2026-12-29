import React,{useEffect,useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {LayoutGrid,UsersRound,FolderOpen,Megaphone,Vote,Bell,ChevronDown,LogOut,ArrowRight,ShieldCheck,
  GraduationCap,Clock3,Menu,X,CalendarDays,Presentation,Medal,HardDrive,UserRoundCheck,CheckCircle2,AlertCircle,
  RefreshCcw,Eye,EyeOff,Mail,LockKeyhole,FlaskConical,BookOpen,CloudOff,ClipboardCheck} from 'lucide-react'
import {AppContext,useApp,fieldData,Brand,Person,roleFor,Dialog,Action,Spinner,when,Notice,Badge,Card} from './common'
import {api} from './api'
import {Dashboard,Team,Documents,News,NewsList,Presentations} from './student'
import {Deliveries,Storage} from './files'
import {Overview,Students,Teams,Calendar} from './admin'
import {Schedule,Voting,Results} from './voting'
import {Evaluations} from './evaluations'
import './style.css'

const learnerBase=[
  ['ozet','Özet',LayoutGrid,Dashboard],['takimim','Takımım',UsersRound,Team],
  ['teslimler','Teslimler',FolderOpen,Deliveries],['duyurular','Duyurular',Megaphone,News],['oylama','Oylama',Vote,Voting]
]
const evalNav=['degerlendirme','Değerlendirme',ClipboardCheck,Evaluations]
const management=[
  ['genel','Genel bakış',LayoutGrid,Overview],['ogrenciler','Öğrenciler',UserRoundCheck,Students],
  ['takimlar','Takımlar',UsersRound,Teams],['takvim','Takvim',CalendarDays,Calendar],
  ['teslimler','Teslimler',FolderOpen,Deliveries],['sunum','Sunum',Presentation,Schedule],
  ['oylama','Oylama',Vote,Voting],['sonuclar','Sonuçlar',Medal,Results],
  ['degerlendirme','Değerlendirme',ClipboardCheck,Evaluations],
  ['duyurular','Duyurular',Megaphone,News],['depolama','Depolama',HardDrive,Storage]
]
const setupKey=location.hash.startsWith('#kurulum=')?location.hash.slice(9):''
if(setupKey) history.replaceState({},'',location.pathname)

function DemoRoles(){
  const {login}=useApp()
  return <Dialog title="Prova hesabı seç">
    {[['studio','Yayımlanmış sınıf',[['captain','Takım kaptanı'],['member','Takım üyesi'],['rep','Sınıf temsilcisi'],['teacher','Ders sorumlusu']]],
      ['draft','Kayıt ve takım taslağı',[['rep','Sınıf temsilcisi'],['teacher','Ders sorumlusu'],['pending','Onay bekleyen öğrenci'],['waiting','Onaylı öğrenci']]]].map(([scope,title,items])=>
        <div className="demo-block" key={scope}><h3>{title}</h3><div className="pair">
          {items.map(([role,text])=><button key={role} className="btn" onClick={()=>login('demo',{role,scope})}>{text}</button>)}
        </div></div>)}
    <small>Prova verileri sunucu kapandığında sıfırlanır. Yalnızca örnek hesap ve dosyalar kullanın.</small>
  </Dialog>
}
function SignIn(){
  const {s,login,show,busy}=useApp()
  const [mode,set]=useState(setupKey?'setup':'login'),[visible,see]=useState(false)
  const titles={login:'Giriş yap',register:'Kayıt ol',redeem:'Şifreni belirle',setup:'Yönetici hesabı oluştur'}
  const signup=['setup','register'].includes(mode)
  return <main className="auth">
    <div className="auth-art"><Brand/>
      <img className="art" alt="" src="/atolye.webp"/>
      <div><span className="course"><GraduationCap size={19}/>Görsel Programlama</span>
        <h1>Proje Atölyesi</h1><p>Takımını, teslim tarihlerini ve sunum programını tek yerden takip et.</p></div>
    </div>
    <div className="auth-side"><Brand/>
      <form className="stack gap16" key={mode} onSubmit={e=>{e.preventDefault();login(mode,{...fieldData(e),secret:setupKey||undefined})}}>
        <h1>{titles[mode]}</h1>
        {mode==='redeem'?<p>Kimliğini doğrulayan yöneticinin verdiği, 15 dakika geçerli kişisel kodu kullan.</p>:mode!=='setup'&&
          <p>{s.open?(s.friday?'Kayıt açık · Son kayıt '+when(s.friday):'Öğrenci kaydı açık · Yeni hesap oluşturup başvurabilirsin.'):s.friday?'Kayıt kapandı. Sınıf temsilcisine ulaş.':'Yönetici kurulumu tamamlandığında kayıt açılır.'}</p>}
        {signup&&<div className="pair"><label>Ad<input required name="first" maxLength={45} autoComplete="given-name"/></label>
          <label>Soyad<input required name="last" maxLength={45} autoComplete="family-name"/></label></div>}
        <label>E-posta<span className="input-icon"><Mail/><input required name="email" type="email" autoComplete="email" placeholder="E-posta adresin"/></span></label>
        {mode==='redeem'&&<label>Kişisel kod<input required name="code" autoComplete="one-time-code"/></label>}
        <label>{mode==='redeem'?'Yeni şifre':'Şifre'}<span className="input-icon"><LockKeyhole/>
          <input required minLength={10} maxLength={128} name="password" type={visible?'text':'password'} autoComplete={mode==='login'?'current-password':'new-password'} placeholder={mode==='login'?'Şifren':'En az 10 karakter'}/>
          <button type="button" aria-label={visible?'Şifreyi gizle':'Şifreyi göster'} onClick={()=>see(!visible)}>{visible?<EyeOff/>:<Eye/>}</button>
        </span></label>
        <Action disabled={busy}>{titles[mode]}<ArrowRight size={18}/></Action>
        {mode==='login'&&<button type="button" className="text-link" onClick={()=>set('redeem')}>Şifremi unuttum / Kişisel kodum var</button>}
        {mode!=='setup'&&(mode!=='login'||s.open)&&<button type="button" className="btn" onClick={()=>set(mode==='login'?'register':'login')}>{mode==='login'?'Yeni hesap oluştur':'Girişe dön'}</button>}
        {s.demo&&<button type="button" className="text-link" onClick={()=>show(<DemoRoles/>)}><FlaskConical size={16}/>Prova hesapları</button>}
      </form>
    </div>
  </main>
}
function Waiting(){
  const {s,run,refresh,logout}=useApp()
  const ok=s.me.status==='approved'
  return <div className="wait">
    <Card><div className="stack gap16">
      {ok?<ShieldCheck size={35}/>:<Clock3 size={35}/>}
      <h1>{ok?'Kaydın onaylandı.':s.me.status==='pending'?'Kaydın alındı.':'Başvurun onaylanmadı.'}</h1>
      <p>{ok?'Takımlar hazırlanıyor.':s.me.status==='pending'?'Yönetici onayı bekleniyor.':'Sınıf temsilcisine ulaş.'}</p>
      <div className="actions"><Action onClick={()=>run(refresh,'Durum güncellendi.')}><RefreshCcw size={16}/>Durumu yenile</Action>
        <button className="btn" onClick={logout}>Çıkış yap</button></div>
    </div></Card>
    {ok&&<Documents/>}
  </div>
}
function Workspace(){
  const {s,admin,go,page,logout,show,busy,mutate}=useApp()
  const [pop,setPop]=useState(null)
  const [menu,toggle]=useState(false)
  const hasOpenEval=!!s.evals?.forms?.length
  const pendingEval=!!s.evals?.forms?.some(f=>!f.submitted)
  const learner=hasOpenEval?[...learnerBase,evalNav]:learnerBase
  const ready=admin||!!s.me.idx,nav=admin?management:learner
  const active=nav.find(x=>x[0]===page)||nav[0],View=active[3]
  const unread=s.messages?.some(x=>x.unread)
  const ref=useRef()
  useEffect(()=>{
    const hide=e=>{if(!ref.current?.contains(e.target))setPop(null)}
    const esc=e=>{if(e.key==='Escape'){setPop(null);toggle(false)}}
    document.addEventListener('pointerdown',hide)
    document.addEventListener('keydown',esc)
    return()=>{document.removeEventListener('pointerdown',hide);document.removeEventListener('keydown',esc)}
  },[])
  useEffect(()=>{setPop(null);toggle(false);window.scrollTo(0,0)},[page])
  useEffect(()=>{document.title=(ready?active[1]:'Kayıt durumu')+' · Proje Atölyesi'},[ready,active])
  const navigate=id=>{setPop(null);toggle(false);go(id)}
  const navigation=ready&&<nav className={admin?'side-nav':'student-nav'} aria-label="Ana menü">
    {admin&&<><Brand/><div className="aside-label">YÖNETİM PANELİ</div></>}
    {nav.map(([id,title,Icon])=><button aria-current={active[0]===id?'page':undefined} key={id} onClick={()=>navigate(id)}>
      <Icon size={admin?19:18}/><span>{title}</span>
      {id==='oylama'&&s.voting?.current&&<i className="dot"/>}
      {id==='degerlendirme'&&pendingEval&&<i className="dot"/>}
    </button>)}
    {admin&&<div className="side-bottom"><GraduationCap/>Görsel Programlama<small>C# Windows Forms</small></div>}
  </nav>
  return <div className={admin?'admin':'learner'}>
    {admin&&<aside className={menu?'expanded':''}>{navigation}</aside>}
    {admin&&menu&&<button className="shade" aria-label="Menüyü kapat" onClick={()=>toggle(false)}/>}
    <header><div className="shell header-row">
      {admin?<div className="admin-title"><button className="iconbtn" aria-label="Menüyü aç" onClick={()=>toggle(true)}><Menu/></button><ShieldCheck size={19}/>Yönetim paneli</div>:<Brand/>}
      {!admin&&navigation}
      <div className="profile-zone" ref={ref}>
        {s.messages&&<button className="bell iconbtn" aria-label="Bildirimler" aria-expanded={pop==='bell'} onClick={()=>setPop(pop==='bell'?null:'bell')}><Bell size={21}/>{unread&&<i className="dot"/>}</button>}
        {s.messages&&<span className="separator"/>}
        <button className="profile" aria-label="Hesap menüsü" aria-expanded={pop==='user'} onClick={()=>setPop(pop==='user'?null:'user')}>
          <Person person={s.me} extra={roleFor(s.me)}/><ChevronDown size={16}/></button>
        {pop==='user'&&<div className="popover account-pop">
          <Person person={s.me}/>
          {s.demo&&<button onClick={()=>{setPop(null);show(<DemoRoles/>)}}><FlaskConical/>Prova hesabını değiştir</button>}
          <button disabled={busy} onClick={logout}><LogOut/>Çıkış yap</button>
        </div>}
        {pop==='bell'&&<div className="popover alert-pop">
          <div className="row-between"><h3>Bildirimler</h3>{unread&&<button className="text-link" onClick={()=>mutate('read',{lastId:s.messages[0].id})}>Okundu işaretle</button>}</div>
          <NewsList limit={4} compact/>{ready&&<button className="text-link" onClick={()=>navigate('duyurular')}>Tüm duyurular<ArrowRight size={16}/></button>}
        </div>}
      </div>
    </div></header>
    <main className="shell main">
      {!admin&&s.voting?.current&&active[0]!=='oylama'&&<button className="live-link" onClick={()=>navigate('oylama')}><i className="dot"/>Oylama açık<ArrowRight size={17}/></button>}
      {!admin&&pendingEval&&active[0]!=='degerlendirme'&&<button className="live-link" onClick={()=>navigate('degerlendirme')}><i className="dot"/>Değerlendirme formu açık<ArrowRight size={17}/></button>}
      {ready?<View/>:<Waiting/>}
    </main>
    <footer className="shell"><span>Proje Atölyesi · Görsel Programlama</span>
      {s.demo&&<button onClick={()=>show(<DemoRoles/>)}><FlaskConical size={14}/>Yerel prova · Hesap değiştir</button>}
      <span>Türkiye saati</span>
    </footer>
  </div>
}
function App(){
  const [s,setState]=useState(),[popup,show]=useState(null),[busy,setBusy]=useState(false)
  const [page,setPage]=useState(location.hash.slice(1)),[toast,setToast]=useState(null)
  const [offset,setOffset]=useState(0),[lost,setLost]=useState(false)
  const locked=useRef(false),timer=useRef(),seq=useRef(0),boot=useRef(true)
  function say(text,bad=false){
    clearTimeout(timer.current)
    setToast({text,bad})
    timer.current=setTimeout(()=>setToast(null),bad?6400:3400)
  }
  function go(id=''){
    if(location.hash!==('#'+id))location.hash=id
    setPage(id)
    show(null)
  }
  async function refresh(init=false){
    const request=++seq.current
    try{
      let result
      if(init) {
        const config=await api('config')
        if(config.firstVisit && !setupKey)await api('demo',{role:'captain',scope:'studio'})
        if(setupKey && boot.current)result=config
        boot.current=false
      }
      if(!result) {
        try{result=await api('state')}
        catch(err){if(err.status!==401)throw err;result=await api('config')}
      }
      if(request===seq.current) {
        setOffset(result.now-Date.now())
        setLost(false)
        if(!result.me && s?.me)show(null)
        setState(result)
      }
      return result
    }catch(err){if(request===seq.current)setLost(true);throw err}
  }
  useEffect(()=>{
    refresh(true).catch(()=>{})
    const route=()=>{show(null);setPage(location.hash.slice(1))}
    window.addEventListener('hashchange',route)
    return()=>window.removeEventListener('hashchange',route)
  },[])
  useEffect(()=>{
    const sync=()=>{if(!locked.current && !document.hidden && s?.me) refresh().catch(()=>{})}
    const timer=setInterval(sync,s?.voting?.current?2500:5500)
    document.addEventListener('visibilitychange',sync);window.addEventListener('online',sync)
    return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',sync);window.removeEventListener('online',sync)}
  },[s?.me?.id,!!s?.voting?.current,s?.demo])
  async function run(fn,message){
    if(locked.current)return
    locked.current=true;setBusy(true)
    try {
      const result=await fn()
      if(message)say(message)
      return result??true
    } catch(error) {
      say(error.status || error.message!=='Failed to fetch'?error.message:'Bağlantı kesildi. İşlemin durumunu kontrol edin.',true)
      if(!error.status || [401,409].includes(error.status))await refresh().catch(()=>{})
    }finally{locked.current=false;setBusy(false)}
  }
  function mutate(action,data={},message,after) {
    return run(async()=>{
      const result=await api(action,data)
      const next=await refresh()
      show(null)
      if(after) after(result,next)
      return result
    },message)
  }
  const login=(action,data)=>mutate(action,data,null,()=>go())
  const logout=()=>login('logout')
  const close=()=>{if(!locked.current)show(null)}
  const admin=s?.me && s.me.role!=='student'
  return <AppContext.Provider value={{s,offset,admin,page,go,run,mutate,refresh,show,close,login,logout,busy,say}}>
    {lost&&<button className="offline" onClick={()=>refresh(!s).catch(()=>{})}><CloudOff size={16}/>Bağlantı kurulamadı. Yeniden dene</button>}
    {s?(s.me?<Workspace key={s.me.id+s.demo}/>:<SignIn/>):<Spinner/>}
    {popup}
    {toast&&<div className={'toast '+(toast.bad?'error':'')} role={toast.bad?'alert':'status'}>{toast.bad?<AlertCircle/>:<CheckCircle2/>}{toast.text}
      <button aria-label="Bildirimi kapat" onClick={()=>setToast(null)}><X size={17}/></button></div>}
  </AppContext.Provider>
}
createRoot(document.getElementById('root')).render(<App/>)
