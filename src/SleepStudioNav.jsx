import React from 'react';
import {AudioLines,MoonStar,BookOpen} from 'lucide-react';

export default function SleepStudioNav({active,go}){
  return <div className="sleep-studio-nav" role="group" aria-label="Sleep Studio views">
    {[['tracker','Sleep tracker','Track sleep',MoonStar],['sounds','Sleep sounds','Sounds',AudioLines],['stories','Storybooks','Storybooks',BookOpen]].map(([id,page,label,Icon])=>
      <button key={id} aria-current={id===active?'page':undefined} onClick={()=>go(page)}><Icon size={17}/>{label}</button>)}
  </div>;
}
