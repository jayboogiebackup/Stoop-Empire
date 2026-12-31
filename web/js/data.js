// All tunable content lives here. No logic.
// Try-outs the owner has not signed off yet go here, all off in the shipped game.
export const FLAGS = {};
export const PABLO = { first: 90, combo: 8 }; // seconds from his feature opening to the first visit; seconds a catch adds to every bonus already running
// Crank the lamp: a hotbar plant with a lamp (from level `lv`) can be pushed to `mult` times its own speed. Heat fills in `heat` seconds, then it POPS
// and that plant stands in the dark for `dark` seconds. Switched off in time it needs `cool` seconds before the next go (less after a very short one),
// so staying on longer pays. `police` = 5-0 heat a pop adds. `full` = share of the stash at which there is no point in burning it.
export const LAMP = { lv: 20, mult: 3, heat: 20, cool: 14, warn: .68, dark: 60, police: .25, full: .97 };
export const PRODUCTS = [
  // id, name, base cost, cost growth, grow seconds, units per level, unit value, flavour
  { id:'p1', name:'Ditch Weed',    pot:'Tin Can',        cost:25, growth:1.22, time:4,  units:5, value:1,     color:'#7bbf3a', blurb:'Tastes like a lawnmower.' },
  { id:'p2', name:'Bodega Haze',   pot:'Coffee Tub',     cost:700, growth:1.24, time:6,  units:12, value:1.8,     color:'#4fd13e', blurb:'Comes with a free cat hair.' },
  { id:'p3', name:'Purple Stoop',  pot:'Paint Bucket',   cost:5e4, growth:1.24, time:9,  units:36, value:4.5,    color:'#a45bff', blurb:'Sit down before you stand up.' },
  { id:'p4', name:'Sour Landlord', pot:'Bathtub Corner', cost:4e6, growth:1.24, time:13, units:110, value:12,   color:'#d7e83a', blurb:'Hits on the first of the month.' },
  { id:'p5', name:'Disco Shrooms', pot:'Old Sneaker',    cost:3.6e8, growth:1.24, time:18, units:324, value:34,  color:'#ff5fb0', blurb:'The carpet is dancing. So are you.' },
  { id:'p6', name:'Moon Cactus',   pot:'Space Helmet',   cost:3e10, growth:1.24, time:25, units:1000, value:95,  color:'#4fd8ff', blurb:'One small step. Then a nap.' },
  { id:'p7', name:'Alien Breath',  pot:'UFO Tray',       cost:3.2e12, growth:1.24, time:34, units:3060, value:290, color:'#6dffb0', blurb:'It blinked at you.' },
  { id:'p8', name:'Crown Kush',    pot:'Golden Throne',  cost:3e14, growth:1.24, time:45, units:9000, value:980, color:'#ffc21a', blurb:'Your lungs need a dress code.' }
];

export const CREW = [
  // sell = units per second per level
  { id:'c1', block:3, name:'Mo',              cost:350, growth:1.24, sell:1,   blurb:'Best friend. Works for snacks.' },
  { id:'c2', block:12, name:'Grandma Pearl',   cost:1e4, growth:1.24, sell:2.2, blurb:'Nobody searches the purse.' },
  { id:'c3', block:17, name:'Taco Cart Flaco', cost:3.2e5, growth:1.24, sell:5,   blurb:'Ask for the "green sauce".' },
  { id:'c4', block:22, name:'Ice Cream Terry', cost:1.1e7, growth:1.24, sell:11,  blurb:'The jingle is a code.' },
  { id:'c5', block:28, name:'DJ Static',       cost:4.2e8, growth:1.24, sell:24,  blurb:'Drops the bass and the bag.' },
  { id:'c6', block:36, name:'Officer Dirty',   cost:1.6e10, growth:1.24, sell:55,  blurb:'Protects. Serves. Invoices.' },
  { id:'c7', block:47, name:'Yacht Chad',      cost:7e11, growth:1.24, sell:125, blurb:'Knows a guy in every marina.' },
  { id:'c8', block:60, name:'HUSTLE-BOT 9000', cost:3e13, growth:1.24, sell:280, blurb:'BEEP. FIRST ONE IS FREE. BOOP.' }
];

export const JAY = { cost:45, growth:1.17 };
// Steps towards a pot that runs itself, bought per pot before the full auto-grower. rate = share of the full speed at which it picks and
// replants on its own (tapping stays much faster). cost = times the pot's base price, like T.autoCost.
// harvests: not offered before this many harvests in total, so the steps come one at a time.
export const RIGS = [
  { id:'drip',  icon:'ic_bottle', name:'Drip Bottle', cost:12, rate:.3, text:'Slow auto' },
  { id:'timer', icon:'mod_timer', name:'Egg Timer',   cost:46, rate:.6, text:'Fast auto', harvests:110 }
];
export const MILESTONES = [25, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000];

// The climb. Every home opens when a district boss falls, and every move is a cutscene.
export const HIDEOUTS = [
  { id:'box',        name:'Cardboard Box',  cost:0,      block:1,  pots:2, blurb:'Rent-free. Wall-free, mostly.' },
  { id:'bench',      name:'Park Bench',     cost:4.5e4,  block:11, pots:3, blurb:'Middle of the city. Great light. Bad neighbours: pigeons.' },
  { id:'motel',      name:'Motel Room 7',   cost:5e6,    block:21, pots:4, blurb:'A door! A real one! It even locks sometimes.' },
  { id:'apartment',  name:'Apartment 4B',   cost:3.5e8,  block:31, pots:5, blurb:'Upstairs neighbour is a tap dancer.' },
  { id:'trap',       name:'The Trap House', cost:2.6e10, block:41, pots:6, blurb:'Nine locks. One of them works.' },
  { id:'growhouse',  name:'Grow House',     cost:2.8e12, block:51, pots:7, blurb:'The electric bill has its own zip code.' },
  { id:'warehouse',  name:'Warehouse',      cost:3.4e14, block:61, pots:8, blurb:'Imports. Exports. Mostly exports.' },
  { id:'mansion',    name:'The Mansion',    cost:6e16,   block:71, pots:8, blurb:'Seventeen bathrooms. One towel.' },
  { id:'island',     name:'Private Island', cost:1.8e19, block:81, pots:8, blurb:'The volcano is decorative. Probably.' }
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
const potUp = (i, need, k) => ({ id:`u_p${i+1}_${need}`, icon:`bag_p${i+1}`, name:[['Miracle Fertilizer','Grow Lamp','Mozart Speakers','Rent Increase','Disco Ball','Zero-G Soil','Abduction Beam','Royal Jelly'],['Vitamin Soda','Cat Repellent','Velvet Rope','Eviction Notice','Lava Lamp','Moon Dust','Probe Upgrade','Diamond Water']][k][i], text:`${PRODUCTS[i].name} yields x${k?3:2}`, cost:PRODUCTS[i].cost*(k?5e4:1000), need:['pot',i,need], fx:{ pot:i, mult:k?3:2 } });
const crewUp = (i, need, k) => ({ id:`u_c${i+1}_${need}`, icon:`c${i+1}_head`, name:[['Better Snacks','Bigger Purse','Extra Salsa','Louder Jingle','Subwoofer','New Badge','Second Yacht','Turbo Mode'],['BMX Pegs','Bingo Network','Flaming Tacos','Soft Serve Cannon','Laser Show','Donut Fund','Yacht on a Yacht','Feelings Chip']][k][i], text:`${CREW[i].name} sells x${k?3:2}`, cost:CREW[i].cost*(k?1.6e4:300), need:['crew',i,need], fx:{ crew:i, mult:k?3:2 } });
export const UPGRADES = [
  { id:'u_t1', icon:'ic_tap',  name:'Finger Guns',      text:'Tap sells x2',                    cost:3600,    need:['jay',0,5],   fx:{ tap:2 } },
  { id:'u_x1', icon:'ic_crit', name:'Silver Tongue',    text:'8% of taps are BIG SALES (x8)',   cost:8e3,   need:['jay',0,8],   fx:{ crit:.05 } },
  { id:'u_h1', icon:'ic_hype', name:'Boombox',          text:'Hype fills 30% faster',           cost:4.8e4,  need:['jay',0,12],  fx:{ hype:.3 } },
  { id:'u_t2', icon:'ic_tap',  name:'Two-Hand Hustle',  text:'Tap sells x2',                    cost:3.6e5,   need:['jay',0,20],  fx:{ tap:2 } },
  { id:'u_s1', icon:'ic_auto', name:'Walkie-Talkies',   text:'Taps also sell 5% of crew speed', cost:2.6e6,  need:['jay',0,25],  fx:{ share:.05 } },
  { id:'u_x2', icon:'ic_crit', name:'Gold Business Cards', text:'BIG SALES pay x15',            cost:2.2e7, need:['jay',0,35],  fx:{ critMult:7 } },
  { id:'u_t3', icon:'ic_tap',  name:'Third Arm',        text:'Tap sells x3',                    cost:3.6e8, need:['jay',0,50],  fx:{ tap:3 } },
  { id:'u_h2', icon:'ic_hype', name:'Smoke Machine',    text:'FEVER lasts 5s longer',           cost:5.4e9,   need:['jay',0,60],  fx:{ feverTime:5 } },
  { id:'u_s2', icon:'ic_auto', name:'Group Chat',       text:'Taps also sell 10% of crew speed',cost:1.3e11,   need:['jay',0,75],  fx:{ share:.1 } },
  { id:'u_x3', icon:'ic_crit', name:'Hypnosis Watch',   text:'+7% BIG SALE chance',             cost:3.6e12, need:['jay',0,90],  fx:{ crit:.07 } },
  { id:'u_t4', icon:'ic_tap',  name:'Clone Jay',        text:'Tap sells x4',                    cost:1.8e14,  need:['jay',0,110], fx:{ tap:4 } },
  { id:'u_s3', icon:'ic_auto', name:'Hive Mind',        text:'Taps also sell 15% of crew speed',cost:1.8e16,  need:['jay',0,140], fx:{ share:.15 } },
  { id:'u_k1', icon:'mod_cooler', name:'Ice Pack',      text:'Lamps cool down twice as fast',   cost:3e5,   need:['cranks',0,3],  fx:{ lampCool:.5 } },
  { id:'u_k2', icon:'mod_over',   name:'Overclocker',   text:'Cranked lamps grow x4, not x3',   cost:1.2e7, need:['cranks',0,10], fx:{ lampMult:1 } },
  ...PRODUCTS.map((_, i) => potUp(i, 20, 0)), ...PRODUCTS.map((_, i) => potUp(i, 60, 1)),
  ...CREW.map((_, i) => crewUp(i, 20, 0)), ...CREW.map((_, i) => crewUp(i, 60, 1))
];

export const SKILLS = [
  { id:'flash',   name:'Flash Sale',   text:'15 free taps per second for 15s',   block:9,  dur:15, cd:120 },
  { id:'miracle', name:'Miracle Grow', text:'Every pot ripens now, x3 speed 10s', block:14, dur:10, cd:180 },
  { id:'lowkey',  name:'Low Key',      text:'Heat to zero, crew x2 for 30s',     block:19, dur:30, cd:240 },
  { id:'party',   name:'Block Party',  text:'All prices x3 for 20s',             block:24, dur:20, cd:300 }
];

export const INGREDIENTS = [
  { id:'cola',      name:'Flat Cola',      block:1, val:0.10, fx:'Fizzy' },
  { id:'gummies',   name:'Gummy Worms',    block:1, val:0.11, fx:'Wiggly' },
  { id:'hotsauce',  name:'Hot Sauce',      block:1, val:0.12, fx:'Fire-Breathing' },
  { id:'donut',     name:'Stale Donut',    block:33, val:0.14, fx:'Cop Magnet' },
  { id:'coffee',    name:'Gas Station Coffee', block:35, val:0.16, fx:'Turbo' },
  { id:'pickle',    name:'Pickle Juice',   block:37, val:0.18, fx:'Puckered' },
  { id:'banana',    name:'Banana',         block:39, val:0.20, fx:'Slippery' },
  { id:'cheese',    name:'Spray Cheese',   block:42, val:0.23, fx:'Melty' },
  { id:'bubblegum', name:'Bubblegum',      block:46, val:0.26, fx:'Floaty' },
  { id:'glitter',   name:'Glitter',        block:50, val:0.30, fx:'Sparkling' },
  { id:'battery',   name:'Dead Battery',   block:55, val:0.35, fx:'Shocking' },
  { id:'moonrock',  name:'Moon Rock',      block:62, val:0.42, fx:'Anti-Gravity' }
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

// The game opens one thing at a time. A feature opens when its condition holds; g.has(id) is the only gate anyone checks.
// need: [stat, n]. say: shown once as the unlock card (none = it just quietly appears).
export const FEATURES = [
  { id:'sell',     need:['harvests',1] },
  { id:'cash',     need:['lifetime',1] },
  { id:'grow',     need:['served',3],    say:['UPGRADE THE CAN', 'More dirt, more product.'],              icon:'ic_grow' },
  { id:'jay',      need:['pot0',3],      say:['PRACTICE YOUR PITCH', 'Upgrade Jay. Every tap sells more.'], icon:'jay_head' },
  { id:'goals',    need:['jay',2] },
  { id:'blocks',   need:['block',2],     say:['A NEW BLOCK', 'Ten happy customers clears a block.'],       icon:'ic_empire' },
  { id:'crew',     need:['block',3],     say:['MO WANTS IN', 'Hire help. They sell while you do nothing.'], icon:'c1_head' },
  { id:'hype',     need:['block',4],     say:['HYPE', 'Tap fast to fill it. Fill it for FEVER.'],          icon:'ic_hype' },
  { id:'pigeon',   need:['block',4] },
  { id:'rig',      need:['harvests',60], say:['A DRIP BOTTLE', 'The can picks itself. Slowly. You are still faster.'], icon:'ic_bottle' },
  { id:'boss',     need:['block',5] },
  { id:'seeds',    need:['block',6],     say:['BETTER SEEDS', 'A second pot. Better product. Two plants on the bar.'], icon:'bag_p2' },
  { id:'auto',     need:['block',7],    say:['HIRE A GROWER', 'Full speed, no hands. Even while you sleep.'],         icon:'ic_auto' },
  { id:'cops',     need:['block',8] },
  { id:'skills',   need:['block',9],     say:['FLASH SALE', 'Your first move. Tap the icon on the right.'], icon:'sk_flash' },
  { id:'ups',      need:['block',10],     say:['TRICKS OF THE TRADE', 'One-off upgrades that change everything.'], icon:'ic_up' },
  { id:'home',     need:['block',11],    say:['GET OUT OF THE BOX', 'There is a bench in the park with your name on it.'], icon:'ic_hideout' },
  { id:'map',      need:['hideout',1],   say:['THE MAP', 'See how far you came. Your corners pay you there.'], icon:'ic_empire' },
  { id:'crank',    need:['block',12], and:['lamps',1], say:['CRANK THE LAMP', 'Tap a lamp: x3 growth. Tap it again before it pops!'], icon:'ic_lamp' },
  { id:'drip',     need:['block',14],    say:['DRIP', 'Open crates. Wear nonsense. Get stronger.'],        icon:'ic_drip' },
  { id:'room',     need:['pot2',1],      say:['THE GROW ROOM', 'Swipe the list down to see every plant.'], icon:'ic_grow' },
  { id:'trophies', need:['block',16],    say:['TROPHIES', 'Bragging rights that raise your prices.'],      icon:'ic_trophy' },
  { id:'market',   need:['block',18],    say:['THE MARKET', 'Prices swing. Dump your stash on a spike.'],   icon:'ic_market' },
  { id:'phone',    need:['hideout',2],   say:['A PHONE', 'People text you orders. Big ones. Take your time.'], icon:'ic_info' },
  { id:'lab',      need:['hideout',3],   say:['THE KITCHEN', 'Mix silly things into your product.'],        icon:'ic_lab' },
  { id:'skip',     need:['block',41],    say:['SKIP TOWN', 'New city, same box, bigger name.'],             icon:'ic_skip' }
];

// Story scenes, in order. need: [stat, n]. Each plays once, at the first calm moment; the Map can replay them.
export const STORY = [
  { id:'intro',      title:'Tuesday',             need:['served',0] },
  { id:'mo',         title:'Best Friend, Worst Bike', need:['block',3] },
  { id:'dave',       title:'Discount Dave',       need:['block',5] },
  { id:'five0',      title:'Nice Box',            need:['block',8] },
  { id:'b1',         title:'Knuckles',            need:['block',10] },
  { id:'bench',      title:'A Room With A View',  need:['hideout',1] },
  { id:'pearl',      title:'Grandma Pearl',       need:['block',12] },
  { id:'flaco',      title:'The Green Sauce',     need:['block',17] },
  { id:'b2',         title:'Red Vic',             need:['block',20] },
  { id:'motel',      title:'Vacancy',             need:['hideout',2] },
  { id:'terry',      title:'The Jingle',          need:['block',22] },
  { id:'static',     title:'Bass Problems',       need:['block',28] },
  { id:'b3',         title:'Saint',               need:['block',30] },
  { id:'apartment',  title:'4B',                  need:['hideout',3] },
  { id:'dirty',      title:'To Protect And Invoice', need:['block',36] },
  { id:'b4',         title:'Big Mona',            need:['block',40] },
  { id:'trap',       title:'Nine Locks',          need:['hideout',4] },
  { id:'raid',       title:'Too Hot',             need:['block',43] },
  { id:'chad',       title:'Ahoy, Bro',           need:['block',47] },
  { id:'b5',         title:'Duke',                need:['block',50] },
  { id:'growhouse',  title:'Lights On',           need:['hideout',5] },
  { id:'bot',        title:'Beep',                need:['block',60] },
  { id:'b6',         title:'Grit',                need:['block',60] },
  { id:'warehouse',  title:'Import, Export',      need:['hideout',6] },
  { id:'b7',         title:'The Judge',           need:['block',70] },
  { id:'mansion',    title:'Seventeen Bathrooms', need:['hideout',7] },
  { id:'b8',         title:'Crown',               need:['block',80] },
  { id:'king',       title:'One Chair',           need:['block',81] },
  { id:'island',     title:'Tin Can',             need:['hideout',8] }
];

// Phone orders: who texts, what they say. {n} units of {p}.
export const TEXTS = [
  { k:'k1',  text:'bro. BRO. {n} {p}. its an emergency (drum circle)' },
  { k:'k2',  text:'Need {n} {p} for the kitten rescue gala. Black tie.' },
  { k:'k3',  text:'hiii retreat this weekend!! {n} {p} pls. namaste. cash ok?' },
  { k:'k4',  text:'quarterly review monday. {n} {p}. do not reply all' },
  { k:'k5',  text:'BINGO NIGHT. {n} {p}. HOW DO I TURN OFF CAPS' },
  { k:'k6',  text:'TOGA 2: THE TOGENING. {n} {p}. its historical' },
  { k:'k7',  text:'Darling, opening night. {n} {p} to the stage door.' },
  { k:'k8',  text:'my poetry reading needs {n} {p}. nobody else is coming' },
  { k:'k9',  text:'Whole site is on break til Thursday. {n} {p}.' },
  { k:'k11', text:'Hello from the hotel! Is {n} {p} a normal souvenir?' },
  { k:'k12', text:'we are one (1) normal man. {n} {p}. also any open bins' },
  { k:'vip', text:'my people will call your people. {n} {p}. who are your people' }
];

// Main quest line. stat = key in state.stats or a computed key (see engine g.value). cash = minimum, scaled by income.
export const QUESTS = [
  { text:'Upgrade the Tin Can to 5',    stat:'pot0',      n:5,   cash:15,  tip:'grow' },
  { text:'Upgrade Jay to 5',            stat:'jay',       n:5,   cash:20,  tip:'crew' },
  { text:'Clear Block 2',               stat:'block',     n:3,   cash:40 },
  { text:'Hire Mo to sell for you',     stat:'crew0',     n:1,   cash:60,  tip:'crew' },
  { text:'Hit FEVER',                   stat:'fevers',    n:1,   tooth:2, tip:'street' },
  { text:'Beat the rival on Block 5',   stat:'block',     n:6,   crate:'common' },
  { text:'Buy Bodega Haze seeds',       stat:'pot1',      n:1,   cash:250, tip:'grow' },
  { text:'Hide from the 5-0',           stat:'smooth',    n:1,   tooth:2 },
  { text:'Hire a grower for the Tin Can', stat:'autos',   n:1,   tooth:2, tip:'grow' },
  { text:'Get the Tin Can to 25',       stat:'pot0',      n:25,  cash:600, tip:'grow' },
  { text:'Beat Knuckles on Block 10',   stat:'block',     n:11,  crate:'rare' },
  { text:'Move to the park bench',      stat:'hideout',   n:1,   tooth:4, tip:'empire' },
  { text:'Collect from a corner',       stat:'corners',   n:1,   tooth:2, tip:'map' },
  { text:'Hire Grandma Pearl',          stat:'crew1',     n:1,   cash:3e3, tip:'crew' },
  { text:'Grow Purple Stoop',           stat:'pot2',      n:1,   cash:1e4, tip:'grow' },
  { text:'Catch Pablo the pigeon',      stat:'pigeons',   n:1,   tooth:2 },
  { text:'Open a crate',                stat:'gearKinds', n:1,   tooth:2, tip:'drip' },
  { text:'Reach Block 16',              stat:'block',     n:16,  crate:'common' },
  { text:'Dump a stash on the market',  stat:'dumps',     n:1,   tooth:3, tip:'market' },
  { text:'Beat Red Vic on Block 20',    stat:'block',     n:21,  crate:'rare' },
  { text:'Check in to the motel',       stat:'hideout',   n:2,   tooth:6, tip:'empire' },
  { text:'Fill a phone order',          stat:'orders',    n:1,   tooth:4, tip:'phone' },
  { text:'Hire 4 different crew',       stat:'crewKinds', n:4,   cash:1e6, tip:'crew' },
  { text:'Collect from corners 15 times', stat:'corners', n:15,  crate:'rare', tip:'map' },
  { text:'Beat Saint on Block 30',      stat:'block',     n:31,  crate:'epic' },
  { text:'Sign the lease on 4B',        stat:'hideout',   n:3,   tooth:8, tip:'empire' },
  { text:'Cook something in the kitchen', stat:'cooks',   n:1,   tooth:3, tip:'lab' },
  { text:'Discover 5 mixes',            stat:'mixes',     n:5,   tooth:5, tip:'lab' },
  { text:'Fill 10 phone orders',        stat:'orders',    n:10,  crate:'epic', tip:'phone' },
  { text:'Beat Big Mona on Block 40',   stat:'block',     n:41,  crate:'epic' },
  { text:'Get the trap house',          stat:'hideout',   n:4,   tooth:10, tip:'empire' },
  { text:'Skip town for Street Cred',   stat:'prestiges', n:1,   tooth:12, tip:'empire' },
  { text:'Find 4 secret recipes',       stat:'secrets',   n:4,   tooth:10, tip:'lab' },
  { text:'Beat Duke on Block 50',       stat:'block',     n:51,  crate:'epic' },
  { text:'Open the grow house',         stat:'hideout',   n:5,   tooth:12, tip:'empire' },
  { text:'Beat Grit on Block 60',       stat:'block',     n:61,  crate:'legend' },
  { text:'Buy the warehouse',           stat:'hideout',   n:6,   tooth:15, tip:'empire' },
  { text:'Beat The Judge on Block 70',  stat:'block',     n:71,  crate:'legend' },
  { text:'Buy the mansion',             stat:'hideout',   n:7,   tooth:20, tip:'empire' },
  { text:'Dethrone Crown on Block 80',  stat:'block',     n:81,  crate:'legend', tooth:50 },
  { text:'Retire to the island',        stat:'hideout',   n:8,   crate:'legend', tooth:50, tip:'empire' }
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
  { id:'frenzy', name:'BLOCK IS HOT',   text:'Prices x3 for 25s', weight:28, dur:25, price:3 },
  { id:'click',  name:'GOLDEN THUMB',   text:'Taps x7 for 12s',  weight:17, dur:12, tap:7 },
  { id:'grow',   name:'BIRD FERTILIZER',text:'Pots x8 speed for 25s', weight:12, dur:25, grow:8 },
  { id:'tooth',  name:'GOLD TOOTH',     text:'Whose is this?!', weight:8 }
];
