import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {join,resolve,extname,dirname} from 'node:path'
import {database,check,valid,PortalError,hash,minute} from './lib/base.js'
import {user,loginAs,createSetup} from './lib/accounts.js'
import {reminders} from './lib/calendar.js'
import {checkStorage,streamArchive,verifyArchive,archiveFor,transfer} from './lib/files.js'
import {call} from './lib/portal.js'

const here=dirname(fileURLToPath(import.meta.url))
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml'}
const send=(res,o,status=200)=>{
  res.writeHead(status,{'content-type':'application/json; charset=utf-8'})
  res.end(JSON.stringify(o))
}
async function read(req,max,digest) {
  const buffers=[]
  let size=0
  check(Number(req.headers['content-length']||0)<=max,'Dosya boyutu sınırı aşıldı.',400)
  for await(const part of req) {
    size+=part.length
    check(size<=max,'İstek sınırı aşıldı.',400)
    if(digest) digest.update(part)
    else buffers.push(part)
  }
  return digest?size:Buffer.concat(buffers)
}
function cookies(req) {
  return Object.fromEntries((req.headers.cookie||'').split(';').map(pair=>pair.trim().split('=')))
}
function session(res,token,scope,secure=false) {
  const flags='; Path=/; HttpOnly; SameSite=Strict'+(secure?'; Secure':'')
  res.setHeader('Set-Cookie',['pa_session='+(token||'')+'; Max-Age='+(token?28800:0)+flags,'pa_scope='+scope+flags,'pa_seen=1'+flags])
}
function headers(res,name) {
  res.setHeader('Content-Disposition',"attachment; filename*=UTF-8''"+encodeURIComponent(name))
  res.setHeader('Content-Type','application/octet-stream')
}
export function jobs(d) {
  d.tx(()=>{
    d.run('DELETE FROM sessions WHERE expires<=?',d.clock())
    d.run('DELETE FROM transfers WHERE expires<=?',d.clock())
    checkStorage(d)
    reminders(d)
  })
}
export async function createPortal(options={}) {
  const {demo=false,docs,publicHost=false}=options
  const allowedOrigin=(process.env.ATOLYE_ORIGIN||'').trim().replace(/\/+$/,'')
  const stores=new Map()
  if(demo) {
    check(process.env.NODE_ENV!=='production','Prova üretimde çalıştırılamaz.',503)
    const {fixture,example}=await import('./lib/demo.js')
    stores.set('studio',await example(fixture({docs})))
    stores.set('draft',fixture({count:40,published:false,scope:'draft',docs}))
  } else stores.set('local',options.db||database(options))
  const throttle=new Map()
  const timer=setInterval(()=>{
    for(const d of stores.values()) {
      try {jobs(d)} catch {console.error('Bildirim taraması tamamlanamadı.')}
    }
    for(const [k,v] of throttle) if(v.until<=Date.now()) throttle.delete(k)
  },30000)
  timer.unref()
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
    try {
      const host=String(req.headers.host||'')
      check(publicHost?/^[a-zA-Z0-9.-]+(:\d+)?$/.test(host):/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host))
      const proto=String(req.headers['x-forwarded-proto']||'').split(',')[0].trim()
      const secure=proto==='https'
      const path=new URL(req.url,'http://'+host).pathname
      if(path==='/healthz' && req.method==='GET') return send(res,{ok:true})
      if(path!=='/api/portal') {
        const file=path==='/'?'index.html':path.slice(1)
        check(req.method==='GET' && /^(assets\/)?[a-zA-Z0-9._-]+$/.test(file) && Object.hasOwn(mime,extname(file)) && existsSync(join(here,'dist',file)),'Sayfa bulunamadı.',404)
        res.writeHead(200,{'Content-Type':mime[extname(file)]})
        return res.end(readFileSync(join(here,'dist',file)))
      }
      const origin=req.headers.origin
      const sameHost=!origin || origin==='http://'+host || origin==='https://'+host || (allowedOrigin && origin===allowedOrigin)
      check(req.method==='POST' && req.headers['x-atolye']==='2' && sameHost)
      const cookiesIn=cookies(req),token=cookiesIn.pa_session||''
      let scope=demo?(cookiesIn.pa_scope==='studio'?'studio':'draft'):'local'
      let d=stores.get(scope)
      const action=req.headers['x-action']
      const id=req.headers['x-id']
      if(action==='verify') {
        const a=archiveFor(d,user(d,token),id)
        d.run('UPDATE archives SET verified=NULL WHERE id=?',id)
        const digest=createHash('sha256')
        const size=await read(req,a.size,digest)
        const result=d.tx(()=>verifyArchive(d,user(d,token),id,digest.digest('hex'),size))
        return send(res,result,result.status)
      }
      let p
      if(action==='upload') {
        const t=transfer(d,user(d,token),String(id))
        if(t.done) return send(res,{id})
        p={action,id,bytes:await read(req,t.size)}
      } else {
        valid(req.headers['content-type']?.includes('application/json'))
        const raw=await read(req,200000)
        try{p=JSON.parse(raw)}catch{throw new PortalError('İstek okunamadı.')}
        valid(p && typeof p.action==='string' && p.action!=='upload')
      }
      if(['login','register','redeem','setup'].includes(p.action)) {
        const ip=publicHost?(String(req.headers['x-forwarded-for']||'').split(',')[0].trim()||req.socket.remoteAddress):req.socket.remoteAddress
        const key=hash(ip+String(p.email).trim().toLowerCase())
        const prev=throttle.get(key)
        const row=prev && prev.until>Date.now()?prev:{n:0,until:Date.now()+minute}
        throttle.set(key,row)
        check(++row.n<=12,'Çok fazla deneme. Bir dakika sonra tekrar deneyin.',429)
      }
      if(demo && p.action==='demo') {
        if(token) await call(d,token,{action:'logout'})
        scope=p.scope==='draft'?'draft':'studio'
        d=stores.get(scope)
        check(Object.hasOwn(d.roles,p.role))
        const next=loginAs(d,d.roles[p.role])
        session(res,next.token,scope,secure)
        return send(res,{ok:true})
      }
      const result=await call(d,token,p)
      if(p.action==='config' && demo) result.firstVisit=!cookiesIn.pa_seen
      if('token' in result) {
        if(!result.token && demo) scope='draft'
        session(res,result.token,scope,secure)
        return send(res,{ok:true})
      }
      if(result.archive) {
        headers(res,'atolye-'+result.archive.id+'.zip')
        res.setHeader('X-Archive',result.archive.id)
        return await streamArchive(d,result.archive,res)
      }
      if(result.data) {
        headers(res,result.name)
        return res.end(result.data)
      }
      send(res,result)
    } catch(err) {
      if(res.headersSent) return res.destroy()
      if(err instanceof PortalError) return send(res,{error:err.message},err.status)
      send(res,{error:'İşlem tamamlanamadı. Alanları ve bağlantıyı kontrol edin.'},500)
    }
  })
  server.on('close',()=>{clearInterval(timer); for(const d of stores.values()) d.close()})
  return server
}
async function main() {
  const mode=process.argv[2]||'serve'
  if(existsSync(join(here,'.env'))) process.loadEnvFile(join(here,'.env'))
  if(process.env.VERCEL) throw new Error('Kalıcı SQLite için Vercel yerine Railway veya Render kullanın.')
  if(!['setup','local','serve','demo','dev'].includes(mode))
    throw new Error('Geçersiz mod. setup, local, serve veya demo seçin.')
  if(['demo','dev'].includes(mode) && process.env.NODE_ENV==='production')
    throw new Error('Prova modu üretim ortamında çalıştırılamaz.')
  const dir=resolve(process.env.ATOLYE_DATA||join(here,'private'))
  const port=Number(process.env.PORT||4173)
  const bind=mode==='serve'?(process.env.HOST||'0.0.0.0'):'127.0.0.1'
  const url='http://127.0.0.1:'+port
  const defaultDocs=existsSync(join(here,'documents'))?join(here,'documents'):join(dir,'documents')
  const options={file:join(dir,'atolye.sqlite'),capacity:Number(process.env.ATOLYE_CAPACITY||1000000000),docs:resolve(process.env.ATOLYE_DOCS||defaultDocs)}
  if(mode==='setup') {
    mkdirSync(dir,{recursive:true})
    mkdirSync(options.docs,{recursive:true})
    const db=database(options)
    const entries=createSetup(db,process.env.ATOLYE_SETUP_KEY)
    for(const {role,secret} of entries) {
      const file=join(dir,'kurulum-'+role+'.url')
      writeFileSync(file,'[InternetShortcut]\r\nURL='+url+'/#kurulum='+secret+'\r\n',{mode:0o600})
    }
    db.close()
    console.log(entries.length?'60 dakikalık yönetici bağlantıları özel veri klasörüne kaydedildi.':'İki yönetici de kurulu.')
    return
  }
  if(mode==='dev' || !existsSync(join(here,'dist','index.html'))) {
    const {build}=await import('vite')
    await build({root:here,logLevel:'warn'})
  }
  if(mode==='serve') {
    mkdirSync(dir,{recursive:true})
    mkdirSync(options.docs,{recursive:true})
    const db=database(options)
    const custom=process.env.ATOLYE_SETUP_KEY
    const entries=createSetup(db,custom)
    for(const {role,secret} of entries) {
      const file=join(dir,'kurulum-'+role+'.url')
      writeFileSync(file,'[InternetShortcut]\r\nURL=/#kurulum='+secret+'\r\n',{mode:0o600})
      if(role==='rep' && custom && secret===custom.trim())
        console.log('Sınıf temsilcisi kurulumu hazır: site-adresiniz/#kurulum=<ATOLYE_SETUP_KEY>')
      else
        console.log(`Yönetici kurulum anahtarı (${role==='rep'?'Sınıf temsilcisi':'Ders sorumlusu'}): /#kurulum=${secret}`)
    }
    db.close()
  }
  if(mode==='local' && !existsSync(options.file)) throw new Error('Önce npm run setup çalıştırın.')
  const live=mode==='local'||mode==='serve'
  const server=await createPortal({...options,demo:!live,publicHost:mode==='serve',docs:live?options.docs:undefined})
  server.listen(port,bind,()=>console.log((mode==='serve'?'Canlı sunucu':mode==='local'?'Kalıcı yerel':'Yerel prova')+' · http://'+bind+':'+port))
}
if(resolve(process.argv[1]||'.')===fileURLToPath(import.meta.url)) await main()
