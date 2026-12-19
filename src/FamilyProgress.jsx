import React,{useId,useState} from 'react';
import {BookHeart,HeartHandshake,Milk,Sparkles,Star} from 'lucide-react';
import {dateLabel,localDay,shiftDay} from './domain.js';
import './visit-growth.css';

const guidance='https://www.pregnancybirthbaby.org.au/babies/growth-and-development/how-your-baby-gains-weight';
const activeRows=entries=>entries.filter(row=>!row.archived&&Date.parse(row.at)<=Date.now());
const weightNumber=new Intl.NumberFormat('en-AU',{maximumFractionDigits:4});

export function FeedingProgress({p,entries,go}){
  const heading=useId();
  const [target,setTarget]=useState('');
  const [compared,setCompared]=useState(null);
  const today=localDay();
  const recent=activeRows(entries).filter(row=>localDay(row.at)>=shiftDay(today,-6));
  const bottles=recent.filter(row=>row.type==='feed');
  const nursing=recent.filter(row=>row.type==='breastfeed');
  const volume=bottles.reduce((sum,row)=>sum+(row.value||0),0);
  const latest=activeRows(entries).filter(row=>row.type==='weight').toSorted((a,b)=>b.at.localeCompare(a.at))[0];
  return <section className="card stack family-progress" aria-labelledby={heading}>
    <div className="family-progress-head"><Milk size={23} aria-hidden="true"/><div>
      <h2 id={heading}>Feeding &amp; weight check-in</h2>
      <p className="contextline">Recorded over seven Melbourne calendar days, including today.</p>
    </div></div>
    <dl className="family-progress-grid">
      <div><dt>Bottle feeds</dt><dd>{bottles.length}</dd></div>
      <div><dt>Logged bottle volume</dt><dd>{weightNumber.format(volume)} mL</dd></div>
      <div><dt>Nursing sessions</dt><dd>{nursing.length}</dd></div>
    </dl>
    {p.kind==='born'&&<><p>{latest?<><strong>Latest recorded weight {weightNumber.format(latest.value)} kg</strong> · {dateLabel(latest.at)}</>:<>No weight recorded yet.</>}</p>
      {latest&&<details className="growth-records"><summary>Compare with a clinician-provided target</summary>
        <p className="contextline">Enter a weight your care team already gave you. This comparison clears when you leave.</p>
        <form className="stack" onSubmit={event=>{event.preventDefault();setCompared(Number(target));}}>
          <label>Clinician-provided target (kg)<input type="number" min="0.001" max="500" step="any" inputMode="decimal" required
            value={target} onChange={event=>{setTarget(event.target.value);setCompared(null);}}/></label>
          <div><button className="btn" type="submit">Compare recorded weight</button></div>
        </form>
        {compared!==null&&<p role="status">{latest.value===compared?'The recorded weight equals the entered target.':
          `${weightNumber.format(Math.abs(latest.value-compared))} kg ${latest.value<compared?'below':'above'} the entered target.`}
          {' '}Discuss weight checks and feeding changes with your care team.</p>}
      </details>}</>}
    <div className="row wrap"><button type="button" className="btn" onClick={()=>go('Growth & profile')}>View growth chart</button>
      <a href={guidance} target="_blank" rel="noreferrer">Australian guidance on weight gain</a></div>
  </section>;
}

const recognitions=[
  {name:'A moment to remember',group:'Children',type:'milestone',icon:Star,caption:'Record a milestone you want to remember.'},
  {name:'Making memories',group:'Children',type:'activity',icon:BookHeart,caption:'Record an activity your child enjoyed.'},
  {name:'The care notebook',group:'Parents & caregivers',type:'note',icon:BookHeart,caption:'Leave a note for the family’s care team.'},
  {name:'Keeping in touch',group:'Parents & caregivers',type:'appointment',icon:HeartHandshake,caption:'Record a completed care visit.'},
];
export function FamilyAchievements({p,entries,canEdit,add}){
  const rows=activeRows(entries).toSorted((a,b)=>a.at.localeCompare(b.at));
  return <section className="card stack family-progress family-achievements">
    <div className="family-progress-head"><Sparkles size={24} aria-hidden="true"/><div>
      <h2>Family achievements</h2><p className="contextline">Small moments worth keeping in {p.name.split(' ')[0]}’s story.</p>
    </div></div>
    {['Children','Parents & caregivers'].map(group=><section key={group} className="stack">
      <h3>{group}</h3><div className="achievement-grid">
        {recognitions.filter(item=>item.group===group).map(({name,type,icon:Icon,caption})=>{
          const earned=rows.find(row=>row.type===type);
          return <article className="achievement-card" data-earned={Boolean(earned)} key={type}>
            <Icon size={23} aria-hidden="true"/><div><h4>{name}</h4><p>{caption}</p>
            {earned?<small>Celebrated {dateLabel(earned.at)}</small>:
              canEdit?<button type="button" className="link" onClick={()=>add(type)}>Record this moment</button>:<small>Available when a caregiver records this moment</small>}</div>
          </article>;
        })}
      </div>
    </section>)}
  </section>;
}
