import React,{useState} from 'react';
import {WandSparkles} from 'lucide-react';
import {request} from './useWorkspace.js';

export default function AssistantIdeas({state}){
  const [result,setResult]=useState(null);
  const [busy,setBusy]=useState(false);
  if(!state?.features?.localIdeas)return null;
  async function generate(topic){
    setBusy(true);
    setResult(null);
    try{
      const {answer}=await request('assistant/ideas',{topic},state.csrf);
      setResult(answer);
    }catch(error){setResult(error.message);}
    finally{setBusy(false);}
  }
  return <details className="growth-records">
    <summary><WandSparkles size={16} aria-hidden="true"/> Ideas from the local AI model</summary>
    <p className="contextline">Use a preset to generate creative text. Family records and chat questions stay out of the model.</p>
    <div className="row wrap">{Object.entries({story:'Bedtime story',craft:'Drawing ideas',journal:'Journal prompts'}).map(([key,label])=>
      <button type="button" className="btn" key={key} disabled={busy} onClick={()=>generate(key)}>{label}</button>)}</div>
    <p role="status" style={{whiteSpace:'pre-line'}}>{busy?'Generating on the workspace host…':result}</p>
  </details>;
}
