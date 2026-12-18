import React from 'react';
import {ArrowUpRight,Sparkles} from 'lucide-react';
import {dateLabel,guides,profileInfo} from '../../domain.js';
import GrowthMeasurements from '../../GrowthMeasurements.jsx';

export default function MobileGrowth({p,entries,canEdit,add,openEntry}){
  const info=profileInfo(p);
  const firstName=p.name.split(' ')[0];
  const stages=['Pregnancy','Newborn','Baby','Toddler','Child','Teen','Adult'];
  const latestWeight = entries.find((e) => !e.archived && e.type === 'weight');
  const latestHeight = entries.find((e) => !e.archived && e.type === 'height');

  return (
    <div className="m-screen-stack">
      <div className="m-subscreen-head">
        <h1 className="m-screen-title">{firstName}’s Profile &amp; Growth</h1>
      </div>

      <div className="m-stage-pills" aria-label="Life stages">
        {stages.map((name) => (
          <span key={name} className={info.stage === name ? 'm-stage-pill active' : 'm-stage-pill'}>
            {name}
          </span>
        ))}
      </div>

      <div className="guidance-banner m-guidance-card">
        <span className="guidance-ic" aria-hidden="true"><Sparkles size={15} /></span>
        <span className="guidance-copy">
          <strong>The app adapts as {firstName} grows</strong>
          <small>Your tools, guidance and dashboards update automatically for each stage.</small>
        </span>
      </div>

      <div className="m-stat-pair">
        <div className="m-info-card">
          <small>Age</small>
          <strong>{info.age}</strong>
        </div>
        <div className="m-info-card">
          <small>{p.kind === 'pregnancy' ? 'Due date' : 'Date of birth'}</small>
          <strong>{dateLabel(p.date)}</strong>
        </div>
      </div>

      <div className="m-stat-pair m-stat-triple">
        <button type="button" className="m-info-card" onClick={() => latestWeight && openEntry(latestWeight)}>
          <small>Weight</small>
          <strong>{latestWeight ? `${latestWeight.value} kg` : '—'}</strong>
        </button>
        <button type="button" className="m-info-card" onClick={() => latestHeight && openEntry(latestHeight)}>
          <small>Height</small>
          <strong>{latestHeight ? `${latestHeight.value} cm` : '—'}</strong>
        </button>
        <div className="m-info-card">
          <small>Stage</small>
          <strong>{info.stage}</strong>
        </div>
      </div>

      <GrowthMeasurements key={p.id} {...{p,entries,canEdit,add}}/>

      <a
        href={p.kind === 'pregnancy' ? guides.pregnancy : guides.parent}
        rel="noreferrer"
        target="_blank"
        className="m-aus-note"
      >
        Tracking uses caregiver-recorded measurements for {firstName}’s age and stage. <ArrowUpRight size={13} />
      </a>
    </div>
  );
}
