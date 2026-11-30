/** FIRE G10 final polish batch 2: prevent stale autocomplete selection.
 * Candidate overlay only, NOT deployed. Default: read-only exact-match preflight.
 * Apply only to the reconciled latest local QA-master checkout, after batch 1 is preserved.
 * No provider, network, database, payment, dependency, or configuration operations.
 * All source checks complete before writes. Refuses already applied/divergent source.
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
