import {createHash} from 'node:crypto'
import {Readable,Transform} from 'node:stream'
import {pipeline} from 'node:stream/promises'
import {crc32} from 'node:zlib'
import yazl from 'yazl'
import yauzl from 'yauzl'
import {PDFDocument} from 'pdf-lib'
import {check,valid,conflict,isAdmin,teamFor,str,minute,random,hash,kinds,timestamp,teamCode} from './base.js'
import {effective,notify,cancelReminders,latest} from './calendar.js'

export function capacity(d) {
  const {capacity:limit}=d.event()
  const used=d.one('SELECT coalesce(sum(size),0) n FROM versions WHERE archive IS NULL').n
  const reserved=d.one('SELECT coalesce(sum(size),0) n FROM transfers WHERE expires>?',d.clock()).n
  const pct=(used+reserved)*100/limit
  return {limit,used,reserved,pct,free:limit-used-reserved,level:pct>=95?95:pct>=80?80:0}
}
export function checkStorage(d) {
  const c=capacity(d),old=d.event().warning
  if(c.level===old) return
  d.run('UPDATE event SET warning=?',c.level)
  for(const level of [80,95]) if(old<level && c.level>=level)
    for(const {id} of d.all("SELECT id FROM enrollment WHERE role!='student'"))
      notify(d,{recipient:id,title:`Depolama %${level} sınırına ulaştı`,body:'Kalan kapasiteyi ve arşivlenebilir eski sürümleri kontrol edin.',category:'storage'})
}
export function versions(d,u) {
  const list=d.all(`SELECT id,idx,kind,name,size,version,created,deadline,archive
    FROM versions WHERE idx=? OR ?=1 ORDER BY version DESC`,u.idx,Number(isAdmin(u)))
  const reviews=d.all(`SELECT r.file,r.created,r.decision,r.note,r.untilTime
    FROM reviews r JOIN versions v ON v.id=r.file WHERE v.idx=? OR ?=1 ORDER BY r.id DESC`,u.idx,Number(isAdmin(u)))
  return list.map(f=>({...f,reviews:reviews.filter(r=>r.file===f.id)}))
}
function metadata(p) {
  valid(Object.hasOwn(kinds,p.kind))
  const max=p.kind==='slides'?30000000:10000000
  const name=str(p.name,150)
  valid(!/[\\/\x00-\x1f:*?"<>|]/.test(name) && (/\.pdf$/i.test(name)||p.kind==='slides' && /\.pptx$/i.test(name)),'Dosya adı veya türü uygun değil.')
  valid(Number.isInteger(p.size) && p.size>=1 && p.size<=max,`Boş olmayan, en fazla ${max/1000000} MB bir dosya seçin.`)
}
export function slotFor(d,u,p) {
  teamFor(d,u,p.idx,true)
  metadata(p)
  const w=effective(d,p.idx,p.kind)
  conflict(w.open,'Bu teslim için yükleme süresi açık değil.')
  return w
}
export function reserve(d,u,p) {
  slotFor(d,u,p)
  d.run('DELETE FROM transfers WHERE expires<=?',d.clock())
  conflict(!d.one('SELECT 1 FROM transfers WHERE idx=? AND kind=?',p.idx,p.kind),'Bu alanda devam eden bir aktarım var.')
  conflict(capacity(d).free>=p.size,'Depolama alanı yetersiz. Yöneticiyle görüşün.')
  const id=random(20)
  d.run('INSERT INTO transfers VALUES(?,?,?,?,?,?,?,?)',id,p.idx,p.kind,u.id,p.name.trim(),p.size,d.clock(),d.clock()+15*minute)
  checkStorage(d)
  return {id}
}

function pptx(bytes) {
  return new Promise((resolve,reject)=>yauzl.fromBuffer(bytes,{lazyEntries:true,validateEntrySizes:true},(error,z)=>{
    if(error) return reject(error)
    let sum=0, presentation=false,slide=false,types=false
    const names=new Set()
    const fail=()=>{z.close();reject(Error('pptx'))}
    z.on('error',fail)
    z.on('end',()=>presentation && slide && types ?resolve():fail())
    z.on('entry',e=>{
      const name=e.fileName
      sum+=e.uncompressedSize
      if(names.has(name) || z.entryCount>5000 || sum>200000000 || e.isEncrypted() || /\.(exe|vbs|cmd|bat|js|scr|com|msi|vba)$/i.test(name) || /vbaProject/i.test(name)) return fail()
      names.add(name)
      if(name.endsWith('/')) return z.readEntry()
      z.openReadStream(e,(err,s)=>{
        if(err) return fail()
        let crc=0,text=''
        const xml=name==='[Content_Types].xml'||name==='ppt/presentation.xml'||/^ppt\/slides\/slide\d+\.xml$/.test(name)
        s.on('data',chunk=>{
          crc=crc32(chunk,crc)
          if(xml && text.length<2000000) text+=chunk.toString()
        })
        s.on('error',fail)
        s.on('end',()=>{
          if(e.crc32!==crc) return fail()
          if(name==='ppt/presentation.xml' && /<p:presentation[\s>]/.test(text)) presentation=true
          if(name==='[Content_Types].xml' && text.includes('presentationml.presentation.main+xml')) types=true
          if(name.startsWith('ppt/slides/') && /<p:sld[\s>]/.test(text)) slide=true
          z.readEntry()
        })
      })
    })
    z.readEntry()
  }))
}
export async function validateFile(p,bytes) {
  metadata(p)
  valid(p.size===bytes.length,'Aktarılan dosyanın boyutu uyuşmuyor.')
  try {
    if(/\.pdf$/i.test(p.name)) {
      valid(bytes.subarray(0,5).toString()==='%PDF-' && bytes.subarray(-1024).includes('%%EOF'))
      const doc=await PDFDocument.load(bytes,{ignoreEncryption:false,throwOnInvalidObject:true,updateMetadata:false})
      valid(doc.getPageCount()>0)
    } else {
      valid(bytes.readUInt32LE(0)===0x04034b50)
      await pptx(bytes)
    }
  } catch {valid(false,'Dosyanın içeriği geçersiz. Açılabilir bir PDF veya PPTX seçin.')}
}
export function transfer(d,u,id) {
  const done=d.one('SELECT actor,idx FROM versions WHERE id=?',id)
  if(done) {
    check(done.actor===u.id)
    teamFor(d,u,done.idx,true)
    return {done:true,id}
  }
  const r=d.one('SELECT * FROM transfers WHERE id=?',id)
  check(r && r.actor===u.id)
  conflict(r.expires>d.clock(),'Aktarımın süresi doldu. Dosyayı yeniden seçin.')
  slotFor(d,u,r)
  return r
}
// Called inside a transaction after byte-level validation and a fresh session lookup.
export function finish(d,u,id,bytes) {
  const r=transfer(d,u,id)
  if(r.done) return {id}
  const w=slotFor(d,u,r)
  valid(r.size===bytes.length)
  conflict(capacity(d).free>=0,'Yeterli alan kalmadı.')
  const version=(latest(d,r.idx,r.kind)?.version||0)+1
  d.run(`INSERT INTO versions(id,idx,kind,actor,name,size,version,created,deadline,digest,data)
    VALUES(?,?,?,?,?,?,?,?,?,?,?)`,id,r.idx,r.kind,u.id,r.name,r.size,version,d.clock(),w.closes,hash(bytes),bytes)
  d.run('DELETE FROM transfers WHERE id=?',id)
  d.run('UPDATE event SET calendarVersion=calendarVersion+1')
  cancelReminders(d,r.idx,r.kind)
  d.audit(u.id,'upload',id)
  d.bump()
  return {id}
}
export function download(d,u,id) {
  const f=d.one('SELECT idx,archive FROM versions WHERE id=?',id)
  check(f)
  teamFor(d,u,f.idx)
  conflict(!f.archive,'Bu sürüm çevrimdışı arşivde.')
  const {name,data,digest}=d.one('SELECT name,data,digest FROM versions WHERE id=?',id)
  check(hash(data)===digest,'Dosya bütünlüğü doğrulanamadı.',503)
  return {name,data}
}
export function review(d,u,p) {
  check(isAdmin(u))
  const f=d.one('SELECT idx,kind FROM versions WHERE id=?',str(p.id))
  conflict(f && latest(d,f.idx,f.kind)?.id===p.id,'Yalnızca güncel sürüm incelenebilir.')
  const correction=p.decision==='correct'
  valid(correction||p.decision==='approved')
  const note=str(p.note??'',1200,correction?1:0)
  const until=correction?timestamp(p.until):null
  valid(!correction||until>d.clock(),'Düzeltme için ileri bir saat seçin.')
  d.run('INSERT INTO reviews(file,actor,created,decision,note,untilTime) VALUES(?,?,?,?,?,?)',p.id,u.id,d.clock(),p.decision,note,until)
  d.run('UPDATE event SET calendarVersion=calendarVersion+1')
  notify(d,{idx:f.idx,title:kinds[f.kind]+(correction?' için düzeltme istendi':' onaylandı'),body:note||'İnceleme tamamlandı.',author:u.id,category:'review'})
}

function manifest(d,ids) {
  valid(Array.isArray(ids)&&ids.length>0 && ids.length===new Set(ids).size)
  return ids.map(id=>{
    const f=d.one('SELECT idx,kind,id,version,name,size,digest FROM versions WHERE id=? AND archive IS NULL',str(id))
    conflict(f && latest(d,f.idx,f.kind)?.id!==id,'Seçimde güncel veya artık taşınamayan bir dosya var.')
    return {...f,path:`${teamCode(f.idx)}/${f.kind}/v${f.version}-${id}/${f.name}`}
  })
}
export function makeArchive(d,u,p) {
  check(isAdmin(u))
  const files=manifest(d,p.ids),id=random(16)
  const list=JSON.stringify(files,null,2)
  d.run('INSERT INTO archives(id,actor,created,manifest) VALUES(?,?,?,?)',id,u.id,d.clock(),list)
  return {id,files,list}
}
function stored(d,f) {
  const row=d.one('SELECT data FROM versions WHERE id=? AND archive IS NULL',f.id)
  conflict(row && row.data.length===f.size && hash(row.data)===f.digest,'Kaynak dosya doğrulanamadı.')
  return row.data
}
export async function streamArchive(d,archive,dest) {
  const zip=new yazl.ZipFile(),digest=createHash('sha256')
  let size=0
  zip.addBuffer(Buffer.from(archive.list),'manifest.json')
  for(const f of archive.files) zip.addReadStreamLazy(f.path,{compress:false,size:f.size},cb=>{
    try{cb(null,Readable.from([stored(d,f)]))}catch(e){cb(e)}
  })
  const meter=new Transform({transform(chunk,enc,cb){size+=chunk.length;digest.update(chunk);cb(null,chunk)}})
  zip.on('error',err=>zip.outputStream.destroy(err))
  const done=pipeline(zip.outputStream,meter,dest)
  zip.end()
  await done
  d.run('UPDATE archives SET digest=?,size=? WHERE id=?',digest.digest('hex'),size,archive.id)
}
export function archiveFor(d,u,id) {
  check(isAdmin(u))
  const a=d.one('SELECT * FROM archives WHERE id=? AND actor=?',str(id),u.id)
  conflict(a?.digest && !a.approved,'Arşiv hazır değil veya bu işlem tamamlandı.')
  return a
}
// Exact comparison includes the ZIP directory, manifest, entries, CRCs and every payload.
export function verifyArchive(d,u,id,digest,size) {
  const a=archiveFor(d,u,id)
  d.run('UPDATE archives SET verified=NULL WHERE id=?',id)
  if(a.digest!==digest || a.size!==size) return {status:400,error:'ZIP, sunucunun oluşturduğu dosyayla eşleşmiyor.'}
  const files=JSON.parse(a.manifest)
  conflict(JSON.stringify(manifest(d,files.map(f=>f.id)),null,2)===a.manifest)
  d.run('UPDATE archives SET verified=? WHERE id=?',d.clock(),id)
  return {verified:true}
}
export function moveArchive(d,u,p) {
  const a=archiveFor(d,u,p.id)
  conflict(a.verified && p.confirm===true,'Önce ZIP dosyasını doğrulayın ve taşımayı onaylayın.')
  const files=manifest(d,p.ids)
  conflict(JSON.stringify(files,null,2)===a.manifest,'Seçim değişti. Yeniden doğrulayın.')
  for(const f of files) {
    stored(d,f)
    d.run('UPDATE versions SET data=NULL,archive=? WHERE id=?',a.id,f.id)
  }
  d.run('UPDATE archives SET approved=? WHERE id=?',d.clock(),a.id)
  checkStorage(d)
  return {moved:files.length}
}
