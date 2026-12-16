import React,{useId,useLayoutEffect,useRef,useState} from 'react';
import {Milk,MoonStar,Baby,Activity,Pill,Syringe,Flag,NotebookPen,Weight,Ruler,Footprints,Timer,X,CalendarDays,ChevronRight} from 'lucide-react';
import {kinds,clock,duration,localDay,dateLabel,sleepSummaryParts} from './domain.js';
import {avatars} from './avatars.js';
export const colours={feed:'mint',sleep:'violet',nappy:'blue',symptom:'rose',medication:'mint',vaccine:'blue',milestone:'peach',note:'violet',weight:'peach',height:'blue',kick:'rose',contraction:'violet',appointment:'blue',pump:'mint',solids:'peach',activity:'rose'};
export const icons={feed:Milk,sleep:MoonStar,nappy:Baby,symptom:Activity,medication:Pill,vaccine:Syringe,milestone:Flag,note:NotebookPen,weight:Weight,height:Ruler,kick:Footprints,contraction:Timer,appointment:CalendarDays,pump:Milk,solids:Baby,activity:Activity};
colours.breastfeed='mint';
icons.breastfeed=Milk;
export function Avatar({id='bear'}) {
  const avatar=avatars.find(option=>option.id===id)??avatars[0];
  return <span className={'avatar avatar-art '+avatar.colour} aria-hidden="true">{avatar.icon}</span>;
}
export function BottleFields({product='', scoops, showFormula=true}) {
  return <div className="formgrid">
    {showFormula&&<label>Formula used (optional)<input name="formulaName" maxLength={80} defaultValue={product}/></label>}
    <label>Scoops used (optional)<input type="number" name="scoops" min="0" max="100" step="any" defaultValue={scoops??''} placeholder="Recorded amount"/></label>
  </div>;
}
export function bottleFields(values) {
  if (!values.formulaName?.trim() && !values.scoops) return undefined;
  return {label:values.formulaName?.trim()||'',scoops:values.scoops?Number(values.scoops):null};
}
export function Tile({type,icon:Icon=icons[type],colour=colours[type],size=18}){return <span className={'tile '+colour}><Icon size={size} strokeWidth={1.8}/></span>;}
export function DatePick({value,onChange,label='Select day'}){return <label className="datepick"><CalendarDays size={15}/>{value===localDay()?'Today':dateLabel(value)}<input type="date" aria-label={label} value={value} onChange={e=>e.target.value&&onChange(e.target.value)}/></label>;}
export function Modal({title,children,close}){
  const ref=useRef(null);
  const label=useId();
  const opener=useRef(null);
  useLayoutEffect(()=>{
    const dialog=ref.current;
    opener.current=document.activeElement;
    if(!dialog.open)dialog.showModal();
    dialog.querySelector('[data-initial-focus]')?.focus();
    return ()=>{
      if(dialog.open)dialog.close();
      const previous=opener.current;
      if(previous instanceof HTMLElement&&previous.isConnected&&!document.querySelector('dialog[open]')){
        previous.focus({preventScroll:true});
      }
    };
  },[]);
  function dismiss(){
    ref.current?.close();
    close();
  }
  return <dialog ref={ref} aria-labelledby={label} onCancel={event=>{
    event.preventDefault();
    dismiss();
  }} onClick={event=>{
    if(event.target===event.currentTarget)dismiss();
  }}>
    <div className="modalbody">
      <header><h2 id={label}>{title}</h2><button type="button" aria-label="Close dialog" className="iconbtn" onClick={dismiss}><X size={19}/></button></header>
      {children}
    </div>
  </dialog>;
}

export function AsyncForm({save,children,button='Save',secondary}){
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const pending=useRef(false);
  async function submit(event){
    event.preventDefault();
    if(pending.current)return;
    const values=Object.fromEntries(new FormData(event.currentTarget));
    pending.current=true;
    setBusy(true);
    setError('');
    try {
      await save(values);
    } catch(error) {
      setError(error.message||'This action could not be saved.');
    } finally {
      pending.current=false;
      setBusy(false);
    }
  }
  return <form onSubmit={submit}>
    {children}
    {error&&<p role="alert" className="error">{error}</p>}
    <div className="actions">{secondary}<button type="submit" className="primary" disabled={busy}>{busy?'Saving…':button}</button></div>
  </form>;
}
export function ActivityRow({entry:e,open,showDate=false}){const k=kinds[e.type];const extra=e.type==='sleep'?sleepSummaryParts(e):[e.detail];return <button className="activityrow" onClick={()=>open(e)}><Tile type={e.type}/><span className="rowtext"><strong>{k.title}</strong><small>{[k.unit?(e.type==='sleep'?duration(e.value):e.value+' '+k.unit):'',...extra].filter(Boolean).join(' · ')}</small></span><time>{showDate?dateLabel(e.at)+' · ':''}{clock(e.at)}</time><ChevronRight size={14}/></button>;}
export function Empty({children}){return <p className="empty">{children}</p>;}

