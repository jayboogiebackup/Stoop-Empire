// All tunable content lives here. No logic.
export const PRODUCTS = [
  // id, name, base cost, cost growth, grow seconds, units per level, unit value, flavour
  { id:'p1', name:'Ditch Weed',    pot:'Tin Can',        cost:15, growth:1.15, time:4,  units:5, value:1,     color:'#7bbf3a', blurb:'Tastes like a lawnmower.' },
  { id:'p2', name:'Bodega Haze',   pot:'Coffee Tub',     cost:600, growth:1.15, time:6,  units:12, value:2.5,     color:'#4fd13e', blurb:'Comes with a free cat hair.' },
  { id:'p3', name:'Purple Stoop',  pot:'Paint Bucket',   cost:24e3, growth:1.15, time:9,  units:36, value:7,    color:'#a45bff', blurb:'Sit down before you stand up.' },
  { id:'p4', name:'Sour Landlord', pot:'Bathtub Corner', cost:1e6, growth:1.15, time:13, units:110, value:20,   color:'#d7e83a', blurb:'Hits on the first of the month.' },
  { id:'p5', name:'Disco Shrooms', pot:'Old Sneaker',    cost:45e6, growth:1.15, time:18, units:324, value:62,  color:'#ff5fb0', blurb:'The carpet is dancing. So are you.' },
  { id:'p6', name:'Moon Cactus',   pot:'Space Helmet',   cost:2e9, growth:1.15, time:25, units:1000, value:195,  color:'#4fd8ff', blurb:'One small step. Then a nap.' },
  { id:'p7', name:'Alien Breath',  pot:'UFO Tray',       cost:1e11, growth:1.15, time:34, units:3060, value:640, color:'#6dffb0', blurb:'It blinked at you.' },
  { id:'p8', name:'Crown Kush',    pot:'Golden Throne',  cost:5e12, growth:1.15, time:45, units:9000, value:2320, color:'#ffc21a', blurb:'Your lungs need a dress code.' }
];

export const CREW = [
  // sell = units per second per level
  { id:'c1', name:'Mo',              cost:60, growth:1.15, sell:1,   blurb:'Best friend. Works for snacks.' },
  { id:'c2', name:'Grandma Pearl',   cost:1800, growth:1.15, sell:2.2, blurb:'Nobody searches the purse.' },
  { id:'c3', name:'Taco Cart Flaco', cost:60e3, growth:1.15, sell:5,   blurb:'Ask for the "green sauce".' },
  { id:'c4', name:'Ice Cream Terry', cost:2.4e6, growth:1.15, sell:11,  blurb:'The jingle is a code.' },
  { id:'c5', name:'DJ Static',       cost:1e8, growth:1.15, sell:24,  blurb:'Drops the bass and the bag.' },
  { id:'c6', name:'Officer Dirty',   cost:4.5e9, growth:1.15, sell:55,  blurb:'Protects. Serves. Invoices.' },
  { id:'c7', name:'Yacht Chad',      cost:2.2e11, growth:1.15, sell:125, blurb:'Knows a guy in every marina.' },
  { id:'c8', name:'HUSTLE-BOT 9000', cost:1e13, growth:1.15, sell:280, blurb:'BEEP. FIRST ONE IS FREE. BOOP.' }
];

export const JAY = { cost:20, growth:1.18 };
export const MILESTONES = [25, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000];

export const HIDEOUTS = [
  { id:'box',        name:'Cardboard Box',  cost:0,      block:1,  pots:2, blurb:'Rent-free. Wall-free, mostly.' },
  { id:'tent',       name:'Overpass Tent',  cost:4000,    block:6,  pots:3, blurb:'It has a zipper. You have made it.' },
  { id:'van',        name:'The Van',        cost:200e3,   block:11, pots:4, blurb:'Two wheels are real.' },
  { id:'trailer',    name:'Trailer',        cost:10e6,  block:18, pots:5, blurb:'The flamingos came with it.' },
  { id:'apartment',  name:'Apartment 4B',   cost:500e6,   block:26, pots:6, blurb:'Upstairs neighbour is a tap dancer.' },
  { id:'growhouse',  name:'Grow House',     cost:30e9,  block:36, pots:7, blurb:'The electric bill has its own zip code.' },
  { id:'warehouse',  name:'Warehouse',      cost:2e12,   block:46, pots:8, blurb:'Imports. Exports. Mostly exports.' },
  { id:'mansion',    name:'The Mansion',    cost:2e14,   block:58, pots:8, blurb:'Seventeen bathrooms. One towel.' },
  { id:'island',     name:'Private Island', cost:3e16,   block:72, pots:8, blurb:'The volcano is decorative. Probably.' }
];

export const DISTRICTS = [
  { name:'Ash Street',   boss:'b1', bossName:'Knuckles',  taunt:'This corner has a dress code. It is me.' },
  { name:'Park Row',     boss:'b2', bossName:'Red Vic',   taunt:'I sell to pigeons and I STILL outsell you.' },
  { name:'The Narrows',  boss:'b3', bossName:'Saint',     taunt:'Bless your heart. And your bankruptcy.' },
  { name:'Neon Mile',    boss:'b4', bossName:'Big Mona',  taunt:'Cute box, baby. I bench-press those.' },
  { name:'West Docks',   boss:'b5', bossName:'Duke',      taunt:'I own the water. The wet part AND the dry part.' },
  { name:'Iron Hill',    boss:'b6', bossName:'Grit',      taunt:'I eat gravel. For the taste.' },
  { name:'Highbridge',   boss:'b7', bossName:'The Judge', taunt:'I sentence you to thirty seconds.' },
  { name:'Crown Square', boss:'b8', bossName:'Crown',     taunt:'There is one chair. I am sitting in it.' }
];
export const DISTRICT_LOOP = 'The Heights';
export const RIVALS = ['Discount Dave','Vape Kyle','Two-Tone Tony','Coupon Carl','Slim Jimmy','Sketchy Becky','Basement Bill','Uncle Rico'];
export const RIVAL_TAUNTS = ['My stuff is 40% oregano. SO FAR.','I have a website AND a lanyard.','Buy one, get one confiscated.','This is my lunch break corner.'];

export const CUSTOMERS = ['k1','k2','k3','k4','k5','k6','k7','k8','k9','k10','k11','k12'];

// One-off cash upgrades. fx: what it multiplies/adds. need: [kind, index, level]
const potUp = (i, need, k) => ({ id:`u_p${i+1}_${need}`, icon:`bag_p${i+1}`, name:[['Miracle Fertilizer','Grow Lamp','Mozart Speakers','Rent Increase','Disco Ball','Zero-G Soil','Abduction Beam','Royal Jelly'],['Vitamin Soda','Cat Repellent','Velvet Rope','Eviction Notice','Lava Lamp','Moon Dust','Probe Upgrade','Diamond Water']][k][i], text:`${PRODUCTS[i].name} yields x${k?3:2}`, cost:PRODUCTS[i].cost*(k?8e3:150), need:['pot',i,need], fx:{ pot:i, mult:k?3:2 } });
const crewUp = (i, need, k) => ({ id:`u_c${i+1}_${need}`, icon:`c${i+1}_head`, name:[['Better Snacks','Bigger Purse','Extra Salsa','Louder Jingle','Subwoofer','New Badge','Second Yacht','Turbo Mode'],['BMX Pegs','Bingo Network','Flaming Tacos','Soft Serve Cannon','Laser Show','Donut Fund','Yacht on a Yacht','Feelings Chip']][k][i], text:`${CREW[i].name} sells x${k?3:2}`, cost:CREW[i].cost*(k?8e3:150), need:['crew',i,need], fx:{ crew:i, mult:k?3:2 } });
export const UPGRADES = [
  { id:'u_t1', icon:'ic_tap',  name:'Finger Guns',      text:'Tap sells x2',                    cost:250,    need:['jay',0,5],   fx:{ tap:2 } },
  { id:'u_x1', icon:'ic_crit', name:'Silver Tongue',    text:'8% of taps are BIG SALES (x8)',   cost:700,   need:['jay',0,8],   fx:{ crit:.05 } },
  { id:'u_h1', icon:'ic_hype', name:'Boombox',          text:'Hype fills 30% faster',           cost:4e3,  need:['jay',0,12],  fx:{ hype:.3 } },
  { id:'u_t2', icon:'ic_tap',  name:'Two-Hand Hustle',  text:'Tap sells x2',                    cost:40e3,   need:['jay',0,20],  fx:{ tap:2 } },
  { id:'u_s1', icon:'ic_auto', name:'Walkie-Talkies',   text:'Taps also sell 5% of crew speed', cost:300e3,  need:['jay',0,25],  fx:{ share:.05 } },
  { id:'u_x2', icon:'ic_crit', name:'Gold Business Cards', text:'BIG SALES pay x15',            cost:2.5e6, need:['jay',0,35],  fx:{ critMult:7 } },
  { id:'u_t3', icon:'ic_tap',  name:'Third Arm',        text:'Tap sells x3',                    cost:40e6, need:['jay',0,50],  fx:{ tap:3 } },
  { id:'u_h2', icon:'ic_hype', name:'Smoke Machine',    text:'FEVER lasts 5s longer',           cost:6e8,   need:['jay',0,60],  fx:{ feverTime:5 } },
  { id:'u_s2', icon:'ic_auto', name:'Group Chat',       text:'Taps also sell 10% of crew speed',cost:15e9,   need:['jay',0,75],  fx:{ share:.1 } },
  { id:'u_x3', icon:'ic_crit', name:'Hypnosis Watch',   text:'+7% BIG SALE chance',             cost:4e11, need:['jay',0,90],  fx:{ crit:.07 } },
  { id:'u_t4', icon:'ic_tap',  name:'Clone Jay',        text:'Tap sells x4',                    cost:2e13,  need:['jay',0,110], fx:{ tap:4 } },
  { id:'u_s3', icon:'ic_auto', name:'Hive Mind',        text:'Taps also sell 15% of crew speed',cost:2e15,  need:['jay',0,140], fx:{ share:.15 } },
  ...PRODUCTS.map((_, i) => potUp(i, 20, 0)), ...PRODUCTS.map((_, i) => potUp(i, 60, 1)),
  ...CREW.map((_, i) => crewUp(i, 20, 0)), ...CREW.map((_, i) => crewUp(i, 60, 1))
];

export const SKILLS = [
  { id:'flash',   name:'Flash Sale',   text:'15 free taps per second for 15s',   block:3,  dur:15, cd:120 },
  { id:'miracle', name:'Miracle Grow', text:'Every pot ripens now, x3 speed 10s', block:6,  dur:10, cd:180 },
  { id:'lowkey',  name:'Low Key',      text:'Heat to zero, crew x2 for 30s',     block:9,  dur:30, cd:240 },
  { id:'party',   name:'Block Party',  text:'All prices x3 for 20s',             block:14, dur:20, cd:300 }
];

export const INGREDIENTS = [
  { id:'cola',      name:'Flat Cola',      block:11, val:0.10, fx:'Fizzy' },
  { id:'gummies',   name:'Gummy Worms',    block:11, val:0.11, fx:'Wiggly' },
  { id:'hotsauce',  name:'Hot Sauce',      block:11, val:0.12, fx:'Fire-Breathing' },
  { id:'donut',     name:'Stale Donut',    block:13, val:0.14, fx:'Cop Magnet' },
  { id:'coffee',    name:'Gas Station Coffee', block:16, val:0.16, fx:'Turbo' },
  { id:'pickle',    name:'Pickle Juice',   block:19, val:0.18, fx:'Puckered' },
  { id:'banana',    name:'Banana',         block:22, val:0.20, fx:'Slippery' },
  { id:'cheese',    name:'Spray Cheese',   block:26, val:0.23, fx:'Melty' },
  { id:'bubblegum', name:'Bubblegum',      block:31, val:0.26, fx:'Floaty' },
  { id:'glitter',   name:'Glitter',        block:37, val:0.30, fx:'Sparkling' },
  { id:'battery',   name:'Dead Battery',   block:44, val:0.35, fx:'Shocking' },
  { id:'moonrock',  name:'Moon Rock',      block:52, val:0.42, fx:'Anti-Gravity' }
];
// Secret recipes: exact sets of three.
export const RECIPES = [
  { id:'r1',  ing:['cola','gummies','hotsauce'],      name:'Volcano Snake',     bonus:0.30 },
  { id:'r2',  ing:['cola','coffee','donut'],          name:'Night Shift',       bonus:0.40 },
  { id:'r3',  ing:['donut','hotsauce','pickle'],      name:'Regret Supreme',    bonus:0.50 },
  { id:'r4',  ing:['banana','cola','gummies'],        name:'Slip N Slide',      bonus:0.55 },
  { id:'r5',  ing:['banana','cheese','pickle'],       name:'Midnight Fridge',   bonus:0.70 },
  { id:'r6',  ing:['cheese','coffee','hotsauce'],     name:'Truck Stop Royale', bonus:0.75 },
  { id:'r7',  ing:['bubblegum','cola','glitter'],     name:'Prom Night',        bonus:0.90 },
  { id:'r8',  ing:['bubblegum','donut','gummies'],    name:'Sugar Coma',        bonus:0.95 },
  { id:'r9',  ing:['battery','coffee','cola'],        name:'Heart Attack Lite', bonus:1.20 },
  { id:'r10', ing:['battery','cheese','glitter'],     name:'Robot Pizza',       bonus:1.40 },
  { id:'r11', ing:['banana','bubblegum','moonrock'],  name:'Space Monkey',      bonus:1.60 },
  { id:'r12', ing:['battery','glitter','moonrock'],   name:'The Big Bang',      bonus:2.00 }
];
// Secret favourite ingredient per product (+40%).
export const AFFINITY = ['hotsauce','cola','gummies','pickle','glitter','moonrock','battery','donut'];

export const RARITY = { common:{ name:'Common', color:'#b9c3d6' }, rare:{ name:'Rare', color:'#3fa8ff' }, epic:{ name:'Epic', color:'#c05bff' }, legend:{ name:'Legendary', color:'#ffb51a' } };
// stat: tap | crew | price | grow | crit | stash | tips | fever | boss | cool. val per level (fraction)
export const GEAR = [
  { id:'cap',      slot:'head', name:'Crown Cap',        rarity:'common', stat:'tap',   val:.15 },
  { id:'beanie',   slot:'head', name:'Dollar Beanie',    rarity:'common', stat:'grow',  val:.08 },
  { id:'durag',    slot:'head', name:'Velvet Durag',     rarity:'rare',   stat:'tips',  val:.35 },
  { id:'cone',     slot:'head', name:'Traffic Cone',     rarity:'epic',   stat:'tap',   val:.6 },
  { id:'crown',    slot:'head', name:'Actual Crown',     rarity:'legend', stat:'price', val:.8 },
  { id:'shades',   slot:'face', name:'Gas Station Shades', rarity:'common', stat:'crit', val:.01 },
  { id:'patch',    slot:'face', name:'Eye Patch',        rarity:'common', stat:'boss',  val:.15 },
  { id:'grill',    slot:'face', name:'Gold Grill',       rarity:'rare',   stat:'price', val:.2 },
  { id:'skimask',  slot:'face', name:'Pink Ski Mask',    rarity:'epic',   stat:'cool',  val:.12 },
  { id:'laser',    slot:'face', name:'Laser Goggles',    rarity:'legend', stat:'crit',  val:.03 },
  { id:'string',   slot:'neck', name:'Shoelace Chain',   rarity:'common', stat:'price', val:.08 },
  { id:'clock',    slot:'neck', name:'Wall Clock',       rarity:'common', stat:'fever', val:.1 },
  { id:'goldchain',slot:'neck', name:'Rope Chain',       rarity:'rare',   stat:'crew',  val:.3 },
  { id:'pretzel',  slot:'neck', name:'Pretzel Chain',    rarity:'epic',   stat:'tips',  val:.9 },
  { id:'disco',    slot:'neck', name:'Disco Ball Chain', rarity:'legend', stat:'fever', val:.4 },
  { id:'garbage',  slot:'fit',  name:'Garbage Bag',      rarity:'common', stat:'stash', val:.2 },
  { id:'apron',    slot:'fit',  name:'Kiss-The-Cook',    rarity:'common', stat:'grow',  val:.08 },
  { id:'puffer',   slot:'fit',  name:'Purple Puffer',    rarity:'rare',   stat:'stash', val:.6 },
  { id:'tux',      slot:'fit',  name:'Prom Tux',         rarity:'epic',   stat:'price', val:.4 },
  { id:'goldsuit', slot:'fit',  name:'Solid Gold Suit',  rarity:'legend', stat:'crew',  val:1 },
  { id:'socks',    slot:'feet', name:'One Sock',         rarity:'common', stat:'crew',  val:.1 },
  { id:'crocs',    slot:'feet', name:'Rubber Clogs',     rarity:'common', stat:'tap',   val:.15 },
  { id:'kicks',    slot:'feet', name:'Fresh Kicks',      rarity:'rare',   stat:'crew',  val:.3 },
  { id:'skates',   slot:'feet', name:'Neon Skates',      rarity:'epic',   stat:'grow',  val:.3 },
  { id:'rockets',  slot:'feet', name:'Rocket Boots',     rarity:'legend', stat:'boss',  val:.8 }
];
export const SLOTS = [['head','Head'],['face','Face'],['neck','Neck'],['fit','Fit'],['feet','Feet']];
export const STAT_NAMES = { tap:'tap power', crew:'crew speed', price:'prices', grow:'grow speed', crit:'BIG SALE chance', stash:'stash size', tips:'tips', fever:'FEVER power', boss:'power vs bosses', cool:'less heat' };
export const CRATES = {
  common: { name:'Shoebox',      items:1, odds:{ common:.8,  rare:.17, epic:.028, legend:.002 } },
  rare:   { name:'Duffel Bag',   items:2, odds:{ common:.45, rare:.42, epic:.115, legend:.015 } },
  epic:   { name:'Briefcase',    items:3, odds:{ common:.15, rare:.5,  epic:.29,  legend:.06 } },
  legend: { name:'Golden Safe',  items:3, odds:{ common:0,   rare:.35, epic:.45,  legend:.2 } }
};
export const TOOTH_SHOP = [
  { id:'rare',   name:'Duffel Bag',     text:'2 items, rare odds',      cost:8,  crate:'rare' },
  { id:'epic',   name:'Briefcase',      text:'3 items, epic odds',      cost:22, crate:'epic' },
  { id:'legend', name:'Golden Safe',    text:'3 items, 20% legendary each', cost:60, crate:'legend' },
  { id:'warp',   name:'Time Machine',   text:'2 hours of income, now',  cost:12, warp:7200 },
  { id:'cool',   name:'Bribe',          text:'All skills ready, heat to zero', cost:4, reset:true }
];

export const PERKS = [
  { id:'mouth',   name:'Silver Mouth',     icon:'ic_tap',     text:'Taps sell x1.5',              cost:2, growth:1.6, max:25 },
  { id:'loyal',   name:'Crew Loyalty',     icon:'ic_crew',    text:'Crew sells x1.35',            cost:2, growth:1.6, max:25 },
  { id:'thumb',   name:'Green Thumb',      icon:'ic_grow',    text:'Plants yield x1.35',          cost:2, growth:1.6, max:25 },
  { id:'trust',   name:'Trust Fund',       icon:'ic_cash',    text:'Start each city with cash',   cost:1, growth:2,   max:10 },
  { id:'shortcut',name:'Known Around Town',icon:'ic_empire',  text:'Start 4 blocks further',      cost:4, growth:1.8, max:10 },
  { id:'pockets', name:'Deep Pockets',     icon:'ic_stash',   text:'Stash +40%',                  cost:1, growth:1.7, max:10 },
  { id:'night',   name:'Night Shift',      icon:'ic_moon',    text:'Offline +10% and +2 hours',   cost:3, growth:1.7, max:5 },
  { id:'timer',   name:'Trash Talk',       icon:'ic_clock',   text:'+3s against bosses',          cost:3, growth:1.8, max:6 },
  { id:'feather', name:'Pigeon Whisperer', icon:'ic_gift',    text:'Pablo visits 15% more often', cost:3, growth:1.7, max:5 },
  { id:'luck',    name:'Lucky Tooth',      icon:'ic_tooth',   text:'Better crate odds',           cost:5, growth:1.9, max:8 },
  { id:'auto',    name:'Old Friends',      icon:'ic_auto',    text:'Start with the next auto-grower hired', cost:4, growth:1.7, max:8 },
  { id:'memory',  name:'Photographic Memory', icon:'ic_lab',  text:'Keep your lab mixes when you skip town', cost:12, growth:1, max:1 }
];

// Main quest line. stat = key in state.stats or a computed key (see engine questValue). reward: cash is seconds of income (min given).
export const QUESTS = [
  { text:'Plant your lucky seed',       stat:'planted',   n:1,   cash:0,   tip:'pot' },
  { text:'Harvest your first plant',    stat:'harvests',  n:1,   cash:3,   tip:'pot' },
  { text:'Serve 2 customers',           stat:'served',    n:2,   cash:8,   tip:'street' },
  { text:'Upgrade the Tin Can to 3',    stat:'pot0',      n:3,   cash:15,  tip:'grow' },
  { text:'Upgrade Jay to 3',            stat:'jay',       n:3,   cash:20,  tip:'crew' },
  { text:'Hire Mo to sell for you',     stat:'crew0',     n:1,   cash:30,  tip:'crew' },
  { text:'Clear Block 2',               stat:'block',     n:3,   cash:60,  tooth:2 },
  { text:'Grow Bodega Haze',            stat:'pot1',      n:1,   cash:60,  tip:'grow' },
  { text:'Hit FEVER',                   stat:'fevers',    n:1,   cash:80,  tooth:1, tip:'street' },
  { text:'Hire a grower for the Tin Can', stat:'autos',   n:1,   cash:120, tip:'grow' },
  { text:'Beat the rival on Block 5',   stat:'block',     n:6,   crate:'common' },
  { text:'Move into the tent',          stat:'hideout',   n:1,   cash:400, tooth:3, tip:'empire' },
  { text:'Catch Pablo the pigeon',      stat:'pigeons',   n:1,   tooth:2 },
  { text:'Get the Tin Can to 25',       stat:'pot0',      n:25,  cash:600, tip:'grow' },
  { text:'Dump a stash on the market',  stat:'dumps',     n:1,   tooth:2, tip:'market' },
  { text:'Grow Purple Stoop',           stat:'pot2',      n:1,   cash:1500, tip:'grow' },
  { text:'Beat Knuckles on Block 10',   stat:'block',     n:11,  crate:'rare' },
  { text:'Buy the van',                 stat:'hideout',   n:2,   tooth:4, tip:'empire' },
  { text:'Cook something in the lab',   stat:'cooks',     n:1,   tooth:3, tip:'lab' },
  { text:'Hide from the 5-0',           stat:'smooth',    n:1,   tooth:2 },
  { text:'Hire 3 different crew',       stat:'crewKinds', n:3,   cash:3e4, tip:'crew' },
  { text:'Reach Block 16',              stat:'block',     n:16,  crate:'common' },
  { text:'Discover 5 mixes',            stat:'mixes',     n:5,   tooth:4, tip:'lab' },
  { text:'Buy the trailer',             stat:'hideout',   n:3,   tooth:5, tip:'empire' },
  { text:'Beat Red Vic on Block 20',    stat:'block',     n:21,  crate:'rare' },
  { text:'Serve 1,000 customers',       stat:'served',    n:1000, tooth:5 },
  { text:'Move into Apartment 4B',      stat:'hideout',   n:4,   tooth:6, tip:'empire' },
  { text:'Beat Saint on Block 30',      stat:'block',     n:31,  crate:'epic' },
  { text:'Skip town for Street Cred',   stat:'prestiges', n:1,   tooth:10, tip:'empire' },
  { text:'Beat Big Mona on Block 40',   stat:'block',     n:41,  crate:'epic' },
  { text:'Buy the warehouse',           stat:'hideout',   n:6,   tooth:12, tip:'empire' },
  { text:'Find 4 secret recipes',       stat:'secrets',   n:4,   tooth:10, tip:'lab' },
  { text:'Beat Grit on Block 60',       stat:'block',     n:61,  crate:'legend' },
  { text:'Buy the private island',      stat:'hideout',   n:8,   crate:'legend', tip:'empire' },
  { text:'Dethrone Crown on Block 80',  stat:'block',     n:81,  crate:'legend', tooth:50 }
];

// Each tier gives +2% prices and a gold tooth.
export const ACHIEVEMENTS = [
  { id:'taps',      name:'Carpal Tunnel',      text:'Tap to sell',          stat:'taps',       tiers:[100,1000,5000,20000,100000] },
  { id:'served',    name:'People Person',      text:'Customers served',     stat:'served',     tiers:[25,250,2500,25000,250000] },
  { id:'harvests',  name:'Farmer Jay',         text:'Harvests',             stat:'harvests',   tiers:[20,200,2000,20000,200000] },
  { id:'earned',    name:'Mattress Money',     text:'Lifetime cash',        stat:'lifetime',   tiers:[1e3,1e6,1e9,1e12,1e15,1e18,1e21], money:true },
  { id:'bosses',    name:'Turf Accountant',    text:'Bosses beaten',        stat:'bosses',     tiers:[1,5,20,60,150] },
  { id:'crits',     name:'Smooth Operator',    text:'BIG SALES',            stat:'crits',      tiers:[10,100,1000,10000] },
  { id:'fevers',    name:'Hot To Trot',        text:'Fevers',               stat:'fevers',     tiers:[1,10,50,250] },
  { id:'pigeons',   name:'Bird Law',           text:'Pigeons caught',       stat:'pigeons',    tiers:[1,10,50,200] },
  { id:'smooth',    name:'Just A Box',         text:'Times hidden from 5-0',stat:'smooth',     tiers:[1,10,40,150] },
  { id:'busted',    name:'Learning Experience',text:'Times busted',         stat:'busted',     tiers:[1,10] },
  { id:'dumps',     name:'Wolf of Ash Street', text:'Market dumps',         stat:'dumps',      tiers:[1,20,100,500] },
  { id:'mixes',     name:'Mad Scientist',      text:'Mixes discovered',     stat:'mixes',      tiers:[1,10,40,100,200] },
  { id:'secrets',   name:'Secret Menu',        text:'Secret recipes found', stat:'secrets',    tiers:[1,4,8,12] },
  { id:'gear',      name:'Drip Too Hard',      text:'Gear collected',       stat:'gearKinds',  tiers:[1,8,16,25] },
  { id:'block',     name:'Block By Block',     text:'Furthest block',       stat:'bestBlock',  tiers:[10,25,50,80,120] },
  { id:'prestiges', name:'Witness Relocation', text:'Times skipped town',   stat:'prestiges',  tiers:[1,3,10,25] }
];

export const DAILY = [ { tooth:2 }, { crate:'common' }, { tooth:4 }, { crate:'rare' }, { tooth:6 }, { crate:'rare' }, { crate:'epic', tooth:10 } ];

export const NEWS = [ // market events
  { text:'Drought upstate! Everyone wants {p}.',               lo:2.4, hi:3.6 },
  { text:'Famous rapper name-drops {p}.',                      lo:2.6, hi:4 },
  { text:'5-0 seized a boatload of {p}. Prices exploding.',    lo:2.2, hi:3.4 },
  { text:'Wellness influencer calls {p} "basically a salad".', lo:2,   hi:3 },
  { text:'College is back. {p} is flying.',                    lo:1.8, hi:2.8 },
  { text:'Somebody left a truck of {p} unlocked. Flooded.',    lo:.2,  hi:.35 },
  { text:'Rumour: {p} makes you like jazz. Demand tanks.',     lo:.22, hi:.4 },
  { text:'Two-for-one {p} at the car wash.',                   lo:.3,  hi:.45 }
];
export const PIGEON_BUFFS = [
  { id:'rich',   name:'PIGEON MONEY',   text:'Cash drop!', weight:35 },
  { id:'frenzy', name:'BLOCK IS HOT',   text:'Prices x5 for 25s', weight:28, dur:25, price:5 },
  { id:'click',  name:'GOLDEN THUMB',   text:'Taps x15 for 12s',  weight:17, dur:12, tap:15 },
  { id:'grow',   name:'BIRD FERTILIZER',text:'Pots x8 speed for 25s', weight:12, dur:25, grow:8 },
  { id:'tooth',  name:'GOLD TOOTH',     text:'Whose is this?!', weight:8 }
];
