/** FIRE G10 Batch 2 v2 search overlay — supersedes v1, do not apply both.
 * Exact source anchors; default read-only. Apply only to reconciled QA-master local copy.
 * Also blocks external query/scope changes before effect cleanup and stale keyboard/ARIA targets.
 * No provider, payment, network or deployment operations. Full build/browser pending.
 */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const specs=[
  {
    "path": "business-app-parity/shared/components/customer-lookup.tsx",
    "edits": [
      [
        "const choose=(row:LookupCustomer)=>{setExpanded(false);",
        "const choose=(row:LookupCustomer)=>{if(disabled||!expanded||!query.trim())return;generation.current++;setExpanded(false);"
      ],
      [
        "aria-expanded={expanded} aria-controls={id+'-matches'}",
        "aria-expanded={!disabled&&expanded&&Boolean(query.trim())} aria-controls={!disabled&&expanded&&query.trim()&&!loading&&!error?id+'-matches':undefined}"
      ],
      [
        "onChange={event=>{setQuery(event.target.value);setExpanded(true);setActive(-1);}}",
        "onChange={event=>{generation.current++;setRows([]);setMore(false);setError('');setLoading(Boolean(event.target.value.trim()));setQuery(event.target.value);setExpanded(true);setActive(-1);}}"
      ],
      [
        "event.stopPropagation();setExpanded(false);}",
        "event.stopPropagation();setExpanded(false);setActive(-1);}"
      ],
      [
        "{expanded&&query.trim()&&<div className=\"customer-lookup-results\">",
        "{!disabled&&expanded&&query.trim()&&<div className=\"customer-lookup-results\">"
      ],
      [
        "const [retry,setRetry]=useState(0);",
        "const [retry,setRetry]=useState(0),[settledKey,setSettledKey]=useState<string|null>(null);\n const requestKey=query.trim(),pending=loading||settledKey!==requestKey;\n const selectable=!disabled&&expanded&&Boolean(requestKey)&&!pending&&!error;"
      ],
      [
        "setRows([]);setActive(-1);setMore(false);setError('');\n  if(!query.trim()",
        "setRows([]);setActive(-1);setMore(false);setError('');setSettledKey(null);\n  if(!query.trim()"
      ],
      [
        "finally{if(current===generation.current)setLoading(false);}",
        "finally{if(current===generation.current){setSettledKey(query.trim());setLoading(false);}}"
      ],
      [
        "if(disabled||!expanded||!query.trim())return;",
        "if(!selectable||!rows.includes(row))return;"
      ],
      [
        "aria-controls={!disabled&&expanded&&query.trim()&&!loading&&!error?id+'-matches':undefined} aria-activedescendant={expanded&&active>=0?id+'-match-'+active:undefined}",
        "aria-controls={selectable?id+'-matches':undefined} aria-activedescendant={selectable&&active>=0&&active<rows.length?id+'-match-'+active:undefined}"
      ],
      [
        "generation.current++;setRows([]);setMore(false);setError('');setLoading(Boolean(event.target.value.trim()));",
        "generation.current++;setSettledKey(null);setRows([]);setMore(false);setError('');setLoading(Boolean(event.target.value.trim()));"
      ],
      [
        "if(event.key==='ArrowDown'&&rows.length)",
        "if((event.key==='ArrowDown'||event.key==='ArrowUp')&&!disabled&&!expanded&&requestKey){event.preventDefault();setExpanded(true);setActive(-1);}\n   else if(event.key==='ArrowDown'&&selectable&&rows.length)"
      ],
      [
        "else if(event.key==='ArrowUp'&&rows.length)",
        "else if(event.key==='ArrowUp'&&selectable&&rows.length)"
      ],
      [
        "if(active>=0&&rows[active])choose(rows[active]);",
        "if(selectable&&active>=0&&rows[active])choose(rows[active]);"
      ],
      [
        "{loading?<p role=\"status\">Searching customers…",
        "{pending?<p role=\"status\">Searching customers…"
      ],
      [
        "onClick={()=>setRetry(value=>value+1)}>Retry customer search",
        "onClick={()=>{generation.current++;setSettledKey(null);setLoading(true);setError('');setRetry(value=>value+1);}}>Retry customer search"
      ]
    ]
  },
  {
    "path": "business-app-parity/shared/components/global-search.tsx",
    "edits": [
      [
        "const choose=(row:SearchResult)=>{if(onSelect(row)===false)return;",
        "const choose=(row:SearchResult)=>{if(!active||disabled||!expanded||!query.trim()||onSelect(row)===false)return;generation.current++;"
      ],
      [
        "aria-expanded={active&&expanded&&Boolean(query.trim())} aria-controls={id+'-results'}",
        "aria-expanded={active&&!disabled&&expanded&&Boolean(query.trim())} aria-controls={active&&!disabled&&expanded&&query.trim()&&!loading&&!error?id+'-results':undefined}"
      ],
      [
        "onChange={event=>{onQuery(event.target.value);setRows([]);",
        "onChange={event=>{generation.current++;onQuery(event.target.value);setRows([]);setMore(false);setError('');"
      ],
      [
        "onClick={()=>{onQuery('');input.current?.focus();}}",
        "onClick={()=>{generation.current++;setRows([]);setSelected(-1);setMore(false);setError('');setLoading(false);onQuery('');input.current?.focus();}}"
      ],
      [
        "{active&&expanded&&query.trim()&&<section",
        "{active&&!disabled&&expanded&&query.trim()&&<section"
      ],
      [
        "if(scope===key)return;setScope(key);setRows([]);setLoading(true);setSelected(-1);",
        "if(scope===key)return;generation.current++;setScope(key);setRows([]);setMore(false);setError('');setLoading(true);setSelected(-1);"
      ],
      [
        "[height,setHeight]=useState(360);",
        "[height,setHeight]=useState(360),[settledKey,setSettledKey]=useState<string|null>(null);\n  const requestKey=JSON.stringify([query.trim(),scope]),pending=loading||settledKey!==requestKey;\n  const selectable=active&&!disabled&&expanded&&Boolean(query.trim())&&!pending&&!error;"
      ],
      [
        "setRows([]);setSelected(-1);setMore(false);setError('');\n    if(!active",
        "setRows([]);setSelected(-1);setMore(false);setError('');setSettledKey(null);\n    if(!active"
      ],
      [
        "finally{if(serial===generation.current)setLoading(false);}",
        "finally{if(serial===generation.current){setSettledKey(requestKey);setLoading(false);}}"
      ],
      [
        "if(!active||disabled||!expanded||!query.trim()||onSelect(row)===false)return;",
        "if(!selectable||!rows.includes(row)||onSelect(row)===false)return;"
      ],
      [
        "aria-controls={active&&!disabled&&expanded&&query.trim()&&!loading&&!error?id+'-results':undefined} aria-activedescendant={active&&expanded&&selected>=0?id+'-'+selected:undefined}",
        "aria-controls={selectable?id+'-results':undefined} aria-activedescendant={selectable&&selected>=0&&selected<rows.length?id+'-'+selected:undefined}"
      ],
      [
        "generation.current++;onQuery(event.target.value);setRows([]);",
        "generation.current++;setSettledKey(null);onQuery(event.target.value);setRows([]);"
      ],
      [
        "else if(event.key==='ArrowDown'&&rows.length)",
        "else if((event.key==='ArrowDown'||event.key==='ArrowUp')&&active&&!disabled&&!expanded&&query.trim()){event.preventDefault();setExpanded(true);setSelected(-1);}\n      else if(event.key==='ArrowDown'&&selectable&&rows.length)"
      ],
      [
        "else if(event.key==='ArrowUp'&&rows.length)",
        "else if(event.key==='ArrowUp'&&selectable&&rows.length)"
      ],
      [
        "if(expanded&&selected>=0&&rows[selected])choose(rows[selected]);",
        "if(selectable&&selected>=0&&rows[selected])choose(rows[selected]);"
      ],
      [
        "aria-label=\"Clear global search\" onClick={()=>{generation.current++;setRows([]);",
        "aria-label=\"Clear global search\" disabled={disabled||!active} onClick={()=>{generation.current++;setSettledKey(null);setRows([]);"
      ],
      [
        "if(scope===key)return;generation.current++;setScope(key);",
        "if(scope===key)return;generation.current++;setSettledKey(null);setScope(key);"
      ],
      [
        "{loading?<p role=\"status\">Searching FIRE records…",
        "{pending?<p role=\"status\">Searching FIRE records…"
      ],
      [
        "onClick={()=>setRetry(value=>value+1)}>Retry search",
        "onClick={()=>{generation.current++;setSettledKey(null);setLoading(true);setError('');setRetry(value=>value+1);}}>Retry search"
      ]
    ]
  }
];
const args=process.argv.slice(2);
if(args.length>1||(args.length===1&&!['--check','--apply'].includes(args[0])))throw Error('Use --check (default) or --apply');
const apply=args[0]==='--apply';
const prepared=specs.map(({path,edits})=>{
 const file=resolve(path);let source=readFileSync(file,'utf8');const original=source;
 for(const [before,after] of edits){
  if(source.split(before).length!==2)throw Error('STOP: exact source precondition failed: '+path+' — '+before.slice(0,80));
  source=source.replace(before,after);
 }
 return {file,path,original,source,edits:edits.length};
});
if(apply){
 for(const entry of prepared)if(readFileSync(entry.file,'utf8')!==entry.original)throw Error('STOP: file changed during preflight: '+entry.path);
 const written=[];
 try{for(const entry of prepared){written.push(entry);writeFileSync(entry.file,entry.source,'utf8');}}
 catch(error){for(const entry of written)writeFileSync(entry.file,entry.original,'utf8');throw error;}
}
for(const entry of prepared)console.log((apply?'APPLIED':'EXACT MATCH')+' '+entry.path+' ('+entry.edits+' edits)');
console.log('No hosting, D1, Stripe or deployment actions. Browser regression and full integration remain required.');
