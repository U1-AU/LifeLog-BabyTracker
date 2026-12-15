export const avatars = [
  ['bear','Bear','🐻'], ['rabbit','Rabbit','🐰'], ['fox','Fox','🦊'], ['koala','Koala','🐨'], ['panda','Panda','🐼'],
  ['cat','Cat','🐱'], ['puppy','Puppy','🐶'], ['deer','Deer','🦌'], ['owl','Owl','🦉'], ['penguin','Penguin','🐧'],
  ['chick','Chick','🐥'], ['duck','Duck','🦆'], ['whale','Whale','🐳'], ['turtle','Turtle','🐢'], ['butterfly','Butterfly','🦋'],
  ['star','Star','⭐'], ['moon','Moon','🌙'], ['sun','Sun','☀️'], ['rainbow','Rainbow','🌈'], ['planet','Planet','🪐'],
  ['flower','Flower','🌷'], ['leaf','Leaf','🌿'], ['berry','Berry','🍓'], ['peach','Peach','🍑'], ['cloud','Cloud','☁️'],
].map(([id,label,icon],index)=>({id,label,icon,colour:['violet','peach','rose','mint','blue'][index%5]}));
