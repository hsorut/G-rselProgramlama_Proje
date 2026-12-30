import React,{useEffect,useState} from 'react'
import {Presentation,Vote,Medal,Play,Square,Clock3,CheckCircle2,AlertCircle,Plus,Trash2,ArrowUp,ArrowDown,GripVertical,
  Save,RotateCcw,Trophy,ShieldAlert,UsersRound,Send,Lock,Check,Hourglass,CalendarDays} from 'lucide-react'
import {useApp,Action,Badge,Card,PageTitle,Dialog,Notice,Empty,Confirm,Timer,useNow,when,time,dayLabel,code,full,
  inputTime,parseTime} from './common'
import {examplePlan,planInfo,minute} from './schedule'
import {Presentations} from './student'

const clone=rows=>rows.map(r=>({...r}))
function swapSlots(list,a,b){
  const next=clone(list),firstStart=list[0].start
  const durations=next.map(r=>r.end-r.start)
  const [moved]=next.splice(a,1)
  next.splice(b,0,moved)
  const [dur]=durations.splice(a,1)
  durations.splice(b,0,dur)
  for(let i=Math.min(a,b);i<next.length;i++){
    const s=i?next[i-1].end:firstStart
    next[i]={...next[i],start:s,end:s+durations[i]}
  }
  return next
}

function ShiftDialog({rows,doneSet,onApply}){
  const [mins,setMins]=useState(5)
  const delta=Number(mins||0)*minute
  const preview=rows.map(r=>r.idx&&doneSet.has(r.idx)?{before:r,after:r,locked:true}:
    {before:r,after:{...r,start:r.start+delta,end:r.end+delta}})
  const valid=delta!==0 && preview.every(p=>p.after.end>p.after.start) && preview.every((p,i)=>!i||p.after.start>=preview[i-1].after.end)
  const info=planInfo(preview.map(p=>p.after))
  return <Dialog wide title="Program saatlerini topluca kaydır">
    <div className="stack gap16">
      <div className="inline-form">
        <label>Kaydırma (dakika)<input type="number" min="-60" max="180" value={mins} onChange={e=>setMins(e.target.value)}/></label>
        <div className="chips">{[5,10,15,20,-5].map(n=><button type="button" key={n} aria-selected={Number(mins)===n} onClick={()=>setMins(n)}>{n>0?'+'+n:n} dk</button>)}</div>
      </div>
      <small className="muted">Sunumu tamamlanmış takımların saatleri korunur, diğer satırlar kaydırılır.</small>
      {info.over>0&&<Notice tone="amber">Yeni plan üç saatlik oturumu {info.over} dakika aşıyor.</Notice>}
      <div className="table-wrap"><table className="table compact">
        <thead><tr><th>Bölüm</th><th>Önceki saat</th><th>Yeni saat</th></tr></thead>
        <tbody>{preview.map(({before:b,after:a,locked},i)=><tr key={i} className={locked?'dim':''}>
          <td>{b.idx?code(b.idx)+' · '+b.label:b.label}{locked&&' (tamamlandı)'}</td>
          <td>{time(b.start)} – {time(b.end)}</td>
          <td><b>{time(a.start)} – {time(a.end)}</b></td>
        </tr>)}</tbody>
      </table></div>
      <Action disabled={!valid} onClick={()=>onApply(preview.map(p=>p.after))}>Taslağa uygula</Action>
    </div>
  </Dialog>
}

export function Schedule(){
  const {s,mutate,show,busy}=useApp(),now=useNow()
  if(!s.published) return <><PageTitle title="Sunum programı" desc="Üç saatlik oturum planı ve canlı geri sayım."/>
    <Card><Empty icon={Presentation}>Takımlar yayımlandıktan sonra sunum programı hazırlanabilir.</Empty></Card></>
  const [rows,setRows]=useState(()=>clone(s.plan||[])),[base,setBase]=useState(s.planVersion),[dirty,setDirty]=useState(false)
  const [talkInput,setTalkInput]=useState(()=>inputTime(s.talk||s.plan?.[0]?.start))
  const [drag,setDrag]=useState(null)
  useEffect(()=>{if(!dirty&&base!==s.planVersion){setRows(clone(s.plan||[]));setBase(s.planVersion)}},[s.planVersion,dirty])
  const stale=dirty&&base!==s.planVersion
  const teamOf=idx=>s.teams.find(t=>t.idx===idx)
  const live=s.liveTalk?.active||null
  const doneSet=new Set(s.liveTalk?.done||[])
  const orderedTeams=[
    ...rows.filter(r=>r.idx).map(r=>teamOf(r.idx)).filter(Boolean),
    ...s.teams.filter(t=>!rows.some(r=>r.idx===t.idx))
  ]
  const info=planInfo(rows)
  const missing=s.teams.filter(t=>!rows.some(r=>r.idx===t.idx))
  const overlaps=new Set()
  rows.forEach((r,i)=>{if(i&&r.start<rows[i-1].end){overlaps.add(i-1);overlaps.add(i)}})

  const change=fn=>{setRows(r=>fn(clone(r)));setDirty(true)}
  function generate(){
    const start=parseTime(talkInput)||s.talk||Math.ceil(now/3600000)*3600000
    const ordered=rows.filter(r=>r.idx).map(r=>teamOf(r.idx)).filter(Boolean)
    const list=ordered.length===s.teams.length?ordered:s.teams
    setRows(examplePlan(list,start));setDirty(true)
  }
  function addBreak(){
    change(list=>{
      const last=list.at(-1),start=last?last.end:(parseTime(talkInput)||s.talk||Math.ceil(now/3600000)*3600000)
      list.push({idx:null,label:'Ara',start,end:start+10*minute})
      return list
    })
  }
  function addMissing(t){
    change(list=>{
      const dur=35*minute
      const last=list.at(-1),start=last?last.end:(parseTime(talkInput)||s.talk||Math.ceil(now/3600000)*3600000)
      list.push({idx:t.idx,label:'Sunum',start,end:start+dur})
      return list
    })
  }
  function moveRow(from,to){
    if(to<0||to>=rows.length||from===to) return
    change(list=>swapSlots(list,from,to))
  }
  function save(){
    const payload={rows,version:base}
    if(info.over>0) return show(<Confirm title="180 dakika sınırı aşılıyor" accept="Yine de kaydet"
      onAccept={()=>mutate('schedule',{...payload,confirm:true},'Sunum programı kaydedildi.',(_,next)=>{setDirty(false);setRows(clone(next.plan));setBase(next.planVersion)})}>
      <Notice tone="amber">Toplam süre {info.duration} dakika ({info.over} dakika aşım). Onaylarsanız program bu haliyle öğrencilere yayımlanır.</Notice>
    </Confirm>)
    mutate('schedule',payload,'Sunum programı kaydedildi.',(_,next)=>{setDirty(false);setRows(clone(next.plan));setBase(next.planVersion)})
  }
  return <>
    <PageTitle title="Sunum programı" desc="Sunumlar takvim saatine göre kendi kendine başlamaz; takım hazır olduğunda 35 dk sayacı siz başlatırsınız.">
      <div className="actions">
        {rows.length>0&&<button className="btn" onClick={()=>show(<ShiftDialog rows={rows} doneSet={doneSet} onApply={next=>{setRows(next);setDirty(true);show(null)}}/>)}><Clock3 size={17}/>Saatleri kaydır</button>}
        <Action disabled={!dirty||stale||!rows.length||missing.length>0||info.errors.length>0} onClick={save}><Save size={17}/>Programı kaydet</Action>
      </div>
    </PageTitle>
    {stale&&<Notice tone="red">Program başka bir yönetici tarafından güncellendi. <button className="text-link" onClick={()=>{setRows(clone(s.plan));setBase(s.planVersion);setDirty(false)}}>Güncel programı yükle</button></Notice>}
    <Card title="Canlı sunum kontrolü (Elle başlatma · 35 dk)" icon={Play} className={live?'live-banner':''}>
      {live&&<div className="row-between wrap gap12">
        <div>
          <div className="row-wrap"><Badge tone="violet">Şu anda sunumda</Badge>
            <b>{code(live.idx)} · {teamOf(live.idx)?.name}</b>
            <span className="muted">{teamOf(live.idx)?.title}</span></div>
          <small className="muted">Başlangıç {time(live.started)} · Planlanan bitiş {time(live.ends)}</small>
        </div>
        <div className="actions">
          <span className="countdown"><Hourglass size={17}/><Timer end={live.ends} seconds/></span>
          <button type="button" className="btn small" disabled={busy} onClick={()=>mutate('talkExtend',{minutes:5},'+5 dakika eklendi.')}>+5 dk</button>
          <button type="button" className="btn small" disabled={busy} onClick={()=>mutate('talkExtend',{minutes:-5},'5 dakika kısaltıldı.')}>-5 dk</button>
          <button type="button" className="btn small" disabled={busy} onClick={()=>mutate('talkStart',{idx:live.idx,minutes:35},code(live.idx)+' için 35 dk yeniden başlatıldı.')}><RotateCcw size={15}/>35 dk sıfırla</button>
          <button type="button" className="btn danger small" disabled={busy} onClick={()=>mutate('talkStop',{finish:true},code(live.idx)+' sunumu tamamlandı.')}><Square size={14}/>Sunumu bitir</button>
        </div>
      </div>}
      <div className="grid3">
        {orderedTeams.map(t=>{
          const isLive=live?.idx===t.idx,isDone=doneSet.has(t.idx)
          return <div key={t.idx} className={'ballot-box'+(isLive?' open':'')}>
            <div className="row-between">
              <b>{code(t.idx)} · {t.name}</b>
              {isLive?<Badge tone="violet">Sunumda</Badge>:isDone?<Badge tone="green" icon={CheckCircle2}>Tamamlandı</Badge>:<Badge>Hazır</Badge>}
            </div>
            <small className="muted">{t.title||'Proje adı girilmedi'}</small>
            <div className="actions">
              {!isLive&&<Action className="small" disabled={busy} onClick={()=>mutate('talkStart',{idx:t.idx,minutes:35},code(t.idx)+' için 35 dakikalık sunum başlatıldı.')}>
                <Play size={15}/>{isDone?'Tekrar 35 dk başlat':'35 dk sunumu başlat'}
              </Action>}
              {isDone&&!isLive&&<button type="button" className="btn small" disabled={busy} onClick={()=>mutate('talkReset',{idx:t.idx},'Tamamlandı işareti kaldırıldı.')}>Geri al</button>}
            </div>
          </div>
        })}
      </div>
    </Card>
    <div className="board wide-left">
      <Card title="Tahmini oturum sırası ve saatleri" icon={Presentation}>
        <div className="stack gap12">
          <div className="toolbar">
            <div className="inline-form">
              <label>Oturum başlangıcı<input type="datetime-local" value={talkInput} onChange={e=>setTalkInput(e.target.value)}/></label>
              <button className="btn" onClick={generate}><RotateCcw size={16}/>180 dk örnek plan oluştur</button>
            </div>
            <div className="actions">
              <button className="btn small" onClick={addBreak}><Plus size={15}/>Ara / bölüm ekle</button>
              {missing.map(t=><button key={t.idx} className="btn small" onClick={()=>addMissing(t)}><Plus size={15}/>{code(t.idx)} ekle</button>)}
            </div>
          </div>
          {rows.length?<div className="plan-editor">
            {rows.map((r,i)=>{
              const team=teamOf(r.idx),bad=overlaps.has(i)||!r.start||!r.end||r.start>=r.end
              return <div key={i} className={'plan-edit-row'+(bad?' bad':'')}
                draggable onDragStart={()=>setDrag(i)} onDragOver={e=>e.preventDefault()}
                onDrop={()=>{if(drag!=null){moveRow(drag,i);setDrag(null)}}}>
                <GripVertical size={16} className="grip" aria-hidden="true"/>
                <span className="plan-tag">{team?<Badge tone="violet">{code(team.idx)} · {team.name}</Badge>:<Badge>Bölüm</Badge>}</span>
                <input aria-label={(i+1)+'. satır başlığı'} value={r.label} maxLength={50}
                  onChange={e=>change(l=>{l[i].label=e.target.value;return l})}/>
                <input type="datetime-local" aria-label={(i+1)+'. satır başlangıcı'} value={inputTime(r.start)}
                  onChange={e=>change(l=>{l[i].start=parseTime(e.target.value);return l})}/>
                <input type="datetime-local" aria-label={(i+1)+'. satır bitişi'} value={inputTime(r.end)}
                  onChange={e=>change(l=>{l[i].end=parseTime(e.target.value);return l})}/>
                <small className="nowrap muted">{r.start&&r.end?Math.round((r.end-r.start)/minute)+' dk':''}</small>
                <div className="row-btns">
                  <button className="iconbtn" aria-label="Yukarı taşı" disabled={i===0} onClick={()=>moveRow(i,i-1)}><ArrowUp size={15}/></button>
                  <button className="iconbtn" aria-label="Aşağı taşı" disabled={i===rows.length-1} onClick={()=>moveRow(i,i+1)}><ArrowDown size={15}/></button>
                  {!r.idx&&<button className="iconbtn" aria-label="Satırı sil" onClick={()=>change(l=>l.filter((_,j)=>j!==i))}><Trash2 size={15}/></button>}
                </div>
              </div>
            })}
          </div>:<Empty icon={CalendarDays}>Henüz program yok. Başlangıç saatini seçip “180 dk örnek plan oluştur” ile taslak hazırlayabilir veya satırları tek tek ekleyebilirsiniz.</Empty>}
        </div>
      </Card>
      <div className="stack">
        <Card title="Süre ve denetim" icon={Clock3}>
          <div className="facts">
            <div><small>Toplam</small><b>{Math.round(info.duration)} / 180 dk</b></div>
            <div><small>Aşım</small><b>{info.over?Math.round(info.over)+' dk':'Yok'}</b></div>
            <div><small>Takım</small><b>{s.teams.length-missing.length} / {s.teams.length}</b></div>
          </div>
          {missing.length>0&&<Notice tone="red">Programda eksik takım: {missing.map(t=>code(t.idx)).join(', ')}</Notice>}
          {info.errors.map(e=><Notice key={e} tone="red">{e}</Notice>)}
          {info.over>0&&!info.errors.length&&<Notice tone="amber">Oturum 180 dakikayı {Math.round(info.over)} dakika aşıyor. Kaydederken onay istenir.</Notice>}
          {rows.length>0&&!missing.length&&!info.errors.length&&!info.over&&<Notice tone="green">Program kurallara uygun ({dayLabel(rows[0].start)} · {time(rows[0].start)} – {time(rows.at(-1).end)}).</Notice>}
          <small className="muted">Örnek plan 4 takımda 35’er dk, 5 takımda 28’er dk (oy + geçiş dahil) ve toplam 40 dk hazırlık, ara, teknik pay ve kapanış ayırır.</small>
        </Card>
        <Presentations full/>
      </div>
    </div>
  </>
}

// ---------- Oylama ve Sonuçlar ----------
const fmtAvg=n=>n==null?'—':Number(n).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})

function PublishedResults({embedded=false}){
  const {s,admin}=useApp()
  const rows=s.voting?.rows||[]
  const teamOf=idx=>s.teams.find(t=>t.idx===idx)
  const podium=rows.filter(r=>r.rank<=3)
  const mine=!admin&&rows.find(r=>r.idx===s.me.idx)
  return <div className="stack gap16">
    {!embedded&&<PageTitle title="Sonuçlar" desc={'Sonuçlar '+when(s.voting.published)+' tarihinde açıklandı.'}/>}
    <div className="podium">{podium.map(r=>{
      const t=teamOf(r.idx)
      return <Card key={r.idx} className={'podium-card rank'+r.rank}>
        <span className="medal"><Trophy size={22}/>{r.rank}. sıra</span>
        <h3>{code(r.idx)} · {t?.name}</h3>
        <p>{t?.title||'Proje adı girilmedi'}</p>
        <div className="score-line"><b>{fmtAvg(r.average)}</b><small>ana ortalama{admin&&` · ${r.n} oy`}</small></div>
        {!!r.tie&&<Badge tone="violet">Eşitlik turu ile sıralandı</Badge>}
      </Card>
    })}</div>
    {!admin&&mine&&<Card title="Takımının sonucu" icon={Medal}>
      <div className="row-between wrap">
        <div><b>{mine.rank}. sıra · {code(mine.idx)} · {teamOf(mine.idx)?.name}</b><small className="block muted">{teamOf(mine.idx)?.title}</small></div>
        <div className="score-line"><b>{fmtAvg(mine.average)}</b><small>ana ortalama</small></div>
      </div>
    </Card>}
    {admin&&<Card title="Tüm sıralama" icon={Medal} className="table-card"><div className="table-wrap"><table className="table">
      <thead><tr><th>Sıra</th><th>Takım</th><th>Proje</th><th>Ana ortalama</th><th>Geçerli oy</th><th>Not</th></tr></thead>
      <tbody>{rows.map(r=>{const t=teamOf(r.idx);return <tr key={r.idx}>
        <td><b>{r.rank}</b></td><td>{code(r.idx)} · {t?.name}</td><td>{t?.title||'—'}</td>
        <td><b>{fmtAvg(r.average)}</b></td><td>{r.n}</td>
        <td>{r.tie?<Badge tone="violet">Ek tur</Badge>:<span className="muted">Ana tur</span>}</td>
      </tr>})}</tbody>
    </table></div></Card>}
  </div>
}

function StudentVoting(){
  const {s,mutate,busy}=useApp(),now=useNow()
  const v=s.voting
  const cur=v?.current && v.current.ends>now ? v.current : null
  const key=cur?`${cur.round}:${cur.idx}:${cur.opened}`:''
  const [score,setScore]=useState(null)
  useEffect(()=>setScore(null),[key])

  if(v?.published) return <>
    <PageTitle title="Oylama ve sonuçlar" desc="Oylama tamamlandı. İlk üç projeyi ve takımının sonucunu aşağıda görebilirsin."/>
    <PublishedResults embedded/>
  </>
  const team=cur&&s.teams.find(t=>t.idx===cur.idx)
  const submit=()=>{if(!score||!cur) return; mutate('vote',{round:cur.round,idx:cur.idx,opened:cur.opened,score},'Oyun kaydedildi.')}
  return <div className="narrow">
    <PageTitle title="Öğrenci oylaması" desc="Açık sunum için 1–10 arasında tam sayı seçip onaylayın. Sayıya dokunmak tek başına oy göndermez."/>
    {!cur?<Card><Empty icon={Vote}>Şu anda açık oylama yok. Sunum tamamlandığında yönetici turu başlatır.</Empty></Card>:
      <Card className="ballot-card">
        <div className="stack gap16">
          <div className="row-between wrap">
            <Badge tone="violet">{cur.round===1?'Ana tur':'Eşitlik turu'}</Badge>
            <span className="countdown"><Hourglass size={16}/><Timer end={cur.ends} seconds/></span>
          </div>
          <div>
            <small className="muted">{code(cur.idx)} · {team?.name}</small>
            <h2>{team?.title||team?.name}</h2>
          </div>
          {v.voted?<Notice tone="green">Bu tur için oyun kaydedildi. Gönderilen oy değiştirilemez.</Notice>:
            !v.eligible?<Notice>{cur.idx===s.me.idx?'Kendi takımının projesine oy veremezsin.':'Bu eşitlik turunda takımın aday grubunda olduğu için oy kullanamazsın.'}</Notice>:
            <>
              <div className="score-grid" role="radiogroup" aria-label="Puan seç">
                {[[1,2,3,4,5],[6,7,8,9,10]].map((row,ri)=><div className="score-row" key={ri}>
                  {row.map(n=><button type="button" key={n} role="radio" aria-checked={score===n}
                    className={'score-btn'+(score===n?' active':'')} disabled={busy} onClick={()=>setScore(n)}>{n}</button>)}
                </div>)}
              </div>
              <Action className="vote-submit" disabled={!score||busy} onClick={submit}>
                <Send size={18}/>{score?`${score} puan gönder`:'Önce bir puan seçin'}
              </Action>
            </>}
        </div>
      </Card>}
  </div>
}

function ParticipationDialog({b,students,team}){
  const people=new Map(students.map(p=>[p.id,p]))
  const voted=b.participated.map(id=>people.get(id)).filter(Boolean)
  const waiting=b.voters.filter(id=>!b.participated.includes(id)).map(id=>people.get(id)).filter(Boolean)
  return <Dialog wide title={`${code(b.idx)} · ${team?.name} katılım listesi`}>
    <div className="stack gap16">
      <Notice>Kişisel puanlar hiçbir yerde tutulmaz. Yalnızca öğrencinin bu turda oy kullanıp kullanmadığı görünür.</Notice>
      <div className="board">
        <Card title={`Oy verenler (${voted.length})`} icon={CheckCircle2}>
          {voted.length?voted.map(p=><div key={p.id} className="list-row"><small><b>{full(p)}</b> · {code(p.idx)}</small></div>):<Empty>Henüz oy verilmedi.</Empty>}
        </Card>
        <Card title={`Beklenenler (${waiting.length})`} icon={Clock3}>
          {waiting.length?waiting.map(p=><div key={p.id} className="list-row"><small><b>{full(p)}</b> · {code(p.idx)}</small></div>):<Empty icon={CheckCircle2}>Uygun tüm öğrenciler oy verdi.</Empty>}
        </Card>
      </div>
    </div>
  </Dialog>
}

function AdminVoting(){
  const {s,mutate,show,go}=useApp(),now=useNow()
  if(!s.published) return <><PageTitle title="Oylama" desc="Sunum sonrası 180 saniyelik oylama turları."/>
    <Card><Empty icon={Vote}>Takımlar yayımlandıktan sonra oylama turları hazırlanır.</Empty></Card></>
  const v=s.voting,cur=v.current&&v.current.ends>now?v.current:null
  const teamOf=idx=>s.teams.find(t=>t.idx===idx)
  const rounds=[]
  for(const b of v.ballots||[]){
    let g=rounds.find(r=>r.round===b.round)
    if(!g){g={round:b.round,generation:b.generation,items:[]};rounds.push(g)}
    g.items.push(b)
  }
  const activeBallot=cur&&(v.ballots||[]).find(b=>b.round===cur.round&&b.idx===cur.idx)
  const lowSingle=(v.ballots||[]).some(b=>b.n===1)
  return <>
    <PageTitle title="Oylama yönetimi" desc="Aynı anda yalnız bir proje oylamaya açılır. Tur 180 saniye sonra sunucu saatine göre otomatik kapanır.">
      {!cur&&!v.published&&<button className="btn" onClick={()=>go('sonuclar')}><Medal size={17}/>Sonuçlar ve yayım</button>}
    </PageTitle>
    {v.published&&<Notice tone="green">Sonuçlar yayımlandı. Oylama kilitli. <button className="text-link" onClick={()=>go('sonuclar')}>Sonuçları gör</button></Notice>}
    {cur&&activeBallot&&<Card className="live-banner">
      <div className="row-between wrap gap12">
        <div>
          <div className="row-wrap"><Badge tone="violet">Açık tur</Badge><b>{code(cur.idx)} · {teamOf(cur.idx)?.name}</b>
            <span className="muted">{teamOf(cur.idx)?.title}</span></div>
          <small className="muted">Katılım: {activeBallot.participated.length} / {activeBallot.voters.length} uygun öğrenci · Canlı puan toplamı gizlidir.</small>
        </div>
        <div className="row-wrap">
          <Timer end={cur.ends} seconds/>
          <button className="btn small" onClick={()=>show(<ParticipationDialog b={activeBallot} students={s.students} team={teamOf(cur.idx)}/>)}>Katılımı gör</button>
        </div>
      </div>
    </Card>}
    {!cur&&!v.published&&(v.ties||[]).length>0&&<Card title="Eşitlik tespit edildi" icon={AlertCircle}>
      <div className="stack gap12">
        {v.ties.map(t=><div key={t.round+':'+t.ids.join()} className="row-between wrap list-row">
          <div><b>{t.ids.map(code).join(' · ')}</b> eşit ortalamaya sahip.
            <small className="block muted">{t.ids.length===s.teams.length?'Tüm takımlar eşit: bütün öğrenciler kendi takımları dışındaki adaylara yeniden oy verir.':'Aday takımların üyeleri bu ek turda oy kullanmaz; diğer takımlar adayları yeniden puanlar.'}</small></div>
          <Action onClick={()=>mutate('tie',{round:t.round,ids:t.ids},'Eşitlik turu oluşturuldu.')}><Plus size={16}/>Ek oylama turu oluştur</Action>
        </div>)}
      </div>
    </Card>}
    {lowSingle&&!v.published&&<Notice tone="amber"><b>Gizlilik uyarısı:</b> Tek oy alan bir projede ortalama o puanı doğrudan gösterir; yeniden açılan turlarda az sayıda ek oy da çıkarım riski doğurur. Yayım öncesinde katılım sayılarını kontrol edin.</Notice>}
    <div className="stack gap16">
      {rounds.map(g=><Card key={g.round} title={g.round===1?'Ana tur':'Eşitlik turu #'+(g.round-1)+' (aşama '+g.generation+')'} icon={Vote}>
        <div className="grid3">{g.items.map(b=>{
          const t=teamOf(b.idx),isOpen=cur&&cur.round===b.round&&cur.idx===b.idx
          const avg=(v.averages||[]).find(a=>a.round===b.round&&a.idx===b.idx)
          const done=b.opened&&!isOpen
          return <div key={b.idx} className={'ballot-box'+(isOpen?' open':'')}>
            <div className="row-between"><b>{code(b.idx)} · {t?.name}</b>
              {isOpen?<Badge tone="violet">Açık</Badge>:b.locked?<Badge icon={Lock}>Kilitli</Badge>:done?<Badge tone="green">{b.n} / {b.voters.length} oy</Badge>:<Badge>Bekliyor</Badge>}
            </div>
            <small className="muted">{t?.title||'Proje adı bekleniyor'}</small>
            {!cur&&avg&&b.n>0&&<div className="muted"><small>Tur ortalaması: <b>{fmtAvg(avg.average)}</b> ({b.n} oy)</small></div>}
            <div className="actions">
              <button className="btn small" onClick={()=>show(<ParticipationDialog b={b} students={s.students} team={t}/>)}><UsersRound size={15}/>Katılım ({b.participated.length}/{b.voters.length})</button>
              {!v.published&&!b.locked&&!isOpen&&<Action className="small" disabled={!!cur}
                onClick={()=>mutate('open',{round:b.round,idx:b.idx},code(b.idx)+' için 180 saniyelik oylama başlatıldı.')}>
                <Play size={15}/>{b.opened?'Eksik katılım için yeniden aç':'180 sn turu başlat'}</Action>}
            </div>
          </div>
        })}</div>
      </Card>)}
    </div>
  </>
}

export function Voting(){
  const {admin}=useApp()
  return admin?<AdminVoting/>:<StudentVoting/>
}

export function Results(){
  const {s,mutate,show,go}=useApp(),now=useNow()
  if(!s.published) return <><PageTitle title="Sonuçlar" desc="Sıralama, eşitlik kontrolü ve sonuç yayımı."/>
    <Card><Empty icon={Medal}>Takımlar yayımlandıktan sonra sonuç ekranı açılır.</Empty></Card></>
  const v=s.voting
  if(v.published) return <PublishedResults/>
  const cur=v.current&&v.current.ends>now?v.current:null
  const teamOf=idx=>s.teams.find(t=>t.idx===idx)
  const mainBallots=(v.ballots||[]).filter(b=>b.round===1)
  const zeroVote=(v.ballots||[]).filter(b=>!b.n)
  const singleVote=(v.ballots||[]).filter(b=>b.n===1)
  function publish(){
    show(<Confirm title="Sonuçları onayla ve yayımla" accept="Sonuçları yayımla"
      onAccept={()=>mutate('results',{confirm:true},'Sonuçlar yayımlandı.')}>
      <Notice tone="amber">Yayımdan sonra oylama ve proje adları kalıcı olarak kapanır. Öğrenciler yalnızca ilk üç takımı ve kendi takımlarının sırasını görür; 4. ve 5. sıralar diğer öğrencilerin ağ yanıtına dahi eklenmez.</Notice>
      {singleVote.length>0&&<Notice tone="red">Tek oy alan kayıt var ({singleVote.map(b=>code(b.idx)).join(', ')}). Tek oyun ortalaması puanı açığa çıkarabilir.</Notice>}
    </Confirm>)
  }
  return <>
    <PageTitle title="Sonuçlar" desc="Her aday en az bir geçerli oy almadan ve eşitlikler çözülmeden sonuçlar yayımlanamaz.">
      <Action disabled={!!cur||!v.complete} onClick={publish}><Check size={17}/>Sonuçları yayımla</Action>
    </PageTitle>
    {cur&&<Notice tone="violet">Şu anda açık bir oylama turu var ({code(cur.idx)}). Tur kapanana kadar sıralama hesaplanmaz. <button className="text-link" onClick={()=>go('oylama')}>Oylamaya git</button></Notice>}
    {!cur&&zeroVote.length>0&&<Notice tone="red">Henüz oy almamış adaylar var: {zeroVote.map(b=>`${code(b.idx)} (tur ${b.round})`).join(', ')}. Oylama sayfasından ilgili turu başlatın.</Notice>}
    {!cur&&(v.ties||[]).length>0&&<Notice tone="amber">Çözülmemiş eşitlik var: {v.ties.map(t=>t.ids.map(code).join(' = ')).join(', ')}. <button className="text-link" onClick={()=>go('oylama')}>Ek tur oluştur</button></Notice>}
    {singleVote.length>0&&<Notice tone="amber"><ShieldAlert size={16}/><b>Gizlilik sınırı:</b> Tek geçerli oyu bulunan takımın ortalaması verilen puanı doğrudan gösterir. Yeniden açılan turlarda az sayıda yeni oy eklenmesi de çıkarım riski taşır.</Notice>}
    {!cur&&v.complete&&<Card title="Yayıma hazır sıralama önizlemesi" icon={Trophy} className="table-card">
      <div className="table-wrap"><table className="table">
        <thead><tr><th>Sıra</th><th>Takım</th><th>Proje</th><th>Ana ortalama</th><th>Ana tur oyu</th><th>Sıralama kaynağı</th><th>Öğrenci görünürlüğü</th></tr></thead>
        <tbody>{v.order.map(r=>{const t=teamOf(r.idx);return <tr key={r.idx}>
          <td><b>{r.rank}</b></td><td>{code(r.idx)} · {t?.name}</td><td>{t?.title||'—'}</td>
          <td><b>{fmtAvg(r.average)}</b></td><td>{r.n}</td>
          <td>{r.tie?<Badge tone="violet">Eşitlik turu</Badge>:<span className="muted">Ana tur</span>}</td>
          <td>{r.rank<=3?<Badge tone="green">Tüm sınıf</Badge>:<Badge>Yalnız {code(r.idx)} ve yönetim</Badge>}</td>
        </tr>})}</tbody>
      </table></div>
    </Card>}
    {!cur&&!v.complete&&mainBallots.length>0&&<Card title="Mevcut sayım durumu" icon={Vote} className="table-card">
      <div className="table-wrap"><table className="table">
        <thead><tr><th>Tur</th><th>Takım</th><th>Geçerli oy</th><th>Uygun seçmen</th><th>Ortalama</th></tr></thead>
        <tbody>{(v.ballots||[]).map(b=>{
          const avg=(v.averages||[]).find(a=>a.round===b.round&&a.idx===b.idx)
          return <tr key={b.round+':'+b.idx}>
            <td>{b.round===1?'Ana tur':'Ek tur #'+(b.round-1)}</td>
            <td>{code(b.idx)} · {teamOf(b.idx)?.name}</td>
            <td>{b.n}</td><td>{b.voters.length}</td>
            <td>{b.n?fmtAvg(avg?.average):'—'}</td>
          </tr>
        })}</tbody>
      </table></div>
    </Card>}
  </>
}
