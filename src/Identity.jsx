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
        <linearGradient id="llCustomBg" x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e1145"/>
          <stop offset="52%" stopColor="#5b21b6"/>
          <stop offset="100%" stopColor="#0284c7"/>
        </linearGradient>
        <linearGradient id="llArcGrad" x1="10" y1="10" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5eead4"/>
          <stop offset="100%" stopColor="#fde68a"/>
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="13" fill="url(#llCustomBg)"/>
      <path d="M13 11.5v14.2c0 1.4 1.1 2.5 2.5 2.5h10.2" stroke="#ffffff" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M21 20.5c3.5-4.5 7.8-6.4 9.2-8.2-1.2 4.6-3.7 8-8.2 9.4-1.3.4-2.1-.2-1-1.2Z" fill="url(#llArcGrad)"/>
      <circle cx="27.5" cy="11.5" r="2.1" fill="#fde68a" className="ll-orbit-dot"/>
    </svg>
  </span>;
}

const sectionIcons = {
  daily: { g: ['#f59e0b', '#ec4899'], p: 'M12 4v3M12 17v3M4 12h3M17 12h3M6.3 6.3l2.1 2.1M15.6 15.6l2.1 2.1M17.7 6.3l-2.1 2.1M8.4 15.6l-2.1 2.1M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z' },
  clinical: { g: ['#0ea5e9', '#10b981'], p: 'M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6l7-3Zm-3 9h2l1.2-2.5 1.8 5 1.2-2.5H15' },
  clay: { g: ['#ec4899', '#8b5cf6'], p: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z' },
  night: { g: ['#6366f1', '#0ea5e9'], p: 'M15.5 14.5A6.5 6.5 0 0 1 9.5 6c0-.4.1-.9.2-1.3A7 7 0 1 0 19.3 14c-.4.2-.9.5-1.3.5h-2.5Z' },
  market: { g: ['#10b981', '#0284c7'], p: 'M6 7h12l-1 12H7L6 7Zm3-2a3 3 0 0 1 6 0v2H9V5Z' },
  assistant: { g: ['#7c3aed', '#0ea5e9'], p: 'M12 3l2.2 6.2L20 11.5l-5.8 2.3L12 20l-2.2-6.2L4 11.5l5.8-2.3L12 3Z' },
  privacy: { g: ['#0f766e', '#2563eb'], p: 'M7 11V8a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h1Zm2 0h6V8a3 3 0 0 0-6 0v3Z' },
  feed: { g: ['#10b981', '#3b82f6'], p: 'M9 4h6v3l2 3v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9l2-3V4Zm1 8h4m-4 4h4' },
  reminder: { g: ['#f97316', '#7c3aed'], p: 'M12 4a5 5 0 0 0-5 5v4l-1.5 2h13L17 13V9a5 5 0 0 0-5-5Zm-2 13a2 2 0 0 0 4 0' },
};

export function ThemeEmoji({kind='daily'}) {
  const spec=sectionIcons[kind]||sectionIcons.daily;
  const gid='ll-cat-'+(kind||'daily');
  return <span className="theme-emoji theme-emoji-svg" aria-hidden="true">
    {identities.map((identity,index)=><span key={identity} data-symbol={identity}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
        <defs>
          <linearGradient id={`${gid}-${index}`} x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={spec.g[0]}/>
            <stop offset="100%" stopColor={spec.g[1]}/>
          </linearGradient>
        </defs>
        <rect width="24" height="24" rx="7" fill={`url(#${gid}-${index})`} opacity="0.18"/>
        <path d={spec.p} stroke={`url(#${gid}-${index})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </span>)}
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
