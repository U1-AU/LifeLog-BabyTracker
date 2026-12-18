import React,{useState} from 'react';
import {AsyncForm,BottleFields,bottleFields,Tile} from './ui.jsx';
import {clock,dateLabel,deviceTime,kinds,sleepFeedOptions,sleepHealthOptions} from './domain.js';
import {measure} from './feeding.js';

export function LogPicker({choose,pregnancy}) {
  const items=pregnancy?['note','symptom','kick','contraction','appointment','medication']:
    ['feed','nappy','sleep','breastfeed','pump','solids','symptom','medication','note','milestone'];
  return <div className="log-picker">
    {items.map(type=><button type="button" key={type} onClick={()=>choose(type)}>
      <Tile type={type}/><span>{kinds[type].label}</span>
    </button>)}
    <button type="button" className="all-log-types" onClick={()=>choose(pregnancy?'note':'feed')}>See all entry types</button>
  </div>;
}

export function EntryEditor({modal,p,save,linkedDoctors=[]}) {
  const editing=modal.kind==='editentry';
  const existing=modal.entry;
  const [type,setType]=useState(existing?.type||modal.type||'feed');
  const [keepFormula,setKeepFormula]=useState(Boolean(modal.repeat&&modal.formula));
  const [detailText,setDetailText]=useState(existing?.detail??modal.detail??'');
  const [requestId]=useState(()=>crypto.randomUUID());
  const quickBottle=modal.repeat&&type==='feed';
  const spec=kinds[type];
  const carriedFormula=type==='feed'&&modal.repeat?modal.formula:null;
  return <AsyncForm button={editing?'Save correction':'Save entry'} save={values=>{
    const bottle=type==='feed'?bottleFields(values):undefined;
    const keepMatchedFormula=carriedFormula&&keepFormula&&(!bottle?.label||bottle.label===carriedFormula.label);
    const body={
      profile:p.id,
      at:new Date(values.at).toISOString(),
      value:spec.unit?Number(values.value):null,
      detail:values.detail,
      bottle,
      formula:keepMatchedFormula?carriedFormula:undefined,
      sleepKind:type==='sleep'?values.sleepKind||undefined:undefined,
      startedAt:type==='sleep'&&values.startedAt?new Date(values.startedAt).toISOString():undefined,
      wakes:type==='sleep'&&values.wakes!==''&&values.wakes!==undefined?Number(values.wakes):undefined,
      feedBefore:type==='sleep'&&values.feedBefore?values.feedBefore:undefined,
      sleepHealth:type==='sleep'&&values.sleepHealth?values.sleepHealth:undefined,
      side:(type==='breastfeed'||type==='pump')&&values.side?values.side:undefined,
      reaction:type==='solids'&&values.reaction?values.reaction:undefined,
    };
    return editing
      ? save('entry-correct',{...body,formula:undefined,id:existing.id,revision:existing.revision??0},'Correction saved')
      : save('entry',{...body,type,requestId},'Entry added to the timeline');
  }}>
    <div className="entry-context"><Tile type={type}/><span><strong>{existing?'Correct '+spec.title.toLowerCase():spec.title}</strong><small>{p.name} · Fictional record</small></span></div>
    {modal.repeat&&<p className="contextline">Confirm the amount drunk. The time defaults to when you opened this entry.</p>}
    {!editing&&!quickBottle&&<label>Entry type<select value={type} onChange={e=>setType(e.target.value)}>{Object.entries(kinds).map(([key,item])=><option key={key} value={key}>{item.label}</option>)}</select></label>}
    {!quickBottle&&<label>When · device time<input type="datetime-local" name="at" defaultValue={deviceTime(existing?.at?Date.parse(existing.at):Date.now())} required max={deviceTime()}/></label>}
    {spec.unit&&<label>{spec.field} ({spec.unit})<input key={type} data-initial-focus={quickBottle?true:undefined} type="number" step="any" min=".01" max={Math.max(spec.max,existing?.value||0)} name="value" required defaultValue={existing?.value??(type===modal.type?modal.value:undefined)}/></label>}
    {type==='feed'&&(quickBottle?<details className="quick-bottle-details">
      <summary>Bottle details · now{modal.product?' · '+modal.product:''}</summary>
      <label>When · device time<input type="datetime-local" name="at" defaultValue={deviceTime(existing?.at?Date.parse(existing.at):Date.now())} required max={deviceTime()}/></label>
      <BottleFields product={modal.product} scoops={modal.scoops}/>
    </details>:<BottleFields product={existing?.bottle?.label||existing?.formula?.label||modal.product} scoops={existing?.bottle?.scoops??modal.scoops}/>)}
    {carriedFormula&&<label className="checkline"><input type="checkbox" checked={keepFormula} onChange={e=>setKeepFormula(e.target.checked)}/>Keep confirmed nutrition label ({carriedFormula.label} · {measure(carriedFormula.per100.energy)} kJ/100 mL)</label>}
    {(type==='breastfeed'||type==='pump')&&<label>Side<select name="side" defaultValue={existing?.side||'left'}><option value="left">Left side</option><option value="right">Right side</option><option value="both">Both sides</option></select></label>}
    {type==='solids'&&<label>Observed reaction<select name="reaction" defaultValue={existing?.reaction||'none'}><option value="none">No reaction noted</option><option value="mild">Mild / watch closely</option><option value="watch">Discuss with clinician</option></select></label>}
    {type==='sleep'&&<div className="formgrid">
      <label>Sleep category<select name="sleepKind" defaultValue={existing?.sleepKind||''}><option value="">Uncategorised</option><option value="nap">Daytime nap</option><option value="night">Night sleep</option></select></label>
      <label>Night wakes (optional)<input type="number" name="wakes" min="0" max="20" step="1" defaultValue={existing?.wakes??''} placeholder="0"/></label>
      <label>Feed before sleep<select name="feedBefore" defaultValue={existing?.feedBefore||'none'}>{Object.entries(sleepFeedOptions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>Vomit / sickness check<select name="sleepHealth" defaultValue={existing?.sleepHealth||'none'}>{Object.entries(sleepHealthOptions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    </div>}
    {type==='sleep'&&<label>Sleep started (optional · splits overnight at midnight)<input type="datetime-local" name="startedAt" defaultValue={existing?.startedAt?deviceTime(Date.parse(existing.startedAt)):''} max={deviceTime()}/></label>}
    {(type==='appointment'||type==='vaccine')&&linkedDoctors.length>0&&<div className="wrap" aria-label="Quick-fill linked doctor">
      <small className="contextline">Linked provider:</small>
      {linkedDoctors.map(doc=><button key={doc.id} type="button" className="btn" onClick={()=>setDetailText(old=>{
        const tag=`${doc.name}${doc.clinic?' ('+doc.clinic+')':''}`;
        return old&&!old.includes(doc.name)?`${tag} · ${old}`.slice(0,180):tag;
      })}>{doc.name}</button>)}
    </div>}
    <label>{type==='medication'?'Medication and dose as recorded':type==='vaccine'?'Vaccine, dose and provider':type==='appointment'?'Visit, provider and follow-up':type==='solids'?'Food offered and notes':'Details'}
      <input name="detail" maxLength="180" required={!spec.unit} value={detailText} onChange={e=>setDetailText(e.target.value)} placeholder={type==='breastfeed'?'e.g. Settled well':type==='feed'?'e.g. Expressed milk':'Add a short observation'}/>
    </label>
  </AsyncForm>;
}

export function RecordHistory({row}) {
  if(!row.history?.length)return null;
  return <details className="record-history"><summary>Change history · {row.history.length}</summary>
    <ol>{row.history.toReversed().map((event,i)=><li key={i}>
      <strong>{event.action}</strong><small>{event.by} · {dateLabel(event.at)} · {clock(event.at)}</small>
      {event.action==='Corrected'&&<span>Previous entry · {[event.previous.value!=null?event.previous.value+' '+kinds[row.type].unit:'',event.previous.detail].filter(Boolean).join(' · ')||'No details'}</span>}
    </li>)}</ol>
  </details>;
}
