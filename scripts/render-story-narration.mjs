import {existsSync,mkdirSync,mkdtempSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {storybooks,storyPages} from '../src/storybooks.js';
import {bibleStorybooks} from '../src/bibleStorybooks.js';

const [toolchain,...bookIds]=process.argv.slice(2);
if(!toolchain)throw new Error('Pass the folder containing the narration tools, then optional book IDs.');
const books=[...storybooks,...bibleStorybooks];
for(const id of bookIds){
  if(!books.some(book=>book.id===id))throw new Error('Unknown storybook '+id);
}
const load=createRequire(resolve(toolchain,'package.json'));
const {KokoroTTS}=load('kokoro-js');
const {StyleTextToSpeech2Model,AutoTokenizer}=load('@huggingface/transformers');

const project=fileURLToPath(new URL('../',import.meta.url));
const folder=join(project,'public/storybooks/audio');
const manifest=join(project,'src/storyNarration.json');
mkdirSync(folder,{recursive:true});
const sampleRate=24000;
const bytesPerSecond=sampleRate*2;
const paragraphGap=Buffer.alloc(Math.round(bytesPerSecond*.24));
const modelId='onnx-community/Kokoro-82M-v1.0-ONNX';
const tts=new KokoroTTS(...await Promise.all([
  StyleTextToSpeech2Model.from_pretrained(modelId,{dtype:'q8',device:'cpu',session_options:{intraOpNumThreads:2,interOpNumThreads:1}}),
  AutoTokenizer.from_pretrained(modelId),
]));
for(const book of [...storybooks,...bibleStorybooks]){
  if(bookIds.length&&!bookIds.includes(book.id))continue;
  const chunks=[];
  const cues=[];
  let bytes=0;
  for(const page of storyPages(book)){
    cues.push(bytes/bytesPerSecond);
    for(const para of page.text.split('\n\n')){
      const result=await tts.generate(para,{voice:'bf_emma',speed:.90});
      const pcm=Buffer.alloc(result.audio.length*2);
      for(let index=0;index<result.audio.length;index++){
        const sample=Math.max(-1,Math.min(1,result.audio[index]));
        pcm.writeInt16LE(Math.round(sample*24000),index*2);
      }
      chunks.push(pcm,paragraphGap);
      bytes+=pcm.length+paragraphGap.length;
    }
  }
  const header=Buffer.alloc(44);
  header.write('RIFF',0);
  header.writeUInt32LE(bytes+36,4);
  header.write('WAVEfmt ',8);
  header.writeUInt32LE(16,16);
  header.writeUInt16LE(1,20);
  header.writeUInt16LE(1,22);
  header.writeUInt32LE(sampleRate,24);
  header.writeUInt32LE(bytesPerSecond,28);
  header.writeUInt16LE(2,32);
  header.writeUInt16LE(16,34);
  header.write('data',36);
  header.writeUInt32LE(bytes,40);
  const scratch=mkdtempSync(join(tmpdir(),'lifelog-story-'));
  try{
    const wav=join(scratch,'story.wav');
    const encoded=join(scratch,'story.m4a');
    writeFileSync(wav,Buffer.concat([header,...chunks]));
    execFileSync('afconvert',['-f','m4af','-d','aac','-b','40000',wav,encoded]);
    writeFileSync(join(folder,book.id+'.m4a'),readFileSync(encoded));
  }finally{
    rmSync(scratch,{recursive:true,force:true});
  }
  const latest=existsSync(manifest)?JSON.parse(readFileSync(manifest,'utf8')):{};
  latest[book.id]=cues;
  const updated=manifest+'.tmp';
  writeFileSync(updated,JSON.stringify(latest,null,2)+'\n');
  renameSync(updated,manifest);
  console.log(book.id,cues.length+' pages',Math.round(bytes/bytesPerSecond)+'s');
}
