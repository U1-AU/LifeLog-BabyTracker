export function handoffUpdates(entries,seen,now=Date.now()){
  const cutoff=seen?Date.parse(seen):now-8*3600000;
  const changed=row=>Date.parse(row.history?.at(-1)?.at||row.recordedAt||row.at);
  return entries.filter(row=>!row.archived&&changed(row)>cutoff).sort((a,b)=>changed(b)-changed(a));
}
