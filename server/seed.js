import {randomUUID} from 'node:crypto';
import {DAY,localDay,shiftDay} from '../src/domain.js';
export const demoOwner='Alex Bennett';
export const demoCaregivers=[
 {name:'Morgan Bennett',role:'editor'},
 {name:'River Vale',role:'viewer'},
];
export function seed(now=Date.now()){
 const today=localDay(now), baby={id:randomUUID(),name:'Hazel Bennett',kind:'born',date:shiftDay(today,-7),colour:'lavender'}, bump={id:randomUUID(),name:'Baby Bennett',kind:'pregnancy',date:shiftDay(today,112),colour:'peach'};
 const entries=[]; const add=(p,type,value,detail,time,extra={})=>entries.push({id:randomUUID(),profile:p.id,type,value,detail,at:new Date(time).toISOString(),by:demoOwner,...extra});
 let dayStart=now;while(localDay(dayStart-60000)===today)dayStart-=60000;
 const end=Math.max(dayStart,Math.floor((now-120000)/60000)*60000), span=Math.max(0,end-dayStart);
 [[.97,'feed',45,'Expressed milk'],[.88,'nappy',null,'Wet nappy'],[.76,'sleep',95,'Afternoon nap',{sleepKind:'nap'}],[.65,'feed',45,'Formula'],[.55,'milestone',null,'First family walk'],[.44,'nappy',null,'Wet nappy'],[.32,'feed',40,'Expressed milk'],[.24,'nappy',null,'Mixed nappy'],[.19,'sleep',90,'Morning nap',{sleepKind:'nap'}],[.1,'feed',40,'Expressed milk']].forEach(([f,t,v,d,x])=>add(baby,t,v,d,dayStart+Math.floor((span*f)/60000)*60000,x));
 for(let i=0;i<7;i++){let at=now-(7-i)*DAY;add(baby,'weight',[3.42,3.37,3.34,3.36,3.38,3.4,3.42][i],'Care visit',at);add(baby,'height',[50,50,50,50,50,50.2,50.2][i],'Care visit',at);}
 add(baby,'note',null,'Questions for the next family health visit',now-2*DAY);
 add(bump,'note',null,'Packed the appointment folder',now-DAY);
 const reminders=[['Evening bottle','Feeding',60,'none'],['Bedtime routine','Sleep',45,'daily'],['Child health check','Appointment',1440,'none']].map(([title,category,m,repeat])=>({id:randomUUID(),profile:baby.id,title,category,due:new Date(now+m*60000).toISOString(),repeat,done:false,assignee:demoOwner}));
 return {profiles:[baby,bump],entries,reminders};
}
