/** Source-only overlay for the recovered Batch 1 dashboard. No network or deployment. */
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const baseSha='98c63df5630c7790a6210b3fcc468d5044c9ddf369adbfc97671c4fcd57ca30a';
const feeds=[
 ['priorityTaskStatus','setPriorityTaskStatus','taskRefresh','setTaskRefresh','Business task status unavailable','Retry — due task counts may be incomplete'],
 ['doorStatus','setDoorStatus','doorReload','setDoorReload','House revisit history unavailable','Retry — overdue follow-ups may be missing'],
 ['signStatus','setSignStatus','signReload','setSignReload','Yard sign status unavailable','Retry — pickup counts may be incomplete'],
 ['paidReviewStatus','setPaidReviewStatus','paidReviewReload','setPaidReviewReload','Paid-job review requests unavailable','Retry — completed paid jobs may need requests'],
 ['reviewChecksStatus','setReviewChecksStatus','reviewChecksReload','setReviewChecksReload','Review checks unavailable','Retry — follow-up counts may be incomplete']
];
const sha=s=>createHash('sha256').update(s).digest('hex');
export function prepareDashboard(source){
 if(sha(source)!==baseSha)throw Error('STOP: recovered Batch 1 dashboard hash mismatch');
 const eol=source.includes('\r\n')?'\r\n':'\n';
 const replace=(before,after)=>{if(source.split(before).length!==2)throw Error('STOP: nonunique anchor: '+before.slice(0,100));source=source.replace(before,after);};
 const scopeStart=source.indexOf('function DashboardView('),scopeEnd=source.indexOf('function ',scopeStart+10);
 if(scopeStart<0||scopeEnd<0)throw Error('STOP: dashboard scope not found');
 const prefix=source.slice(0,scopeStart),suffix=source.slice(scopeEnd);source=source.slice(scopeStart,scopeEnd);
 const marker='  const incompletePrioritySources=';
 replace(marker,'  const refreshingPrioritySources='+feeds.map(([status,,counter])=>`(${status}==="loading"&&${counter}>0)`).join('||')+';'+eol+marker);
 replace('(priorityCount>0||incompletePrioritySources)&&','(priorityCount>0||incompletePrioritySources||refreshingPrioritySources)&&');
 for(const [status,setStatus,counter,reload,title,detail] of feeds){
  const before=`{${status}==="error"&&<button type="button" className="priority-data-error"`;
  replace(before,`{(${status}==="error"||${status}==="loading"&&${counter}>0)&&<button type="button" className="priority-data-error" disabled={${status}==="loading"} aria-busy={${status}==="loading"}`);
  const old=`onClick={()=>${reload}(n=>n+1)}><RefreshCw aria-hidden="true"/><span><strong>${title}</strong><small>${detail}</small>`;
  const next=`onClick={()=>{if(${status}!=="error")return;${setStatus}("loading");${reload}(n=>n+1);}}><RefreshCw aria-hidden="true"/><span><strong>{${status}==="loading"?"Checking reminders…":"${title}"}</strong><small>{${status}==="loading"?"Counts may still be incomplete":"${detail}"}</small>`;
  replace(old,next);
 }
 // Announce only manual recovery; ordinary initial dashboard loading is unchanged.
 replace('<div className="dashboard-priority-actions">','<div className="dashboard-priority-actions">'+eol+'          {refreshingPrioritySources&&<p role="status">Refreshing reminders. Counts may still be incomplete.</p>}');
 // Existing detailed error refresh controls initiate the same visible recovery state.
 for(const [status,setStatus,,reload] of feeds.filter(f=>['signStatus','reviewChecksStatus'].includes(f[0]))){
  const old=`onClick={()=>${reload}(n=>n+1)}`;
  replace(old,`onClick={()=>{if(${status}==="loading")return;if(${status}==="error")${setStatus}("loading");${reload}(n=>n+1);}}`);
 }
 return prefix+source+suffix;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const args=process.argv.slice(2);if(args.length<1||args.length>2||args.length===2&&args[1]!=='--apply')throw Error('Usage: node overlay.mjs <dashboard.tsx> [--apply]');
 const file=resolve(args[0]),original=readFileSync(file,'utf8'),candidate=prepareDashboard(original);
 if(args[1]==='--apply'){if(readFileSync(file,'utf8')!==original)throw Error('STOP: source changed');writeFileSync(file,candidate,'utf8');}
 console.log((args[1]==='--apply'?'APPLIED':'CHECKED')+' '+sha(candidate)+'; source only; no deployment');
}
