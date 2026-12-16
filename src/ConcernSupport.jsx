import React,{useEffect,useId,useRef,useState} from 'react';
import {Camera,ExternalLink,Phone,X} from 'lucide-react';

const images=['image/jpeg','image/png','image/webp','image/avif','image/heic','image/heif'];
const videos=['video/mp4','video/quicktime','video/webm'];
const accepted=[...images,...videos].join(',');

function PrivatePreview(){
  const [preview,setPreview]=useState(null);
  const [error,setError]=useState('');
  const resource=useRef(null);

  function release(){
    if(resource.current)URL.revokeObjectURL(resource.current);
    resource.current=null;
  }
  function clear(){
    release();
    setPreview(null);
  }

  useEffect(()=>{
    const clearOnHidden=()=>{if(document.hidden)clear();};
    document.addEventListener('visibilitychange',clearOnHidden);
    window.addEventListener('pagehide',clear);
    return ()=>{
      document.removeEventListener('visibilitychange',clearOnHidden);
      window.removeEventListener('pagehide',clear);
      release();
    };
  },[]);

  function select(event){
    const file=event.currentTarget.files?.[0];
    event.currentTarget.value='';
    if(!file)return;
    clear();
    setError('');
    const video=videos.includes(file.type);
    if(!video&&!images.includes(file.type)){
      setError('Choose a JPEG, PNG, WebP, AVIF, HEIC, MP4, MOV or WebM file.');
      return;
    }
    if(file.size>(video?25:12)*1024*1024){
      setError(video?'Choose a video under 25 MB.':'Choose an image under 12 MB.');
      return;
    }
    resource.current=URL.createObjectURL(file);
    setPreview({url:resource.current,video});
  }

  function unavailable(url){
    if(resource.current!==url)return;
    clear();
    setError('This browser could not open the sample. Try a JPEG image or an MP4 clip.');
  }

  return <div className="concern-preview stack">
    <label>Choose a photo or short video to preview
      <input type="file" accept={accepted} onChange={select}/>
    </label>
    {error&&<p className="error" role="alert">{error}</p>}
    {preview&&<div className="concern-media">
      {preview.video
        ? <video key={preview.url} src={preview.url} controls controlsList="nodownload noremoteplayback"
            playsInline disablePictureInPicture preload="metadata" aria-label="Private video preview"
            onError={()=>unavailable(preview.url)}/>
        : <img key={preview.url} src={preview.url} alt="Private photo preview" onError={()=>unavailable(preview.url)}/>}
      <button className="btn" type="button" onClick={clear}><X size={15}/>Clear preview</button>
    </div>}
  </div>;
}

export default function ConcernSupport(){
  const [open,setOpen]=useState(false);
  const heading=useId();
  const panel=useId();
  return <section className="card stack concern-support" aria-labelledby={heading}>
    <div className="spread">
      <div><h2 id={heading}>Worried about your child?</h2>
        <p className="contextline">Speak to a registered nurse any time in Australia.</p></div>
      <button type="button" className="btn" aria-controls={panel} aria-expanded={open} onClick={()=>setOpen(value=>!value)}>
        <Camera size={16}/>{open?'Close private preview':'Open private media preview'}
      </button>
    </div>
    <div className="concern-contacts">
      <a className="btn" href="tel:1800022222"><Phone size={15}/>Healthdirect · 1800 022 222</a>
      <a className="btn concern-urgent" href="tel:000">Life-threatening emergency · Call 000</a>
      <a className="link" href="https://www.pregnancybirthbaby.org.au/video-call" target="_blank" rel="noreferrer">
        Video call with a maternal child health nurse <ExternalLink size={14}/>
      </a>
    </div>
    <div id={panel} hidden={!open}>
      {open&&<div className="stack concern-panel">
        <p className="contextline">Use fictional media in this demo. The preview stays in this tab and clears when you leave. Clinical media assessment is disabled pending independent validation.</p>
        <PrivatePreview/>
        <fieldset className="concern-notes">
          <legend>Notes to discuss with a nurse</legend>
          <label>What did you notice?<textarea rows={2} maxLength={500} placeholder="Describe what you observed in your own words."/></label>
          <label>When did it start or change?<input type="text" maxLength={120}/></label>
          <p className="contextline">Notes stay in this panel and clear when it closes.</p>
        </fieldset>
      </div>}
    </div>
  </section>;
}
