import React,{createContext,useContext,useEffect,useRef,useState} from 'react'
import {X,AlertCircle,Check,Clock3,ChevronRight,LoaderCircle} from 'lucide-react'
export const AppContext=createContext(null)
export const useApp=()=>useContext(AppContext)
export const labels={mid:'Ara rapor',final:'Final raporu',slides:'Sunum dosyası'}
export const formatFor=kind=>kind==='slides'?'PDF veya PPTX · 30 MB':'PDF · 10 MB'
export const roleFor=m=>m.role==='rep'?'Sınıf temsilcisi':m.role==='teacher'?'Ders sorumlusu':m.captain?'Takım kaptanı':m.idx?'Takım üyesi':'Öğrenci'
export const full=p=>p?p.first+' '+p.last:''
export const code=idx=>idx?'T'+String(idx).padStart(2,'0'):'Tüm sınıf'
export const size=n=>n>=1000000000?(n/1e9).toLocaleString('tr-TR',{maximumFractionDigits:2})+' GB':n>=1000000?(n/1e6).toLocaleString('tr-TR',{maximumFractionDigits:2})+' MB':n>=1000?(n/1e3).toLocaleString('tr-TR',{maximumFractionDigits:1})+' KB':n+' B'
export const date=(time,opts={day:'numeric',month:'long',year:'numeric'})=>time?new Date(time).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',...opts}):'Henüz açıklanmadı'
export const dayLabel=t=>date(t,{day:'numeric',month:'long',weekday:'long'})
export const time=t=>date(t,{hour:'2-digit',minute:'2-digit'})
export const when=t=>date(t,{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
export const inputTime=x=>x?new Date(x+10800000).toISOString().slice(0,16):''
export const parseTime=x=>x?Date.parse(x+':00+03:00'):null
export const remaining=(ms,seconds=false)=>{
  const n=Math.max(0,Math.ceil(ms/1000)),days=Math.floor(n/86400),hours=Math.floor(n/3600)%24,min=Math.floor(n/60)%60
  if(seconds) return [Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')
  return [days?days+' gün':'',hours?hours+' saat':'',!days && min?min+' dk':'',n<60?n+' sn':''].filter(Boolean).join(' ')
}
export function useNow() {
  const {offset}=useApp()
  const [tick,set]=useState(Date.now)
  useEffect(()=>{const t=setInterval(()=>set(Date.now()),1000);return()=>clearInterval(t)},[])
  return tick+offset
}
export function Timer({end,seconds=false,suffix=' kaldı'}) {
  const now=useNow()
  return <span className="digits">{now<end?remaining(end-now,seconds)+suffix:'Süre doldu'}</span>
}
export const fieldData=e=>Object.fromEntries(new FormData(e.currentTarget))
export function Brand(){return <div className="brand"><img src="/logo.svg" width="39" height="39" alt=""/>Proje Atölyesi</div>}
export function Avatar({person}) {
  return <span className={'avatar tone'+(person.id%5)} aria-hidden="true">{person.first[0]}{person.last[0]}</span>
}
export function Person({person,extra}) {
  return <div className="person"><Avatar person={person}/><div><b>{full(person)}</b><small>{extra||person.email}</small></div></div>
}
export function Badge({tone='',icon:Icon,children}) {
  return <span className={'badge '+tone}>{Icon&&<Icon size={14} strokeWidth={2.1}/>}{children}</span>
}
export function Card({title,icon:Icon,tools,children,className=''}) {
  return <section className={'card '+className}>
    {title&&<div className="card-head"><h2>{Icon&&<Icon size={21}/>}{title}</h2>{tools}</div>}
    {children}
  </section>
}
export function PageTitle({title,desc,children}) {
  return <div className="page-title"><div><h1>{title}</h1>{desc&&<p>{desc}</p>}</div>{children}</div>
}
export function Empty({icon:Icon=Clock3,children}) {
  return <div className="empty"><Icon size={26}/><div>{children}</div></div>
}
export function Notice({children,tone=''}) {
  return <div className={'notice '+tone}><AlertCircle size={17}/><div>{children}</div></div>
}
export function LinkButton({children,onClick}) {
  return <button className="text-link" onClick={onClick}>{children}<ChevronRight size={16}/></button>
}
export function Action({children,disabled,...props}) {
  const {busy}=useApp()
  return <button {...props} disabled={busy||disabled} className={'btn primary '+(props.className||'')}>{children}</button>
}
export function Dialog({title,children,wide=false}) {
  const {close,busy}=useApp()
  const ref=useRef()
  useEffect(()=>{
    const before=document.activeElement
    const esc=e=>{
      if(e.key==='Escape') close()
      if(e.key==='Tab') {
        const tabs=[...ref.current.querySelectorAll('a,button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')]
        const first=tabs[0],last=tabs.at(-1)
        if(document.activeElement===first && e.shiftKey){last?.focus();e.preventDefault()}
        if(document.activeElement===last && !e.shiftKey){first?.focus();e.preventDefault()}
      }
    }
    document.body.style.overflow='hidden'
    ref.current?.focus()
    document.addEventListener('keydown',esc)
    return()=>{document.body.style.overflow='';document.removeEventListener('keydown',esc);before?.focus({preventScroll:true})}
  },[])
  return <div className="backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)close()}}>
    <section ref={ref} role="dialog" tabIndex="-1" aria-modal="true" aria-label={title} className={'dialog '+(wide?'wide':'')}>
      <div className="dialog-head"><h2>{title}</h2><button disabled={busy} className="iconbtn" aria-label="Kapat" onClick={close}><X size={21}/></button></div>
      {children}
    </section>
  </div>
}
export function Confirm({title,children,accept='Onayla',onAccept}) {
  const {close,busy}=useApp()
  return <Dialog title={title}><div className="stack gap16">{children}</div><div className="actions end">
    <button className="btn" disabled={busy} onClick={close}>Vazgeç</button>
    <Action onClick={onAccept}><Check size={17}/>{accept}</Action></div></Dialog>
}
export function TeamSelect({value,onChange,all=false,name='idx',teams}) {
  const {s}=useApp()
  return <select aria-label="Takım" name={name} value={value} onChange={e=>onChange?.(Number(e.target.value))}>
    {all&&<option value="0">Tüm sınıf</option>}
    {(teams||s.teams||[]).map(t=><option key={t.idx} value={t.idx}>{code(t.idx)} · {t.name}</option>)}
  </select>
}
export function Spinner() {return <div className="spinner" role="status"><LoaderCircle size={23}/>Yükleniyor…</div>}
