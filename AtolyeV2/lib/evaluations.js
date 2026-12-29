import {check,valid,conflict,isAdmin,str} from './base.js'

export const EVAL_KINDS=[
  'captain_team',
  'member_team',
  'captain_rep',
  'captain_teacher',
  'class_teacher'
]

export const CAPTAIN_QUESTIONS=[
  ['s1','Takım çalışmalarına katılım ve sorumluluk üstlenme'],
  ['s2','Yapılan işe ve proje çıktısına doğrudan katkı / etki'],
  ['s3','İletişim, iş birliği ve görevleri zamanında tamamlama'],
  ['s4','Genel katkı değerlendirmesi']
]

function isScore(x) {
  return Number.isInteger(x) && x>=1 && x<=10
}

function peopleInfo(d) {
  const admins=d.all("SELECT a.id,first,last,email,role FROM accounts a JOIN enrollment e ON a.id=e.id WHERE role!='student'")
  const rep=admins.find(a=>a.role==='rep')||null
  const teacher=admins.find(a=>a.role==='teacher')||null
  const students=d.all(`SELECT a.id,first,last,email,m.idx,CASE WHEN t.captain=a.id THEN 1 ELSE 0 END captain
    FROM accounts a JOIN enrollment e ON a.id=e.id JOIN members m ON m.user=a.id JOIN teams t ON t.idx=m.idx
    WHERE e.role='student' AND e.status='approved' ORDER BY m.idx, captain DESC, a.first`)
  return {rep,teacher,students}
}

export function eligibleTargets(d,u,kind) {
  const e=d.event()
  if(!e.published) return []
  const {rep,teacher,students}=peopleInfo(d)
  const meStudent=students.find(s=>s.id===u.id)
  if(kind==='captain_team') {
    if(!meStudent?.captain) return []
    return students.filter(s=>s.idx===meStudent.idx && s.id!==u.id)
  }
  if(kind==='member_team') {
    if(!meStudent || meStudent.captain) return []
    return students.filter(s=>s.idx===meStudent.idx && s.id!==u.id)
  }
  if(kind==='captain_rep') {
    if(!meStudent?.captain || !rep) return []
    return [{id:rep.id,first:rep.first,last:rep.last,role:'rep'}]
  }
  if(kind==='captain_teacher') {
    if(!teacher) return []
    if(meStudent?.captain || u.role==='rep') return [{id:teacher.id,first:teacher.first,last:teacher.last,role:'teacher'}]
    return []
  }
  if(kind==='class_teacher') {
    if(!teacher) return []
    if(meStudent || u.role==='rep') return [{id:teacher.id,first:teacher.first,last:teacher.last,role:'teacher'}]
    return []
  }
  return []
}

function expectedRaters(d,kind) {
  const e=d.event()
  if(!e.published) return []
  const {rep,teacher,students}=peopleInfo(d)
  if(kind==='captain_team') return students.filter(s=>s.captain && students.some(o=>o.idx===s.idx && o.id!==s.id))
  if(kind==='member_team') return students.filter(s=>!s.captain && students.some(o=>o.idx===s.idx && o.id!==s.id))
  if(kind==='captain_rep') return rep?students.filter(s=>s.captain):[]
  if(kind==='captain_teacher') {
    if(!teacher) return []
    const list=students.filter(s=>s.captain)
    return rep?[...list,{id:rep.id,first:rep.first,last:rep.last,role:'rep',captain:1,idx:0}]:list
  }
  if(kind==='class_teacher') {
    if(!teacher) return []
    return rep?[...students,{id:rep.id,first:rep.first,last:rep.last,role:'rep',captain:0,idx:0}]:students
  }
  return []
}

export function evalState(d,u) {
  const e=d.event()
  if(!e.published) return {forms:[],manage:isAdmin(u)?[]:undefined}
  const configs=Object.fromEntries(d.all('SELECT * FROM eval_config').map(c=>[c.kind,c]))
  const forms=[]
  for(const kind of EVAL_KINDS) {
    const cfg=configs[kind]
    if(!cfg?.open) continue
    const targets=eligibleTargets(d,u,kind)
    if(!targets.length) continue
    const entries=d.all('SELECT target,s1,s2,s3,s4,created FROM eval_entries WHERE kind=? AND rater=?',kind,u.id)
    const note=d.one('SELECT comment,created FROM eval_comments WHERE kind=? AND rater=?',kind,u.id)
    forms.push({
      kind,
      multi:kind==='captain_team',
      targets:targets.map(t=>({id:t.id,first:t.first,last:t.last,idx:t.idx||0,captain:!!t.captain,role:t.role||'student'})),
      submitted:entries.length===targets.length && !!note,
      entries,
      comment:note?.comment||''
    })
  }
  if(!isAdmin(u)) return {forms}

  const {rep,teacher,students}=peopleInfo(d)
  const allPeople=new Map([
    ...students.map(s=>[s.id,{id:s.id,first:s.first,last:s.last,idx:s.idx,captain:!!s.captain,role:'student'}]),
    ...(rep?[[rep.id,{id:rep.id,first:rep.first,last:rep.last,idx:0,captain:false,role:'rep'}]]:[]),
    ...(teacher?[[teacher.id,{id:teacher.id,first:teacher.first,last:teacher.last,idx:0,captain:false,role:'teacher'}]]:[])
  ])

  const manage=EVAL_KINDS.map(kind=>{
    const cfg=configs[kind]||{kind,open:0,updated:null}
    const raters=expectedRaters(d,kind)
    const doneIds=new Set(d.all('SELECT DISTINCT rater FROM eval_comments WHERE kind=?',kind).map(r=>r.rater))
    const canSeeDetails=u.role==='teacher' || !['captain_rep','captain_teacher','class_teacher'].includes(kind)
    const item={
      kind,
      open:!!cfg.open,
      updated:cfg.updated,
      expectedCount:raters.length,
      submittedCount:raters.filter(r=>doneIds.has(r.id)).length,
      restricted:!canSeeDetails
    }
    if(canSeeDetails) {
      const rows=d.all('SELECT * FROM eval_entries WHERE kind=? ORDER BY target,rater',kind)
      const comments=d.all('SELECT rater,comment,created FROM eval_comments WHERE kind=? ORDER BY created DESC',kind)
      const byTarget=new Map()
      for(const r of rows) {
        if(!byTarget.has(r.target)) byTarget.set(r.target,[])
        byTarget.get(r.target).push(r)
      }
      const summaries=[...byTarget.entries()].map(([targetId,list])=>{
        const person=allPeople.get(targetId)||{id:targetId,first:'Kişi',last:'#'+targetId,idx:0}
        const multi=kind==='captain_team'
        const avg=key=>list.reduce((sum,x)=>sum+(x[key]||0),0)/list.length
        const overall=multi?(avg('s1')+avg('s2')+avg('s3')+avg('s4'))/4:avg('s1')
        return {
          target:person,
          count:list.length,
          overall,
          qAvgs:multi?[avg('s1'),avg('s2'),avg('s3'),avg('s4')]:undefined,
          details:list.map(x=>({
            rater:allPeople.get(x.rater)||{id:x.rater,first:'Kişi',last:'#'+x.rater,idx:0},
            s1:x.s1,s2:x.s2,s3:x.s3,s4:x.s4,
            avg:multi?(x.s1+x.s2+x.s3+x.s4)/4:x.s1
          }))
        }
      }).sort((a,b)=>(a.target.idx-b.target.idx)||b.overall-a.overall)
      item.summaries=summaries
      item.comments=comments.filter(c=>c.comment.trim()).map(c=>({
        rater:allPeople.get(c.rater)||{id:c.rater,first:'Kişi',last:'#'+c.rater,idx:0},
        comment:c.comment,
        created:c.created
      }))
      item.waiting=raters.filter(r=>!doneIds.has(r.id)).map(r=>({id:r.id,first:r.first,last:r.last,idx:r.idx||0,captain:!!r.captain,role:r.role||'student'}))
    }
    return item
  })
  return {forms,manage}
}

export function evalAction(d,u,p) {
  conflict(d.event().published,'Takımlar henüz yayımlanmadı.')
  if(p.action==='evalToggle') {
    check(isAdmin(u))
    valid(EVAL_KINDS.includes(p.kind),'Geçersiz değerlendirme türü.')
    const open=p.open?1:0
    d.run('UPDATE eval_config SET open=?,updated=? WHERE kind=?',open,d.clock(),p.kind)
    return
  }
  valid(p.action==='evalSubmit' && EVAL_KINDS.includes(p.kind))
  const cfg=d.one('SELECT open FROM eval_config WHERE kind=?',p.kind)
  conflict(cfg?.open,'Bu değerlendirme şu anda açık değil.')
  const targets=eligibleTargets(d,u,p.kind)
  check(targets.length>0,'Bu değerlendirme için yetkiniz yok.')
  valid(Array.isArray(p.items) && p.items.length===targets.length,'Listedeki tüm kişiler için puan girin.')

  const targetSet=new Set(targets.map(t=>t.id)),seen=new Set()
  const multi=p.kind==='captain_team'
  for(const item of p.items) {
    valid(item && Number.isInteger(item.target) && targetSet.has(item.target) && !seen.has(item.target),'Değerlendirilen kişi listesi geçersiz.')
    seen.add(item.target)
    valid(isScore(item.s1),'1–10 arasında tam sayı puan seçin.')
    if(multi) valid(isScore(item.s2) && isScore(item.s3) && isScore(item.s4),'Tüm ölçütler için 1–10 arası puan seçin.')
  }
  const comment=typeof p.comment==='string'?str(p.comment,2000,0):''
  const now=d.clock()
  for(const item of p.items) {
    d.run(`INSERT OR REPLACE INTO eval_entries(kind,rater,target,s1,s2,s3,s4,created)
      VALUES(?,?,?,?,?,?,?,?)`,p.kind,u.id,item.target,item.s1,multi?item.s2:null,multi?item.s3:null,multi?item.s4:null,now)
  }
  d.run('INSERT OR REPLACE INTO eval_comments(kind,rater,comment,created) VALUES(?,?,?,?)',p.kind,u.id,comment,now)
}
