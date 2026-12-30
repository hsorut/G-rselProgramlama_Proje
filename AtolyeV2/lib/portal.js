import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {check,valid,isAdmin,roster,str,teamFor,PortalError} from './base.js'
import {classroom,config,draftTeams,user,auth,adminSetupLink} from './accounts.js'
import {calendar,windows,messages} from './calendar.js'
import {votingState,voteAction,savePlan,liveTalkState,talkControl} from './voting.js'
import {evalState,evalAction} from './evaluations.js'
import {capacity,versions,review,reserve,transfer,download,makeArchive,moveArchive,checkStorage,validateFile,finish} from './files.js'

export const docs=[
  ['mid','Ara rapor şablonu','01_Ara_Rapor_Sablonu_Sade.docx'],
  ['final','Final raporu şablonu','02_Final_Raporu_Sablonu_Sade.docx'],
  ['guide','Proje kılavuzu','03_Proje_Kilavuzu_Site.pdf'],
  ['example','Örnek proje','04_Ornek_Proje.pdf']
]
function documents(d) {
  return docs.map(([id,title,name])=>({id,title,name,ready:!!d.docs && existsSync(join(d.docs,name))}))
}
export function state(d,me) {
  const admin=isAdmin(me),e=d.event()
  const view={...config(d),me,seq:e.seq}
  if(me.status!=='approved') return view
  Object.assign(view,{published:e.published,docs:documents(d),messages:messages(d,me),start:e.start,end:e.end,talk:e.talk})
  if(admin) Object.assign(view,{
    students:roster(d),revision:e.revision,teams:draftTeams(d),capacity:capacity(d),
    admins:d.all("SELECT a.id,first,last,email,role FROM accounts a JOIN enrollment e ON a.id=e.id WHERE role!='student'"),
    slots:d.all('SELECT * FROM slots'),rules:d.all('SELECT * FROM overrides'),version:e.calendarVersion,planVersion:e.planVersion,
    archives:d.all('SELECT id,approved,actor FROM archives WHERE approved IS NOT NULL')
  })
  if(e.published && (admin||me.idx)) {
    if(!admin) {
      view.teams=d.all('SELECT idx,name,title FROM teams ORDER BY idx')
      view.members=d.all(`SELECT a.id,first,last,email,t.captain=a.id captain FROM members m
        JOIN accounts a ON a.id=m.user JOIN teams t ON t.idx=m.idx WHERE m.idx=? ORDER BY captain DESC,first`,me.idx)
    }
    view.windows=windows(d,admin?view.teams:[{idx:me.idx}])
    view.files=versions(d,me)
    view.plan=d.all('SELECT idx,label,start,end FROM plan ORDER BY pos')
    view.liveTalk=liveTalkState(d)
    view.voting=votingState(d,me)
    view.evals=evalState(d,me)
  }
  return view
}
function execute(d,me,p) {
  switch(p.action) {
    case 'registration':case 'manual':case 'decision':case 'code':case 'draft':case 'publish':case 'title':case 'assign':case 'captain':case 'removeStudent':
      return classroom(d,me,p)
    case 'adminLink':return adminSetupLink(d,me)
    case 'calendar':case 'override':case 'announce':case 'read':
      return calendar(d,me,p)
    case 'schedule':return savePlan(d,me,p)
    case 'talkStart':case 'talkExtend':case 'talkStop':case 'talkReset':return talkControl(d,me,p)
    case 'open':case 'tie':case 'vote':case 'results':return voteAction(d,me,p)
    case 'evalToggle':case 'evalSubmit':return evalAction(d,me,p)
    case 'reserve':return reserve(d,me,p)
    case 'cancel': {
      d.run('DELETE FROM transfers WHERE actor=? AND id=?',me.id,str(p.id))
      return checkStorage(d)
    }
    case 'review':return review(d,me,p)
    case 'archive':return {archive:makeArchive(d,me,p)}
    case 'move':return moveArchive(d,me,p)
    default:throw new PortalError('Bilinmeyen işlem.',404)
  }
}
export async function call(d,token,p) {
  valid(p && typeof p.action==='string')
  if(p.action==='config') return config(d)
  if(['login','logout','setup','register','redeem'].includes(p.action)) {
    const result=await auth(d,p,token)
    if(result.error) throw new PortalError(result.error,result.status)
    return result
  }
  const me=user(d,token)
  if(p.action==='state') return state(d,me)
  check(me.status==='approved')
  if(p.action==='document') {
    const doc=documents(d).find(x=>x.id===p.id)
    check(doc?.ready,'Belge henüz yönetim tarafından eklenmedi.',404)
    return {data:readFileSync(join(d.docs,doc.name)),name:doc.name}
  }
  if(p.action==='download') return download(d,me,str(p.id))
  if(p.action==='upload') {
    const id=str(p.id)
    const r=transfer(d,me,id)
    if(r.done) return {id}
    await validateFile(r,p.bytes)
    return d.tx(()=>finish(d,user(d,token),id,p.bytes))
  }
  const preview=['calendar','override'].includes(p.action) && p.preview===true
  let result
  const rollback=new Error()
  try {
    return d.tx(()=>{
      result=execute(d,me,p)
      if(preview) throw rollback
      if(isAdmin(me) && !['read','calendar','override'].includes(p.action)) d.audit(me.id,p.action,p.id??p.idx??p.day??'')
      d.bump()
      return result||{ok:true}
    })
  } catch(err){if(err===rollback) return result; throw err}
}
