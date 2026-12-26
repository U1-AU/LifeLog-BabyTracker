import {randomBytes} from 'node:crypto';
import {chmodSync,closeSync,fsyncSync,linkSync,mkdirSync,openSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';

// The key is written in full before it takes its final name. A crash part-way
// through a direct write would leave a short key that can never be used.
function createKey(path){
  mkdirSync(dirname(path),{recursive:true,mode:0o700});
  const pending=path+'.'+randomBytes(6).toString('hex');
  try{
    const file=openSync(pending,'wx',0o600);
    try{writeFileSync(file,randomBytes(32));fsyncSync(file);}
    finally{closeSync(file);}
    try{linkSync(pending,path);}catch(error){if(error.code!=='EEXIST')throw error;}
  }finally{
    rmSync(pending,{force:true});
  }
}

export function loadRecordKey(path,{hasRecords}){
  let key;
  try{key=readFileSync(path);}
  catch(error){
    if(error.code!=='ENOENT')throw error;
    if(hasRecords){
      throw Error('The encryption key for these family records is missing. Put the original key back at '+path+
        ', or set LIFELOG_KEY_PATH to where it is kept. No new key was made, because it could not open the existing records.');
    }
    createKey(path);
    key=readFileSync(path);
  }
  if(key.length!==32)throw Error('Invalid encryption key at '+path);
  chmodSync(path,0o600);
  return key;
}
