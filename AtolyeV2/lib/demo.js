import {PDFDocument,StandardFonts,rgb} from 'pdf-lib'
import {database,day,hour,minute,teamCode} from './base.js'
import {account,classroom,loginAs,user} from './accounts.js'
import {reserve,finish,review} from './files.js'
import {notify} from './calendar.js'
import {savePlan} from './voting.js'
import {examplePlan} from '../src/schedule.js'

const first=['Deniz','Selin','Mert','Ayşe','Bora','Nil','Zeynep','Ozan','Derya','Elif','Aslı','Kerem','Cem','Ali','Ada','Berk','Emre','Ezgi','Ece','Arda','İrem','Can','Defne','Efe','Gözde','Eren','Ceren','Alp','Eylül','Kaan','Cansu','Onur','Duru','Umut','Esra','Buse','Ömer','İdil','Uğur','Gizem','Seda','Elif','Aras','Ela','Asya','Gökçe']
const last=['Kaya','Demir','Aksoy','Kurt','Çetin','Erdem','Akın','Aydın','Tekin','Arı','Şahin','Işık','Alkan','Güneş','Uçar','Can','Arslan','Polat','Yılmaz','Öz','Karaca','Doğan','Çelik','Yalçın','Ekinci','Tunç','Aksu','Duman','Koç','Taş','Erol','Deniz','Şen','Bayrak','Bulut','Er','Kaplan','Toprak','Öztürk','Acar','Güler','Yavuz','Avcı','Yıldız','Özen','Bal']
const names=['Piksel','Rota','Nova','Kapsül']
const titles=['Kütüphane Otomasyonu','Kampüs Rehberi','Akıllı Stok Takibi','Etkinlik Planlayıcı']
export function fixture({count=41,published=true,clock=Date.now,scope='studio',capacity,docs}={}) {
  const d=database({demo:scope,scope,clock,capacity,docs})
  const now=clock(), midnight=Math.floor((now+3*hour)/day)*day-3*hour
  const firstFriday=midnight+23*hour+day*((5-new Date(midnight+12*hour).getUTCDay()+7)%7)
  const friday=firstFriday+(firstFriday<=now?7*day:0)
  const make=(first,last,i,role='student',status='approved')=>account(d,{first,last,email:'prova'+i+'@example.invalid'},null,status,role)
  const rep=make('Deniz','Yalın','-a','rep'),teacher=make('Seda','Yalın','-b','teacher')
  const users=Array.from({length:count},(_,i)=>make(first[i],last[i],i+1))
  const pending=make(first[0],last[0],99,'student','pending')
  const n=4
  let pos=0
  const teams=Array.from({length:n},(_,i)=>{
    const size=Math.floor(count/n)+(i<count%n?1:0)
    const ids=users.slice(pos,pos+size)
    pos+=size
    return {idx:i+1,name:names[i],users:ids,captain:ids[0]}
  })
  const admin={id:rep,role:'rep'}
  d.run('UPDATE event SET friday=?',published?friday-7*day:friday)
  if(count>=4) d.tx(()=>classroom(d,admin,{action:published?'publish':'draft',revision:d.event().revision,teams,confirm:true}))
  if(published) {
    teams.forEach(t=>d.run('UPDATE teams SET title=? WHERE idx=?',titles[t.idx-1],t.idx))
    const start=midnight-3*day+9*hour,talk=midnight+3*day+13*hour
    d.run('UPDATE event SET start=?,end=?',start,talk+3*hour)
    for(const [kind,end] of [['mid',midnight-day+20*hour],['final',midnight+2*day+20*hour],['slides',midnight+2*day+23*hour]])
      d.run('UPDATE slots SET opens=?,closes=? WHERE kind=?',start,end,kind)
    savePlan(d,admin,{rows:examplePlan(teams,talk),version:1})
    d.run('UPDATE messages SET created=?',now-2*day)
    notify(d,{title:'Final raporu için hatırlatma',body:'Final raporunda uygulamanızın ekran görüntülerine ve test sonuçlarına yer vermeyi unutmayın.',author:teacher})
    d.run('UPDATE messages SET created=? WHERE category=?',now-2*hour,'news')
  }
  d.roles={rep,teacher,captain:teams[2].users[0],member:teams[2].users[1],pending,waiting:users[0]}
  return d
}
export async function example(d) {
  const pdf=await PDFDocument.create()
  const page=pdf.addPage()
  const font=await pdf.embedFont(StandardFonts.HelveticaBold)
  page.drawText('PROVA  /  T03  /  v1',{x:55,y:740,font,size:24,color:rgb(.26,.22,.72)})
  page.drawText('Yalnizca yerel dosya aktarim testi.',{x:55,y:690,size:14})
  const bytes=Buffer.from(await pdf.save())
  const clock=d.clock
  try {
    d.clock=()=>d.one("SELECT closes FROM slots WHERE kind='mid'").closes-2*hour
    const u={id:d.roles.captain,idx:3,role:'student'}
    const {id}=reserve(d,u,{idx:3,kind:'mid',name:'T03_Ara_Rapor.pdf',size:bytes.length})
    finish(d,u,id,bytes)
  } finally {d.clock=clock}
  return d
}
