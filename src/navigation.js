import {
  Bell, BookOpen, CalendarDays, ChartNoAxesCombined, Clock3, FileText, Layers3, Settings2,
  Heart, LayoutDashboard, Milk, MoonStar, Orbit, ShieldCheck,
  ShoppingBag, Smartphone, Sparkles, Star, Palette, UsersRound, Watch,
} from 'lucide-react';

export const navigation = [
  {
    label: 'Daily care',
    pages: [
      {id:'Overview', title:'Today', icon:LayoutDashboard, action:'entry'},
      {id:'Daily log', title:'Care timeline', icon:BookOpen, description:'A lifetime of little moments and care records.', action:'entry', mood:'clinical'},
      {id:'Growth & profile', title:'Growth & insights', icon:ChartNoAxesCombined, description:'Follow measurements and development over time.', action:'entry', mood:'market'},
      {id:'Care planner', icon:CalendarDays, description:'Coordinate reminders, appointments and everyday care.', action:'reminder', mood:'clinical'},

    ],
  },
  {
    label: 'Studios',
    disclosure: true, icon:Layers3,
    pages: [
      {id:'Feeding lab', icon:Milk, description:'Scan labels and review feeding records.', mood:'clay'},
      {id:'Sleep tracker', title:'Sleep Studio', icon:Clock3, description:'Time naps and see the week’s logged sleep.', mood:'night'},
      {id:'Sleep sounds', icon:MoonStar, description:'White noise, gentle rain and a lullaby with a sleep timer.', mood:'night', railParent:'Sleep tracker'},
      {id:'Storybooks', icon:BookOpen, description:'Read original short, medium and long bedtime books.', mood:'night', railParent:'Sleep tracker'},
      {id:'Pregnancy studio', title:'Pregnancy Studio', icon:Orbit, description:'Explore development and keep a pregnancy journal.', action:'entry', mood:'clay'},
      {id:'Baby catalogue', icon:ShoppingBag, description:'Compare prices across Australian stores.', mood:'market'},
    ],
  },
  {
    label: 'Family resources',
    disclosure: true, icon:Heart,
    pages: [
      {id:'Health visits', icon:Heart, description:'Schedule appointments and record visits and immunisations.', mood:'clinical'},
      {id:'Health reports', icon:FileText, description:'Prepare a summary for your next care visit.', mood:'clinical'},
      {id:'Family achievements', icon:Star, description:'Celebrate favourite moments and family care habits.', mood:'assistant'},
      {id:'LifeLog assistant', icon:Sparkles, description:'Review care records and find parenting support.', mood:'assistant'},
    ],
  },
  {
    label: 'Workspace settings',
    disclosure: true, icon:Settings2,
    pages: [
      {id:'Care team', icon:UsersRound, description:'Manage who can view and contribute to family care.', mood:'privacy'},
      {id:'Connected devices', icon:Watch, description:'Manage access to family device services.', mood:'privacy'},
      {id:'Privacy & access', icon:ShieldCheck, description:'Manage your local workspace and access key.', mood:'privacy'},
      {id:'Appearance', icon:Palette, description:'Choose the theme and motion settings.', mood:'privacy'},
      {id:'iPhone & Android sim', title:'iPhone & Android simulator', preview:true, icon:Smartphone, description:'Preview and interact with LifeLog live on iPhone, Android and iPad.', mood:'privacy'},
    ],
  },
];

const routes=new Map(navigation.flatMap(group=>group.pages.map(page=>[
  page.id,{...page,section:group.label},
])));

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
