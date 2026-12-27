import React,{useEffect,useMemo,useState} from 'react'
import {UserRoundCheck,UsersRound,CalendarDays,FolderOpen,HardDrive,Clock3,CheckCircle2,AlertCircle,UserPlus,KeyRound,Search,
  Check,X,Crown,Save,Send,GripVertical,ListChecks,Plus,Trash2,PenLine,Copy,ArrowRight,CalendarClock,Lock,Megaphone,
  CircleDashed,BellRing,ShieldCheck,Info} from 'lucide-react'
import {useApp,Action,Badge,Card,PageTitle,Dialog,Notice,Empty,Confirm,Person,TeamSelect,when,code,full,labels,fieldData,
  inputTime,parseTime,date} from './common'
import {api} from './api'
import {Documents,EditTitle} from './student'
import {deliveryInfo,kindList} from './files'

const statusText={pending:'Onay bekliyor',approved:'Onaylı',rejected:'Reddedildi'}
const statusTone={pending:'amber',approved:'green',rejected:'red'}
const TEAM_COUNT=4

function Stat({icon:Icon,label,value,note,tone='',onClick}){
  return <button className={'stat '+tone} onClick={onClick}>
    <span className="stat-icon"><Icon size={21}/></span>
    <span><small>{label}</small><b>{value}</b>{note&&<em>{note}</em>}</span>
    <ArrowRight size={17}/>
  </button>
}
export function Overview(){
  const {s,go,mutate,show,say}=useApp()
  const students=s.students,approved=students.filter(x=>x.status==='approved'),pending=students.filter(x=>x.status==='pending')
  const items=s.published?s.windows.map(w=>deliveryInfo(s,w)):[]
  const missing=items.filter(i=>!i.file&&i.phase==='closed').length
  const waiting=items.filter(i=>i.file&&!i.review).length
  const corrections=items.filter(i=>i.correct).length
  const readyCount=approved.length>=TEAM_COUNT
  function makeAdminLink(){
    mutate('adminLink',{},null,r=>{
      if(r.alreadySet) return say('İkinci yönetici zaten kurulu.')
      const url=location.origin+'/#kurulum='+r.secret
      show(<Dialog title="2. Yönetici (Hoca) kurulum bağlantısı">
        <div className="stack gap16">
          <p>Bu bağlantıyı ders sorumlusuna iletin. Bağlantıyı açıp kendi e-postası ve şifresiyle yönetici hesabını oluşturabilir (24 saat geçerli, tek kullanımlık):</p>
          <div className="code-box"><code style={{fontSize:'0.82rem',wordBreak:'break-all'}}>{url}</code>
            <button className="iconbtn" aria-label="Bağlantıyı kopyala" onClick={()=>navigator.clipboard?.writeText(url).then(()=>say('Bağlantı kopyalandı.'))}><Copy size={18}/></button></div>
        </div>
      </Dialog>)
    })
  }
  const steps=[
    [s.admins.length===2,'Yönetici hesapları',s.admins.map(a=>full(a)).join(' · ')+(s.admins.length<2?' (2. yönetici isteğe bağlı)':''),'ogrenciler'],
    [!!s.friday,'Kayıt kapanışı seçildi',s.friday?when(s.friday):'Öğrenciler bölümünden cuma gününü seçin.','ogrenciler'],
    [!pending.length,'Bekleyen başvurular incelendi',pending.length?pending.length+' başvuru bekliyor.':'Bekleyen başvuru yok.','ogrenciler'],
    [readyCount,'Onaylı öğrenciler hazır',approved.length+' onaylı öğrenci · 4 takım','ogrenciler'],
    [!!s.published,'Takımlar yayımlandı',s.published?when(s.published):'Taslağı kontrol edip yayımlayın.','takimlar'],
    [s.slots.every(x=>x.opens&&x.closes),'Teslim tarihleri girildi',s.slots.filter(x=>x.closes).length+' / 3 teslim tarihi','takvim'],
    [!!s.plan?.length,'Sunum programı hazırlandı',s.plan?.length?when(s.plan[0].start):'Takımlar yayımlandıktan sonra hazırlanır.','sunum']
  ]
  return <>
    <PageTitle title={'Hoş geldiniz, '+s.me.first} desc="Kayıt, takım, teslim ve sunum sürecinin özeti.">
      {!s.demo&&s.admins.length<2&&<button className="btn" onClick={makeAdminLink}><KeyRound size={16}/>2. yönetici (Hoca) linki üret</button>}
    </PageTitle>
    <div className="stats">
      <Stat icon={UserRoundCheck} label="Bekleyen başvuru" value={pending.length} note={approved.length+' onaylı öğrenci'} tone={pending.length?'amber':''} onClick={()=>go('ogrenciler')}/>
      <Stat icon={UsersRound} label="Takımlar" value={s.teams.length} note={s.published?'Yayımlandı · 4 takım':'Taslak · 4 takım'} onClick={()=>go('takimlar')}/>
      <Stat icon={FolderOpen} label="Eksik teslim" value={missing} note={waiting+' inceleme · '+corrections+' düzeltme'} tone={missing?'red':''} onClick={()=>go('teslimler')}/>
      <Stat icon={HardDrive} label="Depolama" value={'%'+Math.floor(s.capacity.pct)} note={s.capacity.level?'Eşik aşıldı':'Normal'} tone={s.capacity.level>=95?'red':s.capacity.level?'amber':''} onClick={()=>go('depolama')}/>
    </div>
    <div className="board">
      <Card title="Kontrol adımları" icon={ListChecks}>
        {steps.map(([ok,title,note,page])=><button key={title} className="check-step" onClick={()=>go(page)}>
          {ok?<CheckCircle2 className="ok" size={20}/>:<CircleDashed size={20}/>}
          <span><b>{title}</b><small>{note}</small></span><ArrowRight size={16}/>
        </button>)}
      </Card>
      <div className="stack">
        <Card title="Yöneticiler" icon={ShieldCheck}>
          {s.admins.map(a=><div key={a.email} className="list-row row-between wrap">
            <Person person={a} extra={(a.role==='rep'?'Sınıf temsilcisi':'Ders sorumlusu')+' · '+a.email}/>
            {a.id&&a.id!==s.me.id&&<button className="btn small" onClick={()=>show(<IssueCode person={a}/>)}><KeyRound size={15}/>Şifre kodu</button>}
          </div>)}
          {!s.demo&&s.admins.length<2&&<button className="btn" onClick={makeAdminLink}><KeyRound size={16}/>2. yönetici (Hoca) kurulum linki üret</button>}
        </Card>
        <Card title="Kayıt durumu" icon={Clock3}>
          <p className="spaced">{s.open?<>Kayıt açık. <b>{when(s.friday)}</b> tarihinde kendiliğinden kapanır.</>:s.friday?<>Genel kayıt kapalı ({when(s.friday)}). Geç kalan öğrenciyi yayımdan önce elle ekleyebilirsiniz.</>:'Kayıt tarihi henüz seçilmedi.'}</p>
          {pending.slice(0,4).map(p=><div key={p.id} className="list-row"><Person person={p} extra={p.email+' · '+when(p.created)}/></div>)}
          {pending.length>4&&<small className="muted">+{pending.length-4} başvuru daha</small>}
        </Card>
        <Documents/>
      </div>
    </div>
  </>
}

function CodeDialog({person,result}){
  const {close,say}=useApp()
  return <Dialog title="Kişisel kod">
    <div className="stack gap16">
      <p><b>{full(person)}</b> · {person.email}</p>
      <div className="code-box"><code>{result.code}</code>
        <button className="iconbtn" aria-label="Kodu kopyala" onClick={()=>navigator.clipboard?.writeText(result.code).then(()=>say('Kod kopyalandı.'))}><Copy size={18}/></button></div>
      <Notice tone="amber">Kod yalnız bir kez gösterilir ve {when(result.expires)} saatine kadar geçerlidir. Öğrenciye bilinen bir kanaldan kendiniz iletin. Öğrenci giriş ekranındaki “Kişisel kodum var” bağlantısıyla şifresini belirler.</Notice>
      <button className="btn" onClick={close}>Kapattım</button>
    </div>
  </Dialog>
}
function IssueCode({person}){
  const {mutate,show}=useApp()
  const [ok,set]=useState(false)
  return <Dialog title="Kişisel kod üret">
    <div className="stack gap16">
      <Person person={person}/>
      <Notice>Yeni kod önceki kodu geçersiz kılar. Kod kullanılınca öğrencinin açık oturumları kapanır.</Notice>
      <label className="check-row"><input type="checkbox" checked={ok} onChange={e=>set(e.target.checked)}/>
        <span>Öğrencinin kimliğini sınıfta veya bilinen bir kanaldan doğruladım.</span></label>
      <Action disabled={!ok} onClick={()=>mutate('code',{id:person.id,confirm:true},null,r=>show(<CodeDialog person={person} result={r}/>))}><KeyRound size={17}/>Kod üret</Action>
    </div>
  </Dialog>
}
function ManualAdd(){
  const {s,mutate,show}=useApp()
  const smallest=s.published?[...s.teams].sort((a,b)=>a.users.length-b.users.length||a.idx-b.idx)[0]?.idx||1:1
  return <Dialog title="Öğrenciyi elle ekle">
    <form className="stack gap16" onSubmit={e=>{
      e.preventDefault()
      const p=fieldData(e)
      mutate('manual',{first:p.first,last:p.last,email:p.email,idx:s.published?Number(p.idx):undefined,confirm:p.confirm==='on',revision:s.revision},'Öğrenci eklendi.',
        r=>show(<CodeDialog person={{first:p.first,last:p.last,email:p.email.trim().toLowerCase()}} result={r}/>))
    }}>
      <Notice>Bu işlem genel kaydı açmaz. Hesap onaylı olarak eklenir{s.published?' ve seçtiğiniz takıma doğrudan yerleştirilir':''}; ilk şifre için kişisel kod üretilir.</Notice>
      <div className="pair"><label>Ad<input name="first" required maxLength={45}/></label><label>Soyad<input name="last" required maxLength={45}/></label></div>
      <label>E-posta<input name="email" type="email" required/></label>
      {s.published&&<label>Ekleneceği takım<select name="idx" defaultValue={smallest}>
        {s.teams.map(t=><option key={t.idx} value={t.idx}>{code(t.idx)} · {t.name} ({t.users.length} kişi)</option>)}
      </select></label>}
      <label className="check-row"><input type="checkbox" name="confirm" required/><span>Öğrencinin kimliğini doğruladım.</span></label>
      <Action><UserPlus size={17}/>Ekle ve kod üret</Action>
    </form>
  </Dialog>
}
function Registration(){
  const {s,mutate}=useApp()
  const day=s.friday?new Date(s.friday+10800000).toISOString().slice(0,10):''
  return <Card title="Öğrenci kaydı ve kapanış" icon={CalendarClock}>
    <form className="stack gap12" onSubmit={e=>{e.preventDefault();mutate('registration',{day:fieldData(e).day,revision:s.revision},'Kayıt ayarı güncellendi.')}}>
      <p className="spaced">Öğrenciler giriş ekranındaki <b>“Yeni hesap oluştur”</b> düğmesinden kayıt olur. Tarih seçerseniz o gün <b>23.00</b>’te otomatik kapanır; boş bırakırsanız sürekli açık kalır. {s.open?<Badge tone="green">Kayıt açık</Badge>:<Badge tone="red">Kayıt kapalı</Badge>}</p>
      <div className="inline-form">
        <label>Son kayıt günü (isteğe bağlı)<input type="date" name="day" defaultValue={day} key={day}/></label>
        <Action><Save size={17}/>Kaydet</Action>
        {s.friday&&<button type="button" className="btn" onClick={()=>mutate('registration',{day:'',revision:s.revision},'Süre sınırı kaldırıldı, kayıt açık.')}>Süresiz aç</button>}
      </div>
    </form>
  </Card>
}
export function Students(){
  const {s,show,mutate}=useApp()
  const [q,setQ]=useState(''),[status,setStatus]=useState('all'),[pickTeam,setPickTeam]=useState({})
  const resultsLocked=!!s.voting?.published
  const smallest=s.published?[...s.teams].sort((a,b)=>a.users.length-b.users.length||a.idx-b.idx)[0]?.idx||1:1
  const pending=s.students.filter(x=>x.status==='pending')
  const counts={all:s.students.length,approved:0,pending:0,rejected:0}
  s.students.forEach(x=>counts[x.status]++)
  const term=q.trim().toLocaleLowerCase('tr-TR')
  const list=s.students.filter(x=>(status==='all'||x.status===status)&&(!term||(full(x)+' '+x.email).toLocaleLowerCase('tr-TR').includes(term)))
  const decide=(p,st)=>{
    const idx=s.published&&st==='approved'?Number(pickTeam[p.id]||smallest):undefined
    mutate('decision',{id:p.id,status:st,idx,revision:s.revision},st==='approved'?full(p)+' onaylandı'+(idx?' ve '+code(idx)+' takımına eklendi.':'.'):'Başvuru reddedildi.')
  }
  const remove=p=>show(<Confirm title="Öğrenciyi sil" accept="Kalıcı olarak sil"
    onAccept={()=>mutate('removeStudent',{id:p.id,confirm:true,revision:s.revision},full(p)+' silindi.')}>
    <Notice tone="red"><b>{full(p)}</b> ({p.email}) kaydı tamamen silinecek. Bu işlem geri alınamaz.</Notice>
  </Confirm>)
  return <>
    <PageTitle title="Öğrenciler" desc="Başvuruları onaylayın, geç kalanları istediğiniz takıma ekleyin ve kişisel kod üretin.">
      {!resultsLocked&&<Action onClick={()=>show(<ManualAdd/>)}><UserPlus size={17}/>Elle ekle</Action>}
    </PageTitle>
    <div className="board">
      <Card title="Bekleyen başvurular" icon={Clock3} tools={<Badge tone={pending.length?'amber':''}>{pending.length}</Badge>}>
        {pending.length?pending.map(p=><div key={p.id} className="list-row row-between wrap gap8">
          <Person person={p} extra={p.email+' · '+when(p.created)}/>
          {resultsLocked?<Badge>Sonuçlar açıklandı</Badge>:<div className="actions">
            {s.published&&<select aria-label={full(p)+' için takım'} value={pickTeam[p.id]||smallest}
              onChange={e=>setPickTeam(prev=>({...prev,[p.id]:Number(e.target.value)}))}>
              {s.teams.map(t=><option key={t.idx} value={t.idx}>{code(t.idx)} · {t.name} ({t.users.length})</option>)}
            </select>}
            <button className="btn small" onClick={()=>decide(p,'rejected')}><X size={15}/>Reddet</button>
            <Action className="small" onClick={()=>decide(p,'approved')}><Check size={15}/>{s.published?'Onayla ve takıma ekle':'Onayla'}</Action>
          </div>}
        </div>):<Empty icon={CheckCircle2}>Bekleyen başvuru yok. {s.open?'Kayıt açık; yeni başvurular burada görünür.':'Geç kalan öğrenciyi “Elle ekle” ile doğrudan takıma ekleyebilirsiniz.'}</Empty>}
        <small className="muted">Aynı adı taşıyan kişiler otomatik birleştirilmez. Adı ve e-postayı birlikte kontrol edin.</small>
      </Card>
      <Registration/>
    </div>
    <Card title="Sınıf listesi" icon={UserRoundCheck} className="table-card">
      <div className="toolbar">
        <label className="search"><Search size={17}/><input placeholder="Ad veya e-posta ara" value={q} onChange={e=>setQ(e.target.value)} aria-label="Öğrenci ara"/></label>
        <div className="chips">{['all','approved','pending','rejected'].map(k=><button key={k} aria-selected={status===k} onClick={()=>setStatus(k)}>
          {k==='all'?'Tümü':statusText[k]}<span>{counts[k]}</span></button>)}</div>
      </div>
      {list.length?<div className="table-wrap"><table className="table">
        <thead><tr><th>Öğrenci</th><th>Durum</th><th>Takım</th><th>Başvuru</th><th/></tr></thead>
        <tbody>{list.map(p=>{
          const team=s.teams.find(t=>t.idx===p.idx)
          return <tr key={p.id}>
            <td><Person person={p}/></td>
            <td><Badge tone={statusTone[p.status]}>{statusText[p.status]}</Badge></td>
            <td>{s.published&&p.status==='approved'&&!resultsLocked?
              <div className="row-wrap">
                <select aria-label={full(p)+' takımı'} value={p.idx||''} onChange={e=>mutate('assign',{id:p.id,idx:Number(e.target.value),revision:s.revision},full(p)+' takımı güncellendi.')}>
                  {!p.idx&&<option value="">Takım seçin</option>}
                  {s.teams.map(t=><option key={t.idx} value={t.idx}>{code(t.idx)} · {t.name}</option>)}
                </select>
                {team?.captain===p.id&&<Crown className="crown" size={14} aria-label="Kaptan"/>}
              </div>:
              team?<>{code(team.idx)}{team.captain===p.id&&<Crown className="crown" size={14} aria-label="Kaptan"/>}</>:<span className="muted">—</span>}</td>
            <td className="nowrap">{when(p.created)}</td>
            <td className="right"><div className="actions" style={{justifyContent:'flex-end'}}>
              {p.status!=='rejected'&&<button className="btn small" onClick={()=>show(<IssueCode person={p}/>)}><KeyRound size={15}/>Kod</button>}
              {!resultsLocked&&<button className="iconbtn" title="Öğrenciyi sil" aria-label={full(p)+' sil'} onClick={()=>remove(p)}><Trash2 size={16}/></button>}
            </div></td>
          </tr>
        })}</tbody>
      </table></div>:<Empty icon={Search}>Aramaya uyan öğrenci yok.</Empty>}
    </Card>
  </>
}

// ---------- Takım taslağı ----------
const blank=i=>({idx:i+1,name:'Takım '+(i+1),captain:null,users:[]})
function fromServer(teams){return teams.map(t=>({idx:t.idx,name:t.name,captain:t.captain??null,users:[...t.users]}))}
function problems(teams,approved,pending){
  const n=approved.length,list=[]
  const placed=new Map()
  teams.forEach(t=>t.users.forEach(u=>placed.set(u,(placed.get(u)||0)+1)))
  const free=approved.filter(p=>!placed.has(p.id))
  if(n<TEAM_COUNT) list.push(`Yayım için en az 4 onaylı öğrenci gerekiyor. Şu an ${n} onaylı öğrenci var.`)
  if(teams.length!==TEAM_COUNT) list.push(`4 takım gerekiyor. Taslakta ${teams.length} takım var.`)
  if(free.length) list.push(`${free.length} onaylı öğrenci bir takıma atanmadı: `+free.slice(0,4).map(full).join(', ')+(free.length>4?'…':''))
  for(const t of teams) {
    if(!t.name.trim()) list.push(code(t.idx)+' için takım adı girin.')
    if(!t.users.length) list.push(code(t.idx)+' boş bırakılamaz.')
    else if(!t.captain||!t.users.includes(t.captain)) list.push(code(t.idx)+' için üyelerden bir kaptan seçin.')
  }
  return {list,free,warnings:pending.length?[pending.length+' başvuru onay bekliyor. İsterseniz Öğrenciler bölümünden onaylayıp takıma dahil edebilirsiniz.']:[]}
}
function Chip({p,teams,onMove,captain,onCaptain}){
  const team=teams.find(t=>t.users.includes(p.id))
  return <div className="chip-person" draggable onDragStart={e=>{e.dataTransfer.setData('text/plain',String(p.id));e.dataTransfer.effectAllowed='move'}}>
    <GripVertical size={15} className="grip" aria-hidden="true"/>
    <span className="grow"><b>{full(p)}{captain&&<Crown className="crown" size={13} aria-label="Kaptan"/>}</b><small>{p.email}</small></span>
    {team&&!captain&&onCaptain&&<button type="button" className="iconbtn" title="Kaptan yap" aria-label={full(p)+' kaptan yap'} onClick={()=>onCaptain(team.idx,p.id)}><Crown size={14}/></button>}
    <select aria-label={full(p)+' için takım'} value={team?.idx||0} onChange={e=>onMove([p.id],Number(e.target.value))}>
      <option value="0">Atanmadı</option>
      {teams.map(t=><option key={t.idx} value={t.idx}>{code(t.idx)}</option>)}
    </select>
  </div>
}
function Drop({idx,onMove,children,className=''}){
  const [over,setOver]=useState(false)
  return <div className={className+(over?' over':'')} onDragOver={e=>{e.preventDefault();setOver(true)}} onDragLeave={()=>setOver(false)}
    onDrop={e=>{e.preventDefault();setOver(false);const id=Number(e.dataTransfer.getData('text/plain'));if(id)onMove([id],idx)}}>{children}</div>
}
function DragView({teams,people,free,move,update}){
  return <div className="drag-board">
    <Drop idx={0} onMove={move} className="drop pool">
      <div className="drop-head"><b>Atanmamış</b><Badge>{free.length}</Badge></div>
      {free.length?free.map(p=><Chip key={p.id} p={p} teams={teams} onMove={move}/>):<small className="muted">Herkes bir takıma atandı.</small>}
    </Drop>
    {teams.map(t=><Drop key={t.idx} idx={t.idx} onMove={move} className="drop">
      <div className="drop-head"><b>{code(t.idx)} · {t.name}</b><Badge tone="violet">{t.users.length} kişi</Badge></div>
      <select aria-label={code(t.idx)+' kaptanı'} value={t.captain||''} onChange={e=>update(t.idx,{captain:Number(e.target.value)||null})}>
        <option value="">👑 Kaptan seçin…</option>
        {t.users.map(id=>people.get(id)).filter(Boolean).map(p=><option key={p.id} value={p.id}>👑 {full(p)}</option>)}
      </select>
      {t.users.map(id=>people.get(id)).filter(Boolean).map(p=><Chip key={p.id} p={p} teams={teams} onMove={move} captain={t.captain===p.id} onCaptain={(idx,uid)=>update(idx,{captain:uid})}/>)}
      {!t.users.length&&<small className="muted">Öğrenciyi buraya sürükleyin veya listeden takım seçin.</small>}
    </Drop>)}
  </div>
}
function TableView({teams,approved,move,update}){
  const [q,setQ]=useState(''),[sel,setSel]=useState([]),[target,setTarget]=useState(1)
  const term=q.trim().toLocaleLowerCase('tr-TR')
  const list=approved.filter(p=>!term||(full(p)+' '+p.email).toLocaleLowerCase('tr-TR').includes(term))
  const teamOf=id=>teams.find(t=>t.users.includes(id))
  const all=list.length>0&&list.every(p=>sel.includes(p.id))
  return <div className="stack gap12">
    <div className="toolbar">
      <label className="search"><Search size={17}/><input placeholder="Ad veya e-posta ara" value={q} onChange={e=>setQ(e.target.value)} aria-label="Öğrenci ara"/></label>
      <div className="inline-form">
        <select aria-label="Hedef takım" value={target} onChange={e=>setTarget(Number(e.target.value))}>
          <option value="0">Atamayı kaldır</option>{teams.map(t=><option key={t.idx} value={t.idx}>{code(t.idx)} · {t.name}</option>)}</select>
        <button className="btn" disabled={!sel.length} onClick={()=>{move(sel,target);setSel([])}}>Seçilen {sel.length} kişiyi ata</button>
      </div>
    </div>
    <div className="table-wrap"><table className="table">
      <thead><tr><th><input type="checkbox" aria-label="Tümünü seç" checked={all} onChange={()=>setSel(all?[]:list.map(p=>p.id))}/></th><th>Öğrenci</th><th>Takım</th><th>Kaptanlık</th></tr></thead>
      <tbody>{list.map(p=>{const t=teamOf(p.id);return <tr key={p.id} className={t?'':'warn-row'}>
        <td><input type="checkbox" aria-label={full(p)+' seç'} checked={sel.includes(p.id)} onChange={()=>setSel(x=>x.includes(p.id)?x.filter(y=>y!==p.id):[...x,p.id])}/></td>
        <td><b>{full(p)}</b> <small className="muted">{p.email}</small></td>
        <td><select aria-label={full(p)+' için takım'} value={t?.idx||0} onChange={e=>move([p.id],Number(e.target.value))}>
          <option value="0">Atanmadı</option>{teams.map(x=><option key={x.idx} value={x.idx}>{code(x.idx)} · {x.name}</option>)}</select></td>
        <td>{t?(t.captain===p.id?<Badge tone="amber" icon={Crown}>Kaptan</Badge>:
          <button type="button" className="btn small" onClick={()=>update(t.idx,{captain:p.id})}><Crown size={14}/>Kaptan yap</button>):<span className="muted">—</span>}</td>
      </tr>})}</tbody>
    </table></div>
  </div>
}
function FormView({teams,approved,people,update,move}){
  const [idx,setIdx]=useState(1)
  const t=teams.find(x=>x.idx===idx)||teams[0]
  if(!t) return <Empty>Önce bir takım ekleyin.</Empty>
  const others=new Map(teams.flatMap(x=>x.users.map(u=>[u,x.idx])))
  return <div className="stack gap16">
    <div className="inline-form">
      <label>Takım<TeamSelect value={t.idx} onChange={setIdx} teams={teams}/></label>
      <label className="grow">Takım adı<input value={t.name} maxLength={50} onChange={e=>update(t.idx,{name:e.target.value})}/></label>
    </div>
    <label>Kaptan (yalnız bu takımın üyeleri)
      <select value={t.captain||''} onChange={e=>update(t.idx,{captain:Number(e.target.value)||null})}>
        <option value="">Kaptan seçin</option>
        {t.users.map(id=>people.get(id)).filter(Boolean).map(p=><option key={p.id} value={p.id}>{full(p)} · {p.email}</option>)}
      </select></label>
    <fieldset className="pick-list"><legend>Üyeler · {t.users.length} kişi</legend>
      {approved.map(p=>{const at=others.get(p.id);return <label key={p.id} className="check-row">
        <input type="checkbox" checked={at===t.idx} onChange={e=>move([p.id],e.target.checked?t.idx:0)}/>
        <span><b>{full(p)}</b><small>{p.email}{at&&at!==t.idx?' · şu an '+code(at):''}</small></span>
      </label>})}
    </fieldset>
  </div>
}
function PublishedTeams(){
  const {s,show,mutate,go}=useApp()
  const locked=!!s.voting?.published
  return <>
    <PageTitle title="Takımlar" desc={'4 takım '+when(s.published)+' tarihinde yayımlandı. Sonradan gelen öğrencileri Öğrenciler bölümünden istediğiniz takıma ekleyebilirsiniz.'}>
      {!locked&&<button className="btn" onClick={()=>go('ogrenciler')}><UserPlus size={17}/>Öğrenci ekle / takım değiştir</button>}
    </PageTitle>
    <div className="grid3">{s.teams.map(t=>{
      const members=s.students.filter(p=>t.users.includes(p.id)).sort((a,b)=>(b.id===t.captain)-(a.id===t.captain))
      return <Card key={t.idx} icon={UsersRound} title={code(t.idx)+' · '+t.name} tools={<Badge tone="violet">{members.length} üye</Badge>}>
        <div className="project-line"><span><small>Proje</small><b>{t.title||'Proje adı bekleniyor'}</b></span>
          {!locked&&<button className="iconbtn" aria-label="Proje adını düzenle" onClick={()=>show(<EditTitle team={t}/>)}><PenLine size={17}/></button>}</div>
        {!locked&&<label>Takım kaptanı
          <select value={t.captain||''} onChange={e=>mutate('captain',{idx:t.idx,id:Number(e.target.value),revision:s.revision},code(t.idx)+' kaptanı güncellendi.')}>
            {members.map(m=><option key={m.id} value={m.id}>👑 {full(m)} · {m.email}</option>)}
          </select></label>}
        {members.map(m=><div key={m.id} className="list-row row-between"><Person person={m}/>{m.id===t.captain&&<Badge icon={Crown} tone="amber">Kaptan</Badge>}</div>)}
      </Card>
    })}</div>
  </>
}
export function Teams(){
  const {s,mutate,show}=useApp()
  if(s.published) return <PublishedTeams/>
  const approved=useMemo(()=>s.students.filter(p=>p.status==='approved'),[s.students])
  const pending=s.students.filter(p=>p.status==='pending')
  const people=useMemo(()=>new Map(approved.map(p=>[p.id,p])),[approved])
  const [teams,setTeams]=useState(()=>s.teams.length?fromServer(s.teams).slice(0,TEAM_COUNT):Array.from({length:TEAM_COUNT},(_,i)=>blank(i)))
  const [base,setBase]=useState(s.revision),[dirty,setDirty]=useState(false)
  const [view,setView]=useState('drag')
  useEffect(()=>{if(!dirty&&base!==s.revision){setTeams(s.teams.length?fromServer(s.teams).slice(0,TEAM_COUNT):Array.from({length:TEAM_COUNT},(_,i)=>blank(i)));setBase(s.revision)}},[s.revision,dirty])
  const stale=dirty&&base!==s.revision
  const change=fn=>{setTeams(t=>fn(t.map(x=>({...x,users:[...x.users]}))));setDirty(true)}
  const move=(ids,idx)=>change(t=>{
    for(const x of t){x.users=x.users.filter(u=>!ids.includes(u));if(ids.includes(x.captain))x.captain=null}
    const dest=t.find(x=>x.idx===idx)
    if(dest) dest.users.push(...ids)
    return t
  })
  const update=(idx,patch)=>change(t=>{Object.assign(t.find(x=>x.idx===idx),patch);return t})
  const {list,free,warnings}=problems(teams,approved,pending)
  const payload=()=>({revision:base,teams:teams.map(t=>({...t,name:t.name.trim()}))})
  const save=()=>mutate('draft',payload(),'Taslak kaydedildi.',(r,next)=>{setDirty(false);setTeams(fromServer(next.teams));setBase(next.revision)})
  const reload=()=>{setTeams(s.teams.length?fromServer(s.teams).slice(0,TEAM_COUNT):Array.from({length:TEAM_COUNT},(_,i)=>blank(i)));setBase(s.revision);setDirty(false)}
  function autofill(){
    change(t=>{
      const next=Array.from({length:TEAM_COUNT},(_,i)=>t[i]||blank(i))
      const placed=new Set(next.flatMap(x=>x.users))
      for(const p of approved.filter(p=>!placed.has(p.id))){
        const target=[...next].sort((a,b)=>a.users.length-b.users.length||a.idx-b.idx)[0]
        target.users.push(p.id)
      }
      for(const x of next) if(!x.captain && x.users.length) x.captain=x.users[0]
      return next
    })
  }
  function publish(){
    show(<Confirm title="Kontrol et ve yayımla" accept="4 takımı yayımla" onAccept={()=>mutate('publish',{...payload(),confirm:true},'Takımlar yayımlandı.',()=>setDirty(false))}>
      <Notice tone="violet">Yayımlandığında her öğrenci ve kaptan kendi hesabıyla giriş yaptığında otomatik olarak kendi takım ve kaptan ekranına düşer. Sonradan gelen öğrencileri Öğrenciler bölümünden bu 4 takıma eklemeye devam edebilirsiniz.</Notice>
      <table className="table compact"><thead><tr><th>Takım</th><th>Kişi</th><th>Kaptan</th></tr></thead><tbody>
        {teams.map(t=><tr key={t.idx}><td>{code(t.idx)} · {t.name}</td><td>{t.users.length}</td><td>{full(people.get(t.captain))}</td></tr>)}
      </tbody></table>
      <small className="muted">{approved.length} onaylı öğrenci · {pending.length} bekleyen başvuru · yöneticiler sayıya dahil değil.</small>
    </Confirm>)
  }
  return <>
    <PageTitle title="Takım taslağı (4 Takım)" desc="Sınıf 4 takıma ayrılır (10 kişiyi geçebilir). Her takım kartından kaptanı seçip yayımlayın.">
      <div className="actions">
        <button className="btn" onClick={save} disabled={!dirty||stale}><Save size={17}/>Taslağı kaydet</button>
        <Action onClick={publish} disabled={list.length>0||stale}><Send size={17}/>Kontrol et ve yayımla</Action>
      </div>
    </PageTitle>
    {stale&&<Notice tone="red">Başka bir yönetici taslağı veya sınıf listesini değiştirdi. Değişiklikleriniz kaydedilmedi. <button className="text-link" onClick={reload}>Güncel taslağı yükle</button></Notice>}
    {dirty&&!stale&&<Notice tone="violet">Kaydedilmemiş değişiklikler var.</Notice>}
    <div className="board wide-left">
      <Card className="editor">
        <div className="row-between wrap gap12">
          <div className="segmented" role="tablist" aria-label="Düzenleme yöntemi">
            {[['drag','Sürükle ve bırak'],['table','Toplu tablo'],['form','Takım formu']].map(([id,t])=>
              <button key={id} role="tab" aria-selected={view===id} onClick={()=>setView(id)}>{t}</button>)}
          </div>
          <div className="actions">
            {teams.length!==TEAM_COUNT&&<button className="btn small" onClick={()=>change(t=>{
              const kept=t.slice(0,TEAM_COUNT)
              while(kept.length<TEAM_COUNT) kept.push(blank(kept.length))
              return kept
            })}><Plus size={15}/>4 takıma tamamla</button>}
            <button className="btn small" disabled={!free.length&&teams.length===TEAM_COUNT} onClick={autofill}><UsersRound size={15}/>Açıkta kalanları 4 takıma dağıt</button>
          </div>
        </div>
        {!teams.length?<Empty icon={UsersRound}>Henüz takım yok. “Açıkta kalanları 4 takıma dağıt” ile başlayın.</Empty>:
          view==='drag'?<DragView teams={teams} people={people} free={free} move={move} update={update}/>:
          view==='table'?<TableView teams={teams} approved={approved} move={move} update={update}/>:
          <FormView teams={teams} approved={approved} people={people} update={update} move={move}/>}
      </Card>
      <div className="stack">
        <Card title="Son kontrol" icon={ShieldCheck}>
          <div className="facts">
            <div><small>Onaylı</small><b>{approved.length}</b></div>
            <div><small>Takım sayısı</small><b>4</b></div>
            <div><small>Bekleyen</small><b>{pending.length}</b></div>
          </div>
          {list.length?<ul className="issues">{list.map(x=><li key={x}><AlertCircle size={15}/>{x}</li>)}</ul>:
            <Notice tone="green">Tüm kurallar sağlanıyor. Yayımlamaya hazır.</Notice>}
          {warnings.map(x=><Notice key={x} tone="amber">{x}</Notice>)}
        </Card>
        <Card title="Takımlar ve kaptanlar" icon={UsersRound}>
          {teams.map(t=><div key={t.idx} className="list-row row-between">
            <span><b>{code(t.idx)} · {t.name}</b><small className="muted"> · {t.captain?'Kaptan: '+full(people.get(t.captain)):'Kaptan seçilmedi'}</small></span>
            <Badge tone="violet">{t.users.length} kişi</Badge></div>)}
        </Card>
      </div>
    </div>
  </>
}

// ---------- Takvim ----------
function PreviewDialog({title,lines,onAccept}){
  return <Confirm title={title} accept="Değişiklikleri kaydet" onAccept={onAccept}>
    {lines.length?<><p>Kaydettiğinizde yalnız etkilenen takımlara site içi bildirim gider:</p>
      <ul className="preview-list">{lines.map((l,i)=><li key={i}>{l}</li>)}</ul></>:
      <Notice>Hiçbir takımın geçerli teslim süresi değişmiyor.</Notice>}
  </Confirm>
}
function CalendarForm(){
  const {s,run,mutate,show}=useApp()
  const locked=!!s.plan?.length
  function submit(e){
    e.preventDefault()
    const p=fieldData(e)
    const body={start:parseTime(p.start),end:parseTime(p.end),talk:locked?s.talk:parseTime(p.talk),version:s.version,
      slots:kindList.map(k=>({kind:k,opens:parseTime(p[k+'-opens']),closes:parseTime(p[k+'-closes'])}))}
    run(async()=>{
      const {preview}=await api('calendar',{...body,preview:true})
      show(<PreviewDialog title="Takvim değişikliği" lines={preview} onAccept={()=>mutate('calendar',{...body,confirm:true},'Takvim kaydedildi.')}/>)
    })
  }
  const slot=k=>s.slots.find(x=>x.kind===k)||{}
  return <Card title="Proje ve teslim tarihleri" icon={CalendarDays}>
    <form className="stack gap16" key={s.version} onSubmit={submit}>
      <div className="pair"><label>Proje başlangıcı<input type="datetime-local" name="start" defaultValue={inputTime(s.start)}/></label>
        <label>Proje bitişi<input type="datetime-local" name="end" defaultValue={inputTime(s.end)}/></label></div>
      <label>Sunum oturumu başlangıcı<input type="datetime-local" name="talk" defaultValue={inputTime(s.talk)} disabled={locked}/>
        {locked&&<small className="muted">Program hazırlandı. Başlangıcı Sunum bölümünden değiştirin.</small>}</label>
      {kindList.map(k=><fieldset key={k} className="slot-fields"><legend>{labels[k]}</legend><div className="pair">
        <label>Açılış<input type="datetime-local" name={k+'-opens'} defaultValue={inputTime(slot(k).opens)}/></label>
        <label>Son teslim<input type="datetime-local" name={k+'-closes'} defaultValue={inputTime(slot(k).closes)}/></label>
      </div></fieldset>)}
      <small className="muted">Boş bırakılan alanlar öğrencide “Henüz açıklanmadı” olarak görünür. Başlangıç dahil, bitiş hariçtir.</small>
      <Action><CalendarClock size={17}/>Önizle ve kaydet</Action>
    </form>
  </Card>
}
function OverrideForm({rule}){
  const {s,run,mutate,show}=useApp()
  const [mode,setMode]=useState(rule?.mode||'auto')
  function submit(e){
    e.preventDefault()
    const p=fieldData(e)
    const body={kind:p.kind,idx:Number(p.idx),mode,extra:parseTime(p.extra),reason:p.reason,version:s.version}
    run(async()=>{
      const {preview}=await api('override',{...body,preview:true})
      show(<PreviewDialog title="Süre istisnası" lines={preview} onAccept={()=>mutate('override',{...body,confirm:true},'İstisna kaydedildi.')}/>)
    })
  }
  return <Dialog title={rule?'İstisnayı düzenle':'Yeni süre istisnası'}>
    <form className="stack gap16" onSubmit={submit}>
      <div className="pair">
        <label>Teslim<select name="kind" defaultValue={rule?.kind||'mid'}>{kindList.map(k=><option key={k} value={k}>{labels[k]}</option>)}</select></label>
        <label>Kapsam<TeamSelect all teams={s.published?s.teams:[]} value={rule?.idx} name="idx"/></label>
      </div>
      <div className="segmented" role="radiogroup" aria-label="Durum">
        {[['auto','Takvime göre'],['open','Elle aç'],['closed','Elle kapat']].map(([id,t])=>
          <button type="button" key={id} role="radio" aria-checked={mode===id} onClick={()=>setMode(id)}>{t}</button>)}
      </div>
      <label>Ek süre bitişi (isteğe bağlı)<input type="datetime-local" name="extra" defaultValue={inputTime(rule?.extra)}/>
        <small className="muted">Genel son teslimden sonra olmalı. Daha uzun bir özel izin veya düzeltme hakkı kısaltılmaz.</small></label>
      <label>Gerekçe<input name="reason" required maxLength={240} defaultValue={rule?.reason}/></label>
      {mode==='closed'&&<Notice tone="amber">Elle kapatma, bu kapsamdaki ek süre ve düzeltme haklarını da durdurur. Önizlemede etkilenen takımları kontrol edin.</Notice>}
      <Action><CalendarClock size={17}/>Önizle</Action>
    </form>
  </Dialog>
}
export function Calendar(){
  const {s,show,run,mutate}=useApp()
  function remove(r){
    const body={kind:r.kind,idx:r.idx,mode:'auto',extra:null,reason:'Kaldırıldı',version:s.version}
    run(async()=>{
      const {preview}=await api('override',{...body,preview:true})
      show(<PreviewDialog title="İstisnayı kaldır" lines={preview} onAccept={()=>mutate('override',{...body,confirm:true},'İstisna kaldırıldı.')}/>)
    })
  }
  const items=s.published?s.windows.map(w=>deliveryInfo(s,w)):[]
  return <>
    <PageTitle title="Takvim" desc="Teslim aralıkları, takım bazlı istisnalar ve otomatik hatırlatmalar.">
      <Action onClick={()=>show(<OverrideForm/>)} disabled={!s.slots.some(x=>x.opens)}><Plus size={17}/>Süre istisnası</Action>
    </PageTitle>
    <div className="board">
      <CalendarForm/>
      <div className="stack">
        <Card title="İstisnalar" icon={Lock}>
          {s.rules.length?s.rules.map(r=><div key={r.kind+r.idx} className="list-row row-between wrap">
            <span><b>{code(r.idx)} · {labels[r.kind]}</b>
              <small className="muted"> · {r.mode==='open'?'Elle açık':r.mode==='closed'?'Elle kapalı':'Takvime göre'}{r.extra?' · ek süre '+when(r.extra):''}</small>
              <small className="block muted">{r.reason} · {when(r.updated)}</small></span>
            <span className="actions">
              <button className="iconbtn" aria-label="Düzenle" onClick={()=>show(<OverrideForm rule={r}/>)}><PenLine size={16}/></button>
              <button className="iconbtn" aria-label="Kaldır" onClick={()=>remove(r)}><Trash2 size={16}/></button></span>
          </div>):<Empty icon={Info}>İstisna yok. Herkese veya tek takıma ek süre vermek, alanı elle açmak ya da kapatmak için “Süre istisnası”nı kullanın.</Empty>}
        </Card>
        <Card title="Hatırlatmalar" icon={BellRing}>
          <p className="spaced">Eksik teslimi olan takımın tüm üyelerine geçerli son saatten <b>24 saat</b> ve <b>1 saat</b> önce site içi bildirim oluşturulur. Dosya yüklenince bekleyen uyarı iptal olur. Saat değişince eski hatırlatmalar geçersiz sayılır. Tarama sunucuda çalışır, açık sekme gerektirmez.</p>
          <button className="btn" onClick={()=>show(<AnnouncementShortcut/>)}><Megaphone size={16}/>Duyuru yaz</button>
        </Card>
      </div>
    </div>
    {items.length>0&&<Card title="Takımlara göre geçerli son teslim" icon={Clock3} className="table-card"><div className="table-wrap"><table className="table">
      <thead><tr><th>Takım</th>{kindList.map(k=><th key={k}>{labels[k]}</th>)}</tr></thead>
      <tbody>{s.teams.map(t=><tr key={t.idx}><th scope="row">{code(t.idx)} · {t.name}</th>{kindList.map(k=>{
        const i=items.find(x=>x.idx===t.idx&&x.kind===k)
        return <td key={k}><b>{when(i.closes)}</b>{(i.reason||i.mode!=='auto')&&<small className="block accent">{i.mode==='open'?'Elle açık · ':i.mode==='closed'?'Elle kapalı · ':''}{i.reason}</small>}
          <small className="block muted">{i.open?'Açık':i.phase==='closed'?'Kapalı':i.phase==='soon'?'Açılmadı':'Tarih yok'}</small></td>
      })}</tr>)}</tbody>
    </table></div></Card>}
  </>
}
function AnnouncementShortcut(){
  const {go,close}=useApp()
  return <Dialog title="Duyuru">
    <div className="stack gap16"><p>Tüm sınıfa veya tek takıma duyuru Duyurular bölümünden yazılır.</p>
      <Action onClick={()=>{close();go('duyurular')}}><ArrowRight size={17}/>Duyurulara git</Action></div>
  </Dialog>
}
