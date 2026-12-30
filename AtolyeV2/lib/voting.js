import {check,valid,conflict,minute,str,timestamp,isAdmin,roster,format} from './base.js'
import {planInfo} from '../src/schedule.js'
import {notify} from './calendar.js'

export function savePlan(d,u,p) {
  check(isAdmin(u) && d.event().published)
  conflict(p.version===d.event().planVersion)
  const rows=p.rows
  valid(Array.isArray(rows)&&rows.length>0&&rows.length<=50)
  const pending=new Set(d.all('SELECT idx FROM teams').map(t=>t.idx))
  for(const r of rows) {
    if(r.idx!==null) valid(pending.delete(r.idx),'Her takım bir kez yer almalı.')
    valid(timestamp(r.start) && timestamp(r.end),'Saatleri tamamlayın.')
    str(r.label,50)
  }
  valid(!pending.size,'Programda eksik takım var.')
  const {errors,over}=planInfo(rows)
  valid(!errors.length,errors[0])
  valid(!over||p.confirm===true,`Oturum ${over} dakika aşılıyor. Önce onaylayın.`)
  d.run('DELETE FROM plan')
  rows.forEach((r,i)=>d.run('INSERT INTO plan VALUES(?,?,?,?,?)',i,r.idx,r.label,r.start,r.end))
  d.run('UPDATE event SET talk=?,planVersion=planVersion+1,calendarVersion=calendarVersion+1',rows[0].start)
  notify(d,{title:'Sunum programı güncellendi',body:'Oturum başlangıcı '+format(rows[0].start)+'. Takımınızın yeni saatini kontrol edin.',author:u.id,category:'calendar'})
}

export function liveTalkState(d) {
  const active=d.one('SELECT idx,started,ends FROM live_talk WHERE id=1')||null
  const done=d.all('SELECT idx FROM done_talks ORDER BY finished').map(r=>r.idx)
  return {active,done}
}

export function talkControl(d,u,p) {
  check(isAdmin(u) && d.event().published)
  const now=d.clock()
  if(p.action==='talkStart') {
    valid(Number.isInteger(p.idx) && d.one('SELECT 1 FROM teams WHERE idx=?',p.idx),'Geçerli bir takım seçin.')
    const mins=p.minutes==null?35:Number(p.minutes)
    valid(Number.isInteger(mins) && mins>=5 && mins<=120,'Süre 5–120 dakika arasında olmalı.')
    const prev=d.one('SELECT idx FROM live_talk WHERE id=1')
    if(prev?.idx && prev.idx!==p.idx) d.run('INSERT OR REPLACE INTO done_talks VALUES(?,?)',prev.idx,now)
    d.run('DELETE FROM done_talks WHERE idx=?',p.idx)
    d.run('INSERT OR REPLACE INTO live_talk(id,idx,started,ends) VALUES(1,?,?,?)',p.idx,now,now+mins*minute)
    return
  }
  if(p.action==='talkExtend') {
    const cur=d.one('SELECT * FROM live_talk WHERE id=1')
    conflict(cur?.idx,'Şu anda aktif bir sunum yok.')
    const mins=Number(p.minutes)
    valid(Number.isInteger(mins) && mins>=-30 && mins<=60 && mins!==0,'Geçerli bir dakika girin.')
    const base=Math.max(cur.ends,now)
    const nextEnd=Math.max(now+minute,base+mins*minute)
    d.run('UPDATE live_talk SET ends=? WHERE id=1',nextEnd)
    return
  }
  if(p.action==='talkStop') {
    const cur=d.one('SELECT idx FROM live_talk WHERE id=1')
    if(cur?.idx && p.finish!==false) d.run('INSERT OR REPLACE INTO done_talks VALUES(?,?)',cur.idx,now)
    d.run('DELETE FROM live_talk WHERE id=1')
    return
  }
  if(p.action==='talkReset') {
    valid(Number.isInteger(p.idx))
    d.run('DELETE FROM done_talks WHERE idx=?',p.idx)
    return
  }
}

export function active(d) {
  return d.one(`SELECT round,idx,opened,ends FROM ballots WHERE opened<=? AND ends>?`,d.clock(),d.clock())
}
function candidates(d,round) {
  return d.all('SELECT idx FROM ballots WHERE round=? ORDER BY idx',round).map(x=>x.idx)
}
function eligible(d,b,idx) {
  const group=candidates(d,b.round)
  return !!idx && idx!==b.idx && (!group.includes(idx) || group.length===d.one('SELECT count(*) n FROM teams').n)
}
export const compare=(a,b)=>b.total*a.n-a.total*b.n
export function standings(d) {
  const rounds=d.all('SELECT * FROM rounds')
  const counts=d.all('SELECT * FROM counts')
  const main=counts.filter(c=>c.round===1)
  const order=[],ties=[]
  let complete=true
  function resolve(round) {
    const items=counts.filter(c=>c.round===round)
    if(!items.length || items.some(c=>!c.n)){complete=false;return}
    const groups=[]
    for(const item of items.sort(compare)) {
      if(!groups.length || compare(groups.at(-1)[0],item)!==0) groups.push([])
      groups.at(-1).push(item)
    }
    for(const g of groups) {
      if(g.length===1) {
        const {idx}=g[0],m=main.find(c=>c.idx===idx)
        order.push({idx,rank:order.length+1,average:m.total/m.n,n:m.n,tie:Number(round!==1)})
      } else {
        const ids=g.map(c=>c.idx).sort((a,b)=>a-b)
        const child=rounds.find(r=>r.parent===round && candidates(d,r.id).join()===ids.join())
        if(child) resolve(child.id)
        else {ties.push({round,ids});complete=false}
      }
    }
  }
  resolve(1)
  return {complete,ties,order:complete?order:[]}
}
export function votingState(d,u) {
  const current=active(d),admin=isAdmin(u),e=d.event()
  const result={published:e.resultsAt,current}
  if(e.resultsAt) {
    result.rows=admin?d.all('SELECT * FROM results ORDER BY rank'):
      d.all('SELECT rank,idx,average FROM results WHERE rank<=3 OR idx=? ORDER BY rank',u.idx)
  }
  if(!admin) {
    if(current) {
      result.eligible=eligible(d,current,u.idx)
      result.voted=!!d.one('SELECT 1 FROM participation WHERE round=? AND idx=? AND user=?',current.round,current.idx,u.id)
    }
    return result
  }
  const students=roster(d).filter(p=>p.status==='approved')
  const ballots=d.all(`SELECT b.*,r.generation,c.n FROM ballots b JOIN rounds r ON b.round=r.id
    JOIN counts c ON c.round=b.round AND c.idx=b.idx ORDER BY b.round,b.idx`)
  const children=d.all('SELECT DISTINCT parent FROM rounds WHERE parent IS NOT NULL')
  result.ballots=ballots.map(b=>{
    const voters=students.filter(s=>eligible(d,b,s.idx)).map(s=>s.id)
    const participated=d.all('SELECT user FROM participation WHERE round=? AND idx=?',b.round,b.idx).map(p=>p.user)
    const locked=children.some(r=>r.parent===b.round)
    return {...b,voters,participated,locked}
  })
  if(!current && !e.resultsAt) {
    Object.assign(result,standings(d))
    result.averages=d.all('SELECT round,idx,n,1.0*total/nullif(n,0) average FROM counts')
  }
  return result
}

export function voteAction(d,u,p) {
  const e=d.event()
  conflict(e.published && !e.resultsAt,'Oylama kullanılamıyor.')
  const b=active(d)
  if(p.action==='vote') {
    check(!isAdmin(u) && u.idx)
    conflict(b && b.idx===p.idx && b.round===p.round && b.opened===p.opened,'Bu oylama kapandı.')
    check(eligible(d,b,u.idx),'Bu projeye oy veremezsin.')
    valid(Number.isInteger(p.score)&&p.score>=1&&p.score<=10,'1–10 arasında tam sayı seçin.')
    conflict(d.run('INSERT OR IGNORE INTO participation VALUES(?,?,?)',b.round,b.idx,u.id).changes===1,'Oyun zaten kaydedildi.')
    d.run('UPDATE counts SET total=total+?, n=n+1 WHERE round=? AND idx=?',p.score,b.round,b.idx)
    return
  }
  check(isAdmin(u))
  conflict(!b,'Önce açık turun bitmesini bekleyin.')
  if(p.action==='open') {
    valid(Number.isInteger(p.round) && Number.isInteger(p.idx))
    conflict(!d.one('SELECT 1 FROM rounds WHERE parent=?',p.round),'Ek oylaması başlayan tur değiştirilemez.')
    const now=d.clock()
    conflict(d.run('UPDATE ballots SET opened=?, ends=? WHERE round=? AND idx=?',now,now+3*minute,p.round,p.idx).changes===1,'Tur bulunamadı.')
  } else if(p.action==='tie') {
    const group=standings(d).ties.find(t=>t.round===p.round && JSON.stringify(t.ids)===JSON.stringify(p.ids))
    conflict(group,'Bu grubun eşitlik durumunu yeniden kontrol edin.')
    const id=d.run('INSERT INTO rounds(parent,generation) SELECT id,generation+1 FROM rounds WHERE id=?',p.round).lastInsertRowid
    for(const idx of group.ids) {
      d.run('INSERT INTO ballots(round,idx) VALUES(?,?)',id,idx)
      d.run('INSERT INTO counts(round,idx) VALUES(?,?)',id,idx)
    }
  } else {
    valid(p.action==='results' && p.confirm===true)
    const {order,complete}=standings(d)
    conflict(complete,'Oysuz veya eşit durumdaki projeleri kontrol edin.')
    for(const r of order) d.run('INSERT INTO results VALUES(?,?,?,?,?)',r.idx,r.rank,r.average,r.tie,r.n)
    d.run('UPDATE event SET resultsAt=?,resultsBy=?',d.clock(),u.id)
    notify(d,{title:'Sonuçlar açıklandı',body:'İlk üç projeyi ve takımının sırasını Oylama sayfasında görebilirsin.',author:u.id})
  }
}
