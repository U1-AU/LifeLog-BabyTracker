import {useRef} from 'react';

export default function useStorySwipe(onTurn){
  const gesture=useRef(null);

  function start(event){
    if(!event.isPrimary||event.pointerType==='mouse'||event.button!==0||event.target.closest('button')){
      gesture.current=null;
      return;
    }
    // Implicit pointer capture on touch keeps the gesture with the spread.
    gesture.current={id:event.pointerId,x:event.clientX,y:event.clientY};
  }

  function end(event){
    const start=gesture.current;
    gesture.current=null;
    if(!start||start.id!==event.pointerId)return;
    const dx=event.clientX-start.x;
    const dy=event.clientY-start.y;
    if(Math.abs(dx)>=50&&Math.abs(dx)>1.6*Math.abs(dy))onTurn(dx<0?1:-1);
  }

  return {onPointerDown:start,onPointerUp:end,onPointerCancel:()=>{gesture.current=null;}};
}
