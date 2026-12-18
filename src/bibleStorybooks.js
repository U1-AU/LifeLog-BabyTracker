const retellings = [
  {
    id:'stars',
    title:'Creation & the Quiet Stars',
    theme:'Psalm 8 · Gentle evening rest',
    text:'As evening softly paints the sky in deep indigo and silver, bright little stars wake one by one. Every leaf, every tiny bird in its nest, and every sleepy little one rests safely beneath the quiet sky God made for peace and calm.'
  },
  {
    id:'ark',
    title:'Noah’s Cozy Floating Ark',
    theme:'Genesis 7–8 · Safe through the rain',
    text:'Outside the warm wooden ark, gentle rain falls pit-a-pat on the water. Inside, thick straw beds keep every lamb, bunny, and bear cub dry, snug, and warm until the morning rainbow shines.'
  },
  {
    id:'shepherd',
    title:'Beside Still Green Waters',
    theme:'Psalm 23 · Resting in safety',
    text:'Through soft sunlit meadows, a kind shepherd leads each little lamb to quiet, sparkling waters that barely ripple. Here everything is calm, gentle, and watched over through the night.'
  },
  {
    id:'manger',
    title:'The Quiet Bethlehem Night',
    theme:'Luke 2 · Peaceful night glow',
    text:'Under one silver star shining softly over Bethlehem, tiny baby Jesus rests wrapped snugly in warm cloth inside a quiet manger, lulled to sleep by soft night breezes and gentle lullabies.'
  },
  {
    id:'samuel',
    title:'Little Samuel’s Lantern Rest',
    theme:'1 Samuel 3 · Calm listening heart',
    text:'With a warm golden oil lamp glowing quietly beside his blanket, young Samuel curls up softly for sleep, knowing he is cared for and listened to with love every moment of the night.'
  }
];

export const bibleStorybooks=retellings.map((story,index)=>({
  id:story.id,
  title:story.title,
  length:'Short',
  art:['⭐','🕊️','🐑','🌟','🕯️'][index],
  colour:['dusk','rain','leaf','sun','plum'][index],
  blurb:story.theme,
  chapters:[{title:story.title,text:story.text}],
}));
