import {fail,choice} from './validation.js';

const prompts={
  story:'Write an original bedtime story for children in 120 words or less, about a moon and a garden.',
  craft:'Suggest three simple drawing prompts for a parent and school-aged child using crayons and paper.',
  journal:'Give three short, warm journal prompts for a parent to remember something nice from today.',
};
const localModels=new Set(['qwen2.5:1.5b','qwen2.5:3b','llama3.2:1b','llama3.2:3b']);
export const assistantIdeasModel=env=>localModels.has(env.LIFELOG_LOCAL_IDEAS_MODEL)?env.LIFELOG_LOCAL_IDEAS_MODEL:null;

export async function assistantIdea(model,topic,fetchModel=fetch){
  choice(topic,Object.keys(prompts));
  if(!model||!localModels.has(model))fail(503,'Local generation is unavailable.');
  const response=await fetchModel('http://127.0.0.1:11434/api/generate',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(20_000),
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({
      model,stream:false,prompt:prompts[topic],
      system:'Create family-friendly creative material. Stay on the requested theme. Do not include medical, safety, or childcare instructions. Use plain text.',
      options:{num_predict:250},
    }),
  }).catch(()=>null);
  if(!response?.ok)fail(503,'Local generation is unavailable.');
  const data=await response.json().catch(()=>null);
  const answer=typeof data?.response==='string'?data.response.trim():'';
  if(!answer||answer.length>2500)fail(503,'The local model did not return an idea.');
  return answer;
}
