import React,{useState} from 'react'
import {Upload as UploadIcon,Download,FileText,History,CheckCircle2,AlertCircle,Clock3,CircleDashed,FolderOpen,HardDrive,
  Archive,FileArchive,ShieldCheck,PenLine,Hourglass,Check,Lock,Info} from 'lucide-react'
import {useApp,Action,Badge,Card,PageTitle,Dialog,Notice,Empty,Timer,Confirm,when,labels,code,size,formatFor,fieldData,parseTime} from './common'
import {api,saveResponse,transmit} from './api'

export const kindList=['mid','final','slides']

// Teslim zamanı ile inceleme kararı ayrı tutulur. İlk sürümün zamanı korunur.
export function deliveryInfo(s,w){
  const list=(s.files||[]).filter(f=>f.idx===w.idx&&f.kind===w.kind).sort((a,b)=>b.version-a.version)
  const file=list[0]||null,first=list.at(-1)||null
  const review=file?.reviews?.[0]||null
  return {...w,list,file,first,review,correct:review?.decision==='correct',approved:review?.decision==='approved',
    onTime:first?first.created<first.deadline:null}
}
export function DeliveryBadge({i}){
  if(i.file) return i.onTime?<Badge tone="green" icon={CheckCircle2}>Zamanında</Badge>:<Badge tone="amber" icon={Clock3}>Geç teslim</Badge>
  if(i.phase==='closed') return <Badge tone="red" icon={AlertCircle}>Eksik</Badge>
  if(i.phase==='open') return <Badge tone="violet" icon={Clock3}>Bekleniyor</Badge>
  return <Badge icon={CircleDashed}>{i.phase==='soon'?'Henüz açılmadı':'Tarih bekleniyor'}</Badge>
}
export function ReviewBadge({i}){
  if(!i.file) return null
  if(i.correct) return <Badge tone="amber" icon={PenLine}>Düzeltme istendi</Badge>
  if(i.approved) return <Badge tone="green" icon={ShieldCheck}>Onaylandı</Badge>
  return <Badge tone="blue" icon={FileText}>Teslim edildi</Badge>
}
const modeText=m=>m==='open'?'Elle açıldı':m==='closed'?'Elle kapatıldı':''

function FileRow({f}){
  const {run}=useApp()
  return <div className="file-row">
    <FileText size={20}/>
    <div className="grow"><b>{f.name}</b><small>v{f.version} · {size(f.size)} · {when(f.created)}</small></div>
    {f.archive?<Badge icon={Archive}>Çevrimdışı arşivde</Badge>:
      <button className="iconbtn" aria-label={f.name+' indir'} title="İndir" onClick={()=>run(async()=>saveResponse(await api('download',{id:f.id})))}><Download size={18}/></button>}
  </div>
}
function Facts({i}){
  return <div className="facts">
    <div><small>Açılış</small><b>{when(i.opens)}</b></div>
    <div><small>Son teslim</small><b>{when(i.closes)}</b></div>
    <div><small>Biçim ve sınır</small><b>{formatFor(i.kind)}</b></div>
  </div>
}
function WindowNotes({i}){
  return <>
    {i.open&&i.closes&&<p className="countdown"><Hourglass size={16}/><Timer end={i.closes}/></p>}
    {i.mode!=='auto'&&<Notice tone="violet">{modeText(i.mode)}{i.reason?' · '+i.reason:''}</Notice>}
    {i.mode==='auto'&&i.reason&&<Notice tone="violet">Geçerli süre: {i.reason}</Notice>}
    {i.correct&&<Notice tone="amber"><b>Düzeltme istendi.</b> {i.review.note} {i.review.untilTime&&<>· Yeni son saat {when(i.review.untilTime)}</>}</Notice>}
  </>
}

export function Upload({w}){
  const {s,run,refresh,show}=useApp()
  const [file,setFile]=useState(null),[error,setError]=useState(''),[progress,setProgress]=useState(null)
  const max=w.kind==='slides'?30000000:10000000
  function pick(e){
    const f=e.target.files[0]
    setError('');setFile(null)
    if(!f) return
    const ok=w.kind==='slides'?/\.(pdf|pptx)$/i.test(f.name):/\.pdf$/i.test(f.name)
    if(!ok) return setError(w.kind==='slides'?'PDF veya PPTX dosyası seçin.':'PDF dosyası seçin.')
    if(!f.size || f.size>max) return setError(`Boş olmayan, en fazla ${max/1000000} MB bir dosya seçin.`)
    if(/[\\/\x00-\x1f:*?"<>|]/.test(f.name) || f.name.length>150) return setError('Dosya adını kısaltın ve özel karakterleri kaldırın.')
    setFile(f)
  }
  function send(){
    run(async()=>{
      const {id}=await api('reserve',{idx:w.idx,kind:w.kind,name:file.name,size:file.size})
      setProgress(0)
      try {await transmit('upload',id,file,setProgress)}
      catch(err){await api('cancel',{id}).catch(()=>{});setProgress(null);throw err}
      await refresh()
      show(null)
    },labels[w.kind]+' yüklendi.')
  }
  return <Dialog title={code(w.idx)+' · '+labels[w.kind]+' yükle'}>
    <div className="stack gap16">
      <Facts i={w}/>
      {w.file&&<Notice>Yeni dosya v{w.file.version+1} olarak kaydedilir. Önceki sürümler silinmez.</Notice>}
      {s.me.role!=='student'&&<Notice tone="violet">Yönetici hesabıyla {code(w.idx)} adına yükleme yapıyorsunuz. İşlemi yapan hesap ayrıca kaydedilir.</Notice>}
      <label className="file-pick">
        <UploadIcon size={22}/>
        <span>{file?file.name:'Dosya seç'}<small>{file?size(file.size):formatFor(w.kind)}</small></span>
        <input type="file" accept={w.kind==='slides'?'.pdf,.pptx,application/pdf':'.pdf,application/pdf'} onChange={pick} disabled={progress!=null}/>
      </label>
      {error&&<Notice tone="red">{error}</Notice>}
      {progress!=null&&<div className="progress" role="progressbar" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100">
        <span style={{width:progress+'%'}}/><small>%{progress} aktarıldı</small></div>}
      <Action disabled={!file} onClick={send}><UploadIcon size={17}/>Yüklemeyi başlat</Action>
    </div>
  </Dialog>
}

function Review({file}){
  const {mutate}=useApp()
  const [mode,setMode]=useState('approved')
  return <form className="review-box stack gap12" onSubmit={e=>{
    e.preventDefault()
    const p=fieldData(e)
    mutate('review',{id:file.id,decision:mode,note:p.note||'',until:mode==='correct'?parseTime(p.until):undefined},
      mode==='correct'?'Düzeltme istendi.':'Sürüm onaylandı.')
  }}>
    <h3>v{file.version} için inceleme</h3>
    <div className="segmented" role="radiogroup" aria-label="Karar">
      <button type="button" role="radio" aria-checked={mode==='approved'} onClick={()=>setMode('approved')}><ShieldCheck size={16}/>Onayla</button>
      <button type="button" role="radio" aria-checked={mode==='correct'} onClick={()=>setMode('correct')}><PenLine size={16}/>Düzeltme iste</button>
    </div>
    <label>{mode==='correct'?'Düzeltme açıklaması':'Not (isteğe bağlı)'}<textarea name="note" rows={3} maxLength={1200} required={mode==='correct'}/></label>
    {mode==='correct'&&<label>Yalnız bu takım ve dosya için yeni son saat<input type="datetime-local" name="until" required/></label>}
    <Action><Check size={17}/>{mode==='correct'?'Düzeltme iste':'Onayla'}</Action>
  </form>
}

export function FileDetails({idx,kind}){
  const {s,admin,show}=useApp()
  const w=s.windows?.find(x=>x.idx===idx&&x.kind===kind)
  if(!w) return <Dialog title={labels[kind]}><Empty>Takımlar yayımlandığında teslim bilgisi burada görünür.</Empty></Dialog>
  const i=deliveryInfo(s,w)
  const can=i.open&&(admin||s.me.captain)
  return <Dialog wide title={code(idx)+' · '+labels[kind]}>
    <div className="stack gap16">
      <div className="row-wrap"><DeliveryBadge i={i}/><ReviewBadge i={i}/>{i.first&&<small className="muted">İlk teslim {when(i.first.created)} · Son tarih {when(i.first.deadline)}</small>}</div>
      <Facts i={i}/>
      <WindowNotes i={i}/>
      {can&&<Action onClick={()=>show(<Upload w={i}/>)}><UploadIcon size={17}/>{i.file?'Yeni sürüm yükle':'Dosya yükle'}</Action>}
      {!admin&&!s.me.captain&&i.open&&<Notice>Dosyayı takım kaptanı yükler. Yüklenen sürümü indirip kontrol edebilirsin.</Notice>}
      {admin&&i.file&&!i.file.archive&&<Review file={i.file}/>}
      <div className="stack gap8">
        <h3 className="subhead"><History size={17}/>Sürüm geçmişi</h3>
        {i.list.length?i.list.map(f=><div key={f.id} className="version">
          <FileRow f={f}/>
          {f.version===1&&<small className="muted">İlk teslim · {f.created<f.deadline?'zamanında':'geç'} (son tarih {when(f.deadline)})</small>}
          {f.reviews.map((r,n)=><div key={n} className={'review-note '+r.decision}>
            <b>{r.decision==='correct'?'Düzeltme istendi':'Onaylandı'}</b> · {when(r.created)}
            {r.note&&<p>{r.note}</p>}{r.untilTime&&<small>Düzeltme son saati {when(r.untilTime)}</small>}
          </div>)}
        </div>):<Empty icon={FolderOpen}>Henüz sürüm yok.</Empty>}
      </div>
    </div>
  </Dialog>
}

function DeliveryCard({i}){
  const {s,admin,show}=useApp()
  const can=i.open&&(admin||s.me.captain)
  return <Card title={labels[i.kind]} icon={FileText} className="delivery" tools={<DeliveryBadge i={i}/>}>
    <div className="stack gap12">
      <Facts i={i}/>
      <WindowNotes i={i}/>
      {i.file?<><FileRow f={i.file}/><div className="row-wrap"><ReviewBadge i={i}/></div></>:
        <Empty icon={FolderOpen}>{i.phase==='closed'?'Dosya teslim edilmedi.':i.phase==='unset'?'Teslim tarihi henüz açıklanmadı.':'Henüz dosya yüklenmedi.'}</Empty>}
      <div className="actions">
        {can&&<Action onClick={()=>show(<Upload w={i}/>)}><UploadIcon size={17}/>{i.file?'Yeni sürüm yükle':'Dosya yükle'}</Action>}
        <button className="btn" onClick={()=>show(<FileDetails idx={i.idx} kind={i.kind}/>)}><History size={17}/>Geçmiş ve ayrıntılar</button>
      </div>
      {!can&&!admin&&!s.me.captain&&i.open&&<small className="muted">Dosyayı takım kaptanı yükler. Sen yüklenen sürümü indirip kontrol edebilirsin.</small>}
    </div>
  </Card>
}

const filters=[['all','Tümü',()=>true],['missing','Eksik',i=>!i.file&&i.phase==='closed'],['review','İnceleme bekleyen',i=>i.file&&!i.review],
  ['correct','Düzeltme',i=>i.correct],['approved','Onaylanan',i=>i.approved]]
function AdminDeliveries(){
  const {s,show}=useApp()
  const [filter,setFilter]=useState('all')
  if(!s.published) return <><PageTitle title="Teslimler" desc="Takımların dosyaları, teslim zamanı ve inceleme durumu."/>
    <Card><Empty icon={FolderOpen}>Takımlar yayımlandıktan sonra teslimler burada görünür. Önce Takımlar bölümünden listeyi yayımlayın.</Empty></Card></>
  const items=s.windows.map(w=>deliveryInfo(s,w))
  const test=filters.find(f=>f[0]===filter)[2]
  return <>
    <PageTitle title="Teslimler" desc="Bir hücreyi açarak sürümleri indirin, onaylayın veya düzeltme isteyin."/>
    <div className="chips" role="tablist">{filters.map(([id,title,fn])=><button key={id} role="tab" aria-selected={filter===id} onClick={()=>setFilter(id)}>
      {title}<span>{items.filter(fn).length}</span></button>)}</div>
    <Card className="table-card"><div className="table-wrap"><table className="table matrix">
      <thead><tr><th>Takım</th>{kindList.map(k=><th key={k}>{labels[k]}</th>)}</tr></thead>
      <tbody>{s.teams.map(t=><tr key={t.idx}>
        <th scope="row"><b>{code(t.idx)} · {t.name}</b><small>{t.title||'Proje adı bekleniyor'}</small></th>
        {kindList.map(k=>{
          const i=items.find(x=>x.idx===t.idx&&x.kind===k)
          return <td key={k}><button className={'cell '+(test(i)?'':'dim')} onClick={()=>show(<FileDetails idx={t.idx} kind={k}/>)}>
            <span className="row-wrap"><DeliveryBadge i={i}/><ReviewBadge i={i}/></span>
            <small>{i.file?'v'+i.file.version+' · '+when(i.file.created):'Son: '+when(i.closes)}</small>
            {i.reason&&<small className="accent">{i.mode!=='auto'?modeText(i.mode):'İstisna'} · {i.reason}</small>}
          </button></td>
        })}
      </tr>)}</tbody>
    </table></div></Card>
  </>
}
export function Deliveries(){
  const {s,admin}=useApp()
  if(admin) return <AdminDeliveries/>
  const items=s.windows.map(w=>deliveryInfo(s,w))
  return <>
    <PageTitle title="Teslimler" desc={s.me.captain?'Takımın adına dosyaları sen yüklersin. Her yükleme yeni bir sürüm olarak saklanır.':'Kaptanın yüklediği dosyaları indirip kontrol edebilirsin.'}/>
    <div className="grid3">{items.map(i=><DeliveryCard key={i.kind} i={i}/>)}</div>
  </>
}

export function Storage(){
  const {s,run,show,mutate}=useApp()
  const c=s.capacity,files=s.files||[]
  const [sel,setSel]=useState([]),[pending,setPending]=useState(null),[verified,setVerified]=useState(false),[progress,setProgress]=useState(null)
  const latest=new Map()
  for(const f of files) {const k=f.idx+f.kind; if(!latest.has(k)||latest.get(k).version<f.version) latest.set(k,f)}
  const old=files.filter(f=>!f.archive&&latest.get(f.idx+f.kind)?.id!==f.id).sort((a,b)=>a.idx-b.idx||a.kind.localeCompare(b.kind)||a.version-b.version)
  const chosen=old.filter(f=>sel.includes(f.id)),total=chosen.reduce((n,f)=>n+f.size,0)
  const changed=pending&&(pending.ids.length!==sel.length||pending.ids.some(id=>!sel.includes(id)))
  const toggle=id=>setSel(x=>x.includes(id)?x.filter(y=>y!==id):[...x,id])
  const pct=Math.min(100,c.pct)
  function zip(){
    run(async()=>{
      const response=await api('archive',{ids:sel})
      const id=response.headers.get('X-Archive')
      await saveResponse(response)
      setPending({id,ids:[...sel]});setVerified(false);setProgress(null)
    },'ZIP indirildi. Şimdi indirilen dosyayı seçip doğrulayın.')
  }
  function verify(e){
    const f=e.target.files[0]
    e.target.value=''
    if(!f) return
    run(async()=>{
      setVerified(false);setProgress(0)
      try {await transmit('verify',pending.id,f,setProgress)} finally {setProgress(null)}
      setVerified(true)
    },'ZIP sunucu kayıtlarıyla eşleşti.')
  }
  function move(){
    show(<Confirm title="Buluttan kaldır ve arşive taşı" accept={pending.ids.length+' sürümü taşı'} onAccept={()=>mutate('move',{id:pending.id,ids:pending.ids,confirm:true},
      'Seçilen sürümler çevrimdışı arşive taşındı.',()=>{setPending(null);setSel([]);setVerified(false)})}>
      <Notice tone="amber">Doğrulanan ZIP bundan sonra bu sürümlerin tek kopyası olur. Güvenli bir yerde sakladığınızdan emin olun.</Notice>
      <p>{pending.ids.length} eski sürüm buluttan kaldırılacak. Sürüm geçmişi, notlar ve arşiv kimliği korunur.</p>
    </Confirm>)
  }
  const byTeam=(s.teams||[]).map(t=>({t,sizes:kindList.map(k=>files.filter(f=>f.idx===t.idx&&f.kind===k&&!f.archive).reduce((n,f)=>n+f.size,0))}))
  return <>
    <PageTitle title="Depolama" desc="Tüm sürümler korunur. Eski sürümler yalnız doğrulanmış ve onaylanmış arşivle buluttan kaldırılır."/>
    <div className="board">
      <div className="stack">
        <Card title="Kapasite" icon={HardDrive}>
          <div className="stack gap12">
            <div className={'meter '+(c.level>=95?'red':c.level>=80?'amber':'')}><span style={{width:pct+'%'}}/></div>
            <div className="facts">
              <div><small>Kullanılan</small><b>{size(c.used)}</b></div>
              <div><small>Devam eden aktarım</small><b>{size(c.reserved)}</b></div>
              <div><small>Boş alan</small><b>{size(Math.max(0,c.free))} / {size(c.limit)}</b></div>
            </div>
            {c.level>=95?<Notice tone="red">Kritik kapasite: %{Math.floor(c.pct)}. Eski sürümleri doğrulanmış arşive taşıyın.</Notice>:
              c.level>=80?<Notice tone="amber">Depolama %{Math.floor(c.pct)} dolu. Taşınabilecek eski sürümleri inceleyin.</Notice>:
              <small className="muted">%{c.pct.toLocaleString('tr-TR',{maximumFractionDigits:1})} kullanılıyor. %80 ve %95 eşiklerinde iki yöneticiye uyarı gider.</small>}
          </div>
        </Card>
        <Card title="Takım ve tür bazında" icon={FolderOpen} className="table-card">
          {byTeam.length?<div className="table-wrap"><table className="table">
            <thead><tr><th>Takım</th>{kindList.map(k=><th key={k}>{labels[k]}</th>)}</tr></thead>
            <tbody>{byTeam.map(({t,sizes})=><tr key={t.idx}><th scope="row">{code(t.idx)} · {t.name}</th>{sizes.map((n,i)=><td key={i}>{size(n)}</td>)}</tr>)}</tbody>
          </table></div>:<Empty>Takımlar yayımlandığında dosya boyutları burada görünür.</Empty>}
        </Card>
      </div>
      <div className="stack">
        <Card title="Çevrimdışı arşiv" icon={FileArchive}>
          <div className="stack gap12">
            <ol className="steps">
              <li className={sel.length?'done':''}>Eski sürümleri seçin. Güncel sürümler seçilemez.</li>
              <li className={pending&&!changed?'done':''}>ZIP oluşturup bilgisayarınıza indirin.</li>
              <li className={verified&&!changed?'done':''}>İndirilen ZIP’i yeniden seçerek doğrulayın.</li>
              <li>Taşıma işlemini ayrıca onaylayın.</li>
            </ol>
            {old.length?<div className="pick-list">{old.map(f=><label key={f.id} className="check-row">
              <input type="checkbox" checked={sel.includes(f.id)} onChange={()=>toggle(f.id)}/>
              <span><b>{code(f.idx)} · {labels[f.kind]} · v{f.version}</b><small>{f.name} · {size(f.size)} · {when(f.created)}</small></span>
            </label>)}</div>:<Empty icon={Archive}>Taşınabilecek eski sürüm yok. Bir alana yeni sürüm yüklendiğinde öncekiler burada listelenir.</Empty>}
            {chosen.length>0&&<small className="muted">{chosen.length} sürüm · {size(total)} boşalacak.</small>}
            <div className="actions">
              <Action disabled={!sel.length} onClick={zip}><Download size={17}/>ZIP oluştur ve indir</Action>
              {pending&&<label className={'btn '+(changed?'disabled':'')}><ShieldCheck size={17}/>ZIP’i doğrula
                <input hidden type="file" accept=".zip,application/zip" onChange={verify} disabled={changed}/></label>}
              {pending&&<button className="btn danger" disabled={!verified||changed} onClick={move}><Lock size={17}/>Arşive taşı</button>}
            </div>
            {progress!=null&&<div className="progress"><span style={{width:progress+'%'}}/><small>%{progress} okunuyor</small></div>}
            {changed&&<Notice tone="amber">Seçim değişti. Yeni bir ZIP oluşturup yeniden doğrulayın.</Notice>}
            {verified&&!changed&&<Notice tone="green">ZIP doğrulandı. Taşımayı onaylayabilirsiniz.</Notice>}
          </div>
        </Card>
        <Card title="Tamamlanan arşivler" icon={Archive}>
          {s.archives?.length?s.archives.map(a=><div key={a.id} className="list-row row-between">
            <span><b>{a.id.slice(0,10)}</b><small className="muted"> · {when(a.approved)}</small></span>
            <Badge tone="green" icon={Check}>{files.filter(f=>f.archive===a.id).length} sürüm</Badge>
          </div>):<Empty icon={Info}>Henüz arşive taşınan sürüm yok.</Empty>}
        </Card>
      </div>
    </div>
  </>
}
