export const reminderTones={
  chime:{label:'Soft chime',wave:'sine',notes:[[0,523,.24],[.17,659,.28]]},
  marimba:{label:'Marimba',wave:'triangle',notes:[[0,440,.17],[.13,554,.17],[.26,784,.22]]},
  bell:{label:'Glass bell',wave:'sine',notes:[[0,784,.48],[0,1175,.22],[.27,988,.32]]},
  pulse:{label:'Gentle pulse',wave:'sine',notes:[[0,392,.19],[.23,392,.19],[.46,494,.22]]},
};
const defaults={tone:'chime',volume:45};

export function readReminderSound(){
  try{
    const saved=JSON.parse(localStorage.getItem('lifelog-reminder-sound'));
    return {
      tone:Object.hasOwn(reminderTones,saved?.tone)?saved.tone:defaults.tone,
      volume:Number.isInteger(saved?.volume)&&saved.volume>=0&&saved.volume<=100?saved.volume:defaults.volume,
    };
  }catch{return defaults;}
}

export function ringReminder(context,{tone,volume}){
  if(!volume)return;
  const {wave,notes}=reminderTones[tone];
  const start=context.currentTime;
  for(const [offset,hz,duration] of notes){
    const oscillator=context.createOscillator();
    const gain=context.createGain();
    const at=start+offset;
    oscillator.type=wave;
    oscillator.frequency.value=hz;
    gain.gain.setValueAtTime(.0001,at);
    gain.gain.exponentialRampToValueAtTime(.0001+.086*volume/100,at+.025);
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at+duration+.01);
  }
}
