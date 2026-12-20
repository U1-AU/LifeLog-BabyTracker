import React,{useId} from 'react';
import './scenes.css';

const colours={
  aurora:['#4433ae','#ac71fa','#ffb6b6'],
  moonrise:['#161453','#494bcc','#ec91eb'],
  tideline:['#06789e','#30d5cf','#ffeea2'],
  nursery:['#a96ece','#ff92ad','#ffdc9f'],
};

function Landscape({kind}){
  const id=useId();
  const [sky,middle,horizon]=colours[kind];
  return <svg className={'land land-'+kind} viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id={id} x2="0" y2="1"><stop stopColor={sky}/><stop offset=".65" stopColor={middle}/><stop offset="1" stopColor={horizon}/></linearGradient>
      <linearGradient id={id+'a'} x2="1" y2=".5"><stop stopColor="#ffe4b7"/><stop offset=".5" stopColor="#f0bdff"/><stop offset="1" stopColor="#75ffdf"/></linearGradient>
      <radialGradient id={id+'b'} cx=".32" cy=".28" r=".76"><stop stopColor="#fff9e2"/><stop offset=".57" stopColor="#ffc4dd"/><stop offset="1" stopColor="#8565bd"/></radialGradient>
    </defs>
    <rect width="400" height="180" fill={`url(#${id})`}/>
    {Array.from({length:42},(_,i)=><circle key={i} cx={(i*167)%399} cy={(i*i*17+8)%134} r={i%4?.8:1.7} fill="white" opacity=".65"/>)}
    {[ [87,51,5],[162,28,3],[330,41,6],[315,91,3],[52,89,4] ].map(([x,y,r])=>
      <g key={x} transform={`translate(${x} ${y}) scale(${r/5})`}>
        <path className="glint" style={{animationDelay:-(x%5)+'s'}} d="M0 -7Q1 -1 5 0Q1 1 0 7Q-1 1 -5 0Q-1 -1 0 -7" fill="#fff5cc"/>
      </g>)}
    {kind==='aurora'&&<>
      <circle cx="263" cy="67" r="31" fill="#fff3ba"/>
      <circle cx="263" cy="67" r="39" fill="#ffe7ab" opacity=".18"/>
      <g className="veil" stroke={`url(#${id}a)`} fill="none">
        {Array.from({length:30},(_,i)=><path key={i} d={`M-60 ${90+i} Q50 ${-40+i*3} 158 ${66+i} T320 ${41+i*2} T460 ${75+i}`} opacity={.7-i*.02}/>)}
      </g>
      <path d="M0 145L58 112L83 125L139 77L214 139L272 108L321 131L400 85V180H0Z" fill="#695496"/>
      <path d="M94 116L139 77L175 107L143 91L132 104L130 95Z" fill="#f7cff7"/>
      <path d="M0 117Q110 180 208 148T400 133V180H0" fill="#44366e"/>
      <path d="M0 166Q130 135 214 167T400 143V180H0" fill="#241f49"/>
    </>}
    {kind==='moonrise'&&<g transform="translate(236 88) rotate(-19)">
      {[66,88,114,145].map(r=><ellipse key={r} rx={r} ry={r*.42} fill="none" stroke="#dfd1ff" opacity=".37"/>)}
      <circle r="52" fill={`url(#${id}b)`}/>
      <path d="M-51 -12Q-10 9 51 -12M-41 -30Q0 -11 41 -30" fill="none" stroke="#fff5e8" opacity=".42" strokeWidth="5"/>
      <path d="M-113 0A113 46 0 0 0 113 0" fill="none" stroke="#ffefd4" strokeWidth="3"/>
      <g className="satellite"><circle cx="76" r="8" fill="#8bf1ed"/><circle cx="-76" r="4" fill="#ffd3aa"/></g>
    </g>}
    {kind==='tideline'&&<>
      <circle cx="260" cy="84" r="48" fill="#fff2c8"/>
      <path d="M171 52q9 -4 15 5q1 -9 11 -10M143 69q7 -2 12 4q1 -7 9 -8" stroke="white" strokeWidth="2" fill="none"/>
      <path d="M214 91V46L181 90H214M218 58V91H238Z" fill="#fff6e2"/>
      <path d="M176 94H243L230 110H190Z" fill="#f46d6c"/>
      {['#a0f5df','#489db0','#256584','#153f60'].map((fill,i)=><g key={fill} transform={`translate(0 ${97+i*18})`}>
        <path className="surf" style={{animationDelay:-i*2+'s'}} d="M-120 0Q-65 -21 0 0T120 0T240 0T360 0T480 0T600 0V110H-120Z" fill={fill} stroke="#cffafa" strokeWidth="1.3"/>
      </g>)}
    </>}
    {kind==='nursery'&&<>
      <g className="balloon">
        <path d="M199 36C217 -4 287 14 274 56Q270 72 246 97H224Q185 56 199 36Z" fill="#ffe0aa"/>
        <path d="M235 14Q196 30 229 97H241Q277 33 235 14" fill="#fff8e7"/>
        <path d="M224 97L229 109H242L246 97" stroke="#fce4d6" fill="none"/>
        <g fill="#ac613f"><circle cx="227" cy="96" r="4"/><circle cx="243" cy="96" r="4"/><circle cx="235" cy="102" r="10"/></g>
        <g fill="#48273b"><circle cx="231" cy="101" r="1.4"/><circle cx="239" cy="101" r="1.4"/><ellipse cx="235" cy="105" rx="2" ry="1.4"/></g>
        <rect x="225" y="108" width="20" height="15" rx="4" fill="#9d4d63"/>
        <path d="M235 120q-10 -8 0 -6q9 -3 0 6" fill="#ffd9af"/>
      </g>
      <path d="M0 130Q36 67 83 125Q134 67 163 143Q192 128 220 156Q252 115 297 138Q327 65 380 107L400 100V180H0" fill="#ffdfda"/>
      <path d="M0 173Q78 118 130 162Q176 146 201 180Q262 142 309 163Q353 101 400 142V180H0" fill="#fff5e6"/>
    </>}
  </svg>;
}

export default function Scene({palette}){
  return <span className="life-scene" aria-hidden="true">{palette?<Landscape kind={palette}/>:Object.keys(colours).map(kind=><Landscape key={kind} kind={kind}/>)}</span>;
}
