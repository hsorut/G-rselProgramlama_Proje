import React,{useEffect,useState} from 'react'
import {ClipboardCheck,Send,CheckCircle2,Crown,Lock,Eye,EyeOff,UsersRound,MessageSquare,Star,ChevronDown} from 'lucide-react'
import {useApp,Action,Badge,Card,PageTitle,Dialog,Notice,Empty,Person,code,full,when} from './common'

const META={
  captain_team:{
    title:'Kaptan → Takım Üyeleri Katkı Değerlendirmesi',
    audience:'Takım kaptanları',
    desc:'Takımınızdaki her üyenin çalışmalara katılımını, yapılan işe etkisini ve iş birliğini 1–10 üzerinden değerlendirin.'
  },
  member_team:{
    title:'Takım Üyeleri → Kaptan ve Takım Arkadaşları (10 Üzerinden)',
    audience:'Takım üyeleri',
    desc:'Takım kaptanınızı ve takımınızdaki diğer arkadaşlarınızı yapılan işe katkıları açısından 1–10 üzerinden puanlayın.'
  },
  captain_rep:{
    title:'Takım Kaptanları → Sınıf Temsilcisi Değerlendirmesi',
    audience:'Takım kaptanları',
    desc:'Sınıf temsilcisinin proje sürecindeki koordinasyonunu ve desteğini 1–10 üzerinden değerlendirin.'
  },
  captain_teacher:{
    title:'Takım Kaptanları ve Temsilci → Ders Sorumlusu Değerlendirmesi',
    audience:'Takım kaptanları + Sınıf temsilcisi',
    desc:'Ders sorumlusunun proje sürecindeki rehberliğini ve katkısını 1–10 üzerinden değerlendirin.'
  },
  class_teacher:{
    title:'Tüm Sınıf → Ders Sorumlusu ve Süreç Değerlendirmesi',
    audience:'Tüm sınıf + Sınıf temsilcisi',
    desc:'Proje sürecini ve ders sorumlusunun genel yürütümünü 1–10 üzerinden değerlendirin.'
  }
}

const QUESTIONS=[
  ['s1','Takım çalışmalarına katılım ve sorumluluk üstlenme'],
  ['s2','Yapılan işe ve proje çıktısına doğrudan katkı / etki'],
  ['s3','İletişim, iş birliği ve görevleri zamanında tamamlama'],
  ['s4','Genel katkı değerlendirmesi']
]

const fmt=n=>n==null?'—':Number(n).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})

function ScorePick({value,onChange,disabled}){
  return <div className="eval-scores" role="radiogroup">
    {[1,2,3,4,5,6,7,8,9,10].map(n=><button type="button" key={n} role="radio" aria-checked={value===n}
      disabled={disabled} className={'eval-score-btn'+(value===n?' active':'')} onClick={()=>onChange(n)}>{n}</button>)}
  </div>
}

function EvalFormCard({form}){
  const {mutate,busy}=useApp()
  const meta=META[form.kind]
  const buildInitial=()=>{
    const map={}
    for(const t of form.targets){
      const prev=form.entries.find(e=>e.target===t.id)
      map[t.id]=form.multi?{s1:prev?.s1||null,s2:prev?.s2||null,s3:prev?.s3||null,s4:prev?.s4||null}:{s1:prev?.s1||null}
    }
    return map
  }
  const [scores,setScores]=useState(buildInitial)
  const [comment,setComment]=useState(form.comment||'')
  const [editing,setEditing]=useState(!form.submitted)
  useEffect(()=>{
    setScores(buildInitial())
    setComment(form.comment||'')
    setEditing(!form.submitted)
  },[form.kind,form.submitted,form.targets.length])

  const setVal=(tid,key,val)=>setScores(prev=>({...prev,[tid]:{...prev[tid],[key]:val}}))
  const complete=form.targets.every(t=>{
    const sc=scores[t.id]
    if(!sc) return false
    return form.multi?QUESTIONS.every(([k])=>sc[k]>=1&&sc[k]<=10):(sc.s1>=1&&sc.s1<=10)
  })

  function submit(e){
    e.preventDefault()
    if(!complete) return
    const items=form.targets.map(t=>({target:t.id,...scores[t.id]}))
    mutate('evalSubmit',{kind:form.kind,items,comment},'Değerlendirmeniz kaydedildi.',()=>setEditing(false))
  }

  return <Card title={meta.title} icon={ClipboardCheck}
    tools={form.submitted?<Badge tone="green" icon={CheckCircle2}>Tamamlandı</Badge>:<Badge tone="amber">Bekliyor</Badge>}>
    <p>{meta.desc}</p>
    <Notice>Yanıtlarınız gizli tutulur; diğer öğrenciler veya takım arkadaşlarınız verdiğiniz puanları göremez.</Notice>
    {form.submitted&&!editing?<div className="row-between wrap">
      <small className="muted">{form.targets.length} kişi değerlendirildi{form.comment?' · Ek görüş eklendi':''}.</small>
      <button type="button" className="btn small" onClick={()=>setEditing(true)}>Yanıtlarımı görüntüle / güncelle</button>
    </div>:<form className="stack gap16" onSubmit={submit}>
      <div className="stack gap12">
        {form.targets.map(t=><div key={t.id} className="eval-target">
          <div className="row-between wrap">
            <Person person={t} extra={t.role==='rep'?'Sınıf temsilcisi':t.role==='teacher'?'Ders sorumlusu':(t.captain?'Takım kaptanı · '+code(t.idx):'Takım üyesi · '+code(t.idx))}/>
            {t.captain&&<Badge tone="amber" icon={Crown}>Kaptan</Badge>}
          </div>
          {form.multi?<div className="stack gap12">
            {QUESTIONS.map(([k,label])=><div key={k} className="eval-q">
              <div className="row-between"><span className="eval-q-label">{label}</span>
                {scores[t.id]?.[k]&&<Badge tone="violet">{scores[t.id][k]} / 10</Badge>}</div>
              <ScorePick value={scores[t.id]?.[k]} disabled={busy} onChange={n=>setVal(t.id,k,n)}/>
            </div>)}
          </div>:<div className="eval-q">
            <div className="row-between"><span className="eval-q-label">10 üzerinden puanınız</span>
              {scores[t.id]?.s1&&<Badge tone="violet">{scores[t.id].s1} / 10</Badge>}</div>
            <ScorePick value={scores[t.id]?.s1} disabled={busy} onChange={n=>setVal(t.id,'s1',n)}/>
          </div>}
        </div>)}
      </div>
      <label>
        Ayrıca belirtmek istedikleriniz (isteğe bağlı)
        <textarea rows={3} maxLength={2000} value={comment} onChange={e=>setComment(e.target.value)}
          placeholder="Varsa ek görüş, katkı notu veya değerlendirmenizi buraya yazabilirsiniz…"/>
      </label>
      <div className="actions">
        <Action disabled={!complete||busy}><Send size={17}/>{form.submitted?'Değerlendirmeyi güncelle':'Değerlendirmeyi gönder'}</Action>
        {form.submitted&&<button type="button" className="btn" onClick={()=>setEditing(false)}>Vazgeç</button>}
      </div>
    </form>}
  </Card>
}

function DetailDialog({kind,summary}){
  const meta=META[kind],multi=kind==='captain_team'
  return <Dialog wide title={full(summary.target)+' · Ayrıntılı Puanlar'}>
    <div className="stack gap16">
      <div className="row-between wrap">
        <Badge tone="violet">{meta.title}</Badge>
        <b>Genel ortalama: {fmt(summary.overall)} / 10 ({summary.count} değerlendirme)</b>
      </div>
      {multi&&summary.qAvgs&&<div className="stack gap8">
        {QUESTIONS.map(([,label],i)=><div key={i} className="list-row row-between">
          <small>{label}</small><b>{fmt(summary.qAvgs[i])} / 10</b>
        </div>)}
      </div>}
      <div className="table-wrap"><table className="table compact">
        <thead><tr><th>Değerlendiren</th>{multi?<><th>S1</th><th>S2</th><th>S3</th><th>S4</th><th>Ort.</th></>:<th>Puan</th>}</tr></thead>
        <tbody>{summary.details.map((d,i)=><tr key={i}>
          <td>{full(d.rater)} {d.rater.idx?`(${code(d.rater.idx)})`:''}</td>
          {multi?<><td>{d.s1}</td><td>{d.s2}</td><td>{d.s3}</td><td>{d.s4}</td><td><b>{fmt(d.avg)}</b></td></>:<td><b>{d.s1} / 10</b></td>}
        </tr>)}</tbody>
      </table></div>
    </div>
  </Dialog>
}

function AdminManageCard({item}){
  const {mutate,show,busy}=useApp()
  const [expanded,setExpanded]=useState(false)
  const meta=META[item.kind]
  const toggle=()=>mutate('evalToggle',{kind:item.kind,open:!item.open},
    meta.title+(item.open?' kapatıldı.':' aktif edildi.'))
  return <Card title={meta.title} icon={ClipboardCheck}
    tools={<div className="row-wrap">
      <Badge tone={item.open?'green':''}>{item.open?'Açık':'Kapalı'}</Badge>
      <Badge tone="violet">{item.submittedCount} / {item.expectedCount} yanıt</Badge>
    </div>}>
    <div className="row-between wrap gap12">
      <div>
        <small className="block muted">Katılımcı grubu: <b>{meta.audience}</b>{item.updated?' · Son işlem '+when(item.updated):''}</small>
        <p>{meta.desc}</p>
      </div>
      <button type="button" disabled={busy} className={'btn '+(item.open?'':'primary')} onClick={toggle}>
        {item.open?<><Lock size={16}/>Değerlendirmeyi kapat</>:<><ClipboardCheck size={16}/>Aktif et (Aç)</>}
      </button>
    </div>
    {item.restricted?<Notice>Bu bölümün bireysel puanları ve yorumları yalnızca ders sorumlusu tarafından görüntülenebilir.</Notice>:
      <>
        {((item.summaries?.length>0)||(item.comments?.length>0)||(item.waiting?.length>0))&&
          <button type="button" className="text-link" onClick={()=>setExpanded(!expanded)}>
            {expanded?<EyeOff size={16}/>:<Eye size={16}/>}{expanded?'Sonuçları gizle':'Sonuçları ve yorumları göster'}
            <ChevronDown size={15}/>
          </button>}
        {expanded&&<div className="stack gap12">
          {item.summaries?.length?<div className="table-wrap"><table className="table compact">
            <thead><tr><th>Değerlendirilen</th><th>Takım</th><th>Yanıt</th><th>Ortalama</th><th/></tr></thead>
            <tbody>{item.summaries.map(sum=><tr key={sum.target.id}>
              <td><b>{full(sum.target)}</b>{sum.target.captain?' 👑':''}</td>
              <td>{sum.target.idx?code(sum.target.idx):(sum.target.role==='rep'?'Temsilci':'Ders sorumlusu')}</td>
              <td>{sum.count}</td>
              <td><b>{fmt(sum.overall)} / 10</b></td>
              <td className="right"><button type="button" className="btn small" onClick={()=>show(<DetailDialog kind={item.kind} summary={sum}/>)}>Detay</button></td>
            </tr>)}</tbody>
          </table></div>:<Empty>Henüz puan girilmedi.</Empty>}
          {item.comments?.length>0&&<div className="stack gap8">
            <h3><MessageSquare size={16}/> Ayrıca belirtilenler ({item.comments.length})</h3>
            {item.comments.map((c,i)=><div key={i} className="version">
              <small className="muted"><b>{full(c.rater)}</b> {c.rater.idx?`(${code(c.rater.idx)})`:''} · {when(c.created)}</small>
              <p style={{whiteSpace:'pre-wrap',color:'var(--ink)'}}>{c.comment}</p>
            </div>)}
          </div>}
          {item.waiting?.length>0&&<small className="muted">Henüz göndermeyenler ({item.waiting.length}): {item.waiting.map(w=>full(w)+(w.idx?' ('+code(w.idx)+')':'')).join(', ')}</small>}
        </div>}
      </>}
  </Card>
}

export function Evaluations(){
  const {s,admin}=useApp()
  if(!s.published) return <>
    <PageTitle title="Değerlendirme" desc="Takım içi katkı ve süreç değerlendirmeleri."/>
    <Card><Empty icon={ClipboardCheck}>Takımlar yayımlandıktan sonra değerlendirme modülleri buradan yönetilir.</Empty></Card>
  </>
  const forms=s.evals?.forms||[]
  const manage=s.evals?.manage||[]
  if(!admin) {
    return <div className="narrow">
      <PageTitle title="Değerlendirme" desc="Açık olan değerlendirme formlarını doldurup gönderebilirsiniz."/>
      {forms.length?forms.map(f=><EvalFormCard key={f.kind} form={f}/>):
        <Card><Empty icon={ClipboardCheck}>Şu anda açık bir değerlendirme bulunmuyor.</Empty></Card>}
    </div>
  }
  return <>
    <PageTitle title="Değerlendirmeler" desc="Modüller kapalı başlar; ders sırasında istediğiniz değerlendirmeyi tek tıkla aktif edip kapatabilirsiniz."/>
    {forms.length>0&&<div className="stack gap16">
      {forms.map(f=><EvalFormCard key={f.kind} form={f}/>)}
    </div>}
    <div className="stack gap16">
      {manage.map(item=><AdminManageCard key={item.kind} item={item}/>)}
    </div>
  </>
}
