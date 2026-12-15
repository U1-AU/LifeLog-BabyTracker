import React from 'react';
export default function FetalPreview({week,onRetry}){
  return <div className="fetal-still">
    <img src={'/art/fetal/week-'+week+'.jpg'} alt={'Still illustration of development at week '+week}/>
    <div className="fetal-still-caption">
      <p>Interactive 3D is unavailable. Showing the week {week} still.</p>
      {onRetry&&<button className="btn" onClick={onRetry}>Retry 3D</button>}
    </div>
  </div>;
}
