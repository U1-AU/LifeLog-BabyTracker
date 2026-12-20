import React,{useState} from 'react';
import {Download,HeartHandshake,PackageCheck} from 'lucide-react';
import './pregnancy-plan.css';

const packing=[
  ['For the birthing parent','Identification and care documents','Comfortable clothes','Phone charger'],
  ['For the baby','Going-home outfit','Nappies for the journey','Approved car restraint'],
  ['For a support person','Contact list','Change of clothes','Snacks'],
];
const fields=[
  ['support','People I would like with me'],
  ['comfort','Comfort and environment preferences'],
  ['communication','How I would like choices explained'],
  ['afterBirth','After-birth wishes to discuss'],
];

export default function PregnancyPlan({p,canEdit,setModal}){
  const [preferences,setPreferences]=useState({});
  const [packed,setPacked]=useState({});
  function exportPlan(){
    const lines=['LifeLog · Birth preferences',p.name,'Prepared '+new Date().toLocaleDateString('en-AU'),'',
      ...fields.flatMap(([key,label])=>[label,preferences[key]?.trim()||'Not entered','']),
      'Hospital bag',...packing.flatMap(([group,...items])=>[group,...items.map(item=>(packed[item]?'[x] ':'[ ] ')+item),'']),
      'Discuss these preferences and the packing list with the maternity care team.'];
    const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;link.download='LifeLog-birth-preferences.txt';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  return <div className="columns flush pregnancy-plan">
    <section className="card stack">
      <div className="control-label"><HeartHandshake size={20}/><h2>Birth preferences</h2></div>
      <p className="contextline">Make a conversation guide for your maternity team. Your draft stays in this screen until you download it.</p>
      {fields.map(([key,label])=><label key={key}>{label}<textarea rows={2} maxLength={240}
        value={preferences[key]||''} onChange={event=>setPreferences(current=>({...current,[key]:event.target.value}))}/></label>)}
      <button type="button" className="btn" onClick={exportPlan}><Download size={16}/>Download preferences and bag list</button>
    </section>
    <section className="card stack">
      <div className="control-label"><PackageCheck size={20}/><h2>Hospital bag</h2></div>
      {packing.map(([group,...items])=><fieldset key={group}><legend>{group}</legend>
        {items.map(item=><label className="checkline" key={item}><input type="checkbox" checked={Boolean(packed[item])}
          onChange={event=>setPacked(current=>({...current,[item]:event.target.checked}))}/>{item}</label>)}
      </fieldset>)}
      {canEdit&&<button type="button" className="btn" onClick={()=>setModal({kind:'reminder',category:'Task',title:'Review hospital bag with maternity team'})}>Add a bag reminder</button>}
      <p className="contextline">Check your hospital’s own packing advice. The checklist clears when you leave this screen.</p>
    </section>
  </div>;
}
