// Reject engines without an explicit local-only mode before opening the microphone.
export function localRecognition(browser=window){
  const Engine=browser.SpeechRecognition||browser.webkitSpeechRecognition;
  if(!Engine)return null;
  try{
    const rec=new Engine();
    if(!('processLocally' in rec))return null;
    rec.processLocally=true;
    return rec.processLocally===true?rec:null;
  }catch{return null;}
}

export function speakLocal(text,browser=window){
  try{
    const synth=browser.speechSynthesis;
    const voice=synth.getVoices().find(v=>v.localService&&/^en(-|$)/i.test(v.lang));
    if(!voice)return false;
    const message=new browser.SpeechSynthesisUtterance(text);
    message.voice=voice;
    message.lang=voice.lang;
    message.rate=.96;
    synth.cancel();
    synth.speak(message);
    return true;
  }catch{return false;}
}

export function endVoice(ref){
  const rec=ref.current;
  if(rec){
    rec.onresult=rec.onerror=rec.onend=null;
    rec.abort();
    ref.current=null;
  }
  window.speechSynthesis?.cancel();
}
