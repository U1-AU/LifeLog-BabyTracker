import React,{useId,useState} from 'react';
import {ArrowRight,Search} from 'lucide-react';
import {navigation} from './navigation.js';

export function WorkspaceDirectory({go,includePreviews=false,focusSearch=false,compact=false}){
  const [query,setQuery]=useState('');
  const labelId=useId();
  const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const groups=navigation
    .map(({label,pages})=>({label,pages:pages.filter(({id,title,description,preview,railParent})=>{
      if((preview&&!includePreviews)||(railParent&&id!=='Storybooks'&&!words.length))return false;
      const searchable=[id,title,description,label].filter(Boolean).join(' ').toLowerCase();
      return words.every(word=>searchable.includes(word));
    })}))
    .filter(({pages})=>pages.length);
  const count=groups.reduce((total,group)=>total+group.pages.length,0);

  return <form className="workspace-directory stack" onSubmit={event=>{
    event.preventDefault();
    if(count)go(groups[0].pages[0].id);
  }}>
    <label className="directory-search" htmlFor={labelId}>
      <Search size={18} aria-hidden="true"/>
      <input data-initial-focus={focusSearch?'true':undefined} id={labelId} type="search" aria-label="Find a screen"
        placeholder="Find a screen" value={query} onChange={event=>setQuery(event.target.value)}/>
    </label>
    <div className="directory-results">
      {words.length>0&&<p className="contextline directory-count" role="status">
        {count?count+(count===1?' screen found':' screens found'):'No screens match your search.'}
      </p>}
      {groups.map(({label,pages})=>{
        const collapsed=compact&&!words.length&&['Family resources','Workspace settings'].includes(label);
        const items=<div className="directory-list">
          {pages.map(({id,title,icon:Icon})=><button key={id} type="button" onClick={()=>go(id)}>
            <Icon size={18} aria-hidden="true"/>
            <span>{title||id}</span>
            <ArrowRight size={15} aria-hidden="true"/>
          </button>)}
        </div>;
        return collapsed
          ?<details key={label} className="directory-group directory-disclosure"><summary>{label}</summary>{items}</details>
          :<section key={label} className="directory-group" aria-label={label}><h3>{label}</h3>{items}</section>;
      })}
    </div>
  </form>;
}
