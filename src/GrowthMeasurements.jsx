import React,{useId,useState} from 'react';
import {Plus} from 'lucide-react';
import {dateLabel,kinds,localDay,profileInfo,shiftDay} from './domain.js';
import {Empty} from './ui.jsx';
import './visit-growth.css';

export default function GrowthMeasurements({p,entries,canEdit,add}){
  const [metric,setMetric]=useState('weight');
  const [windowDays,setWindowDays]=useState('all');
  const [selected,setSelected]=useState(null);
  const fillId=useId();
  const cutoff=windowDays==='all'?null:shiftDay(localDay(),1-Number(windowDays));
  const rows=entries.filter(entry=>!entry.archived&&entry.type===metric&&(!cutoff||localDay(entry.at)>=cutoff))
    .toSorted((a,b)=>a.at.localeCompare(b.at));
  const current=rows.find(row=>row.id===selected)||rows.at(-1);
  const unit=kinds[metric].unit;
  const number=new Intl.NumberFormat('en-AU',{maximumFractionDigits:6});
  const axisNumber=new Intl.NumberFormat('en-AU',{maximumFractionDigits:metric==='weight'?2:1});
  const name=metric==='weight'?'Weight':'Height / length';
  const low=rows.reduce((min,row)=>Math.min(min,row.value),Infinity);
  const high=rows.reduce((max,row)=>Math.max(max,row.value),-Infinity);
  const padding=Math.max((high-low)*.15,metric==='weight'?.05:.5);
  const bottom=Math.max(0,low-padding),top=high+padding;
  const start=Date.parse(rows[0]?.at);
  const span=Date.parse(rows.at(-1)?.at)-start;
  const points=rows.map(row=>({row,x:span?62+510*(Date.parse(row.at)-start)/span:317,
    y:156-125*(row.value-bottom)/(top-bottom)}));
  const line=points.map(({x,y})=>x+','+y).join(' ');
  const difference=rows.length>1?rows.at(-1).value-rows[0].value:null;
  const age=row=>p.kind==='born'&&localDay(row.at)>=p.date?profileInfo(p,localDay(row.at)).age:null;

  return <section className="card stack growth-panel">
    <div className="spread"><h2>Growth chart</h2>
      <div className="seg" role="group" aria-label="Growth measurement">
        {['weight','height'].map(key=><button type="button" key={key} className={key===metric?'sel':''}
          aria-pressed={key===metric} onClick={()=>{setMetric(key);setSelected(null);}}>{kinds[key].label}</button>)}
      </div>
    </div>
    <label>Growth chart period<select value={windowDays} onChange={event=>{setWindowDays(event.target.value);setSelected(null);}}>
      <option value="all">All measurements</option><option value="90">Last 90 days</option><option value="30">Last 30 days</option>
    </select></label>
    {current?<><div className="growth-reading">
      <div className="bigvalue">{number.format(current.value)} <small>{unit}</small></div>
      <p className="contextline">{dateLabel(current.at)}{age(current)&&' · '+age(current)} · Recorded by {current.by}</p>
    </div>
    <figure className="growth-figure">
      <figcaption className="growth-change contextline">Caregiver-recorded {name.toLowerCase()}
        {difference!==null&&<strong>{difference>0?'+':''}{number.format(difference)} {unit} across selected records</strong>}
      </figcaption>
      <svg className="growthchart" viewBox="0 0 600 176" role="img" aria-label={name+' measurement history'}>
        <defs><linearGradient id={fillId} x2="0%" y2="100%"><stop offset="0%" stopColor="currentColor" stopOpacity=".22"/><stop offset="100%" stopColor="currentColor" stopOpacity=".02"/></linearGradient></defs>
        {[0,1,2,3].map(index=><g key={index}><line x1="62" y1={31+index*125/3} x2="572" y2={31+index*125/3}/><text x="5" y={35+index*125/3}>{axisNumber.format(top-(top-bottom)*index/3)}</text></g>)}
        <polygon points={points[0].x+',156 '+line+' '+points.at(-1).x+',156'} fill={'url(#'+fillId+')'}/>
        <polyline points={line} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"/>
        {points.map(({x,y,row})=><circle key={row.id} cx={x} cy={y} fill="currentColor" r={row.id===current.id?7:5} aria-hidden="true" onClick={()=>setSelected(row.id)}><title>{dateLabel(row.at)} · {number.format(row.value)} {unit}</title></circle>)}
      </svg>
      <div className="spread contextline"><span>{dateLabel(rows[0].at)}</span>{rows.length>1&&<span>{dateLabel(rows.at(-1).at)}</span>}</div>
    </figure>
    <label>Inspect measurement<select value={current.id} onChange={event=>setSelected(event.target.value)}>
      {rows.map(row=><option key={row.id} value={row.id}>{dateLabel(row.at)} · {number.format(row.value)} {unit}</option>)}
    </select></label>
    <details className="growth-records"><summary>View measurement table</summary>
      <table className="growth-data-table"><thead><tr><th scope="col">Date / age</th><th scope="col">Recorded value</th><th scope="col">Recorded by</th></tr></thead><tbody>
        {rows.map(row=><tr key={row.id}><td>{dateLabel(row.at)}{age(row)&&' · '+age(row)}</td><td>{number.format(row.value)} {unit}</td><td>{row.by}</td></tr>)}
      </tbody></table>
    </details></>:<Empty>No measurements in this period.</Empty>}
    <p className="contextline">The chart shows recorded values. <a href="https://www.who.int/tools/child-growth-standards" target="_blank" rel="noreferrer">WHO growth references</a> are available for discussion with your clinician.</p>
    {canEdit&&<button type="button" className="btn" onClick={()=>add(metric)}><Plus size={15}/>Add measurement</button>}
  </section>;
}
