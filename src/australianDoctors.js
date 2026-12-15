export const DOCTOR_ROLES = [
  'GP (General Practitioner)',
  'Paediatrician',
  'Obstetrician / Midwife',
  'Maternal & Child Health Nurse',
  'Immunisation Clinic',
  'Lactation Consultant',
  'Children’s Hospital / Specialist',
  'Helpline / Telehealth',
];

const c = (id, name, role, clinic, suburb, state, phone, website, keywords = '') => ({
  id,
  name,
  role,
  clinic,
  suburb,
  state,
  phone,
  website,
  keywords,
});

export const AUSTRALIAN_CLINICS = [
  c(
    'rch-melbourne',
    'The Royal Children’s Hospital Melbourne',
    'Children’s Hospital / Specialist',
    'The Royal Children’s Hospital (Parkville)',
    'Parkville VIC 3052',
    'VIC',
    '03 9345 5522',
    'https://www.rch.org.au/',
    'rch parkville melbourne paediatric emergency specialist hospital vic',
  ),
  c(
    'thewomens-melbourne',
    'The Royal Women’s Hospital Melbourne',
    'Obstetrician / Midwife',
    'The Royal Women’s Hospital',
    'Parkville VIC 3052',
    'VIC',
    '03 8345 2000',
    'https://www.thewomens.org.au/',
    'womens maternity pregnancy antenatal midwife obstetrician parkville vic',
  ),
  c(
    'monash-children',
    'Monash Children’s Hospital',
    'Children’s Hospital / Specialist',
    'Monash Medical Centre · Clayton',
    'Clayton VIC 3168',
    'VIC',
    '03 8572 3000',
    'https://monashchildrenshospital.org/',
    'monash childrens paediatric maternity clayton vic',
  ),
  c(
    'vic-mch-line',
    'Victorian Maternal & Child Health Line',
    'Maternal & Child Health Nurse',
    '24/7 Maternal & Child Health Advice',
    'Victoria',
    'VIC',
    '13 22 29',
    'https://www.betterhealth.vic.gov.au/health/serviceprofiles/maternal-and-child-health-line',
    'mch nurse maternal child health 132229 victoria melbourne',
  ),
  c(
    'sydney-childrens-randwick',
    'Sydney Children’s Hospital, Randwick',
    'Children’s Hospital / Specialist',
    'Sydney Children’s Hospitals Network',
    'Randwick NSW 2031',
    'NSW',
    '02 9382 1111',
    'https://www.schn.health.nsw.gov.au/',
    'schn randwick sydney childrens hospital paediatric nsw',
  ),
  c(
    'childrens-westmead',
    'The Children’s Hospital at Westmead',
    'Children’s Hospital / Specialist',
    'Sydney Children’s Hospitals Network',
    'Westmead NSW 2145',
    'NSW',
    '02 9845 0000',
    'https://www.schn.health.nsw.gov.au/',
    'westmead parramatta childrens hospital paediatric nsw',
  ),
  c(
    'rpa-women-babies',
    'RPA Women and Babies & Tresillian',
    'Obstetrician / Midwife',
    'Royal Prince Alfred Hospital',
    'Camperdown NSW 2050',
    'NSW',
    '02 9515 6111',
    'https://www.slhd.nsw.gov.au/rpa/',
    'rpa maternity midwife antenatal tresillian nsw sydney',
  ),
  c(
    'tresillian-line',
    'Tresillian Parent’s Help Line',
    'Maternal & Child Health Nurse',
    'Tresillian Family Care Centres',
    'New South Wales & ACT',
    'NSW',
    '1300 272 736',
    'https://www.tresillian.org.au/',
    'tresillian sleep settling maternal nurse feeding nsw act',
  ),
  c(
    'karitane-care',
    'Karitane Careline',
    'Maternal & Child Health Nurse',
    'Karitane Early Parenting Support',
    'Carramar NSW 2163',
    'NSW',
    '1300 227 464',
    'https://karitane.com.au/',
    'karitane parenting nurse sleep settling carramar nsw',
  ),
  c(
    'qch-brisbane',
    'Queensland Children’s Hospital',
    'Children’s Hospital / Specialist',
    'Children’s Health Queensland',
    'South Brisbane QLD 4101',
    'QLD',
    '07 3068 1111',
    'https://www.childrens.health.qld.gov.au/',
    'qch brisbane queensland childrens hospital paediatric qld',
  ),
  c(
    'mater-mothers-brisbane',
    'Mater Mothers’ Hospital Brisbane',
    'Obstetrician / Midwife',
    'Mater Mothers South Brisbane',
    'South Brisbane QLD 4101',
    'QLD',
    '07 3163 1918',
    'https://www.matermothers.org.au/',
    'mater mothers maternity midwife pregnancy brisbane qld',
  ),
  c(
    'pch-perth',
    'Perth Children’s Hospital',
    'Children’s Hospital / Specialist',
    'Child and Adolescent Health Service',
    'Nedlands WA 6009',
    'WA',
    '08 6456 2222',
    'https://pch.health.wa.gov.au/',
    'pch perth childrens hospital nedlands wa paediatric',
  ),
  c(
    'kemh-perth',
    'King Edward Memorial Hospital',
    'Obstetrician / Midwife',
    'Women and Newborn Health Service',
    'Subiaco WA 6008',
    'WA',
    '08 6458 2222',
    'https://www.kemh.health.wa.gov.au/',
    'kemh maternity antenatal pregnancy midwife subiaco perth wa',
  ),
  c(
    'wch-adelaide',
    'Women’s and Children’s Hospital Adelaide',
    'Children’s Hospital / Specialist',
    'Women’s and Children’s Health Network',
    'North Adelaide SA 5006',
    'SA',
    '08 8161 7000',
    'https://www.wch.sa.gov.au/',
    'wch adelaide south australia maternity childrens paediatric sa',
  ),
  c(
    'canberra-centenary',
    'Centenary Hospital for Women and Children',
    'Obstetrician / Midwife',
    'Canberra Health Services',
    'Garran ACT 2605',
    'ACT',
    '02 5124 0000',
    'https://www.canberrahealthservices.act.gov.au/',
    'canberra hospital centenary maternity childrens act',
  ),
  c(
    'rhh-hobart',
    'Royal Hobart Hospital · Paediatrics & Maternity',
    'Children’s Hospital / Specialist',
    'Tasmanian Health Service',
    'Hobart TAS 7000',
    'TAS',
    '03 6166 8308',
    'https://www.health.tas.gov.au/hospitals/royal-hobart-hospital',
    'hobart tasmania maternity childrens paediatric tas',
  ),
  c(
    'rdh-darwin',
    'Royal Darwin Hospital · Maternity & Child Health',
    'Children’s Hospital / Specialist',
    'NT Health',
    'Tiwi NT 0810',
    'NT',
    '08 8922 8888',
    'https://nt.gov.au/wellbeing/hospitals-health-services/royal-darwin-hospital',
    'darwin nt maternity childrens paediatric northern territory',
  ),
  c(
    'healthdirect-gp',
    'healthdirect 24-Hour Health Advice & GP Finder',
    'Helpline / Telehealth',
    'Registered Australian Nurses · 24/7',
    'Australia-wide',
    'AU',
    '1800 022 222',
    'https://www.healthdirect.gov.au/australian-health-services',
    'healthdirect nurse gp after hours doctor clinic telehealth',
  ),
  c(
    'pbb-helpline',
    'Pregnancy, Birth and Baby',
    'Maternal & Child Health Nurse',
    'Maternal Child Health Nurse & Counsellors',
    'Australia-wide · 7 am–midnight',
    'AU',
    '1800 882 436',
    'https://www.pregnancybirthbaby.org.au/',
    'pregnancy birth baby midwife nurse 1800 882 436',
  ),
  c(
    'aba-breastfeeding',
    'Australian Breastfeeding Association Helpline',
    'Lactation Consultant',
    'National Breastfeeding Helpline · 24/7',
    'Australia-wide',
    'AU',
    '1800 686 268',
    'https://www.breastfeeding.asn.au/',
    'aba breastfeeding lactation consultant feeding nurse 1800 686 268',
  ),
  c(
    'panda-perinatal',
    'PANDA National Perinatal Mental Health Helpline',
    'Helpline / Telehealth',
    'Perinatal Anxiety & Depression Australia',
    'Australia-wide',
    'AU',
    '1300 726 306',
    'https://www.panda.org.au/',
    'panda perinatal anxiety mental health support mum dad parent',
  ),
  c(
    'nip-immunisation-info',
    'National Immunisation Program Service Locator',
    'Immunisation Clinic',
    'Local Council & GP Vaccination Clinics',
    'Australia-wide',
    'AU',
    '1800 653 809',
    'https://www.health.gov.au/topics/immunisation/when-to-get-vaccinated/national-immunisation-program-schedule',
    'immunisation vaccine vaccination nip council gp clinic',
  ),
];

const norm = s =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’.-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export function searchAustralianClinics(query = '', {role = 'All', suburb = ''} = {}) {
  const combined = norm([query, suburb].filter(Boolean).join(' '));
  const tokens = combined ? combined.split(' ').filter(Boolean) : [];
  return AUSTRALIAN_CLINICS.filter(item => {
    if (role !== 'All' && item.role !== role) return false;
    if (!tokens.length) return true;
    const hay = norm([item.name, item.role, item.clinic, item.suburb, item.state, item.phone, item.keywords].join(' '));
    const compact = hay.replace(/\s+/g, '');
    return tokens.every(tok => hay.includes(tok) || compact.includes(tok));
  });
}

function publicDoctorQuery(query, suburb, fallback) {
  return [String(query || '').trim() || fallback, String(suburb || '').trim(), 'Australia']
    .filter(Boolean)
    .join(' ');
}

export function healthdirectFinderUrl(query = '', suburb = '') {
  const term = [String(query || '').trim(), String(suburb || '').trim()].filter(Boolean).join(' ');
  if (!term) return 'https://www.healthdirect.gov.au/australian-health-services';
  return 'https://www.google.com/search?' + new URLSearchParams({q: `${term} site:healthdirect.gov.au`});
}

export function hotdocSearchUrl(query = '', suburb = '') {
  const term = [String(query || '').trim(), String(suburb || '').trim()].filter(Boolean).join(' ');
  if (!term) return 'https://www.hotdoc.com.au/search?filters=specialty-general_practitioner';
  return 'https://www.google.com/search?' + new URLSearchParams({q: `${term} site:hotdoc.com.au`});
}

export function healthengineSearchUrl(query = '', suburb = '') {
  const term = [String(query || '').trim(), String(suburb || '').trim()].filter(Boolean).join(' ');
  if (!term) return 'https://healthengine.com.au/find/gp/Australia';
  return 'https://www.google.com/search?' + new URLSearchParams({q: `${term} site:healthengine.com.au`});
}

export function ahpraRegisterUrl() {
  return 'https://www.ahpra.gov.au/Registration/Registers-of-Practitioners.aspx';
}

export function clinicMapsSearchUrl(query = '', suburb = '') {
  return 'https://www.google.com/maps/search/?' + new URLSearchParams({
    api: '1',
    query: publicDoctorQuery(query, suburb, 'GP medical centre paediatrician'),
  });
}

export function clinicWebSearchUrl(query = '', suburb = '') {
  return 'https://www.google.com/search?' + new URLSearchParams({
    q: publicDoctorQuery(query, suburb, 'GP doctor medical clinic'),
  });
}
