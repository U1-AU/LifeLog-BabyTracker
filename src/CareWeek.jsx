import React from 'react';
import {dateLabel,localDay,shiftDay,stamp} from './domain.js';

export default function CareWeek({day,setDay,tick,entries}){
  const today=localDay(tick);
  const end=day<shiftDay(today,-6)||day>today?day:today;
  const logged=new Set(entries.map(row=>localDay(row.at)));
  return <div className="care-week" role="group" aria-label="Choose a care day">
    {Array.from({length:7},(_,index)=>{
      const date=shiftDay(end,index-6);
      return <button key={date} aria-pressed={date===day} aria-description={dateLabel(date)+(logged.has(date)?', entries logged':'')}
        data-logged={logged.has(date)} onClick={()=>setDay(date)}>
        <small>{stamp(date,{weekday:'short'})}</small>{' '}<b>{Number(date.slice(-2))}</b>
      </button>;
    })}
  </div>;
}
