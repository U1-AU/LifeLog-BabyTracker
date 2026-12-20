import {retailProducts} from './retail.js';

const f = (id, brand, name, stage, detail, image, keywords = '', refPrices = null) => ({
  id,
  brand,
  name,
  stage,
  detail,
  category: 'Formula',
  image,
  keywords,
  ...(refPrices ? {refPrices} : {}),
});

export const AUSTRALIAN_FORMULAS = [
  // Aptamil (Nutricia Australia)
  f('aptamil-gold-1', 'Aptamil', 'Aptamil Gold+ 1 Infant Formula', '1', '900 g · Stage 1 · birth to 6 months', 'aptamil-gold-1.jpg', 'nutricia gold plus newborn', {chemistwarehouse: 29.99, woolworths: 30.00, coles: 30.00}),
  f('aptamil-gold-2', 'Aptamil', 'Aptamil Gold+ 2 Follow-On Formula', '2', '900 g · Stage 2 · 6–12 months', 'aptamil-gold-1.jpg', 'nutricia gold plus follow on', {chemistwarehouse: 29.99, woolworths: 30.00, coles: 30.00}),
  f('aptamil-gold-3', 'Aptamil', 'Aptamil Gold+ 3 Toddler Milk Drink', '3', '900 g · Stage 3 · from 1 year', 'aptamil-gold-1.jpg', 'nutricia gold plus toddler', {chemistwarehouse: 28.99, woolworths: 29.15}),
  f('aptamil-gold-4', 'Aptamil', 'Aptamil Gold+ 4 Junior Milk Drink', '4', '900 g · Stage 4 · from 2 years', 'aptamil-gold-1.jpg', 'nutricia gold plus junior'),
  f('aptamil-profutura-1', 'Aptamil', 'Aptamil Profutura Synbiotic+ 1 Infant Formula', '1', '900 g · Stage 1 · birth to 6 months', 'aptamil-gold-1.jpg', 'profutura synbiotic premium', {chemistwarehouse: 39.99, coles: 40.00}),
  f('aptamil-profutura-2', 'Aptamil', 'Aptamil Profutura Synbiotic+ 2 Follow-On', '2', '900 g · Stage 2 · 6–12 months', 'aptamil-gold-1.jpg', 'profutura synbiotic', {chemistwarehouse: 39.99, coles: 40.00}),
  f('aptamil-profutura-3', 'Aptamil', 'Aptamil Profutura Synbiotic+ 3 Toddler', '3', '900 g · Stage 3 · from 1 year', 'aptamil-gold-1.jpg', 'profutura synbiotic', {chemistwarehouse: 46.99, woolworths: 47.30, coles: 47.30}),
  f('aptamil-essensis-1', 'Aptamil', 'Aptamil Essensis Organic A2 Protein Milk 1', '1', '900 g · Stage 1 · organic A2 beta-casein', 'aptamil-gold-1.jpg', 'essensis organic a2', {chemistwarehouse: 77.99}),
  f('aptamil-essensis-2', 'Aptamil', 'Aptamil Essensis Organic A2 Protein Milk 2', '2', '900 g · Stage 2 · 6–12 months', 'aptamil-gold-1.jpg', 'essensis organic a2', {chemistwarehouse: 77.99}),
  f('aptamil-essensis-3', 'Aptamil', 'Aptamil Essensis Organic A2 Protein Milk 3', '3', '900 g · Stage 3 · from 1 year', 'aptamil-gold-1.jpg', 'essensis organic a2', {chemistwarehouse: 77.99}),
  f('aptamil-sensitive', 'Aptamil', 'Aptamil Sensitive Partially Hydrolysed Infant Formula', 'specialty', '900 g · From birth · sensitive tummies', 'aptamil-gold-1.jpg', 'sensitive delicate tummy', {chemistwarehouse: 33.49, coles: 34.10}),
  f('aptamil-reflux', 'Aptamil', 'Aptamil Gold+ Reflux Infant Formula (AR)', 'specialty', '900 g · Thickened formula for regurgitation', 'aptamil-gold-1.jpg', 'reflux ar spit up', {chemistwarehouse: 33.49, coles: 34.10}),
  f('aptamil-colic', 'Aptamil', 'Aptamil Gold+ Colic & Constipation Infant Formula', 'specialty', '900 g · From birth · comfort blend', 'aptamil-gold-1.jpg', 'colic constipation comfort', {chemistwarehouse: 33.49}),
  f('aptamil-li', 'Aptamil', 'Aptamil Gold+ De-Lact Lactose Intolerance Formula', 'specialty', '900 g · Lactose-free infant formula', 'aptamil-gold-1.jpg', 'de lact lactose free intolerance', {chemistwarehouse: 33.49}),
  f('aptamil-allerpro-1', 'Aptamil', 'Aptamil Gold+ AllerPro Syneo 1 (0–6 Months)', 'specialty', '900 g · Extensively hydrolysed cows milk allergy', 'aptamil-gold-1.jpg', 'allerpro allergy cmpa syneo', {chemistwarehouse: 41.99}),
  f('aptamil-allerpro-2', 'Aptamil', 'Aptamil Gold+ AllerPro Syneo 2 (6–12 Months)', 'specialty', '900 g · Extensively hydrolysed follow-on', 'aptamil-gold-1.jpg', 'allerpro allergy cmpa syneo', {chemistwarehouse: 41.99}),
  f('aptamil-pepti-junior', 'Aptamil', 'Aptamil Gold+ Pepti-Junior Specialty Formula', 'specialty', '450 g · Extensively hydrolysed pharmacy formula', 'aptamil-gold-1.jpg', 'aptamil pepti junior allergy chemist warehouse'),
  f('aptamil-soy', 'Aptamil', 'Aptamil Gold+ Soy Infant Formula', 'specialty', '900 g · Plant-based soy infant formula', 'aptamil-gold-1.jpg', 'aptamil soy dairy free'),

  // a2 Milk Company Australia
  f('a2-platinum-1', 'a2 Platinum', 'a2 Platinum Premium Infant Formula Stage 1', '1', '900 g · Stage 1 · 0–6 months · only A2 protein', 'a2-platinum.svg', 'a2 milk platinum premium newborn stage 1', {chemistwarehouse: 42.99, woolworths: 43.00, coles: 43.00}),
  f('a2-platinum-2', 'a2 Platinum', 'a2 Platinum Premium Follow-On Formula Stage 2', '2', '900 g · Stage 2 · 6–12 months · only A2 protein', 'a2-platinum.svg', 'a2 milk platinum premium follow on', {chemistwarehouse: 42.99, woolworths: 43.00, coles: 43.00}),
  f('a2-platinum-3', 'a2 Platinum', 'a2 Platinum Premium Toddler Milk Drink Stage 3', '3', '900 g · Stage 3 · from 1 year', 'a2-platinum.svg', 'a2 milk platinum toddler', {chemistwarehouse: 42.99, woolworths: 43.00, coles: 43.00}),
  f('a2-platinum-4', 'a2 Platinum', 'a2 Platinum Premium Junior Milk Drink Stage 4', '4', '900 g · Stage 4 · from 3 years', 'a2-platinum.svg', 'a2 milk platinum junior', {coles: 43.00}),
  f('a2-gentle-gold-1', 'a2 Milk', 'a2 Gentle Gold Infant Formula Stage 1', '1', '800 g · Stage 1 · 0–6 months · A2 beta-casein', 'a2-platinum.svg', 'a2 milk gentle gold newborn', {chemistwarehouse: 29.49}),
  f('a2-gentle-gold-2', 'a2 Milk', 'a2 Gentle Gold Follow-On Formula Stage 2', '2', '800 g · Stage 2 · 6–12 months', 'a2-platinum.svg', 'a2 milk gentle gold follow on', {chemistwarehouse: 29.49}),

  // Nestlé NAN
  f('nan-comfort-1', 'Nestlé NAN', 'Nestlé NAN Comfort 1 Infant Formula', '1', '800 g · Stage 1 · L. reuteri probiotic', 'nan-comfort.jpg', 'nestle nan comfort stage 1 newborn', {chemistwarehouse: 21.49, woolworths: 21.00, coles: 21.00}),
  f('nan-comfort-2', 'Nestlé NAN', 'Nestlé NAN Comfort 2 Follow-On Formula', '2', '800 g · Stage 2 · 6–12 months', 'nan-comfort.jpg', 'nestle nan comfort stage 2', {chemistwarehouse: 21.49, woolworths: 21.00, coles: 21.00}),
  f('nan-comfort-3', 'Nestlé NAN', 'Nestlé NAN Comfort 3 Toddler Milk Drink', '3', '800 g · Stage 3 · from 1 year', 'nan-comfort.jpg', 'nestle nan comfort stage 3 toddler woolworths', {woolworths: 23.10}),
  f('nan-optipro-1', 'Nestlé NAN', 'Nestlé NAN OptiPro 1 Infant Formula', '1', '800 g · Stage 1 · 0–6 months', 'nan-comfort.jpg', 'nestle nan optipro stage 1', {chemistwarehouse: 29.49, woolworths: 25.00, coles: 29.00}),
  f('nan-optipro-2', 'Nestlé NAN', 'Nestlé NAN OptiPro 2 Follow-On Formula', '2', '800 g · Stage 2 · 6–12 months', 'nan-comfort.jpg', 'nestle nan optipro stage 2', {chemistwarehouse: 29.49, woolworths: 29.00, coles: 29.00}),
  f('nan-optipro-3', 'Nestlé NAN', 'Nestlé NAN OptiPro 3 Toddler Milk Drink', '3', '800 g · Stage 3 · from 1 year', 'nan-comfort.jpg', 'nestle nan optipro stage 3', {woolworths: 27.50}),
  f('nan-supremepro-1', 'Nestlé NAN', 'Nestlé NAN SupremePro 1 Infant Formula', '1', '800 g · Stage 1 · 5 HMO blend', 'nan-comfort.jpg', 'nestle nan supreme pro stage 1', {chemistwarehouse: 38.49, woolworths: 38.00, coles: 38.00}),
  f('nan-supremepro-2', 'Nestlé NAN', 'Nestlé NAN SupremePro 2 Follow-On Formula', '2', '800 g · Stage 2 · 6–12 months', 'nan-comfort.jpg', 'nestle nan supreme pro stage 2', {chemistwarehouse: 38.49, woolworths: 38.00, coles: 38.00}),
  f('nan-supremepro-3', 'Nestlé NAN', 'Nestlé NAN SupremePro 3 Toddler Milk Drink', '3', '800 g · Stage 3 · from 1 year', 'nan-comfort.jpg', 'nestle nan supreme pro stage 3', {chemistwarehouse: 32.49, woolworths: 33.00}),
  f('nan-a2-1', 'Nestlé NAN', 'Nestlé NAN A2 Infant Formula Stage 1', '1', '800 g · Stage 1 · A2 beta-casein milk', 'nan-comfort.jpg', 'nestle nan a2 stage 1'),
  f('nan-a2-2', 'Nestlé NAN', 'Nestlé NAN A2 Follow-On Formula Stage 2', '2', '800 g · Stage 2 · 6–12 months', 'nan-comfort.jpg', 'nestle nan a2 stage 2'),
  f('nan-sensitivepro-1', 'Nestlé NAN', 'Nestlé NAN SensitivePro Infant Formula', 'specialty', '800 g · Gentle easy-to-digest formula', 'nan-comfort.jpg', 'nestle nan sensitive pro sensilac coles', {coles: 35.00}),
  f('nan-expertpro-reflux', 'Nestlé NAN', 'Nestlé NAN ExpertPro Anti-Regurgitation Formula', 'specialty', '800 g · Thickened reflux support', 'nan-comfort.jpg', 'nestle nan expertpro reflux ar coles'),
  f('nan-expertpro-li', 'Nestlé NAN', 'Nestlé NAN ExpertPro Lactose Free Formula', 'specialty', '400 g · Lactose-free infant formula', 'nan-comfort.jpg', 'nestle nan expertpro lactose free coles'),
  f('nan-li-gold', 'Nestlé NAN', 'Nestlé NAN L.I. Gold Lactose Intolerance Formula', 'specialty', '400 g · Lactose-free special formula', 'nan-comfort.jpg', 'nestle nan li lactose free', {chemistwarehouse: 15.99}),
  f('nan-ar', 'Nestlé NAN', 'Nestlé NAN A.R. Anti-Regurgitation Formula', 'specialty', '800 g · Thickened reflux management', 'nan-comfort.jpg', 'nestle nan ar reflux spit up', {chemistwarehouse: 28.99}),

  // Karicare & Karicare Goat
  f('karicare-plus-1', 'Karicare', 'Karicare Plus 1 Infant Formula', '1', '900 g · Stage 1 · 0–6 months', 'karicare-plus-1.jpg', 'karicare stage 1 newborn gentle nutrition', {chemistwarehouse: 20.49, woolworths: 20.00, coles: 20.00}),
  f('karicare-plus-2', 'Karicare', 'Karicare Plus 2 Follow-On Formula', '2', '900 g · Stage 2 · 6–12 months', 'karicare-plus-1.jpg', 'karicare stage 2', {chemistwarehouse: 20.49, woolworths: 20.00, coles: 20.00}),
  f('karicare-plus-3', 'Karicare', 'Karicare+ Toddler Milk Drink Stage 3', '3', '900 g · Stage 3 · from 1 year', 'karicare-plus-1.jpg', 'karicare stage 3 toddler', {chemistwarehouse: 21.99, woolworths: 22.00}),
  f('karicare-plus-4', 'Karicare', 'Karicare+ Junior Milk Drink Stage 4', '4', '900 g · Stage 4 · from 2 years', 'karicare-plus-1.jpg', 'karicare stage 4 junior', {chemistwarehouse: 21.99}),
  f('karicare-goat-1', 'Karicare Goat', 'Karicare Goat Milk Infant Formula Stage 1', '1', '900 g · Stage 1 · whole goat milk', 'karicare-plus-1.jpg', 'karicare goat milk stage 1 newborn', {chemistwarehouse: 49.49, coles: 50.00}),
  f('karicare-goat-2', 'Karicare Goat', 'Karicare Goat Milk Follow-On Formula Stage 2', '2', '900 g · Stage 2 · 6–12 months', 'karicare-plus-1.jpg', 'karicare goat milk stage 2', {chemistwarehouse: 49.49, coles: 50.00}),
  f('karicare-goat-3', 'Karicare Goat', 'Karicare Goat Milk Toddler Drink Stage 3', '3', '900 g · Stage 3 · from 1 year', 'karicare-plus-1.jpg', 'karicare goat milk stage 3', {chemistwarehouse: 49.49, coles: 50.00}),
  f('karicare-soy', 'Karicare', 'Karicare+ Soy All-Ages Plant Protein Formula', 'specialty', '900 g · Dairy-free soy infant formula', 'karicare-soy.jpg', 'karicare soy dairy free plant allergy'),

  // Alula / S-26 (Sanulac)
  f('alula-gold-1', 'Alula', 'Alula Gold Stage 1 Newborn Infant Formula', '1', '900 g · Stage 1 · from birth', 'alula-gold-1.jpg', 'alula s-26 s26 gold newborn', {chemistwarehouse: 28.80, coles: 29.00}),
  f('alula-gold-2', 'Alula', 'Alula Gold Progress Stage 2 Follow-On', '2', '900 g · Stage 2 · 6–12 months', 'alula-gold-1.jpg', 'alula s-26 s26 gold stage 2 progress', {chemistwarehouse: 28.80}),
  f('alula-gold-3', 'Alula', 'Alula Gold Toddler Milk Drink Stage 3', '3', '900 g · Stage 3 · from 1 year', 'alula-gold-1.jpg', 'alula s-26 s26 gold toddler', {chemistwarehouse: 17.60}),
  f('alula-gold-4', 'Alula', 'Alula Gold Junior Milk Drink Stage 4', '4', '900 g · Stage 4 · from 2 years', 'alula-gold-1.jpg', 'alula s-26 s26 gold junior', {chemistwarehouse: 17.60}),
  f('alula-gentle-1', 'Alula', 'Alula Gentle Stage 1 Infant Formula', '1', '900 g · Stage 1 · 0–6 months · gentle digestion', 'alula-gold-1.jpg', 'alula s-26 s26 gentle newborn chemist warehouse', {chemistwarehouse: 18.99}),
  f('alula-original-3', 'Alula', 'Alula Original Toddler Milk Drink Stage 3', '3', '900 g · Stage 3 · from 1 year', 'alula-gold-1.jpg', 'alula s-26 s26 original toddler chemist warehouse', {chemistwarehouse: 17.60}),
  f('s26-original-1', 'S-26', 'S-26 Original Newborn Stage 1 Formula', '1', '900 g · Stage 1 · 0–6 months', 'alula-gold-1.jpg', 's26 s-26 original newborn'),
  f('s26-original-2', 'S-26', 'S-26 Original Progress Stage 2 Follow-On', '2', '900 g · Stage 2 · 6–12 months', 'alula-gold-1.jpg', 's26 s-26 original progress'),
  f('alula-reflux', 'Alula', 'Alula Gold Reflux Specialty Formula (0–12m)', 'specialty', '900 g · Anti-regurgitation thickened formula', 'alula-gold-1.jpg', 's-26 s26 alula ar reflux'),
  f('alula-delicateeze', 'Alula', 'Alula Gold Delicateeze Infant Formula', 'specialty', '850 g · Gentle easy-to-digest protein', 'alula-gold-1.jpg', 's-26 s26 alula delicateeze colic wind'),
  f('alula-li', 'Alula', 'Alula Gold Lactose Intolerance (L.I.) Formula', 'specialty', '900 g · Cows milk lactose-free from birth', 'alula-gold-1.jpg', 's-26 s26 alula lactose free'),
  f('alula-soy', 'Alula', 'Alula Gold Soy Specialty Infant Formula', 'specialty', '900 g · Plant-based soy protein from birth', 'alula-gold-1.jpg', 's-26 s26 alula soy'),
  f('alula-advance-1', 'Alula', 'Alula Advance+ Infant Formula Stage 1', '1', '800 g · Stage 1 · A2 milk + dual probiotics', 'alula-gold-1.jpg', 'alula advance stage 1'),

  // Bellamy's Organic (Tasmania / Australia)
  f('bellamys-step-1', "Bellamy's Organic", "Bellamy's Organic Step 1 Infant Formula", '1', '800 g · Stage 1 · Certified organic from birth', 'bellamys-step-1.jpg', 'bellamys bellamy organic step 1 newborn', {woolworths: 33.00, coles: 33.00}),
  f('bellamys-step-2', "Bellamy's Organic", "Bellamy's Organic Step 2 Follow-On Formula", '2', '800 g · Stage 2 · 6–12 months', 'bellamys-step-1.jpg', 'bellamys bellamy organic step 2', {woolworths: 33.00, coles: 33.00}),
  f('bellamys-step-3', "Bellamy's Organic", "Bellamy's Organic Step 3 Toddler Milk Drink", '3', '900 g · Stage 3 · from 12 months', 'bellamys-step-1.jpg', 'bellamys bellamy organic step 3', {woolworths: 36.30, coles: 36.30}),
  f('bellamys-step-4', "Bellamy's Organic", "Bellamy's Organic Step 4 Junior Milk Drink", '4', '900 g · Stage 4 · from 3 years', 'bellamys-step-1.jpg', 'bellamys bellamy organic step 4'),
  f('bellamys-betagenica-1', "Bellamy's Organic", "Bellamy's Organic Beta Genica-8 Step 1 A2", '1', '800 g · Stage 1 · Organic A2 milk + prebiotics', 'bellamys-step-1.jpg', 'bellamys beta genica a2 organic step 1'),
  f('bellamys-betagenica-2', "Bellamy's Organic", "Bellamy's Organic Beta Genica-8 Step 2 A2", '2', '800 g · Stage 2 · 6–12 months · Organic A2 milk', 'bellamys-step-1.jpg', 'bellamys beta genica a2 organic step 2'),
  f('bellamys-betagenica-3', "Bellamy's Organic", "Bellamy's Organic Beta Genica-8 Step 3 A2", '3', '800 g · Stage 3 · from 1 year · Organic A2 milk', 'bellamys-step-1.jpg', 'bellamys beta genica a2 organic step 3'),

  // Bubs Australia (Organic, Goat & Supreme A2)
  f('bubs-organic-800', 'Bubs', 'Bubs Organic Grass Fed Milk Formula', '1', '800 g · Australian organic grass-fed', 'bubs-organic-800.jpg', 'bubs organic grass fed formula stage 1 2', {woolworths: 35.00, coles: 35.00}),
  f('bubs-organic-1', 'Bubs', 'Bubs Organic Grass Fed Infant Formula Stage 1', '1', '800 g · Stage 1 · 0–6 months · organic grass-fed', 'bubs-organic-800.jpg', 'bubs organic grass fed stage 1 newborn woolworths coles', {woolworths: 35.00, coles: 35.00}),
  f('bubs-organic-2', 'Bubs', 'Bubs Organic Grass Fed Follow-On Formula Stage 2', '2', '800 g · Stage 2 · 6–12 months · organic grass-fed', 'bubs-organic-800.jpg', 'bubs organic grass fed stage 2 follow on woolworths coles', {woolworths: 35.00, coles: 35.00}),
  f('bubs-organic-3', 'Bubs', 'Bubs Organic Grass Fed Toddler Milk Stage 3', '3', '800 g · Stage 3 · 12–36 months', 'bubs-organic-800.jpg', 'bubs organic grass fed toddler', {woolworths: 37.40}),
  f('bubs-goat-1', 'Bubs', 'Bubs Easy-Digest Goat Milk Formula Stage 1', '1', '800 g · Stage 1 · Australian A2 goat milk', 'bubs-organic-800.jpg', 'bubs goat milk newborn stage 1', {woolworths: 42.00, coles: 42.00}),
  f('bubs-goat-2', 'Bubs', 'Bubs Easy-Digest Goat Milk Follow-On Stage 2', '2', '800 g · Stage 2 · 6–12 months', 'bubs-organic-800.jpg', 'bubs goat milk stage 2', {woolworths: 42.00, coles: 42.00}),
  f('bubs-goat-3', 'Bubs', 'Bubs Easy-Digest Goat Milk Toddler Stage 3', '3', '800 g · Stage 3 · 12–36 months', 'bubs-organic-800.jpg', 'bubs goat milk toddler', {woolworths: 46.20}),
  f('bubs-supreme-1', 'Bubs', 'Bubs Supreme A2 Beta-Casein Formula Stage 1', '1', '800 g · Stage 1 · 0–6 months · A2 cows milk', 'bubs-organic-800.jpg', 'bubs supreme a2 stage 1', {coles: 35.00}),
  f('bubs-supreme-2', 'Bubs', 'Bubs Supreme A2 Beta-Casein Follow-On Stage 2', '2', '800 g · Stage 2 · 6–12 months', 'bubs-organic-800.jpg', 'bubs supreme a2 stage 2', {coles: 35.00}),
  f('bubs-supreme-3', 'Bubs', 'Bubs Supreme A2 Beta-Casein Toddler Milk Stage 3', '3', '800 g · Stage 3 · 12–36 months · A2 cows milk', 'bubs-organic-800.jpg', 'bubs supreme a2 toddler stage 3'),

  // Oli6 Dairy Goat
  f('oli6-goat-1', 'Oli6', 'Oli6 Dairy Goat Infant Formula Stage 1', '1', '800 g · Stage 1 · 0–6 months · natural oligos', 'oli6-goat.svg', 'oli6 goat milk newborn stage 1', {chemistwarehouse: 35.00, woolworths: 36.50}),
  f('oli6-goat-2', 'Oli6', 'Oli6 Dairy Goat Follow-On Formula Stage 2', '2', '800 g · Stage 2 · 6–12 months', 'oli6-goat.svg', 'oli6 goat milk stage 2', {chemistwarehouse: 35.00, woolworths: 36.50}),
  f('oli6-goat-3', 'Oli6', 'Oli6 Dairy Goat Toddler Milk Drink Stage 3', '3', '800 g · Stage 3 · 1–3 years', 'oli6-goat.svg', 'oli6 goat milk toddler', {chemistwarehouse: 43.49}),
  f('oli6-goat-4', 'Oli6', 'Oli6 Dairy Goat Junior Milk Drink Stage 4', '4', '800 g · Stage 4 · 3–7 years', 'oli6-goat.svg', 'oli6 goat milk junior stage 4 chemist warehouse', {chemistwarehouse: 43.49}),

  // LittleOak Natural Goat
  f('littleoak-goat-1', 'LittleOak', 'LittleOak Natural Goat Milk Formula Stage 1', '1', '800 g · Stage 1 · Palm oil free · 0–6m', 'littleoak-goat.svg', 'littleoak little oak goat newborn'),
  f('littleoak-goat-2', 'LittleOak', 'LittleOak Natural Goat Milk Follow-On Stage 2', '2', '800 g · Stage 2 · 6–12 months', 'littleoak-goat.svg', 'littleoak little oak goat follow on'),
  f('littleoak-goat-3', 'LittleOak', 'LittleOak Natural Goat Milk Toddler Stage 3', '3', '800 g · Stage 3 · 1–3 years', 'littleoak-goat.svg', 'littleoak little oak goat toddler'),

  // Biostime Australia
  f('biostime-organic-1', 'Biostime', 'Biostime SN-2 Bio Plus Ultra Organic Stage 1', '1', '800 g · Stage 1 · French organic milk', 'biostime.svg', 'biostime sn2 organic stage 1 newborn', {chemistwarehouse: 38.49}),
  f('biostime-organic-2', 'Biostime', 'Biostime SN-2 Bio Plus Ultra Organic Stage 2', '2', '800 g · Stage 2 · 6–12 months', 'biostime.svg', 'biostime sn2 organic stage 2', {chemistwarehouse: 38.49}),
  f('biostime-organic-3', 'Biostime', 'Biostime SN-2 Bio Plus Ultra Organic Stage 3', '3', '800 g · Stage 3 · 12–36 months', 'biostime.svg', 'biostime sn2 organic toddler', {chemistwarehouse: 38.49}),
  f('biostime-goat-1', 'Biostime', 'Biostime SN-2 Bio Plus Ultra Goat Stage 1', '1', '800 g · Stage 1 · A2 goat milk', 'biostime.svg', 'biostime goat stage 1'),
  f('biostime-goat-2', 'Biostime', 'Biostime SN-2 Bio Plus Ultra Goat Stage 2', '2', '800 g · Stage 2 · 6–12 months · A2 goat milk', 'biostime.svg', 'biostime goat stage 2'),
  f('biostime-goat-3', 'Biostime', 'Biostime SN-2 Bio Plus Ultra Goat Stage 3', '3', '800 g · Stage 3 · 12–36 months · A2 goat milk', 'biostime.svg', 'biostime goat stage 3'),

  // Novalac Specialty Ranges
  f('novalac-reflux', 'Novalac', 'Novalac Reflux Premium Infant Formula', 'specialty', '800 g · 0–12m · Cornstarch thickened reflux', 'novalac-reflux.jpg', 'novalac ar reflux spit up', {chemistwarehouse: 36.49}),
  f('novalac-colic', 'Novalac', 'Novalac Colic Comfort Infant Formula', 'specialty', '800 g · 0–12m · Reduced lactose for wind', 'novalac-reflux.jpg', 'novalac colic wind gas', {chemistwarehouse: 36.49}),
  f('novalac-constipation', 'Novalac', 'Novalac Constipation Infant Formula', 'specialty', '800 g · 0–12m · Adapted magnesium & lactose', 'novalac-reflux.jpg', 'novalac constipation poo', {chemistwarehouse: 36.49}),
  f('novalac-sweet-dreams', 'Novalac', 'Novalac Sweet Dreams Hungry Baby Formula', 'specialty', '800 g · Slow-release satiety formula', 'novalac-reflux.jpg', 'novalac sweet dreams hungry sleeper', {chemistwarehouse: 36.49}),
  f('novalac-allergy', 'Novalac', 'Novalac Allergy Hydrolysed Rice Formula', 'specialty', '800 g · Plant-based cows milk protein allergy', 'novalac-reflux.jpg', 'novalac allergy rice cmpa', {chemistwarehouse: 47.49}),

  // Mumamoo, Blackmores, Sprout Organic & Nutritional
  f('mumamoo-1', 'Mumamoo', 'Mumamoo Australian Infant Formula Stage 1', '1', '800 g · Stage 1 · 0–6m · Australian female-owned', 'mumamoo.svg', 'mumamoo newborn stage 1'),
  f('mumamoo-2', 'Mumamoo', 'Mumamoo Australian Follow-On Formula Stage 2', '2', '800 g · Stage 2 · 6–12m', 'mumamoo.svg', 'mumamoo stage 2'),
  f('blackmores-1', 'Blackmores', 'Blackmores Newborn Formula Stage 1', '1', '900 g · Stage 1 · 0–6m · Gentle INFAT', 'blackmores.svg', 'blackmores newborn stage 1'),
  f('blackmores-2', 'Blackmores', 'Blackmores Follow-On Formula Stage 2', '2', '900 g · Stage 2 · 6–12m', 'blackmores.svg', 'blackmores follow on stage 2'),
  f('sprout-organic-1', 'Sprout Organic', 'Sprout Organic Plant-Based Infant Formula', '1', '700 g · Dairy-free vegan organic rice protein', 'sprout-organic.svg', 'sprout organic vegan plant rice infant formula'),
  f('sprout-organic-3', 'Sprout Organic', 'Sprout Organic Plant-Based Junior Drink Stage 3', '3', '700 g · Stage 3 · 1–3y · vegan organic rice protein', 'sprout-organic.svg', 'sprout organic vegan junior toddler'),
  f('pediasure-vanilla', 'PediaSure', 'PediaSure Complete Nutrition Vanilla Powder', '4', '850 g · 1–10 years · complete nutritional supplement', 'au-health.svg', 'pediasure abbott vanilla nutritional shake chemist warehouse coles woolworths'),
];

const p = (id, brand, name, detail, category, image, keywords = '', store = '', url = '', price = null, refPrices = null) => ({
  id,
  brand,
  name,
  detail,
  category,
  image,
  keywords,
  ...(store ? {store} : {}),
  ...(url ? {url} : {}),
  ...(price != null ? {price} : {}),
  ...(refPrices ? {refPrices} : {}),
});

export const AUSTRALIAN_BABY_PRODUCTS = [
  // Bottles & Feeding Accessories
  p('bbox-sippy-sage', 'b.box', 'b.box Weighted Straw Sippy Cup', '240 mL · Any-angle weighted straw cup', 'Bottles', 'bbox-sippy.jpg', 'bbox b.box cup straw feeding', 'babykingdom', 'https://www.babykingdom.com.au/products/b-box-sippy-cup-sage', 14.44),
  p('dr-browns-bottles', "Dr Brown's", "Dr Brown's Options+ Anti-Colic Baby Bottles", '150 mL & 270 mL · internal vent system', 'Bottles', 'avent-260.jpg', 'dr browns anti colic bottle'),
  p('mam-easy-start', 'MAM', 'MAM Easy Start Anti-Colic Bottle', '160 mL & 260 mL · self-sterilising base', 'Bottles', 'avent-125.jpg', 'mam bottle anti colic'),
  p('nuk-first-choice', 'NUK', 'NUK First Choice+ Orthodontic Bottle', '150 mL & 300 mL · temperature control', 'Bottles', 'pigeon-softouch-160.jpg', 'nuk bottle teat glass'),
  p('medela-pump-bottles', 'Medela', 'Medela Breastmilk Bottles & Swing Maxi Pump', '150 mL & 250 mL · BPA-free storage', 'Bottles', 'avent-125.jpg', 'medela breast pump milk storage bottle'),
  p('spectra-s1-pump', 'Spectra', 'Spectra S1 / S2 Hospital Grade Breast Pump', 'Closed-system electric double pump', 'Bottles', 'avent-260.jpg', 'spectra s1 s2 breast pump'),
  p('haakaa-pump', 'Haakaa', 'Haakaa Silicone Breast Pump (150 mL)', 'One-piece suction milk collector', 'Bottles', 'pigeon-softouch-160.jpg', 'haakaa silicone pump collector'),
  p('milton-tablets', 'Milton', 'Milton Antibacterial Sterilising Tablets 30 Pack', 'Cold-water 15-minute bottle sterilisation', 'Bottles', 'tommee-anticolic-260.jpg', 'milton sterilising tablets cold water'),

  // Nappies & Wipes
  p('tooshies-wipes-70', 'Tooshies', 'Tooshies ECO Pure Water Baby Wipes 70 Pack', '70 wipes · organic aloe & plant fibres', 'Nappies & Wipes', 'tooshies-wipes-70.jpg', 'tooshies wipes biodegradable', 'babykingdom', 'https://www.babykingdom.com.au/products/tooshies-eco-pure-water-baby-wipes-70pk', 5.99),
  p('huggies-ultimate-1', 'Huggies', 'Huggies Ultimate Nappies Newborn Size 1', 'Soft organic cotton pocketed waistband', 'Nappies & Wipes', 'huggies-newborn-28.jpg', 'huggies ultimate newborn nappies'),
  p('huggies-wipes-80', 'Huggies', 'Huggies Fragrance Free Thick Baby Wipes', 'Clinically proven sensitive skin wipes', 'Nappies & Wipes', 'curash-water-80.jpg', 'huggies wipes fragrance free'),
  p('babylove-cosifit', 'Babylove', 'Babylove Cosifit Newborn Nappies', 'Stretchy DriWave Australian newborn nappies', 'Nappies & Wipes', 'huggies-newborn-28.jpg', 'babylove cosifit nappies'),
  p('rascal-friends-1', 'Rascal + Friends', 'Rascal + Friends Sensitive Nappies', '12-hour leak protection · fragrance free', 'Nappies & Wipes', 'huggies-newborn-28.jpg', 'rascal friends sensitive nappies'),
  p('thankyou-nappies', 'Thankyou', 'Thankyou Baby Nappies & Sensitive Wipes', 'Plant-derived core · Australian social enterprise', 'Nappies & Wipes', 'waterwipes-60.png', 'thankyou nappies wipes'),
  p('aldi-mamia-1', 'ALDI Mamia', 'ALDI Mamia Ultra Dry Newborn Nappies', 'Stage 1 & 2 · ALDI everyday baby range', 'Nappies & Wipes', 'huggies-newborn-28.jpg', 'aldi mamia nappies'),
  p('woolworths-little-ones', 'Little Ones', 'Woolworths Little Ones Ultra Dry Nappies', 'Size 1–5 · breathable newborn cover', 'Nappies & Wipes', 'huggies-newborn-28.jpg', 'woolworths little ones nappies'),
  p('coles-cub-nappies', 'Coles CUB', 'Coles CUB Sensitive Nappies & Wipes', 'Hypoallergenic Australian supermarket range', 'Nappies & Wipes', 'curash-water-80.jpg', 'coles cub nappies wipes'),

  // Skincare & Pharmacy Health
  p('childrens-panadol-drops', "Children's Panadol", "Children's Panadol Baby Drops (1m–2y)", 'Paracetamol 100 mg/mL · syringe measured', 'Skincare & Health', 'au-health.svg', 'panadol baby paracetamol fever pain chemist warehouse'),
  p('nurofen-infant-drops', 'Nurofen', 'Nurofen for Children Baby Drops (3m+)', 'Ibuprofen 40 mg/mL · ask pharmacist for age/weight', 'Skincare & Health', 'au-health.svg', 'nurofen ibuprofen infant fever pain'),
  p('dymadon-baby-drops', 'Dymadon', 'Dymadon Paracetamol Baby Oral Suspension', 'Orange/vanilla · check pharmacist dosing by weight', 'Skincare & Health', 'au-health.svg', 'dymadon paracetamol fever pain'),
  p('fess-little-noses', 'Fess', 'Fess Little Noses Nasal Saline Spray & Aspirator', 'Non-medicated saline mist for blocked noses', 'Skincare & Health', 'au-health.svg', 'fess little noses saline spray nose aspirator'),
  p('brauer-baby-calm', 'Brauer', 'Brauer Baby & Child Liquid Range', 'Oral zinc, vitamin D3 & liquid options (check pharmacist)', 'Skincare & Health', 'au-health.svg', 'brauer vitamin d stomach calm teething'),
  p('gaia-baby-wash', 'GAIA', 'GAIA Natural Baby Bath & Body Wash 500 mL', 'Australian organic lavender & oat gentle wash', 'Skincare & Health', 'qv-baby-500.jpg', 'gaia natural baby wash lotion moisturiser'),
  p('moogoo-scalp-cream', 'MooGoo', 'MooGoo Mini Moo Baby Eczema & Scalp Cream', 'Australian natural soothing cradle cap cream', 'Skincare & Health', 'qv-baby-500.jpg', 'moogoo baby cradle cap eczema cream'),
  p('mustela-cleansing-gel', 'Mustela', 'Mustela Gentle Cleansing Gel 500 mL', 'Avocado Perseose tear-free newborn wash', 'Skincare & Health', 'qv-baby-500.jpg', 'mustela gel cleansing cream eczema stelatopia'),
  p('aveeno-baby-dermexa', 'Aveeno Baby', 'Aveeno Baby Dermexa Moisturising Cream', 'Colloidal oatmeal barrier for dry sensitive skin', 'Skincare & Health', 'qv-baby-500.jpg', 'aveeno baby dermexa eczema lotion wash'),
  p('weleda-calendula', 'Weleda', 'Weleda Calendula Nappy Change Cream', 'Organic zinc oxide & beeswax barrier balm', 'Skincare & Health', 'bepanthen-30.jpg', 'weleda calendula nappy cream'),
  p('cetaphil-baby-lotion', 'Cetaphil Baby', 'Cetaphil Baby Daily Lotion & Wash', 'Shea butter & glycerin hypoallergenic care', 'Skincare & Health', 'qv-baby-500.jpg', 'cetaphil baby lotion wash'),
  p('desitin-cream', 'Desitin', 'Desitin Daily & Maximum Strength Paste', 'Zinc oxide nappy rash barrier relief', 'Skincare & Health', 'sudocrem-60.jpg', 'desitin nappy rash cream'),
  p('braun-thermoscan-7', 'Braun', 'Braun ThermoScan 7+ Ear Thermometer', 'Age Precision colour-coded fever readout', 'Skincare & Health', 'au-health.svg', 'braun thermoscan thermometer fever ear'),

  // Baby Food & Solids
  p('only-organic-pouches', 'Only Organic', 'Only Organic Baby Food Pouches (4+ / 6+ / 8+m)', 'Certified organic puree & custard pouches', 'Baby Food & Solids', 'raffertys-smoothies-6pk.png', 'only organic puree pouch baby food'),
  p('bellamys-baby-cereal', "Bellamy's Organic", "Bellamy's Organic Milk & Vanilla Baby Porridge", 'Australian organic iron-enriched first solids', 'Baby Food & Solids', 'farex-porridge-6pk.jpg', 'bellamys organic rice cereal porridge solids'),
  p('heinz-nurture-pouches', 'Heinz', 'Heinz Little Kids & Nurture Baby Pouches', 'Fruit, veg & iron-enriched starter purees', 'Baby Food & Solids', 'raffertys-smoothies-6pk.png', 'heinz baby food puree cereal'),
  p('bubs-rice-cereal', 'Bubs Organic', 'Bubs Organic Banana / Baby Rice Cereal', '125 g · Organic first grain cereal 4+ months', 'Baby Food & Solids', 'farex-porridge-6pk.jpg', 'bubs organic baby rice cereal'),
  p('whole-kids-snacks', 'Whole Kids', 'Whole Kids Organic Apple Puffs & Biscuits', '6–12+ months · Allergen-friendly finger foods', 'Baby Food & Solids', 'farex-porridge-6pk.jpg', 'whole kids puffs finger food snacks'),

  // Nursery & Essential Gear
  p('love-to-dream-swaddle', 'Love To Dream', 'Love To Dream Swaddle Up 1.0 TOG', 'Natural arms-up ergonomic sleep swaddle', 'Nursery', 'love-to-dream.jpg', 'love to dream swaddle up 1.0 tog sleepwear', 'babykingdom', 'https://www.babykingdom.com.au/products/love-to-dream-swaddle-up-stretch-cotton-1-0tog', 42.49),
  p('ergopouch-cocoon', 'ergoPouch', 'ergoPouch Cocoon Swaddle Bag 1.0 TOG', 'Organic cotton TOG-rated sleepwear', 'Nursery', 'ergopouch-cocoon.webp', 'ergopouch cocoon swaddle sleeping bag tog', 'babykingdom', 'https://www.babykingdom.com.au/products/ergopouch-cocoon-swaddle-bag-1-0-tog', 43.99),
  p('tommee-twist-click', 'Tommee Tippee', 'Tommee Tippee Twist & Click Nappy Bin Refills 6 Pack', '6 refill cassettes · antibacterial film', 'Nursery', 'tommee-twist-click.jpg', 'tommee tippee twist click nappy bin refills', 'babykingdom', 'https://www.babykingdom.com.au/products/tommee-tippee-twist-click-refill-6pk', 59.99),
  p('bonds-wondersuit', 'Bonds Baby', 'Bonds Baby Organic Zip Wondersuit', 'Two-way zip fold-over cuffs newborn–3y', 'Nursery', 'love-to-dream.jpg', 'bonds wondersuit zip sleepsuit'),
  p('oricom-monitor', 'Oricom', 'Oricom Babysense7 Breathing & Video Monitor', 'Dual sensor pad + HD nursery camera', 'Nursery', 'au-nursery.svg', 'oricom babysense breathing monitor nursery camera'),
  p('vtech-monitor', 'VTech', 'VTech Safe & Sound Pan-Tilt Video Monitor', 'Night vision + two-way talk & temperature alert', 'Nursery', 'au-nursery.svg', 'vtech safe sound baby monitor camera'),
  p('ergobaby-omni', 'Ergobaby', 'Ergobaby Omni Breeze Baby Carrier', 'Breathable SoftFlex mesh newborn–toddler', 'Nursery', 'au-nursery.svg', 'ergobaby omni carrier newborn'),
  p('babybjorn-mini', 'BabyBjörn', 'BabyBjörn Baby Carrier Mini / Harmony', 'Ergonomic inward & outward newborn carrier', 'Nursery', 'au-nursery.svg', 'babybjorn baby bjorn carrier'),
  p('maxi-cosi-pria', 'Maxi-Cosi', 'Maxi-Cosi Pria LX Convertible Car Seat', '0–4 years ISOFIX & SmartGuide Australia', 'Nursery', 'au-nursery.svg', 'maxi cosi pria car seat capsule'),
  p('britax-graphene', 'Britax', 'Britax Safe-n-Sound Graphene Convertible Car Seat', 'Compact rearward-to-forward Australian car seat', 'Nursery', 'au-nursery.svg', 'britax safe n sound car seat'),
  p('uppababy-vista', 'UPPAbaby', 'UPPAbaby Vista V2 Convertible Pram & Bassinet', 'Extendable single-to-double Australian pram', 'Nursery', 'au-nursery.svg', 'uppababy vista pram bassinet stroller'),
  p('bugaboo-fox-5', 'Bugaboo', 'Bugaboo Fox 5 All-Terrain Pram & Bassinet', 'Breezy bassinet & one-hand fold pram', 'Nursery', 'au-nursery.svg', 'bugaboo fox 5 donkey pram stroller'),
];

const retailIds = new Set(retailProducts.map(item => item.id));
export const EXTRA_DIRECTORY_ITEMS = [
  ...AUSTRALIAN_FORMULAS.filter(item => !retailIds.has(item.id)),
  ...AUSTRALIAN_BABY_PRODUCTS.filter(item => !retailIds.has(item.id)),
];

export const normText = value =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’.-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export function lowestKnownPrice(item) {
  const nums = [
    ...(item?.listings?.map(l => l.snapshotPrice).filter(n => typeof n === 'number') || []),
    ...(typeof item?.price === 'number' ? [item.price] : []),
    ...Object.values(item?.refPrices || {}).filter(n => typeof n === 'number'),
  ];
  return nums.length ? Math.min(...nums) : null;
}

export function catalogueEntryFromProduct(item) {
  return {
    id: item.id,
    brand: item.brand || item.name.split(' ')[0],
    name: item.name,
    detail: item.detail,
    category: item.category,
    gtin: item.gtin,
    image: item.image,
    keywords: item.keywords || '',
    live: true,
    refPrices: item.refPrices || null,
    minPrice: lowestKnownPrice(item),
    url: item.listings?.[0] ? null : item.url || null,
    listings: item.listings,
  };
}

function mainShopKeywordsFor(item) {
  const tags = [];
  if (item.refPrices?.chemistwarehouse != null || ['Formula', 'Nappies & Wipes', 'Skincare & Health'].includes(item.category)) {
    tags.push('chemist warehouse cw');
  }
  if (item.refPrices?.woolworths != null || ['Formula', 'Nappies & Wipes', 'Baby Food & Solids'].includes(item.category)) {
    tags.push('woolworths woolies');
  }
  if (item.refPrices?.coles != null || ['Formula', 'Nappies & Wipes', 'Baby Food & Solids'].includes(item.category)) {
    tags.push('coles');
  }
  return tags.join(' ');
}

export function searchAustralianCatalogue(query, { category = 'All', formulasOnly = false, limit = 16 } = {}) {
  const clean = normText(query);
  const tokens = clean ? clean.split(' ').filter(Boolean) : [];
  const basePool = [
    ...retailProducts.map(catalogueEntryFromProduct),
    ...EXTRA_DIRECTORY_ITEMS.map(item => ({
      ...item,
      live: false,
      refPrices: item.refPrices || null,
      minPrice: lowestKnownPrice(item),
    })),
  ].filter(item => (!formulasOnly || item.category === 'Formula') && (category === 'All' || item.category === category));

  const scored = [];
  for (const item of basePool) {
    const hay = normText([item.brand, item.name, item.stage, item.detail, item.category, item.gtin, item.keywords, mainShopKeywordsFor(item)].filter(Boolean).join(' '));
    const compactHay = hay.replace(/\s+/g, '');
    if (tokens.length > 0 && !tokens.every(tok => hay.includes(tok) || compactHay.includes(tok))) continue;
    let score = item.live ? 25 : 0;
    const brandNorm = normText(item.brand);
    const nameNorm = normText(item.name);
    if (clean) {
      if (nameNorm === clean) score += 120;
      else if (nameNorm.startsWith(clean)) score += 90;
      else if (brandNorm === clean) score += 80;
      else if (brandNorm.startsWith(clean)) score += 50;
      else if (tokens[0] && brandNorm.includes(tokens[0])) score += 35;
    }
    if (item.stage === '1') score += 8;
    scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
  return scored.slice(0, limit).map(x => x.item);
}

export const BOTTLE_CATALOGUE = [
  { id: 'avent-125', name: 'Philips Avent Natural Response (Standard)', detail: '125 mL · Slow flow teat', image: 'avent-125.jpg', antiColic: false },
  { id: 'avent-airfree', name: 'Philips Avent Anti-Colic with AirFree Vent', detail: '260 mL · Keeps teat full of milk', image: 'avent-260.jpg', antiColic: true },
  { id: 'tommee-closer', name: 'Tommee Tippee Closer to Nature', detail: '260 mL · Breast-like teat', image: 'tommee-anticolic-260.jpg', antiColic: false },
  { id: 'tommee-anticolic', name: 'Tommee Tippee Advanced Anti-Colic', detail: '260 mL · 3-piece anti-colic tube', image: 'tommee-anticolic-260.jpg', antiColic: true },
  { id: 'dr-browns-orig', name: 'Dr. Brown’s Original Anti-Colic (Internal Vent)', detail: 'Vacuum-free internal vent system', image: 'avent-125.jpg', antiColic: true },
  { id: 'dr-browns-options', name: 'Dr. Brown’s Options+ Wide-Neck Anti-Colic', detail: 'Wide-neck anti-colic vent', image: 'avent-260.jpg', antiColic: true },
  { id: 'mam-easystart', name: 'MAM Easy Start Anti-Colic (Self-Sterilising)', detail: 'Vented base reduces air bubbles', image: 'pigeon-softouch-160.jpg', antiColic: true },
  { id: 'nuk-firstchoice', name: 'NUK First Choice+ Anti-Colic', detail: 'Orthodontic teat · anti-colic air vent', image: 'pigeon-softouch-160.jpg', antiColic: true },
  { id: 'pigeon-softouch', name: 'Pigeon Softouch Peristaltic Plus', detail: '160 mL · Soft silicone peristaltic teat', image: 'pigeon-softouch-160.jpg', antiColic: true },
  { id: 'hegen-pcto', name: 'Hegen PCTO PPSU Anti-Colic Bottle', detail: 'Square-shaped · off-centre smart anti-colic teat', image: 'avent-260.jpg', antiColic: true },
  { id: 'minbie', name: 'Minbie Anti-Colic & Anti-Reflux Bottle', detail: 'Breastfeeding-instinct latch teat', image: 'pigeon-softouch-160.jpg', antiColic: true },
  { id: 'nanobebe', name: 'Nanobébé Flexy Silicone Anti-Colic', detail: '360° triple-vented soft silicone', image: 'tommee-anticolic-260.jpg', antiColic: true },
  { id: 'lansinoh', name: 'Lansinoh NaturalWave Bottle', detail: 'AVS air ventilation system · slow/medium flow', image: 'pigeon-softouch-160.jpg', antiColic: true },
  { id: 'chicco', name: 'Chicco NaturalFeeling Anti-Colic', detail: 'Angled teat with dual anti-colic valve', image: 'avent-125.jpg', antiColic: true },
  { id: 'medela-calma', name: 'Medela Breastmilk / Calma Bottle', detail: 'Expressed milk feeding bottle', image: 'avent-125.jpg', antiColic: false },
  { id: 'comotomo', name: 'Comotomo Silicone Anti-Colic', detail: 'Dual anti-colic vents · soft silicone', image: 'tommee-anticolic-260.jpg', antiColic: true },
  { id: 'haakaa', name: 'Haakaa Gen 3 Silicone Bottle', detail: 'Food-grade silicone bottle', image: 'pigeon-softouch-160.jpg', antiColic: false },
  { id: 'boon-nursh', name: 'Boon NURSH Silicone Pouch Anti-Colic', detail: 'Air-free collapsible silicone pouch', image: 'tommee-anticolic-260.jpg', antiColic: true },
  { id: 'evenflo', name: 'Evenflo Balance+ Wide-Neck Bottle', detail: 'Proflo venting system · wide latch', image: 'avent-260.jpg', antiColic: true },
  { id: 'nuby', name: 'Nuby Comfort Silicone Anti-Colic', detail: 'Softflex slow-flow anti-colic valves', image: 'pigeon-softouch-160.jpg', antiColic: true },
  { id: 'spectra', name: 'Spectra Wide-Neck Milk Bottle', detail: 'Direct pump-to-bottle storage & feed', image: 'avent-125.jpg', antiColic: false },
  { id: 'anko-kmart', name: 'Kmart Anko Wide-Neck Baby Bottle', detail: 'Everyday 240 mL BPA-free bottle', image: 'avent-260.jpg', antiColic: false },
  { id: 'bbox-cup', name: 'b.box Transition / Weighted Sippy Cup', detail: 'Sippy cup, open cup or syringe', image: 'bbox-sippy.jpg', antiColic: false },
];

export const FEATURED_BOTTLE_PHOTOS = [
  { name: 'Philips Avent Anti-Colic with AirFree Vent', short: 'Avent Anti-Colic', image: '/products/avent-260.jpg' },
  { name: 'Philips Avent Natural Response (Standard)', short: 'Avent 125 mL', image: '/products/avent-125.jpg' },
  { name: 'Tommee Tippee Advanced Anti-Colic', short: 'Tommee Anti-Colic', image: '/products/tommee-anticolic-260.jpg' },
  { name: 'Pigeon Softouch Peristaltic Plus', short: 'Pigeon 160 mL', image: '/products/pigeon-softouch-160.jpg' },
  { name: 'Other bottle / Cup / Syringe', short: 'Cup / b.box', image: '/products/bbox-sippy.jpg' },
];

export const FEATURED_FORMULA_PHOTOS = [
  { name: 'Aptamil Gold+ 1 Infant Formula', short: 'Aptamil Gold+ 1', image: '/products/aptamil-gold-1.jpg' },
  { name: 'a2 Platinum Premium Infant Formula Stage 1', short: 'a2 Platinum 1', image: '/products/a2-platinum.svg' },
  { name: 'Nestlé NAN Comfort 1 Infant Formula', short: 'NAN Comfort 1', image: '/products/nan-comfort.jpg' },
  { name: 'Karicare Plus 1 Infant Formula', short: 'Karicare+ 1', image: '/products/karicare-plus-1.jpg' },
  { name: 'Bellamy’s Organic Step 1 Infant Formula', short: 'Bellamy’s 1', image: '/products/bellamys-step-1.jpg' },
  { name: 'Bubs Organic Grass Fed Infant Formula 1', short: 'Bubs Organic 1', image: '/products/bubs-organic-800.jpg' },
];

export function resolveFeedVisuals(productName = '', bottleName = '') {
  const cleanProd = normText(productName);
  let formula = null;
  if (cleanProd && !cleanProd.includes('expressed') && !cleanProd.includes('breast milk')) {
    formula = AUSTRALIAN_FORMULAS.find(x => normText(x.name) === cleanProd)
      || AUSTRALIAN_FORMULAS.find(x => cleanProd.includes(normText(x.brand)) || normText(x.name).includes(cleanProd));
  }
  const cleanBottle = normText(bottleName);
  const bottle = cleanBottle
    ? (BOTTLE_CATALOGUE.find(b => normText(b.name) === cleanBottle)
      || BOTTLE_CATALOGUE.find(b => cleanBottle.includes(normText(b.name.split(' ')[0]))))
    : null;
  return {
    formulaImage: cleanProd.includes('expressed') || cleanProd.includes('breast milk')
      ? '/products/avent-125.jpg'
      : formula ? '/products/' + formula.image : (cleanProd ? '/products/little-meadow.svg' : null),
    formulaDetail: formula ? formula.detail : (cleanProd.includes('expressed') ? 'Fresh or warmed expressed milk' : ''),
    bottleImage: bottle ? '/products/' + bottle.image : null,
    bottleDetail: bottle ? bottle.detail : '',
    antiColic: Boolean(bottle?.antiColic),
  };
}
