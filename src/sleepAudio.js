export function createLoop(context, track) {
  const rate = context.sampleRate;
  const seconds = track === 'lullaby' ? 12 : track === 'breath' ? 19 : track === 'heartbeat' ? 8*60/68 : 6;
  const buffer = context.createBuffer(1, Math.round(seconds * rate), rate);
  const samples = buffer.getChannelData(0);
  if (track === 'breath') {
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate;
      const cyclePos = t % 19;
      const env = cyclePos < 4
        ? (cyclePos / 4)
        : cyclePos < 11
          ? 1
          : Math.max(0, 1 - (cyclePos - 11) / 8);
      const tone = Math.sin(2 * Math.PI * 174 * t) * .35 + Math.sin(2 * Math.PI * 261 * t) * .22 + Math.sin(2 * Math.PI * 348 * t) * .12;
      samples[i] = tone * (.25 + .65 * env) * .45;
    }
  } else if (track === 'lullaby') {
    const notes = [60, 64, 67, 69, 67, 64, 62, 64, 65, 69, 65, 60];
    notes.forEach((note, index) => {
      const hz = 440 * 2 ** ((note - 69) / 12);
      for (let i = 0; i < rate; i++) {
        const t = i / rate;
        const phase = 2 * Math.PI * hz * t;
        const envelope = Math.min(t * 32, 1) * Math.exp(-5 * t) * Math.min((1 - t) * 18, 1);
        samples[index * rate + i] = (Math.sin(phase) + .17 * Math.sin(phase * 2)) * envelope * .46;
      }
    });
  } else if (track === 'heartbeat') {
    let warmFloor = 0;
    const beatSamples = samples.length / 8;
    for (let i = 0; i < samples.length; i++) {
      const n = Math.random() * 2 - 1;
      warmFloor = .975 * warmFloor + .025 * n;
      const inBeat = (i % beatSamples) / rate;
      const lub = Math.exp(-Math.pow((inBeat - .09) / .035, 2)) * Math.sin(2 * Math.PI * 116 * inBeat) * .55;
      const dub = Math.exp(-Math.pow((inBeat - .27) / .028, 2)) * Math.sin(2 * Math.PI * 146 * inBeat) * .38;
      samples[i] = warmFloor * .25 + (lub + dub) * (.7 + .3*Math.cos(2*Math.PI*116*inBeat));
    }
  } else {
    let smooth = 0, brown = 0;
    for (let i = 0; i < samples.length; i++) {
      const noise = Math.random() * 2 - 1;
      smooth = .91 * smooth + .09 * noise;
      brown = .982 * brown + .018 * noise;
      const cycle = i / samples.length;
      if (track === 'white') {
        samples[i] = noise * .48;
      } else if (track === 'pink') {
        samples[i] = (smooth * 1.15 + noise * .14) * .46;
      } else if (track === 'brown') {
        samples[i] = brown * 4.1 * .46;
      } else if (track === 'forest') {
        const breeze = .48 + .52 * (.5 - .5 * Math.cos(2 * Math.PI * cycle * 2));
        samples[i] = (smooth * .95 + brown * 1.2) * breeze * .42;
      } else if (track === 'shush') {
        samples[i] = (brown * 3.4 + smooth * .22) * .42;
      } else if (track === 'ocean') {
        const swell = .42 + .58 * (.5 - .5 * Math.cos(2 * Math.PI * cycle));
        samples[i] = (brown * 2.2 + smooth * .48) * swell * .48;
      } else {
        const ripple = .83 + .17 * Math.sin(2 * Math.PI * cycle);
        samples[i] = (smooth * .81 + noise * .09) * ripple;
      }
    }
  }
  // Match perceived starting levels more closely while retaining peak headroom.
  let power=0,peak=0;
  const edge=Math.round(rate*.008);
  for(let i=0;i<samples.length;i++){
    samples[i]*=Math.min(1,i/edge,(samples.length-1-i)/edge);
    power+=samples[i]**2;
    peak=Math.max(peak,Math.abs(samples[i]));
  }
  if(!power||!Number.isFinite(power))throw Error('Silent buffer');
  const scale=Math.min(.8/peak,.12/Math.sqrt(power/samples.length));
  for(let i=0;i<samples.length;i++)samples[i]*=scale;
  return buffer;
}


export function connectTrack(context,id,output,level){
  const source=context.createBufferSource();
  source.buffer=createLoop(context,id);
  source.loop=true;
  const gain=context.createGain();
  gain.gain.value=level;
  source.connect(gain);
  gain.connect(output);
  return {source,gain};
}

// Keep the initial mix quiet and limit the combined output.
export const volumeGain=value=>.42*Math.pow(value/100,.72);
