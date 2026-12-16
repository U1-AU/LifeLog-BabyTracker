import {
  Bell, BookOpen, CalendarDays, ChartNoAxesCombined, Clock3, FileText,
  Heart, LayoutDashboard, Milk, MoonStar, Orbit, ShieldCheck,
  ShoppingBag, Smartphone, Sparkles, UsersRound, Watch,
} from 'lucide-react';

export const navigation = [
  {
    label: 'Workspace',
    pages: [
      {id:'Overview', title:'Today', icon:LayoutDashboard, action:'entry'},
      {id:'Daily log', title:'Care timeline', icon:BookOpen, description:'A lifetime of little moments and care records.', action:'entry'},
      {id:'Growth & profile', title:'Growth & insights', icon:ChartNoAxesCombined, description:'Follow measurements and development over time.', action:'entry'},
      {id:'Care planner', icon:CalendarDays, description:'Coordinate reminders, appointments and everyday care.', action:'reminder'},
      {id:'Health visits', icon:Heart, description:'Schedule appointments and record visits and immunisations.'},
    ],
  },
  {
    label: 'Family tools',
    pages: [
      {id:'Feeding lab', icon:Milk, description:'Identify products and track feeding nutrition.'},
      {id:'Sleep tracker', title:'Sleep Studio', icon:Clock3, description:'Time naps and see the week’s logged sleep.'},
      {id:'Sleep sounds', icon:MoonStar, description:'White noise, gentle rain and a lullaby with a sleep timer.'},
      {id:'Baby catalogue', icon:ShoppingBag, description:'Check real product prices across Australian stores.'},
      {id:'Connected devices', icon:Watch, description:'Manage access to family device services.'},
      {id:'Pregnancy studio', title:'Pregnancy Studio', icon:Orbit, description:'Explore development and keep a pregnancy journal.', action:'entry'},
      {id:'LifeLog assistant', icon:Sparkles, description:'A private space for parenting questions and support.', action:'entry'},
      {id:'Health reports', icon:FileText, description:'Prepare a summary for your next care visit.', action:'entry'},
      {id:'Care team', icon:UsersRound, description:'Manage who can view and contribute to family care.', action:'entry'},
    ],
  },
  {
    label: 'Device previews',
    pages: [
      {id:'iPhone & Android sim', title:'iPhone & Android simulator', icon:Smartphone, description:'Preview and interact with LifeLog live on iPhone, Android and iPad.'},
    ],
  },
];

const privacy={id:'Privacy & access',icon:ShieldCheck,description:'Manage your local workspace and access key.',action:'entry'};
const routes=new Map([...navigation.flatMap(group=>group.pages),privacy].map(page=>[page.id,page]));

export function pageFor(id){
  return routes.get(id)||routes.get('Overview');
}

export function pageFromHash(hash){
  try {
    return pageFor(decodeURIComponent(hash.slice(1))).id;
  } catch {
    return 'Overview';
  }
}

export const mobileDestinations = [
  {id:'Overview', label:'Today', icon:LayoutDashboard},
  {id:'Daily log', label:'Timeline', icon:BookOpen},
  {id:'Care planner', label:'Plan', icon:Bell},
  {id:'Growth & profile', label:'Insights', icon:ChartNoAxesCombined},
];
