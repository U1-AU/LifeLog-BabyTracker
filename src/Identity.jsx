import React from 'react';

const marks={
  daily:['✨','🌌','🌊','🧸'],
  clinical:['🫧','🛰️','🩺','🩹'],
  clay:['🌸','🪐','🐚','🐣'],
  night:['🌙','🌘','🌃','💤'],
  market:['💎','🔭','🪸','🧺'],
  assistant:['💫','📡','💬','💛'],
  privacy:['🔮','🔐','⚓','🔒'],
  feed:['💧','🧪','🥛','🍼'],
  reminder:['⭐','⏱️','📅','🗓️'],
};
const identities=['aurora','moonrise','tideline','nursery'];

export function BrandMark({palette}) {
  return <span className="lifelog-mark" data-logo={palette} aria-hidden="true"><i/><i/><i/></span>;
}

export function ThemeEmoji({kind='daily'}) {
  const symbols=marks[kind]||marks.daily;
  return <span className="theme-emoji" aria-hidden="true">
    {identities.map((identity,index)=><span key={identity} data-symbol={identity}>{symbols[index]}</span>)}
  </span>;
}

export function GrowthRings() {
  return <span className="growth-rings" aria-hidden="true">
    <i/><i/><i/><i/><b/><b/>
  </span>;
}

export function PageAtmosphere() {
  return <span className="page-atmosphere" aria-hidden="true">
    <i/><i/><i/><i/><b/><b/>
  </span>;
}

export function CareHeroArt(){
  const src=import.meta.env.BASE_URL+'art/lifelog-nursery.jpg';
  return <img className="care-hero-art" src={src} width="1350" height="900"
    aria-hidden="true" alt="" decoding="async"/>;
}
