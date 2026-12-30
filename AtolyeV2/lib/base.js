import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

export const hour = 3600000, minute = 60000, day = 24 * hour
export const kinds = { mid: 'Ara rapor', final: 'Final raporu', slides: 'Sunum dosyası' }
export const teamCode = n => 'T' + String(n).padStart(2, '0')
export const random = (size = 32) => randomBytes(size).toString('base64url')
export const hash = x => createHash('sha256').update(x).digest('hex')
export const format = x => x ? new Date(x).toLocaleString('tr-TR', {timeZone:'Europe/Istanbul',dateStyle:'medium',timeStyle:'short'}) : 'Henüz açıklanmadı'
export class PortalError extends Error {
  constructor(message, status = 400) { super(message); this.status = status }
}
export function check(condition, message = 'İşlem için yetkiniz yok.', status = 403) {
  if (!condition) throw new PortalError(message,status)
}
export const valid = (condition, message='Alanları kontrol edin.') => check(condition,message,400)
export const conflict = (condition, message='Bilgiler değişti. Güncel verileri kontrol edip tekrar deneyin.') => check(condition,message,409)
export function str(value,max=80,min=1) {
  valid(typeof value==='string' && value.trim().length>=min && value.trim().length<=max, `${min}–${max} karakter girin.`)
  return value.trim()
}
export function timestamp(value) {
  if (value==null || value==='') return null
  valid(Number.isSafeInteger(value) && value>0 && value<8640000000000000, 'Tarih veya saat geçersiz.')
  return value
}
export function email(value) {
  let s = str(value,254).toLowerCase()
  valid(/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(s),'Geçerli bir e-posta adresi girin.')
  return s
}
const derive = promisify(scrypt)
export async function passwordHash(password,salt=random(16)) {
  valid(typeof password==='string' && password.length>=10 && password.length<=128,'Şifre 10–128 karakter olmalı.')
  const key = await derive(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024})
  return salt+':'+key.toString('hex')
}
export async function matches(password,encoded) {
  const candidate = await passwordHash(password,encoded?.split(':')[0])
  return !!encoded && timingSafeEqual(Buffer.from(encoded),Buffer.from(candidate))
}

export function database({file=':memory:', scope='local', capacity=1000000000, clock=Date.now, demo=false, docs}={}) {
  valid(Number.isSafeInteger(capacity) && capacity>0,'Kapasite ayarını denetleyin.')
  const db = new DatabaseSync(file)
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=DELETE; PRAGMA trusted_schema=OFF;')
  const one=(q,...args)=>db.prepare(q).get(...args)
  const all=(q,...args)=>db.prepare(q).all(...args)
  const run=(q,...args)=>db.prepare(q).run(...args)
  function tx(fn) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result=fn()
      if (result?.then) throw Error('Eşzamansız veritabanı işlemi')
      db.exec('COMMIT')
      return result
    } catch(err) { db.exec('ROLLBACK'); throw err }
  }
  const event=()=>one('SELECT * FROM event')
  try {
    if (!one('PRAGMA user_version').user_version) tx(()=>{
      db.exec(readFileSync(new URL('../migrations/001_local.sql',import.meta.url),'utf8'))
      run('INSERT INTO event(id,scope,capacity) VALUES(1,?,?)',scope,capacity)
    })
    if (one('PRAGMA user_version').user_version===1) tx(()=>{
      db.exec(readFileSync(new URL('../migrations/002_evaluations.sql',import.meta.url),'utf8'))
    })
    if (one('PRAGMA user_version').user_version===2) tx(()=>{
      db.exec(readFileSync(new URL('../migrations/003_live_talks.sql',import.meta.url),'utf8'))
    })
    check(one('PRAGMA user_version').user_version===3 && event()?.scope===scope,'Şema veya etkinlik uyuşmuyor.',503)
  } catch(err){db.close(); throw err}
  const bump=()=>run('UPDATE event SET seq=seq+1')
  const audit=(actor,action,target='')=>run('INSERT INTO audit(actor,action,target,created) VALUES(?,?,?,?)',actor,action,String(target),clock())
  return {one,all,run,tx,event,bump,audit,clock,demo,docs,close:()=>db.close()}
}
export const isAdmin = u => u?.role==='teacher'||u?.role==='rep'
export const roster = d => d.all(`SELECT a.id,first,last,email,status,role,created,m.idx
  FROM accounts a JOIN enrollment e ON a.id=e.id LEFT JOIN members m ON a.id=m.user
  WHERE role='student' ORDER BY a.id`)
export function teamFor(d,u,idx,writing=false) {
  check(d.event().published && Number.isInteger(idx))
  let team = d.one('SELECT * FROM teams WHERE idx=?',idx)
  check(team && (isAdmin(u) || (u.idx===idx && (!writing || u.id===team.captain))))
  return team
}
