const endpoint='/api/portal'
const headers={'X-Atolye':'2'}
export async function api(action,data={}) {
  const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({...data,action})})
  if(!response.ok) {
    const problem=await response.json().catch(()=>({}))
    throw Object.assign(new Error(problem.error||'Sunucuya ulaşılamadı.'),{status:response.status})
  }
  if(response.headers.has('Content-Disposition')) return response
  return response.json()
}
export async function saveResponse(response) {
  const name=decodeURIComponent(response.headers.get('Content-Disposition').split("''")[1])
  const link=document.createElement('a')
  const url=URL.createObjectURL(await response.blob())
  link.download=name
  link.href=url
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
export function transmit(action,id,file,onProgress) {
  return new Promise((resolve,reject)=>{
    const xhr=new XMLHttpRequest()
    xhr.open('POST',endpoint)
    xhr.setRequestHeader('X-Atolye','2')
    xhr.setRequestHeader('X-Action',action)
    xhr.setRequestHeader('X-Id',id)
    xhr.upload.onprogress=e=>e.lengthComputable && onProgress(Math.floor(e.loaded/e.total*100))
    xhr.onerror=xhr.onabort=()=>reject(Error('Bağlantı kesildi. Güncel kayıtları kontrol edin.'))
    xhr.onload=()=>{
      let result
      try {result=JSON.parse(xhr.responseText)}catch{}
      if(xhr.status===200 && result) resolve(result)
      else reject(new Error(result?.error||'Aktarım tamamlanamadı.'))
    }
    xhr.send(file)
  })
}
