import React,{useState} from 'react'
import {GraduationCap,ArrowRight,CalendarDays,Clock3,FileText,CheckCircle2,ChevronRight,Download,
  FolderOpen,Presentation,UsersRound,Crown,Megaphone,Send,CalendarClock,BookOpen,Timer as TimerIcon,
  CircleDashed,AlertCircle,PenLine,BellRing,Paperclip,Info,ArrowUpRight,CheckCheck} from 'lucide-react'
import {useApp,Action,Badge,Card,PageTitle,Dialog,Notice,Empty,LinkButton,Person,TeamSelect,Timer,useNow,dayLabel,when,date,time,labels,fieldData,code,formatFor} from './common'
import {api,saveResponse} from './api'
import {FileDetails,Upload,deliveryInfo} from './files'

function DocIcon({word}) {
  return <svg className="doc-icon" viewBox="0 0 32 36" aria-hidden="true">
    <path fill={word?'#daeaff':'#ffe2e4'} d="M7 1h12l9 9v21q0 4-4 4H7q-4 0-4-4V5Q3 1 7 1"/>
    <path fill={word?'#85b8fb':'#ff999d'} d="M19 1v6q0 3 3 3h6Z"/>
    <rect x="1" y="15" width={word?22:28} height="16" rx="3" fill={word?'#347ae5':'#ee515b'}/>
    <text x={word?12:15} y={word?27.5:26.8} textAnchor="middle" fontFamily="Arial, sans-serif" fontSize={word?13:10} fontWeight="bold" fill="white">{word?'W':'PDF'}</text>
  </svg>
}
export function Documents(){
  const {s,run,show,close}=useApp()
  function click(doc){
    if(!doc.ready) return show(<Dialog title={doc.title}><div className="stack gap16">
      <Notice>Bu belgenin onaylı kopyası henüz eklenmedi. Eklendiğinde buradan indirebilirsin.</Notice>
      <small>{doc.name}</small><button className="btn" onClick={close}>Kapat</button></div></Dialog>)
    run(async()=>saveResponse(await api('document',{id:doc.id})))
  }
  return <Card title="Belgeler" icon={FolderOpen} className="documents">
    <div className="doc-list">{s.docs.map(doc=>{
      const word=doc.name.endsWith('docx')
      return <button key={doc.id} className="doc-row" title={doc.ready?'İndir':'Onaylı kopya henüz eklenmedi'} onClick={()=>click(doc)}>
        <DocIcon word={word}/><span>{doc.title}</span><small>{word?'DOCX':'PDF'}</small>
        {doc.ready?<Download size={17} aria-label="İndir"/>:<Info size={17} aria-label="Henüz eklenmedi"/>}
      </button>
    })}</div>
  </Card>
}
export function Presentations({full=false}){
  const {s,show}=useApp()
  const active=s.liveTalk?.active||null
  const done=new Set(s.liveTalk?.done||[])
  const slots=full?s.plan:s.plan.filter(x=>x.idx)
  const activeTeam=active&&s.teams.find(t=>t.idx===active.idx)
  return <Card title="Sunum sırası" icon={Presentation} className="presentations"
    tools={!full && s.plan.length>0 && <button aria-label="Programı aç" className="iconbtn" onClick={()=>show(<Dialog title="Sunum programı"><Presentations full/></Dialog>)}><ArrowUpRight size={18}/></button>}>
    {s.talk&&<div className="talk-date"><CalendarDays size={15}/>{dayLabel(s.talk)} · {time(s.talk)}{s.plan.length?' – '+time(s.plan.at(-1).end):''}</div>}
    {active&&<div className="live-link"><i className="dot"/>Şu anda sunumda: {code(active.idx)}{activeTeam?' · '+activeTeam.name:''} · <Timer end={active.ends} seconds/></div>}
    {slots.length?slots.map((r,i)=>{
      const mine=r.idx===s.me.idx&&r.idx,team=s.teams.find(t=>t.idx===r.idx)
      const isNow=!!(r.idx&&active?.idx===r.idx),isDone=!!(r.idx&&done.has(r.idx))
      return <div key={i} className={'program-row '+(mine?'mine':'')+(isNow?' now':'')}>
        <span className="slot-time">{time(r.start)}{full?' – '+time(r.end):''}</span>
        <span>{team?<>{code(r.idx)} · {team.name}{full&&team.title&&<small>{team.title}</small>}</>:r.label}</span>
        {isNow?<Badge tone="violet">Sunumda</Badge>:mine?<Badge tone="violet">Takımın</Badge>:isDone?<CheckCircle2 size={16}/>:null}
      </div>
    }):<Empty>Sunum sırası henüz açıklanmadı.</Empty>}
  </Card>
}
const newsIcons={calendar:CalendarClock,news:Megaphone,review:FileText,reminder:BellRing,storage:AlertCircle}
function NewsItem({m,full=false,compact=false}){
  const {show,admin}=useApp()
  const Icon=newsIcons[m.category]||Megaphone
  const content=<>
    {!compact&&<span className={'news-icon '+m.category}><Icon size={19}/></span>}
    <span className="news-body"><span className="news-title"><b>{m.title}</b>{m.unread&&<i className="dot"/>}</span>
      <span className="news-meta">{m.first?m.first+' '+m.last:'Proje Atölyesi'} · {when(m.created)}{admin&&' · '+code(m.idx)}</span>
      {full&&<span className="message-text">{m.body}</span>}
    </span>
    {!full&&<ChevronRight size={17}/>}
  </>
  return full?<div className="news-row">{content}</div>:<button className="news-row" onClick={()=>show(<Dialog title="Duyuru"><NewsItem m={m} full/></Dialog>)}>{content}</button>
}
export function NewsList({limit,compact=false}){
  const {s}=useApp()
  return s.messages.length?s.messages.slice(0,limit).map(m=><NewsItem compact={compact} m={m} key={m.id} full={!limit}/>):<Empty icon={Megaphone}>Henüz duyuru yok.</Empty>
}
function Announcement(){
  const {s,mutate}=useApp()
  const [requestId]=useState(()=>crypto.randomUUID())
  return <Dialog title="Yeni duyuru"><form className="stack gap16" onSubmit={e=>{
    e.preventDefault()
    const p=fieldData(e)
    mutate('announce',{...p,idx:Number(p.idx),requestId},'Duyuru yayımlandı.')
  }}>
    <label>Alıcılar<TeamSelect all teams={s.published?s.teams:[]}/></label>
    <label>Başlık<input required maxLength={110} name="title"/></label>
    <label>Duyuru metni<textarea required rows={5} maxLength={2000} name="body"/></label>
    <Action><Send size={17}/>Duyuruyu yayımla</Action>
  </form></Dialog>
}
export function News(){
  const {s,admin,show,mutate}=useApp()
  return <div className="narrow">
    <PageTitle title="Duyurular" desc={admin?'Tüm sınıfa veya belirli bir takıma duyuru gönderin.':'Sınıf ve takım duyuruların, teslim hatırlatmaların.'}>
      {admin&&<Action onClick={()=>show(<Announcement/>)}><Megaphone size={17}/>Yeni duyuru</Action>}
    </PageTitle>
    <Card title="Bildirimler" icon={BellRing} tools={s.messages.some(m=>m.unread)&&<button className="text-link" onClick={()=>mutate('read',{lastId:s.messages[0].id})}><CheckCheck size={16}/>Tümünü okundu işaretle</button>}>
      <NewsList/>
    </Card>
  </div>
}
function Tile({at}) {
  return <span className="date-tile">{at?<><b>{date(at,{day:'2-digit'})}</b><small>{date(at,{month:'short'}).toLocaleUpperCase('tr-TR')}</small></>:<CalendarDays size={20}/>}</span>
}
function Timeline({items,next}) {
  const {go,show}=useApp()
  return <Card title="Teslim takvimi" icon={CalendarDays} className="timeline" tools={<LinkButton onClick={()=>go('teslimler')}>Tümünü gör</LinkButton>}>
    {items.map(w=>{
      const active=next===w,status=w.correct?'Düzeltme':w.file?'Teslim edildi':w.phase==='closed'?'Eksik':active?'Sıradaki':'Bekliyor'
      const tone=w.correct?'amber':w.file?'green':w.phase==='closed'?'red':active?'violet':''
      return <button className={'timeline-row '+(active?'next':'')} key={w.kind} onClick={()=>show(<FileDetails idx={w.idx} kind={w.kind}/>)}>
        <Tile at={w.closes}/>
        <span className="timeline-text"><b>{labels[w.kind]}</b><span className="detail-line">
          {w.closes?<><Clock3 size={14}/>{time(w.closes)}<i/> </>:<>Henüz açıklanmadı · </>}{formatFor(w.kind)}
        </span></span>
        <Badge icon={w.file&&!w.correct?CheckCircle2:active?Clock3:w.correct?AlertCircle:CircleDashed} tone={tone}>{status}</Badge>
        <ChevronRight size={18}/>
      </button>
    })}
  </Card>
}

export function Dashboard(){
  const {s,show,go}=useApp(),me=s.me,team=s.teams.find(t=>t.idx===me.idx)
  const items=s.windows.map(w=>deliveryInfo(s,w))
  const next=items.filter(w=>(!w.file||w.correct)&&['open','soon'].includes(w.phase)).sort((a,b)=>a.closes-b.closes)[0]
  const voting=s.voting.current
  const upload=next?.open&&me.captain
  const chooseTitle=!team.title&&me.captain
  const act=()=>voting?go('oylama'):chooseTitle?go('takimim'):upload?show(<Upload w={next}/>):go('teslimler')
  return <>
    <section className="hero">
      <div className="hero-copy">
        <div className="course"><GraduationCap size={19}/>Görsel Programlama<span/>{code(me.idx)} · {team.name}</div>
        <h1>Merhaba, {me.first}! <span className="wave">👋</span></h1>
        <p>{voting?'Şu anda bir proje oylamaya açık.':chooseTitle?'İlk adım olarak takımının proje adını kaydet.':next?
          <>{next.correct?'Düzeltme için ':''}<strong>{labels[next.kind]}</strong> teslimine {next.closes>s.now?<><strong><Timer end={next.closes} suffix=""/></strong> kaldı.</>:'geç yükleme yapılabilir.'}</>:
          items.every(i=>i.file)?'Tüm dosyalar teslim edildi. İnceleme durumunu kontrol edebilirsin.':'Takımının teslim durumunu kontrol edebilirsin.'}</p>
        <button className="btn primary" onClick={act}>{voting?'Oylamaya git':chooseTitle?'Proje adını gir':upload?'Teslim yap':'Teslimlere git'}<ArrowRight size={18}/></button>
      </div>
      <div className="hero-shapes" aria-hidden="true"><div/><span/><i/></div>
      <img className="art" src="/atolye.webp" alt="" fetchPriority="high"/>
    </section>
    <div className="board">
      <div className="stack">
        <Timeline items={items} next={next}/>
        <Card title="Duyurular" icon={Megaphone} tools={<LinkButton onClick={()=>go('duyurular')}>Tümünü gör</LinkButton>}>
          <NewsList limit={3}/>
        </Card>
      </div>
      <div className="stack">
        <Documents/>
        <Presentations/>
      </div>
    </div>
  </>
}
export function EditTitle({team}) {
  const {mutate}=useApp()
  return <Dialog title={code(team.idx)+' · Proje adı'}><form className="stack gap16" onSubmit={e=>{e.preventDefault();mutate('title',{idx:team.idx,title:fieldData(e).title},'Proje adı kaydedildi.')}}>
    <label>Proje adı<input name="title" defaultValue={team.title} required maxLength={90}/></label>
    <Action>Kaydet</Action>
  </form></Dialog>
}
export function Team(){
  const {s,show}=useApp(),team=s.teams.find(t=>t.idx===s.me.idx)
  return <>
    <PageTitle title="Takımım" desc="Görsel Programlama · C# Windows Forms"/>
    <div className="board">
      <Card icon={UsersRound} title={code(team.idx)+' · '+team.name} tools={<Badge tone="violet">{s.members.length} üye</Badge>}>
        {s.members.map(m=><div key={m.id} className="row-between list-row"><Person person={m}/>{m.captain?<Badge icon={Crown} tone="amber">Kaptan</Badge>:m.id===s.me.id&&<Badge>Sen</Badge>}</div>)}
      </Card>
      <div className="stack">
        <Card icon={BookOpen} title="Projemiz"><h3>{team.title||'Proje adı bekleniyor'}</h3>
          <p className="spaced">{when(s.start)} – {when(s.end)}</p>
          {!!s.me.captain&&!s.voting.published&&<button className="btn" onClick={()=>show(<EditTitle team={team}/>)}><PenLine size={16}/>Proje adını düzenle</button>}
        </Card><Presentations/>
      </div>
    </div>
  </>
}
