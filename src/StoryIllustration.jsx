import React,{useState} from 'react';
import {RotateCcw} from 'lucide-react';

const scenes={
  'frog-leaf':[0,0,'A green frog on a leaf above a rain-speckled puddle','rain'],
  'frog-snail':[1,0,'A frog looks up at a snail on a reed','rain'],
  'frog-sunset':[2,0,'The frog and snail watch a pink sunset together','glow'],
  'keeper-lamp':[0,1,'A little brass keeper examines the lighthouse lamp','glow'],
  'keeper-reflector':[1,1,'Cora lifts a copper reflector while a gull looks on','glow'],
  'keeper-beam':[2,1,'The lighthouse beams over the violet sea','beam'],
  'quoll-bank':[0,2,'A spotted quoll finds a red paper boat in the creek','rain'],
  'quoll-bridge':[1,2,'The paper boat floats beneath a bridge of ferns','rain'],
  'quoll-pool':[2,2,'A quoll and blue wren watch a paper boat in a golden pool','glow'],
};
const covers={
  'little-puddle':[0,0,'A sparrow beside a puddle and a pair of rain boots','rain'],
  'koala-hum':[1,0,'Two koalas hug on a branch at dusk','glow'],
  'garden-post':[2,0,'An envelope beside a tall sunflower and a bee','glow'],
  'sandcastle-window':[0,1,'A seashell-studded sandcastle on the beach','rain'],
  'wren-library':[1,1,'A warmly lit little library tucked behind hydrangeas','glow'],
  'moth-lantern':[2,1,'A round paper lantern glows on the steps beneath the stars','glow'],
};
// Centres and feather radii are percentages of the square scene.
const figures={
  'frog-leaf':[[44,46,39,33,'hop'],[67,37,15,15,'wave']],
  'frog-snail':[[31,59,31,33,'hop'],[75,19,24,19,'nod']],
  'frog-sunset':[[31,61,27,30,'breathe'],[64,67,22,19,'nod']],
  'keeper-lamp':[[32,60,27,33,'nod']],
  'keeper-reflector':[[34,57,33,37,'nod'],[82,69,17,18,'nod']],
  'keeper-beam':[[80,42,14,15,'wave']],
  'quoll-bank':[[26,52,32,32,'nod'],[54,75,28,15,'float']],
  'quoll-bridge':[[36,53,35,23,'nod'],[71,66,24,13,'float']],
  'quoll-pool':[[32,71,28,30,'breathe'],[49,75,18,20,'nod'],[75,46,17,12,'float']],
  'little-puddle':[[22,62,30,28,'nod']],
  'koala-hum':[[52,46,43,41,'breathe']],
  'garden-post':[[78,28,14,13,'float']],
};
const assetRoot=import.meta.env.BASE_URL+'storybooks/';

export default function StoryIllustration({book,scene,thumbnail=false}){
  const [replay,setReplay]=useState(0);
  const illustration=scenes[scene]||covers[book.id];
  if(!illustration)return <span className="story-book-art" aria-hidden="true">{book.art}</span>;

  const [column,row,description,motion]=illustration;
  const rows=scenes[scene]?3:2;
  const source=rows===3?'new-scenes.jpg':'legacy-covers.jpg';
  const artUrl=new URL(assetRoot+source,document.baseURI);
  const style={
    '--story-art':`url("${artUrl.href}")`,
    '--story-art-size':`300% ${rows*100}%`,
    '--story-art-position':`${column*50}% ${row*100/(rows-1)}%`,
  };
  if(thumbnail)return <span className="story-book-art story-cover-art" style={style} aria-hidden="true"/>;
  return <figure className="story-scene" style={style} data-scene-motion={motion}>
    <span className="story-scene-frame" key={replay}>
      <span className="story-scene-picture" role="img" aria-label={description}/>
      {figures[scene||book.id]?.map(([x,y,width,height,gesture],index)=>
        <span key={index} className="story-scene-figure" data-gesture={gesture} aria-hidden="true"
          style={{'--figure-centre':`${x}% ${y}%`,'--figure-mask':`${width}% ${height}%`,'--figure-delay':`${index*.24}s`}}/>
      )}
    </span>
    <button type="button" className="story-scene-replay" aria-label="Replay illustration animation"
      onClick={()=>setReplay(current=>current+1)}><RotateCcw size={17}/></button>
  </figure>;
}
