export const minute=60000
export function examplePlan(teams,talk) {
  let time=talk, rows=[]
  function push(label,idx,n) {
    const start=time
    time+=n*minute
    rows.push({label,idx,start,end:time})
  }
  push('Hazırlık',null,10)
  teams.forEach(({idx},i)=>{
    push('Sunum',idx,teams.length===4?35:28)
    if(i===1) push('Ara',null,10)
  })
  push('Teknik pay',null,10)
  push('Kapanış',null,10)
  return rows
}
export function planInfo(rows) {
  const errors=[]
  for(const [i,r] of rows.entries()) {
    if(!r.start || !r.end || r.start>=r.end) errors.push((i+1)+'. satırın saatlerini kontrol edin.')
    if(i && r.start<rows[i-1].end) errors.push(i+'. ve '+(i+1)+'. satırların saatleri çakışıyor.')
  }
  const duration=rows.length?(rows.at(-1).end-rows[0].start)/minute:0
  return {errors,duration,over:Math.max(0,duration-180)}
}
