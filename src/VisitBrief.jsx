import React,{useId,useState} from 'react';
import {Download} from 'lucide-react';
import {clock,dateLabel,kinds,localDay,profileInfo,shiftDay} from './domain.js';
import './visit-growth.css';

const relevant=new Set(['symptom','medication','vaccine','appointment','note','milestone']);
const metricKeys=['weight','height'];
const valueLabel=entry=>[entry.value==null?'':entry.value+' '+kinds[entry.type].unit,entry.detail].filter(Boolean).join(' · ');
const recorded=entry=>dateLabel(entry.at)+' '+clock(entry.at)+' · '+entry.by;

export default function VisitBrief({p,entries}){
  const heading=useId();
  const today=localDay();
  const ordered=entries.filter(entry=>!entry.archived).toSorted((a,b)=>b.at.localeCompare(a.at));
  const lastVisit=ordered.find(entry=>entry.type==='appointment'&&localDay(entry.at)<=today);
  const [from,setFrom]=useState(()=>lastVisit?localDay(lastVisit.at):shiftDay(today,-6));
  const [questions,setQuestions]=useState('');
  const [choices,setChoices]=useState([]);
  const [includeGrowth,setIncludeGrowth]=useState(true);
  const recent=ordered.filter(entry=>relevant.has(entry.type)&&localDay(entry.at)>=from&&localDay(entry.at)<=today).slice(0,12);
  const selected=recent.filter(entry=>choices.includes(entry.id));
  const growth=metricKeys.map(metric=>ordered.find(entry=>entry.type===metric)).filter(Boolean);

  function download(){
    const lines=['LifeLog · Visit brief',p.name+' · '+profileInfo(p).age,
      'Prepared '+dateLabel(today)+' · caregiver-entered records · Melbourne time',
      'Selected notes from '+dateLabel(from)+' to '+dateLabel(today),''];
    if(includeGrowth&&growth.length)lines.push('Latest recorded measurements',...growth.map(row=>
      kinds[row.type].label+' · '+row.value+' '+kinds[row.type].unit+' · '+recorded(row)),'');
    if(selected.length)lines.push('Selected observations',...selected.map(row=>
      kinds[row.type].label+' · '+recorded(row)+'\n'+valueLabel(row)),'');
    if(questions.trim())lines.push('Questions for the visit',questions.trim());
    const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='LifeLog-visit-brief.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60_000);
  }

  return <section className="card stack visit-brief" aria-labelledby={heading}>
    <div><h2 id={heading}>Visit brief</h2><p className="contextline">Choose what to take to the appointment. Your draft questions stay in this screen until you download them.</p></div>
    <label>Include care notes from<input type="date" value={from} max={today}
      onChange={event=>{const date=event.target.value;if(date&&date<=today){setFrom(date);setChoices([]);}}}/></label>
    <label className="checkline"><input type="checkbox" checked={includeGrowth} onChange={event=>setIncludeGrowth(event.target.checked)}/>Include latest growth measurements</label>
    {includeGrowth&&<ul className="visit-brief-measurements">
      {growth.length?growth.map(row=><li key={row.id}><strong>{kinds[row.type].label} · {row.value} {kinds[row.type].unit}</strong><small>{recorded(row)}</small></li>):<li>No recorded measurements.</li>}
    </ul>}
    <fieldset className="visit-brief-choices"><legend>Choose recent notes and care events</legend>
      {recent.length?recent.map(row=><label className="checkline" key={row.id}>
        <input type="checkbox" checked={choices.includes(row.id)} onChange={event=>{
          const checked=event.target.checked;
          setChoices(current=>checked?[...current,row.id]:current.filter(id=>id!==row.id));
        }}/>
        <span><strong>{kinds[row.type].label} · {valueLabel(row)}</strong><small>{recorded(row)}</small></span>
      </label>):<p className="contextline">No relevant notes in this period.</p>}
    </fieldset>
    <label>Questions for the visit<textarea rows={3} maxLength={600} value={questions} onChange={event=>setQuestions(event.target.value)}/></label>
    <div className="spread"><p className="contextline">{selected.length} care {selected.length===1?'event':'events'} selected</p>
      <button type="button" className="btn" onClick={download}><Download size={16}/>Download visit brief</button></div>
  </section>;
}
