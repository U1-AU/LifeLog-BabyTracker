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
  return <span className="lifelog-mark lifelog-brand-animated" data-logo={palette} aria-hidden="true">
    <svg viewBox="0 0 40 40" width="38" height="38" fill="none" className="lifelog-logo-svg">
      <defs>
        <linearGradient id="llLogoGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6d28d9"/>
          <stop offset="55%" stopColor="#4f46e5"/>
          <stop offset="100%" stopColor="#0ea5e9"/>
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="12" fill="url(#llLogoGrad)"/>
      <path d="M20 30.2c-.5 0-1-.2-1.4-.5C13.8 25.8 10.5 22.3 10.5 17.7c0-3.2 2.4-5.7 5.5-5.7 1.7 0 3.2.8 4 2.1.8-1.3 2.3-2.1 4-2.1 3.1 0 5.5 2.5 5.5 5.7 0 4.6-3.3 8.1-8.1 12-.4.3-.9.5-1.4.5Z" fill="rgba(255,255,255,0.22)" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round"/>
      <path d="M12.5 20.2h3.4l1.7-3.4 2.4 6.1 2-3.7 1.6 1h3.9" stroke="#5eead4" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="ll-pulse-line"/>
      <circle cx="30" cy="10" r="2.2" fill="#fde68a" className="ll-orbit-dot"/>
    </svg>
  </span>;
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
