import React,{useId,useState} from 'react';
import {BookHeart,HeartHandshake,Milk,Sparkles,Star} from 'lucide-react';
import {dateLabel,localDay,shiftDay} from './domain.js';
import {loadAccountPlan} from './accountPlans.js';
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
const certGenders=[
  {id:'girl',label:'Baby Girl · Blush Rose',accent:'#db2777',tint:'linear-gradient(135deg,#fff1f2,#fce7f3)'},
  {id:'boy',label:'Baby Boy · Sky Sage',accent:'#0284c7',tint:'linear-gradient(135deg,#f0f9ff,#dcfce7)'},
  {id:'neutral',label:'Neutral · Warm Gold',accent:'#b45309',tint:'linear-gradient(135deg,#fffbeb,#fef3c7)'},
  {id:'twins',label:'Twins / Siblings · Aurora',accent:'#6d28d9',tint:'linear-gradient(135deg,#f5f3ff,#e0f2fe)'},
];

const certDesigns=[
  {id:'botanical',name:'Classic Botanical',tier:'free',border:'#10b981'},
  {id:'blush',name:'Blush Newborn',tier:'free',border:'#f43f5e'},
  {id:'skystars',name:'Sky & Stars',tier:'free',border:'#0ea5e9'},
  {id:'warmgold',name:'Warm Gold Crest',tier:'free',border:'#d97706'},
  {id:'celestial',name:'Celestial Foil',tier:'premium',border:'#7c3aed'},
  {id:'eucalyptus',name:'Aussie Eucalyptus',tier:'premium',border:'#059669'},
  {id:'watercolor',name:'Watercolor Cloud',tier:'premium',border:'#6366f1'},
  {id:'obsidian',name:'Obsidian Luxe',tier:'premium',border:'#1e1b4b'},
  {id:'rainbow',name:'Rainbow Keepsake',tier:'premium',border:'#ec4899'},
  {id:'royal',name:'Royal Monogram',tier:'premium',border:'#9333ea'},
];

export function FamilyAchievements({p,entries,canEdit,add,go}){
  const rows=activeRows(entries).toSorted((a,b)=>a.at.localeCompare(b.at));
  const [gender,setGender]=useState('girl');
  const [designId,setDesignId]=useState('botanical');
  const [certTitle,setCertTitle]=useState('First Family Milestone');
  const plan=loadAccountPlan();
  const isPremium=plan.tier==='plus'||plan.tier==='complete'||Boolean(plan.addons?.certificates_pack);
  const gTheme=certGenders.find(g=>g.id===gender)||certGenders[0];
  const dTheme=certDesigns.find(d=>d.id===designId)||certDesigns[0];
  const locked=dTheme.tier==='premium'&&!isPremium;
  const autoEarned=recognitions.map(r=>({...r,earned:rows.find(row=>row.type===r.type)})).filter(x=>x.earned);
  return <>
  <section className="card stack family-progress family-achievements">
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
  </section>
  <section className="card stack" aria-label="Achievement certificate studio">
    <div className="spread">
      <div>
        <h2>Family achievement certificates</h2>
        <p className="contextline">Personalise by baby’s gender &amp; choose from 10 keepsake designs (4 free + 6 Premium monthly subscriber designs).</p>
      </div>
      {!isPremium&&go&&<button type="button" className="btn" onClick={()=>go('Privacy & access')}>Unlock Premium designs</button>}
    </div>
    <div className="formgrid">
      <label>Baby’s gender theme<select value={gender} onChange={e=>setGender(e.target.value)}>{certGenders.map(g=><option key={g.id} value={g.id}>{g.label}</option>)}</select></label>
      <label>Milestone certificate title<input value={certTitle} maxLength={60} onChange={e=>setCertTitle(e.target.value)}/></label>
    </div>
    {autoEarned.length>0&&<div className="stack" style={{gap:6}} role="group" aria-label="Auto-generated milestone certificates">
      <small className="contextline">Auto-generated from {p.name.split(' ')[0]}’s recorded milestones (tap to load &amp; print):</small>
      <div className="wrap">{autoEarned.map(item=><button key={item.type} type="button" className="btn" onClick={()=>setCertTitle(`${item.name} · ${dateLabel(item.earned.at)}`)}>
        {item.name} ({dateLabel(item.earned.at)})
      </button>)}</div>
    </div>}
    <div className="cert-grid" role="group" aria-label="10 Certificate designs">
      {certDesigns.map(d=><button key={d.id} type="button" className={'btn '+(designId===d.id?'track-selected':'')} onClick={()=>setDesignId(d.id)}>
        {d.name} {d.tier==='premium'?(isPremium?'· Premium':'· Premium Sub'):'· Free'}
      </button>)}
    </div>
    <div className="cert-preview" style={{background:gTheme.tint,borderColor:dTheme.border}}>
      <small style={{color:gTheme.accent,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.08em'}}>{dTheme.name} · {gTheme.label}</small>
      <h3 style={{color:'#1e1b4b',fontSize:'1.45rem'}}>{p.name}</h3>
      <p style={{color:'#312e81',fontWeight:600}}>{certTitle||'First Family Milestone'}</p>
      <small style={{color:'#475569'}}>Celebrated on {dateLabel(new Date().toISOString())} · Private Family Care Keepsake</small>
      {locked&&<p className="contextline" style={{color:'#7c3aed'}}>Preview mode — activate Family Plus or Pregnancy+ Monthly Subscription in Privacy &amp; access to print this Premium design.</p>}
      <div className="wrap" style={{justifyContent:'center',marginTop:6}}>
        <button type="button" className="primary" disabled={locked} onClick={()=>window.print()}>{locked?'Premium Sub Required':'Print / Save Certificate'}</button>
      </div>
    </div>
  </section></>;
}
