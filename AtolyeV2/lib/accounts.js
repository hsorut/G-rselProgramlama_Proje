import { check,valid,conflict,random,hash,passwordHash,matches,email,str,isAdmin,hour,minute,roster,teamFor,teamCode } from './base.js'

export function config(d) {
  const e=d.event()
  const hasAdmin=d.one("SELECT count(*) n FROM enrollment WHERE role!='student'").n>=1
  return {demo:d.demo,now:d.clock(),friday:e.friday,open:!!(hasAdmin && !e.resultsAt && (!e.friday || d.clock()<e.friday))}
}
export function user(d,token) {
  const me=d.one(`SELECT a.id,first,last,email,role,status,
     CASE WHEN v.published IS NOT NULL THEN m.idx END idx,
     CASE WHEN v.published IS NOT NULL AND t.captain=a.id THEN 1 ELSE 0 END captain
     FROM sessions s JOIN accounts a ON a.id=s.user JOIN enrollment e ON a.id=e.id
     LEFT JOIN members m ON m.user=a.id LEFT JOIN teams t ON t.idx=m.idx CROSS JOIN event v
     WHERE s.hash=? AND s.expires>?`,hash(token||''),d.clock())
  check(me,'Oturum açmanız gerekiyor.',401)
  return me
}
export function loginAs(d,id,previous) {
  const token=random()
  d.run('DELETE FROM sessions WHERE expires<=? OR hash=?',d.clock(),hash(previous||''))
  d.run('INSERT INTO sessions VALUES(?,?,?)',hash(token),id,d.clock()+8*hour)
  return {token}
}
export function account(d,p,password=null,status='pending',role='student') {
  const address=email(p.email)
  conflict(!d.one('SELECT 1 FROM accounts WHERE email=?',address),'Bu adres zaten kayıtlı. Giriş yapmayı deneyin.')
  const id=d.run('INSERT INTO accounts(first,last,email,password) VALUES(?,?,?,?)',str(p.first,45),str(p.last,45),address,password).lastInsertRowid
  d.run('INSERT INTO enrollment VALUES(?,?,?,?)',id,role,status,d.clock())
  d.run('UPDATE event SET revision=revision+1')
  d.bump()
  return id
}
function issue(d,id,allowAdmin=false) {
  const target=d.one(`SELECT password,role FROM accounts a JOIN enrollment e ON a.id=e.id
     WHERE a.id=? AND status!='rejected'`,id)
  check(target && (allowAdmin || target.role==='student'))
  const code=random(9), expires=d.clock()+15*minute
  d.run('INSERT OR REPLACE INTO codes VALUES(?,?,?,?,0)',id,hash(code),target.password?'reset':'initial',expires)
  return {code,expires}
}
export function createSetup(d,customSecret) {
  return d.tx(()=>['rep','teacher'].flatMap((role,i)=>{
    if(d.one('SELECT 1 FROM enrollment WHERE role=?',role)) return []
    const secret=(i===0 && typeof customSecret==='string' && customSecret.trim().length>=12)?customSecret.trim():random()
    d.run('INSERT OR REPLACE INTO setup VALUES(?,?,?)',role,hash(secret),d.clock()+(customSecret?24*hour:hour))
    return [{role,secret}]
  }))
}
export function adminSetupLink(d,u) {
  check(isAdmin(u))
  const missing=u.role==='rep'?'teacher':'rep'
  if(d.one('SELECT 1 FROM enrollment WHERE role=?',missing)) return {alreadySet:true,role:missing}
  const secret=random(),expires=d.clock()+24*hour
  d.run('INSERT OR REPLACE INTO setup VALUES(?,?,?)',missing,hash(secret),expires)
  return {role:missing,secret,expires}
}
export async function auth(d,p,token) {
  if(p.action==='logout') {
    d.run('DELETE FROM sessions WHERE hash=?',hash(token||''))
    return {token:''}
  }
  const address=email(p.email)
  if(p.action==='login') {
    const a=d.one('SELECT id,password FROM accounts WHERE email=?',address)
    const ok=await matches(p.password,a?.password)
    check(ok && a.password===d.one('SELECT password FROM accounts WHERE id=?',a.id)?.password,'E-posta veya şifre hatalı.',400)
    return d.tx(()=>loginAs(d,a.id,token))
  }
  const password=await passwordHash(p.password)
  return d.tx(()=>{
    if(p.action==='setup') {
      check(!d.demo)
      const entry=d.one('SELECT role FROM setup WHERE hash=? AND expires>?',hash(str(p.secret)),d.clock())
      check(entry,'Kurulum bağlantısı geçersiz veya süresi doldu.')
      d.run('DELETE FROM setup WHERE role=?',entry.role)
      return loginAs(d,account(d,p,password,'approved',entry.role),token)
    }
    if(p.action==='register') {
      conflict(config(d).open,'Kayıt kapandı. Sınıf temsilcisine ulaş.')
      return loginAs(d,account(d,p,password),token)
    }
    valid(p.action==='redeem')
    const a=d.one(`SELECT a.id,password,c.hash,c.expires,c.attempts,c.purpose FROM accounts a
       JOIN codes c ON c.user=a.id WHERE email=?`,address)
    const error='Kod geçersiz veya süresi doldu. Yöneticiden yeni bir kod isteyin.'
    check(a && a.attempts<5 && a.expires>d.clock() && a.purpose===(a.password?'reset':'initial'),error,400)
    if(hash(str(p.code,128,0))!==a.hash) {
      d.run('UPDATE codes SET attempts=attempts+1 WHERE user=?',a.id)
      return {error,status:400}
    }
    d.run('DELETE FROM codes WHERE user=?',a.id)
    d.run('DELETE FROM sessions WHERE user=?',a.id)
    d.run('UPDATE accounts SET password=? WHERE id=?',password,a.id)
    return loginAs(d,a.id,token)
  })
}

export function draftTeams(d) {
  const members=d.all('SELECT idx,user FROM members ORDER BY user')
  return d.all('SELECT * FROM teams ORDER BY idx').map(t=>({...t,users:members.filter(m=>m.idx===t.idx).map(m=>m.user)}))
}
export function validateTeams(teams,people,final) {
  const ids=new Set(people.filter(x=>x.status==='approved').map(x=>x.id))
  const n=ids.size, seen=new Set()
  valid(Array.isArray(teams) && teams.length<=4,'En fazla 4 takım oluşturulabilir.')
  if(final) {
    valid(n>=4,'Yayım için en az 4 onaylı öğrenci gerekiyor.')
    valid(teams.length===4,'Yayım için 4 takım gerekiyor.')
  }
  for(const [i,t] of teams.entries()) {
    valid(t?.idx===i+1 && Array.isArray(t.users))
    str(t.name,50)
    if(final) valid(t.users.length>=1,teamCode(t.idx)+' boş bırakılamaz.')
    for(const id of t.users) {
      valid(ids.has(id) && !seen.has(id),'Onaysız veya çift atanan öğrenci var.')
      seen.add(id)
    }
    valid(!final && t.captain==null || t.users.includes(t.captain),teamCode(t.idx)+' için üyelerden bir kaptan seçin.')
  }
  if(final) {
    valid(n===seen.size,'Onaylı öğrencilerin tamamını bir takıma atayın.')
  }
}
export function classroom(d,u,p) {
  const e=d.event()
  if(p.action==='title') {
    const team=teamFor(d,u,p.idx,true)
    conflict(!e.resultsAt,'Sonuçlar yayımlandı.')
    d.run('UPDATE teams SET title=? WHERE idx=?',str(p.title,90),team.idx)
    return
  }
  check(isAdmin(u))
  if(p.action==='code') {
    valid(p.confirm===true && Number.isInteger(p.id),'Kimlik doğrulamasını onaylayın.')
    return issue(d,p.id,true)
  }
  conflict(!e.resultsAt,'Sonuçlar yayımlandığı için sınıf listesi kilitli.')
  conflict(e.revision===p.revision)
  if(p.action==='registration') {
    if(p.day==='' || p.day==null) {
      d.run('UPDATE event SET friday=NULL')
    } else {
      const day=str(p.day,10)
      const friday=Date.parse(day+'T23:00:00+03:00')
      valid(/^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(friday) && new Date(friday+3*hour).toISOString().slice(0,10)===day,'Geçerli bir tarih seçin.')
      d.run('UPDATE event SET friday=?',friday)
    }
  } else if(p.action==='manual') {
    valid(p.confirm===true,'Öğrencinin kimliğini doğrulayın.')
    if(e.published) valid(Number.isInteger(p.idx) && d.one('SELECT 1 FROM teams WHERE idx=?',p.idx),'Yayımdan sonra eklenen öğrenci için bir takım seçin.')
    const id=account(d,p,null,'approved')
    if(e.published) d.run('INSERT INTO members VALUES(?,?)',id,p.idx)
    return issue(d,id)
  } else if(p.action==='decision') {
    valid(['approved','rejected'].includes(p.status) && Number.isInteger(p.id))
    if(e.published && p.status==='approved') valid(Number.isInteger(p.idx) && d.one('SELECT 1 FROM teams WHERE idx=?',p.idx),'Öğrencinin ekleneceği takımı seçin.')
    conflict(d.run("UPDATE enrollment SET status=? WHERE id=? AND role='student' AND status='pending'",p.status,p.id).changes===1)
    if(e.published && p.status==='approved') d.run('INSERT OR REPLACE INTO members VALUES(?,?)',p.id,p.idx)
  } else if(p.action==='assign') {
    conflict(e.published,'Takımlar henüz yayımlanmadı.')
    valid(Number.isInteger(p.id) && Number.isInteger(p.idx) && d.one('SELECT 1 FROM teams WHERE idx=?',p.idx),'Geçerli bir takım seçin.')
    const st=d.one("SELECT status FROM enrollment WHERE id=? AND role='student'",p.id)
    valid(st?.status==='approved','Yalnız onaylı öğrenci takıma atanabilir.')
    const cur=d.one('SELECT m.idx,t.captain FROM members m JOIN teams t ON t.idx=m.idx WHERE m.user=?',p.id)
    conflict(!cur || cur.captain!==p.id || cur.idx===p.idx,'Takım kaptanını taşımadan önce o takıma başka bir kaptan seçin.')
    conflict(!d.one('SELECT 1 FROM participation WHERE user=?',p.id),'Oy kullanmış öğrencinin takımı değiştirilemez.')
    d.run('INSERT OR REPLACE INTO members VALUES(?,?)',p.id,p.idx)
  } else if(p.action==='captain') {
    conflict(e.published,'Takımlar henüz yayımlanmadı.')
    valid(Number.isInteger(p.idx) && Number.isInteger(p.id))
    valid(d.one('SELECT 1 FROM members WHERE idx=? AND user=?',p.idx,p.id),'Kaptan o takımın üyesi olmalı.')
    d.run('UPDATE teams SET captain=? WHERE idx=?',p.id,p.idx)
  } else if(p.action==='removeStudent') {
    valid(Number.isInteger(p.id) && p.confirm===true,'Silme işlemini onaylayın.')
    const target=d.one("SELECT id FROM enrollment WHERE id=? AND role='student'",p.id)
    valid(target,'Öğrenci bulunamadı.')
    const cap=d.one('SELECT idx FROM teams WHERE captain=?',p.id)
    if(cap) {
      conflict(!e.published,'Takım kaptanını silmeden önce o takıma başka bir kaptan seçin.')
      d.run('UPDATE teams SET captain=NULL WHERE idx=?',cap.idx)
    }
    conflict(!d.one('SELECT 1 FROM participation WHERE user=?',p.id),'Oy kullanmış öğrenci silinemez.')
    conflict(!d.one('SELECT 1 FROM versions WHERE actor=?',p.id),'Dosya yüklemiş öğrenci silinemez.')
    d.run('DELETE FROM sessions WHERE user=?',p.id)
    d.run('DELETE FROM codes WHERE user=?',p.id)
    d.run('DELETE FROM read_state WHERE user=?',p.id)
    d.run('DELETE FROM transfers WHERE actor=?',p.id)
    d.run('DELETE FROM messages WHERE recipient=?',p.id)
    d.run('UPDATE messages SET author=NULL WHERE author=?',p.id)
    d.run('UPDATE audit SET actor=NULL WHERE actor=?',p.id)
    d.run('DELETE FROM members WHERE user=?',p.id)
    d.run('DELETE FROM enrollment WHERE id=?',p.id)
    d.run('DELETE FROM accounts WHERE id=?',p.id)
  } else {
    conflict(!e.published,'Yayımlanmış sınıf listesi üzerinde taslak işlemi yapılamaz.')
    const publish=p.action==='publish'
    valid(p.action==='draft'||(publish && p.confirm===true),'Yayımlamayı onaylayın.')
    validateTeams(p.teams,roster(d),publish)
    d.run('DELETE FROM members')
    d.run('DELETE FROM teams')
    for(const t of p.teams) {
      d.run('INSERT INTO teams(idx,name,captain) VALUES(?,?,?)',t.idx,t.name.trim(),t.captain??null)
      for(const id of t.users) d.run('INSERT INTO members VALUES(?,?)',id,t.idx)
    }
    if(publish) {
      d.run('UPDATE event SET published=?',d.clock())
      d.run('INSERT INTO rounds(id,generation) VALUES(1,1)')
      for(const t of p.teams) {
        d.run('INSERT INTO ballots(round,idx) VALUES(1,?)',t.idx)
        d.run('INSERT INTO counts(round,idx) VALUES(1,?)',t.idx)
      }
    }
  }
  d.run('UPDATE event SET revision=revision+1')
}
