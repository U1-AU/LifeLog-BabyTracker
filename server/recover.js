// Issues a new owner key when the old one is lost. It needs the record key and database on
// this computer, so it gives no access that the person running it does not already have.
import {existsSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {openStore} from './store.js';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);
const choice=/^\d+$/.test(args.at(-1)??'')?Number(args.pop()):null;
const dir=resolve(args[0]||process.env.LIFELOG_DATA||join(root,'.private'));

function describe(state){
  const latest=state.entries.map(row=>row.recordedAt??row.at).sort().at(-1);
  return state.profiles.map(profile=>profile.name).join(', ')+' ('+state.entries.length+' entries, last '+(latest?.slice(0,10)??'never')+')';
}

function recover(){
  if(!existsSync(join(dir,'family.sqlite')))throw Error('No LifeLog workspace was found in '+dir);
  const store=openStore(dir);
  try{
    const families=store.db.prepare('SELECT id FROM family ORDER BY rowid').all().map(({id})=>{
      try{return {id,label:describe(store.data(id))};}
      catch{return {id,label:'Records are damaged and cannot be opened',damaged:true};}
    });
    if(choice===null){
      console.log('Families stored in '+dir+':\n');
      families.forEach(({label},index)=>console.log('  '+(index+1)+'. '+label));
      console.log('\nRun this again with a number at the end to replace that family’s owner key.\nIts old owner key and signed-in owner devices will stop working.');
      return;
    }
    const family=families[choice-1];
    if(!family||family.damaged)throw Error('Choose a family number from the list.');
    console.log('Owner key: '+store.recoverOwnerKey(family.id)+'\n\nKeep it in a password manager. It is not shown again.');
  }finally{store.db.close();}
}

try{recover();}
catch(error){console.error(error.message);process.exitCode=1;}
