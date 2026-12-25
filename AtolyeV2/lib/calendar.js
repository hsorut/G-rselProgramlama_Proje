import { hour,kinds,format,check,valid,conflict,isAdmin,str,timestamp,random,teamCode } from './base.js'

export function notify(d,{idx=null,recipient=null,title,body,author=null,category='news',dedupe=null,expires=null}) {
  const row=d.run(`INSERT INTO messages(idx,recipient,title,body,author,category,dedupe,expires,created)
    VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(dedupe) DO NOTHING`,idx,recipient,title,body,author,category,dedupe,expires,d.clock())
  if(row.changes) d.bump()
}
export function messages(d,u) {
  const read=d.one('SELECT lastId FROM read_state WHERE user=?',u.id)?.lastId||0
  const rows=d.all(`SELECT m.id,m.idx,m.title,m.body,m.created,m.category,a.first,a.last
     FROM messages m LEFT JOIN accounts a ON m.author=a.id
     WHERE (expires IS NULL OR expires>?) AND (recipient=? OR
       (recipient IS NULL AND (idx IS NULL OR idx=? OR ?=1))) ORDER BY m.id DESC`,
    d.clock(),u.id,u.idx??null,Number(isAdmin(u)))
  return rows.map(x=>({...x,unread:x.id>read}))
}
export function latest(d,idx,kind) {
  return d.one(`SELECT v.id,v.version,r.decision,r.untilTime FROM versions v
    LEFT JOIN reviews r ON v.id=r.file WHERE idx=? AND kind=? ORDER BY version DESC,r.id DESC LIMIT 1`,idx,kind)
}
// All consumers use the same calculation, including the final post-transfer check.
export function effective(d,idx,kind) {
  const slot=d.one('SELECT * FROM slots WHERE kind=?',kind)
  valid(slot,'Teslim türü geçersiz.')
  const rules=d.all('SELECT * FROM overrides WHERE kind=? AND idx IN (0,?) ORDER BY idx',kind,idx)
  const current=latest(d,idx,kind)
  let closes=slot.closes, reason='', mode='auto', correction=null
  for(const rule of rules) {
    if(rule.extra>closes) {closes=rule.extra;reason=rule.reason}
    if(rule.mode!=='auto') {mode=rule.mode;reason=rule.reason}
  }
  if(current?.decision==='correct') {
    correction=current.untilTime
    if(correction>closes){closes=correction;reason='Düzeltme süresi'}
  }
  const now=d.clock()
  const open=!!(slot.opens && mode!=='closed' && (mode==='open' || (now>=slot.opens && now<closes)))
  const phase=open?'open':mode==='closed'||(closes && now>=closes)?'closed':slot.opens?'soon':'unset'
  return {idx,kind,opens:slot.opens,closes,reason,mode,correction,open,phase,missing:!current}
}
export const windows=(d,teams)=>teams.flatMap(t=>Object.keys(kinds).map(k=>effective(d,t.idx,k)))
function invalidate(d,w) {
  d.run("UPDATE messages SET expires=? WHERE category='reminder' AND idx=? AND dedupe LIKE ? AND expires>?",
    d.clock(),w.idx,`rem:${w.idx}:${w.kind}:%`,d.clock())
}
export function cancelReminders(d,idx,kind) {invalidate(d,{idx,kind})}

export function reminders(d) {
  const e=d.event()
  if(!e.published) return
  for(const w of windows(d,d.all('SELECT idx FROM teams'))) {
    const delta=w.closes-d.clock()
    if(!w.missing || !w.open || delta<=0 || delta>24*hour) continue
    const threshold=delta<=hour?1:24
    // The effective window is the revision for this team and kind.
    for(const {user} of d.all('SELECT user FROM members WHERE idx=?',w.idx)) {
      notify(d,{recipient:user,idx:w.idx,category:'reminder',title:kinds[w.kind]+' henüz yüklenmedi',
        body:`Son teslim ${format(w.closes)}. ${threshold} saat veya daha az kaldı.`,
        expires:threshold===1?w.closes:w.closes-hour,
        dedupe:`rem:${w.idx}:${w.kind}:${w.opens}:${w.closes}:${threshold}:${user}`})
    }
  }
}
function interval(a,b,label) {
  const start=timestamp(a),end=timestamp(b)
  valid((!start&&!end)||(start && end && start<end),label+' başlangıcı bitişten önce olmalı. İki tarihi birlikte girin.')
  return [start,end]
}
export function calendar(d,u,p) {
  if(p.action==='read') {
    valid(Number.isInteger(p.lastId) && messages(d,u).some(x=>x.id===p.lastId))
    d.run('INSERT INTO read_state VALUES(?,?) ON CONFLICT(user) DO UPDATE SET lastId=max(lastId,excluded.lastId)',u.id,p.lastId)
    return
  }
  check(isAdmin(u))
  const e=d.event()
  const teams=e.published?d.all('SELECT idx FROM teams'):[]
  const target=p.idx||0
  valid(!target || teams.some(t=>t.idx===target),'Takım seçin.')
  if(p.action==='announce') {
    const title=str(p.title,110),body=str(p.body,2000)
    const key=str(p.requestId,80)
    if(!d.one("SELECT 1 FROM messages WHERE category='news' AND title=? AND body=? AND idx IS ? AND created>?",title,body,target||null,d.clock()-60000))
      notify(d,{idx:target||null,title,body,author:u.id,dedupe:'news:'+u.id+':'+key})
    return
  }
  conflict(e.calendarVersion===p.version)
  const before=windows(d,teams)
  if(p.action==='calendar') {
    const [a,b]=interval(p.start,p.end,'Proje')
    const talk=timestamp(p.talk)
    conflict(!d.one('SELECT 1 FROM plan') || talk===e.talk,'Oturum başlangıcını Sunum bölümünden değiştirin.')
    d.run('UPDATE event SET start=?,end=?,talk=?',a,b,talk)
    if(a!==e.start || b!==e.end || talk!==e.talk) notify(d,{title:'Proje takvimi güncellendi',
      body:`Proje dönemi ${format(a)} – ${format(b)}. Sunum ${format(talk)}.`,category:'calendar',author:u.id})
    for(const kind of Object.keys(kinds)) {
      const s=p.slots?.find(x=>x.kind===kind)
      valid(s)
      const [opens,closes]=interval(s.opens,s.closes,kinds[kind])
      valid(opens || !d.one('SELECT 1 FROM overrides WHERE kind=?',kind),'Önce bu alandaki istisnaları kaldırın.')
      d.run('UPDATE slots SET opens=?,closes=? WHERE kind=?',opens,closes,kind)
    }
  } else {
    valid(p.action==='override' && Object.hasOwn(kinds,p.kind) && ['open','closed','auto'].includes(p.mode))
    const s=d.one('SELECT * FROM slots WHERE kind=?',p.kind)
    valid(s.opens,'Önce genel zaman aralığını belirleyin.')
    const extra=timestamp(p.extra)
    valid(!extra || extra>s.closes,'Ek süre genel son teslim saatini geçmeli.')
    if(!extra && p.mode==='auto') d.run('DELETE FROM overrides WHERE idx=? AND kind=?',target,p.kind)
    else d.run('INSERT OR REPLACE INTO overrides VALUES(?,?,?,?,?,?,?)',p.kind,target,extra,p.mode,str(p.reason,240),d.clock(),u.id)
  }
  const changes=[]
  for(const w of before) {
    const after=effective(d,w.idx,w.kind)
    if(w.opens===after.opens && w.closes===after.closes && w.mode===after.mode && w.reason===after.reason) continue
    changes.push({before:w,after})
  }
  const preview=changes.map(({before:w,after:a})=>`${teamCode(w.idx)} · ${kinds[w.kind]} · ${format(w.opens)} – ${format(w.closes)} → ${format(a.opens)} – ${format(a.closes)}${a.mode==='closed'?' (elle kapalı)':a.mode==='open'?' (elle açık)':''}${a.reason?' · '+a.reason:''}`)
  if(p.preview) return {preview}
  valid(p.confirm===true,'Değişiklikleri onaylayın.')
  for(const {after:a} of changes) {
    invalidate(d,a)
    notify(d,{idx:a.idx,author:u.id,title:kinds[a.kind]+' takvimi güncellendi',category:'calendar',
      body:`${format(a.opens)} – ${format(a.closes)}. ${a.mode==='closed'?'Elle kapatıldı. ':a.mode==='open'?'Elle açıldı. ':''}${a.reason}`})
  }
  d.audit(u.id,p.action,JSON.stringify({kind:p.kind,idx:target,mode:p.mode,extra:p.extra,preview}))
  d.run('UPDATE event SET calendarVersion=calendarVersion+1')
}
