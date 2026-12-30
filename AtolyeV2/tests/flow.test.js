import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {PassThrough} from 'node:stream'
import {PDFDocument} from 'pdf-lib'
import yazl from 'yazl'
import {database,hour,minute,day,PortalError} from '../lib/base.js'
import {createSetup,loginAs} from '../lib/accounts.js'
import {createPortal} from '../server.js'
import {reminders} from '../lib/calendar.js'
import {streamArchive,verifyArchive,checkStorage} from '../lib/files.js'
import {call} from '../lib/portal.js'
import {fixture} from '../lib/demo.js'
import {examplePlan} from '../src/schedule.js'

async function makePdf(text='TEST') {
  const doc=await PDFDocument.create()
  const page=doc.addPage()
  page.drawText(text,{x:50,y:700,size:16})
  return Buffer.from(await doc.save())
}
function makePptx() {
  return new Promise((resolve,reject)=>{
    const z=new yazl.ZipFile(),chunks=[]
    z.addBuffer(Buffer.from('<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/></Types>'),'[Content_Types].xml')
    z.addBuffer(Buffer.from('<?xml version="1.0"?><p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldIdLst/></p:presentation>'),'ppt/presentation.xml')
    z.addBuffer(Buffer.from('<?xml version="1.0"?><p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld/></p:sld>'),'ppt/slides/slide1.xml')
    z.outputStream.on('data',c=>chunks.push(c))
    z.outputStream.on('error',reject)
    z.outputStream.on('end',()=>resolve(Buffer.concat(chunks)))
    z.end()
  })
}
async function fails(fn,status) {
  await assert.rejects(async()=>await fn(),err=>{
    assert(err instanceof PortalError,`Expected PortalError, got ${err}`)
    if(status) assert.equal(err.status,status)
    return true
  })
}

test('K01-K03: Cuma 23:00 kayıt sınırı, onaysız erişim ve tek kullanımlık kod',async()=>{
  let now=Date.parse('2026-12-25T20:00:00+03:00') // Cuma
  const d=database({clock:()=>now})
  const [{secret:s1},{secret:s2}]=createSetup(d)
  const {token:rep}=await call(d,'',{action:'setup',secret:s1,first:'Hasan',last:'Sorut',email:'rep@example.invalid',password:'Parola12345!'})
  const {token:teacher}=await call(d,'',{action:'setup',secret:s2,first:'Ders',last:'Sorumlusu',email:'teacher@example.invalid',password:'Parola12345!'})

  let st=await call(d,rep,{action:'state'})
  await call(d,rep,{action:'registration',day:'2026-12-25',revision:st.revision})

  // Cuma 22:59:59 kabul edilir
  now=Date.parse('2026-12-25T22:59:59+03:00')
  const {token:pendingTok}=await call(d,'',{action:'register',first:'Ali',last:'Veli',email:'  ALI@EXAMPLE.INVALID ',password:'Ogrenci12345!'})
  const pendingState=await call(d,pendingTok,{action:'state'})
  assert.equal(pendingState.me.status,'pending')
  assert.equal(pendingState.students,undefined)
  assert.equal(pendingState.teams,undefined)
  await fails(()=>call(d,pendingTok,{action:'announce',idx:0,title:'x',body:'y',requestId:'1'}),403)

  // Cuma 23:00:00 ve 23:01:00 genel kayıt reddedilir
  now=Date.parse('2026-12-25T23:00:00+03:00')
  await fails(()=>call(d,'',{action:'register',first:'Geç',last:'Kişi',email:'gec1@example.invalid',password:'Ogrenci12345!'}),409)
  now=Date.parse('2026-12-25T23:01:00+03:00')
  await fails(()=>call(d,'',{action:'register',first:'Geç',last:'İki',email:'gec2@example.invalid',password:'Ogrenci12345!'}),409)

  // Yönetici kapanıştan sonra elle ekleyebilir ve kod tek kullanımlıktır
  st=await call(d,teacher,{action:'state'})
  const issued=await call(d,teacher,{action:'manual',first:'Geç',last:'Öğrenci',email:'gec@example.invalid',confirm:true,revision:st.revision})
  assert.ok(issued.code)
  // Başka hesaba ait kod reddedilir
  await fails(()=>call(d,'',{action:'redeem',email:'ali@example.invalid',code:issued.code,password:'YeniParola123!'}),400)
  // İlk kullanım başarılı, ikincisi reddedilir
  const {token:lateTok}=await call(d,'',{action:'redeem',email:'gec@example.invalid',code:issued.code,password:'YeniParola123!'})
  assert.equal((await call(d,lateTok,{action:'state'})).me.status,'approved')
  await fails(()=>call(d,'',{action:'redeem',email:'gec@example.invalid',code:issued.code,password:'BaskaParola123!'}),400)

  // Kurtarma sonrası eski oturum düşer
  st=await call(d,rep,{action:'state'})
  const lateId=st.students.find(x=>x.email==='gec@example.invalid').id
  const reset=await call(d,rep,{action:'code',id:lateId,confirm:true})
  const {token:newTok}=await call(d,'',{action:'redeem',email:'gec@example.invalid',code:reset.code,password:'Kurtarilan123!'})
  await fails(()=>call(d,lateTok,{action:'state'}),401)
  assert.equal((await call(d,newTok,{action:'state'})).me.id,lateId)
  d.close()
})

test('T01-T02-Y01: 40-46 dağılımı, eşzamanlı taslak çakışması, yayım ve rol ayrımı',async()=>{
  let now=Date.parse('2026-12-26T09:00:00+03:00')
  const d=fixture({count:40,published:false,clock:()=>now})
  const rep=loginAs(d,d.roles.rep).token
  const teacher=loginAs(d,d.roles.teacher).token
  const waiting=loginAs(d,d.roles.waiting).token

  // Yayım öncesi öğrenci taslağı göremez
  const before=await call(d,waiting,{action:'state'})
  assert.equal(before.teams,undefined)
  assert.equal(before.me.idx,null)

  const st1=await call(d,rep,{action:'state'})
  assert.equal(st1.teams.length,4)
  // Kaptansız yayım engellenir
  const broken=st1.teams.map((t,i)=>i===0?{...t,captain:null}:t)
  await fails(()=>call(d,rep,{action:'publish',revision:st1.revision,teams:broken,confirm:true}),400)

  // İkinci yönetici taslağı güncellediğinde eski revision 409 alır
  await call(d,teacher,{action:'draft',revision:st1.revision,teams:st1.teams})
  await fails(()=>call(d,rep,{action:'draft',revision:st1.revision,teams:st1.teams}),409)

  // 41. öğrenci elle eklenince yine 4 takımla (10 sınırı olmadan, örn. 11+10+10+10) yayımlanır
  const st2=await call(d,rep,{action:'state'})
  await call(d,rep,{action:'manual',first:'Kırk',last:'Bir',email:'k41@example.invalid',confirm:true,revision:st2.revision})
  const st3=await call(d,rep,{action:'state'})
  // Açıkta öğrenci varken yayım reddedilir
  await fails(()=>call(d,rep,{action:'publish',revision:st3.revision,teams:st3.teams,confirm:true}),400)

  const approved=st3.students.filter(s=>s.status==='approved').map(s=>s.id)
  assert.equal(approved.length,41)
  const sizes=[11,10,10,10]
  let pos=0
  const four=sizes.map((n,i)=>{const users=approved.slice(pos,pos+n);pos+=n;return {idx:i+1,name:'Takım '+(i+1),users,captain:users[0]}})
  await call(d,teacher,{action:'publish',revision:st3.revision,teams:four,confirm:true})

  // Yayımdan sonra bekleyen başvuru onaylanıp T04'e (11. kişi olarak) dahil edilir; ayrıca yeni gelen öğrenci de elle T02'ye eklenir
  const st4=await call(d,rep,{action:'state'})
  const pend=st4.students.find(s=>s.status==='pending')
  await call(d,rep,{action:'decision',id:pend.id,status:'approved',idx:4,revision:st4.revision})
  const st5=await call(d,rep,{action:'state'})
  await call(d,rep,{action:'manual',first:'Sonradan',last:'Gelen',email:'sonradan@example.invalid',idx:2,confirm:true,revision:st5.revision})
  const st6=await call(d,rep,{action:'state'})
  assert.equal(st6.teams.find(t=>t.idx===4).users.length,11)
  assert.equal(st6.teams.find(t=>t.idx===2).users.length,11)

  // Yayımdan sonra kaptan değiştirilebilir ve öğrencinin takımı değiştirilebilir
  await call(d,rep,{action:'captain',idx:1,id:four[0].users[2],revision:st6.revision})
  const st7=await call(d,rep,{action:'state'})
  await call(d,rep,{action:'assign',id:pend.id,idx:3,revision:st7.revision})

  const capTok=loginAs(d,four[0].users[2]).token
  const memTok=loginAs(d,four[0].users[0]).token
  assert.equal((await call(d,capTok,{action:'state'})).me.captain,1)
  assert.equal((await call(d,memTok,{action:'state'})).me.captain,0)
  await fails(()=>call(d,memTok,{action:'title',idx:1,title:'Yetkisiz'}),403)
  await call(d,capTok,{action:'title',idx:1,title:'Kaptan Projesi'})

  // Deneme öğrencisi silinebilir (açık oturumu ve üyeliği de temizlenir)
  const st8=await call(d,rep,{action:'state'})
  const extra=st8.students.find(s=>s.email==='sonradan@example.invalid')
  await call(d,rep,{action:'removeStudent',id:extra.id,confirm:true,revision:st8.revision})
  const st9=await call(d,rep,{action:'state'})
  assert.equal(st9.students.some(s=>s.id===extra.id),false)
  d.close()
})

test('Z01: Takıma özel uzatma, yalnız eksik teslime 24/1 saat hatırlatma ve tekrar engelleme',async()=>{
  let now=Date.parse('2026-12-27T10:00:00+03:00')
  const d=fixture({count:40,published:true,clock:()=>now})
  const rep=loginAs(d,d.roles.rep).token
  let st=await call(d,rep,{action:'state'})

  const opens=now-hour,closes=now+23*hour
  await call(d,rep,{action:'calendar',start:opens,end:closes+3*day,talk:st.talk,version:st.version,confirm:true,
    slots:[{kind:'mid',opens,closes},{kind:'final',opens:null,closes:null},{kind:'slides',opens:null,closes:null}]})

  // T02 ara rapora +2 saat ek süre -> T03 ve final etkilenmez
  st=await call(d,rep,{action:'state'})
  const prev=await call(d,rep,{action:'override',kind:'mid',idx:2,mode:'auto',extra:closes+2*hour,reason:'Laboratuvar izni',version:st.version,preview:true})
  assert.equal(prev.preview.length,1)
  assert.match(prev.preview[0],/^T02 · Ara rapor/)
  await call(d,rep,{action:'override',kind:'mid',idx:2,mode:'auto',extra:closes+2*hour,reason:'Laboratuvar izni',version:st.version,confirm:true})

  st=await call(d,rep,{action:'state'})
  assert.equal(st.windows.find(w=>w.idx===2&&w.kind==='mid').closes,closes+2*hour)
  assert.equal(st.windows.find(w=>w.idx===3&&w.kind==='mid').closes,closes)

  // T01 dosyayı yükler -> hatırlatma almamalı; T03 eksik (23 saat kaldı) -> 24 saat hatırlatması alır; T02 henüz 25 saatte -> almaz
  const t1Cap=loginAs(d,st.teams.find(t=>t.idx===1).captain).token
  const pdf=await makePdf('T01')
  const {id}=await call(d,t1Cap,{action:'reserve',idx:1,kind:'mid',name:'rapor.pdf',size:pdf.length})
  await call(d,t1Cap,{action:'upload',id,bytes:pdf})

  reminders(d)
  const countRem=idx=>d.one("SELECT count(*) n FROM messages WHERE category='reminder' AND idx=?",idx).n
  assert.equal(countRem(1),0)
  assert.equal(countRem(2),0)
  assert.equal(countRem(3),10)

  // Yeniden çalışma kopya üretmez
  reminders(d)
  assert.equal(countRem(3),10)

  // T03 yükleyince bekleyen hatırlatmalar iptal olur
  const t3Cap=loginAs(d,st.teams.find(t=>t.idx===3).captain).token
  const t3Mem=loginAs(d,st.students.find(s=>s.idx===3&&s.id!==st.teams.find(t=>t.idx===3).captain).id).token
  const r3=await call(d,t3Cap,{action:'reserve',idx:3,kind:'mid',name:'t3.pdf',size:pdf.length})
  await call(d,t3Cap,{action:'upload',id:r3.id,bytes:pdf})
  const msgs=(await call(d,t3Mem,{action:'state'})).messages.filter(m=>m.category==='reminder')
  assert.equal(msgs.length,0)
  d.close()
})

test('D01 ve A01: Sürüm geçmişi, düzeltme hakkı, başka takım engeli ve doğrulanmış ZIP arşivi',async()=>{
  let now=Date.parse('2026-12-27T12:00:00+03:00')
  const d=fixture({count:40,published:true,clock:()=>now,capacity:10000})
  const rep=loginAs(d,d.roles.rep).token
  let st=await call(d,rep,{action:'state'})
  const opens=now-2*hour,closes=now+2*hour
  await call(d,rep,{action:'calendar',start:opens,end:closes+2*day,talk:st.talk,version:st.version,confirm:true,
    slots:[{kind:'mid',opens,closes},{kind:'final',opens,closes},{kind:'slides',opens,closes}]})

  const t4=st.teams.find(t=>t.idx===4),t3=st.teams.find(t=>t.idx===3)
  const cap4=loginAs(d,t4.captain).token
  const cap3=loginAs(d,t3.captain).token

  // PPTX sunuma yüklenebilir, ara rapora yüklenemez
  const pptx=await makePptx()
  await fails(()=>call(d,cap4,{action:'reserve',idx:4,kind:'mid',name:'sunum.pptx',size:pptx.length}),400)
  const rs=await call(d,cap4,{action:'reserve',idx:4,kind:'slides',name:'sunum.pptx',size:pptx.length})
  await call(d,cap4,{action:'upload',id:rs.id,bytes:pptx})

  // T04 ara raporu zamanında yükler
  const v1=await makePdf('T04-V1-LONGER-PAYLOAD')
  const r1=await call(d,cap4,{action:'reserve',idx:4,kind:'mid',name:'t04_v1.pdf',size:v1.length})
  await call(d,cap4,{action:'upload',id:r1.id,bytes:v1})

  // Kapanıştan sonra düzeltme istenir ve v2 yüklenir; v1 ilk teslim zamanı korunur
  now=closes+hour
  await fails(()=>call(d,cap4,{action:'reserve',idx:4,kind:'mid',name:'gec.pdf',size:v1.length}),409)
  const until=now+3*hour
  await call(d,rep,{action:'review',id:r1.id,decision:'correct',note:'Diyagram ekleyin',until})
  const v2=await makePdf('T04-V2')
  const r2=await call(d,cap4,{action:'reserve',idx:4,kind:'mid',name:'t04_v2.pdf',size:v2.length})
  await call(d,cap4,{action:'upload',id:r2.id,bytes:v2})

  // T03, T04 dosyasına erişemez
  await fails(()=>call(d,cap3,{action:'download',id:r1.id}),403)
  const files4=(await call(d,cap4,{action:'state'})).files.filter(f=>f.kind==='mid')
  assert.equal(files4.length,2)
  assert.ok(files4.find(f=>f.version===1).created<closes)

  // Kapasite %80 ve %95 uyarıları
  d.run('UPDATE event SET capacity=?',Math.floor((v1.length+v2.length+pptx.length)/0.96))
  checkStorage(d)
  assert.equal(d.event().warning,95)

  // Güncel sürüm arşivlenemez; eski sürüm (r1) doğrulanmadan taşınamaz
  await fails(()=>call(d,rep,{action:'archive',ids:[r2.id]}),409)
  const {archive}=await call(d,rep,{action:'archive',ids:[r1.id]})
  const chunks=[],sink=new PassThrough()
  sink.on('data',c=>chunks.push(c))
  await streamArchive(d,archive,sink)
  const zipBytes=Buffer.concat(chunks)

  // Onaysız/doğrulanmamış taşıma ve bozuk ZIP hiçbir dosyayı silmez
  await fails(()=>call(d,rep,{action:'move',id:archive.id,ids:[r1.id],confirm:true}),409)
  const bad=verifyArchive(d,{id:d.roles.rep,role:'rep'},archive.id,'00'.repeat(32),zipBytes.length)
  assert.equal(bad.status,400)
  assert.ok(d.one('SELECT data FROM versions WHERE id=?',r1.id).data)

  // Doğru ZIP doğrulanır ve onaylanınca buluttan kaldırılır, geçmiş kalır
  const digest=createHash('sha256').update(zipBytes).digest('hex')
  const ok=verifyArchive(d,{id:d.roles.rep,role:'rep'},archive.id,digest,zipBytes.length)
  assert.equal(ok.verified,true)
  await call(d,rep,{action:'move',id:archive.id,ids:[r1.id],confirm:true})
  const moved=d.one('SELECT data,archive FROM versions WHERE id=?',r1.id)
  assert.equal(moved.data,null)
  assert.equal(moved.archive,archive.id)
  d.close()
})

test('S01, O01-O02, E01 ve R01: 180 dk program, 46 kişide 184 oy, eşitlik turları ve gizli sonuçlar',async()=>{
  // S01: 13:00 başlangıçta T03 -> 4 takımda 14:30, 5 takımda 14:16 ve bitiş 16:00
  const t13=Date.parse('2026-12-28T13:00:00+03:00')
  const p4=examplePlan([{idx:1},{idx:2},{idx:3},{idx:4}],t13)
  const p5=examplePlan([{idx:1},{idx:2},{idx:3},{idx:4},{idx:5}],t13)
  assert.equal(p4.find(r=>r.idx===3).start,Date.parse('2026-12-28T14:30:00+03:00'))
  assert.equal(p5.find(r=>r.idx===3).start,Date.parse('2026-12-28T14:16:00+03:00'))
  assert.equal(p4.at(-1).end,Date.parse('2026-12-28T16:00:00+03:00'))
  assert.equal(p5.at(-1).end,Date.parse('2026-12-28T16:00:00+03:00'))

  // O01 + O02 + E01 + R01: 46 öğrenci, 4 takım (12,12,11,11) -> 34+34+35+35 = 138 ana tur oyu
  let now=t13
  const d=fixture({count:46,published:true,clock:()=>now})
  const rep=loginAs(d,d.roles.rep).token
  const teacher=loginAs(d,d.roles.teacher).token
  const st=await call(d,rep,{action:'state'})
  const students=st.students.filter(s=>s.status==='approved')
  assert.equal(students.length,46)
  assert.equal(st.teams.length,4)

  // T01 ve T02 eşit (8 puan), T03=9, T04=7
  const targetScore={1:8,2:8,3:9,4:7}
  let totalVotes=0
  for(const idx of [1,2,3,4]) {
    await call(d,rep,{action:'open',round:1,idx})
    // İkinci yönetici açık tur varken başka tur açamaz
    await fails(()=>call(d,teacher,{action:'open',round:1,idx:idx===4?1:idx+1}),409)
    // Yönetici oy veremez
    const opened=d.one('SELECT opened FROM ballots WHERE round=1 AND idx=?',idx).opened
    await fails(()=>call(d,rep,{action:'vote',round:1,idx,opened,score:10}),403)

    const voters=students.filter(s=>s.idx!==idx)
    const ownTok=loginAs(d,students.find(s=>s.idx===idx).id).token
    await fails(()=>call(d,ownTok,{action:'vote',round:1,idx,opened,score:10}),403)

    now+=179*1000 // 179. saniye geçerli
    for(const v of voters) {
      const tok=loginAs(d,v.id).token
      await call(d,tok,{action:'vote',round:1,idx,opened,score:targetScore[idx]})
      totalVotes++
    }
    // Aynı öğrencinin ikinci oyu reddedilir
    await fails(()=>call(d,loginAs(d,voters[0].id).token,{action:'vote',round:1,idx,opened,score:5}),409)
    // Tam 180. saniyede tur kapanır
    now=opened+180*1000
    await fails(()=>call(d,loginAs(d,voters[0].id).token,{action:'vote',round:1,idx,opened,score:5}),409)
  }
  assert.equal(totalVotes,138)

  // Eşitlik varken sonuç yayımlanamaz (T01 ve T02 eşit -> 2. ve 3. sıra için ek tur)
  await fails(()=>call(d,rep,{action:'results',confirm:true}),409)
  const vState=(await call(d,rep,{action:'state'})).voting
  assert.deepEqual(vState.ties,[{round:1,ids:[1,2]}])

  await call(d,rep,{action:'tie',round:1,ids:[1,2]})
  // Ek turda T01 ve T02 üyeleri oy veremez; T03 ve T04 üyeleri oy verir
  for(const [idx,sc] of [[1,7],[2,9]]) {
    await call(d,rep,{action:'open',round:2,idx})
    const opened=d.one('SELECT opened FROM ballots WHERE round=2 AND idx=?',idx).opened
    const tiedMember=loginAs(d,students.find(s=>s.idx===1).id).token
    await fails(()=>call(d,tiedMember,{action:'vote',round:2,idx,opened,score:10}),403)
    for(const v of students.filter(s=>s.idx>2)) {
      await call(d,loginAs(d,v.id).token,{action:'vote',round:2,idx,opened,score:sc})
    }
    now=opened+180*1000
  }

  await call(d,teacher,{action:'results',confirm:true})
  // Sıra: 1. T03 (9), 2. T02 (ana ort 8, ek tur 9), 3. T01 (ana ort 8, ek tur 7), 4. T04 (7)
  const adminRes=(await call(d,rep,{action:'state'})).voting.rows
  assert.deepEqual(adminRes.map(r=>r.idx),[3,2,1,4])

  // R01: T04 öğrencisi ilk 3'ü ve kendi 4. sırasını görür; T03 öğrencisi yalnız ilk 3'ü görür (4. sıra ağ yanıtında yoktur)
  const s4=(await call(d,loginAs(d,students.find(s=>s.idx===4).id).token,{action:'state'})).voting.rows
  const s3=(await call(d,loginAs(d,students.find(s=>s.idx===3).id).token,{action:'state'})).voting.rows
  assert.deepEqual(s4.map(r=>r.idx),[3,2,1,4])
  assert.deepEqual(s3.map(r=>r.idx),[3,2,1])
  assert.equal(s4[0].n,undefined)
  d.close()
})

test('PROD: Canlı sunucu (publicHost + HTTPS origin + custom kurulum anahtarı + adminLink)',async()=>{
  const d=database()
  createSetup(d,'HasanGizliKurulum2026')
  const srv=await createPortal({db:d,publicHost:true})
  await new Promise(r=>srv.listen(0,'127.0.0.1',r))
  const {port}=srv.address()
  try {
    // Healthcheck
    const h=await fetch(`http://127.0.0.1:${port}/healthz`,{headers:{Host:'proje-atolyesi.up.railway.app'}})
    assert.equal(h.status,200)

    // HTTPS reverse-proxy simülasyonu ile ilk yönetici kurulumu (gerçek HTTP isteği ile)
    const {request}=await import('node:http')
    const postJson=(path,body,extraHeaders={})=>new Promise((resolve,reject)=>{
      const payload=Buffer.from(JSON.stringify(body))
      const req=request({hostname:'127.0.0.1',port,path,method:'POST',headers:{
        'Content-Type':'application/json','Content-Length':payload.length,'X-Atolye':'2',
        'Host':'proje-atolyesi.up.railway.app','Origin':'https://proje-atolyesi.up.railway.app',
        'X-Forwarded-Proto':'https',...extraHeaders
      }},res=>{
        const chunks=[]
        res.on('data',c=>chunks.push(c))
        res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,json:JSON.parse(Buffer.concat(chunks).toString()||'{}')}))
      })
      req.on('error',reject)
      req.end(payload)
    })

    const sRes=await postJson('/api/portal',{action:'setup',secret:'HasanGizliKurulum2026',first:'Hasan',last:'Sorut',email:'hasan@example.invalid',password:'Parola12345!'})
    assert.equal(sRes.status,200)
    const setCookies=sRes.headers['set-cookie']||[]
    assert.ok(setCookies.some(c=>c.includes('Secure')))
    const cookie=setCookies.map(c=>c.split(';')[0]).join('; ')

    // Kurulumdan hemen sonra genel öğrenci kaydı açıktır ve 2. yönetici bağlantısı üretilebilir
    const cfg=(await postJson('/api/portal',{action:'config'})).json
    assert.equal(cfg.open,true)

    const linkRes=(await postJson('/api/portal',{action:'adminLink'},{Cookie:cookie})).json
    assert.equal(linkRes.role,'teacher')
    assert.ok(linkRes.secret.length>15)
  } finally {
    srv.close()
  }
})

test('EVAL: 5 değerlendirme modülü, gizli başlama, rol kontrolü ve yorumlar',async()=>{
  const d=fixture({count:8,published:true})
  const repTok=loginAs(d,d.roles.rep).token
  const teacherTok=loginAs(d,d.roles.teacher).token
  const capTok=loginAs(d,d.roles.captain).token
  const memTok=loginAs(d,d.roles.member).token

  // Başlangıçta tüm modüller kapalı; öğrencide hiçbir form görünmez ("aramızda kalsın")
  assert.equal((await call(d,capTok,{action:'state'})).evals.forms.length,0)
  assert.equal((await call(d,memTok,{action:'state'})).evals.forms.length,0)
  await fails(()=>call(d,capTok,{action:'evalSubmit',kind:'captain_team',items:[],comment:''}),409)

  // 1) Kaptan -> takım üyeleri (4 soruluk) aktif edilir; normal üyede görünmez, kaptanda görünür
  await call(d,teacherTok,{action:'evalToggle',kind:'captain_team',open:true})
  assert.equal((await call(d,memTok,{action:'state'})).evals.forms.length,0)
  const capForm=(await call(d,capTok,{action:'state'})).evals.forms[0]
  assert.equal(capForm.kind,'captain_team')
  assert.equal(capForm.multi,true)
  await call(d,capTok,{
    action:'evalSubmit',
    kind:'captain_team',
    items:capForm.targets.map(t=>({target:t.id,s1:9,s2:8,s3:10,s4:9})),
    comment:'Özverili çalıştılar.'
  })

  // 2) Üyeler -> Kaptan ve diğer takım üyeleri (10 üzerinden)
  await call(d,repTok,{action:'evalToggle',kind:'member_team',open:true})
  const memForm=(await call(d,memTok,{action:'state'})).evals.forms.find(f=>f.kind==='member_team')
  assert.ok(memForm.targets.some(t=>t.captain))
  await call(d,memTok,{
    action:'evalSubmit',
    kind:'member_team',
    items:memForm.targets.map(t=>({target:t.id,s1:10})),
    comment:'Takım uyumu harikaydı.'
  })

  // 3) Kaptanlar -> Temsilci (Hasan) & 4) Kaptanlar + Temsilci -> Ders Sorumlusu (Hoca) & 5) Tüm sınıf -> Ders Sorumlusu
  for(const k of ['captain_rep','captain_teacher','class_teacher']) {
    await call(d,teacherTok,{action:'evalToggle',kind:k,open:true})
  }
  // Normal üye captain_rep veya captain_teacher görmez, yalnızca class_teacher görür
  const memOpenKinds=(await call(d,memTok,{action:'state'})).evals.forms.map(f=>f.kind)
  assert.deepEqual(memOpenKinds,['member_team','class_teacher'])

  // Sınıf temsilcisi (Hasan) kaptanların arasına dahil olarak hocayı değerlendirebilir
  const repForms=(await call(d,repTok,{action:'state'})).evals.forms.map(f=>f.kind)
  assert.deepEqual(repForms,['captain_teacher','class_teacher'])
  const teacherId=d.roles.teacher
  await call(d,repTok,{action:'evalSubmit',kind:'captain_teacher',items:[{target:teacherId,s1:10}],comment:'Teşekkürler hocam.'})
  await call(d,capTok,{action:'evalSubmit',kind:'captain_rep',items:[{target:d.roles.rep,s1:9}],comment:'Her konuda yardımcı oldu.'})
  await call(d,capTok,{action:'evalSubmit',kind:'captain_teacher',items:[{target:teacherId,s1:10}],comment:'Çok verimli bir projeydi.'})

  // Gizlilik kontrolü: Temsilci ve hoca hakkındaki puanların detayını yalnız ders sorumlusu görür
  const repManage=(await call(d,repTok,{action:'state'})).evals.manage
  const teacherManage=(await call(d,teacherTok,{action:'state'})).evals.manage
  assert.equal(repManage.find(m=>m.kind==='captain_rep').restricted,true)
  assert.equal(repManage.find(m=>m.kind==='captain_rep').summaries,undefined)
  assert.equal(teacherManage.find(m=>m.kind==='captain_rep').restricted,false)
  assert.equal(teacherManage.find(m=>m.kind==='captain_rep').summaries[0].overall,9)
  assert.equal(teacherManage.find(m=>m.kind==='captain_teacher').submittedCount,2)
  assert.equal(teacherManage.find(m=>m.kind==='captain_team').summaries[0].overall,9)
  d.close()
})

test('TALK: Sunumlar saatle otomatik başlamaz; yönetici 35 dk olarak elle başlatır, uzatır ve bitirir',async()=>{
  let now=Date.parse('2026-12-30T10:15:00+03:00')
  const d=fixture({count:8,published:true,clock:()=>now})
  const repTok=loginAs(d,d.roles.rep).token
  const memTok=loginAs(d,d.roles.member).token

  // Program saati gelmiş olsa bile sunum kendiliğinden aktif değildir
  assert.equal((await call(d,memTok,{action:'state'})).liveTalk.active,null)

  // Yönetici T01 için 35 dk sunumu elle başlatır -> tam 35 dakika (2100 sn) verir
  await call(d,repTok,{action:'talkStart',idx:1})
  let live=(await call(d,memTok,{action:'state'})).liveTalk
  assert.equal(live.active.idx,1)
  assert.equal(live.active.ends-now,35*minute)

  // +5 dk ekleme ve bitirme
  await call(d,repTok,{action:'talkExtend',minutes:5})
  live=(await call(d,memTok,{action:'state'})).liveTalk
  assert.equal(live.active.ends-now,40*minute)

  await call(d,repTok,{action:'talkStop',finish:true})
  live=(await call(d,memTok,{action:'state'})).liveTalk
  assert.equal(live.active,null)
  assert.deepEqual(live.done,[1])
  d.close()
})
