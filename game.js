// ============================================
// CANOPY COMMANDER: O2 TYCOON — v4
// ============================================

// ===== SOUND ENGINE =====
const Sound = {
  ctx: null, enabled: true,
  init() { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {} },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  tone(freq, dur, type = 'sine', vol = 0.12) {
    if (!this.enabled || !this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq; g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    o.connect(g); g.connect(this.ctx.destination); o.start(); o.stop(this.ctx.currentTime + dur);
  },
  plant()   { this.tone(440,0.08); setTimeout(()=>this.tone(554,0.08),60); },
  water()   { this.tone(330,0.12,'sine',0.08); setTimeout(()=>this.tone(440,0.1,'sine',0.08),80); },
  grow()    { this.tone(523,0.08); setTimeout(()=>this.tone(659,0.08),70); setTimeout(()=>this.tone(784,0.12),140); },
  threat()  { this.tone(220,0.15,'sawtooth',0.08); setTimeout(()=>this.tone(200,0.15,'sawtooth',0.08),160); },
  correct() { this.tone(523,0.08); setTimeout(()=>this.tone(659,0.08),90); setTimeout(()=>this.tone(784,0.15),180); },
  wrong()   { this.tone(300,0.12,'sawtooth',0.06); setTimeout(()=>this.tone(250,0.15,'sawtooth',0.06),130); },
  achieve() { this.tone(523,0.08); setTimeout(()=>this.tone(659,0.06),80); setTimeout(()=>this.tone(784,0.06),150); setTimeout(()=>this.tone(1047,0.15),220); },
  victory() { [0,120,240,360,480,600].forEach((d,i)=>setTimeout(()=>this.tone([523,659,784,1047,784,1047][i],0.15,'sine',0.1),d)); },
  click()   { this.tone(600,0.04,'sine',0.04); },
  disease() { this.tone(180,0.2,'sawtooth',0.06); setTimeout(()=>this.tone(160,0.25,'sawtooth',0.06),200); }
};

// ===== TREE DATA =====
const TREE_SPECIES = {
  birch:    { name:"Silver Birch",    emoji:"🌳", cost:10,    growthTime:30,   o2PerSec:1,   origin:"Belgium",    rp:0,  waterDur:30, tropical:false },
  pine:     { name:"Scots Pine",      emoji:"🌲", cost:50,    growthTime:120,  o2PerSec:5,   origin:"Europe",     rp:0,  waterDur:30, tropical:false },
  oak:      { name:"European Oak",    emoji:"🍃", cost:250,   growthTime:300,  o2PerSec:30,  origin:"Belgium",    rp:3,  waterDur:30, tropical:false },
  bamboo:   { name:"Giant Bamboo",    emoji:"🎋", cost:500,   growthTime:60,   o2PerSec:15,  origin:"Asia",       rp:8,  waterDur:15, tropical:true },
  mahogany: { name:"Amazon Mahogany", emoji:"🌴", cost:1000,  growthTime:600,  o2PerSec:100, origin:"S. America", rp:12, waterDur:30, tropical:true },
  sequoia:  { name:"Giant Sequoia",   emoji:"🏔️", cost:5000,  growthTime:1200, o2PerSec:500, origin:"N. America", rp:20, waterDur:30, tropical:false }
};
const TREE_INFO = {
  birch:"Silver Birch is a pioneer species — one of the first to grow on empty land after fires. It thrives in poor soil and its white bark reflects sunlight. In Belgium, it's common across the Ardennes.",
  pine:"Scots Pine is Europe's most widespread conifer, from Scotland to Siberia. Its evergreen needles work all year, and deep taproots prevent soil erosion. Pine forests shelter red squirrels and crossbills.",
  oak:"European Oak can live over 1,000 years! A single oak supports 2,000+ species of insects, birds, and fungi. Belgium's oldest oaks stand in the Sonian Forest. Acorns feed deer, squirrels, and jays.",
  bamboo:"Bamboo is technically a grass, not a tree — and the fastest-growing plant on Earth (91 cm/day!). It releases 35% more oxygen than equivalent trees. In Asia, it's used for building, food, and clothing!",
  mahogany:"Amazon Mahogany's valuable wood makes it a prime target for illegal loggers. One tree can be worth thousands of dollars. Protecting these giants preserves the Amazon — home to 10% of all species on Earth.",
  sequoia:"Giant Sequoias are the largest living organisms on Earth by volume. They live 3,000+ years, grow 90+ meters tall, and have bark 60 cm thick that protects them from fire. They exist only in California's Sierra Nevada."
};

// ===== TOOLS =====
const PLANTING_TOOLS = {
  trowel:  { name:"Rusty Trowel",   count:1,   cost:0,     rp:0,  desc:"Plant 1 seed per click" },
  spade:   { name:"Pro Spade",      count:5,   cost:100,   rp:5,  desc:"Plant up to 5 seeds" },
  planter: { name:"Push Planter",   count:20,  cost:1000,  rp:12, desc:"Plant up to 20 seeds" },
  tractor: { name:"Tractor Seeder", count:100, cost:10000, rp:20, desc:"Fill the whole grid!" }
};
const WATERING_TOOLS = {
  can:       { name:"Watering Can",     count:1,   cost:0,    auto:false, rp:0,  desc:"Water 1 plot per click" },
  hose:      { name:"Garden Hose",      count:5,   cost:50,   auto:false, rp:3,  desc:"Water 5 plots per click" },
  sprinkler: { name:"Sprinkler System", count:9,   cost:500,  auto:true,  rp:8,  desc:"Auto-waters 9 plots/tick" },
  drone:     { name:"Hydro-Drone",      count:999, cost:5000, auto:true,  rp:20, desc:"Auto-waters everything!" }
};
const FENCE_TYPES = {
  twine: { name:"Twine & Sticks",  strength:1, duration:60,       cost:10,   rp:0,  desc:"Stops rabbits, 1 min" },
  wire:  { name:"Wire Mesh",       strength:2, duration:300,      cost:100,  rp:5,  desc:"Stops deer, 5 min" },
  steel: { name:"Steel Barricade", strength:3, duration:Infinity, cost:1000, rp:12, desc:"Stops everything, permanent" }
};
const STAFF_TYPES = {
  volunteer: { name:"Student Volunteer", costPerMin:50,  emoji:"🧑‍🌾", rp:0,  desc:"Auto-plants birch seeds" },
  biologist: { name:"Biologist",         costPerMin:200, emoji:"🔬", rp:8,  desc:"+20% growth, slows disease" },
  ranger:    { name:"Forest Ranger",     costPerMin:500, emoji:"🛡️", rp:12, desc:"Auto-defeats threats" }
};
const STAFF_CAP = 5;
const THREAT_TYPES = {
  rabbit: { name:"Rabbit", emoji:"🐰", strength:1, timer:8  },
  deer:   { name:"Deer",   emoji:"🦌", strength:2, timer:10 },
  logger: { name:"Logger", emoji:"🪓", strength:3, timer:12 }
};

// ===== PROGRESSION =====
const LAND_LEVELS = [
  { size:10, cost:0,       rp:0,  name:"Small Plot" },
  { size:12, cost:2000,    rp:5,  name:"Forest Clearing" },
  { size:14, cost:10000,   rp:12, name:"Woodland" },
  { size:16, cost:50000,   rp:20, name:"Forest Reserve" },
  { size:18, cost:200000,  rp:35, name:"National Park" },
  { size:20, cost:1000000, rp:50, name:"Wilderness" }
];
const BIODIVERSITY_BONUSES = { 0:0, 1:0, 2:5, 3:15, 4:30, 5:50, 6:100 };
const PLAYER_RANKS = [
  { rp:0,  title:"Seedling Scout" },
  { rp:5,  title:"Sapling Ranger" },
  { rp:15, title:"Canopy Guardian" },
  { rp:30, title:"Forest Protector" },
  { rp:50, title:"Woodland Legend" }
];
const SEASONS = [
  { name:"Spring", emoji:"🌸", growthMult:1.3, desc:"+30% growth, double planting bonus" },
  { name:"Summer", emoji:"☀️", growthMult:1.0, desc:"Normal growth, wildfire risk, 2× positive events" },
  { name:"Autumn", emoji:"🍂", growthMult:0.8, desc:"-20% growth, more loggers" },
  { name:"Winter", emoji:"❄️", growthMult:0.5, desc:"-50% growth, frost danger for tropical trees" }
];
const SEASON_DURATION = 60;

// ===== ACHIEVEMENTS =====
const ACHIEVEMENTS = [
  { id:"first_seed",   name:"First Seed",       icon:"🌱", desc:"Plant your first tree" },
  { id:"green_thumb",  name:"Green Thumb",       icon:"🌳", desc:"Grow 10 mature trees" },
  { id:"quiz_whiz",    name:"Quiz Whiz",         icon:"🦉", desc:"Answer 10 quizzes correctly" },
  { id:"diversity",    name:"Bio Champion",      icon:"🌍", desc:"Plant all 6 tree species" },
  { id:"defender",     name:"Forest Defender",   icon:"🛡️", desc:"Stop 5 threats" },
  { id:"o2_100k",      name:"O2 Powerhouse",     icon:"💰", desc:"Produce 100,000 total O2" },
  { id:"streak5",      name:"Streak Master",     icon:"🔥", desc:"Get a 5x quiz streak" },
  { id:"expander",     name:"Land Baron",        icon:"🗺️", desc:"Expand your land" },
  { id:"team_leader",  name:"Team Leader",       icon:"👥", desc:"Hire 3 staff members" },
  { id:"eco_75",       name:"Ecosystem Hero",    icon:"🌿", desc:"Reach 75% ecosystem health" },
  { id:"scholar",      name:"Forest Scholar",    icon:"📚", desc:"Answer 25 quizzes correctly" },
  { id:"reforester",   name:"Master Reforester", icon:"🏆", desc:"Have 100 living trees at once" }
];

// ===== VICTORY =====
const VICTORY_CONDITIONS = [
  { id:"vc_o2",      label:"Produce 100,000 O2",       check: gs => gs.totalO2Produced >= 100000 },
  { id:"vc_species", label:"All 6 species alive",       check: () => getUniqueSpecies() >= 6 },
  { id:"vc_eco",     label:"80% ecosystem health",      check: () => getEcosystemHealth() >= 80 },
  { id:"vc_quiz",    label:"20 correct quizzes",        check: gs => gs.totalQuizzesCorrect >= 20 },
  { id:"vc_land",    label:"Expand land at least once", check: gs => gs.landLevel >= 1 }
];

// ===== MILESTONES =====
const MILESTONES = [
  { id:"m_first_mature", check:(gs,map)=>map.some(c=>c.state==="mature"),
    text:"🌳 Your first tree has matured! The forest begins to breathe again." },
  { id:"m_ten_trees", check:(gs,map)=>map.filter(c=>c.state==="mature").length>=10,
    text:"🐿️ Small creatures are returning! 10 mature trees and counting." },
  { id:"m_first_quiz", check:gs=>gs.totalQuizzesCorrect>=1,
    text:"🦉 Knowledge is power! Every correct answer helps your forest grow." },
  { id:"m_all_species", check:()=>getUniqueSpecies()>=6,
    text:"🔬 Scientists worldwide have noticed your diverse forest!" },
  { id:"m_eco_50", check:()=>getEcosystemHealth()>=50,
    text:"🦌 The first large animals have returned! Your ecosystem is growing." },
  { id:"m_eco_75", check:()=>getEcosystemHealth()>=75,
    text:"🦅 Your forest is thriving! A full ecosystem is forming." },
  { id:"m_expand", check:gs=>gs.landLevel>=1,
    text:"🗺️ New land, new possibilities! Your influence spreads." },
  { id:"m_50_trees", check:(gs,map)=>map.filter(c=>c.state==="mature"||c.state==="sapling").length>=50,
    text:"🌲 Half a hundred trees! The forest canopy is thickening." }
];

// ===== TUTORIAL =====
const TUTORIAL_STEPS = [
  { text:'The farmland needs trees! Click <b>"Silver Birch"</b> in the Seed Shop on the left!', arrow:"👈", action:"select_seed" },
  { text:"Now click any <b>bare plot</b> on the grid to plant your first tree!", arrow:"👇", action:"plant_tree" },
  { text:"Trees need water to survive! Click <b>💧 Water</b> on the right, then click your sapling.", arrow:"👉", action:"water_tree" },
  { text:'Learn about real forests! Click <b>🦉 O2 Quiz</b> to earn <b>RP (Research Points)</b> — you need RP to unlock new trees, tools, and staff!', arrow:"👉", action:"take_quiz" },
  { text:'You\'re reforesting the Tervuren farmland! Check <b>"Your Mission"</b> for goals. Go, Commander!', arrow:"🎉", action:"done" }
];

// ===== QUIZ DATABASE =====
const quizQuestions = [
  { question:"What invisible gas do trees 'breathe in' to help keep the Earth cool?",
    options:["Oxygen (O2)","Carbon Dioxide (CO2)","Helium","Nitrogen"], correctAnswer:"Carbon Dioxide (CO2)",
    difficulty:"Easy", category:"Deforestation",
    explanation:"Trees absorb CO2 during photosynthesis, using sunlight and water to make food and release oxygen. This helps reduce greenhouse gases!" },
  { question:"What do we call cutting down large areas of forests?",
    options:["Reforestation","Composting","Deforestation","Harvesting"], correctAnswer:"Deforestation",
    difficulty:"Easy", category:"Deforestation",
    explanation:"Deforestation destroys habitats, releases stored carbon, and reduces Earth's ability to absorb CO2. About 10 million hectares are lost yearly." },
  { question:"What is the NUMBER ONE cause of deforestation worldwide?",
    options:["Building cities","Agriculture and farming","Forest fires","Mining"], correctAnswer:"Agriculture and farming",
    difficulty:"Medium", category:"Deforestation",
    explanation:"About 80% of deforestation is driven by agriculture — clearing land for cattle ranching, soy farms, and palm oil plantations." },
  { question:"About how many football fields of forest are lost EVERY MINUTE?",
    options:["About 2","About 10","About 27","About 100"], correctAnswer:"About 27",
    difficulty:"Hard", category:"Deforestation",
    explanation:"That's roughly 27 football fields every minute — about 10 million hectares per year. Imagine losing a country the size of South Korea annually!" },
  { question:"Palm oil farming causes massive deforestation in which region?",
    options:["Europe","Southeast Asia","North America","Antarctica"], correctAnswer:"Southeast Asia",
    difficulty:"Medium", category:"Deforestation",
    explanation:"Indonesia and Malaysia produce 85% of the world's palm oil. Vast rainforests and orangutan habitats have been destroyed for palm plantations." },
  { question:"What is 'slash-and-burn' farming?",
    options:["Planting trees after a fire","Cutting and burning forest to create farmland","Using fire to cook food","A type of barbecue"], correctAnswer:"Cutting and burning forest to create farmland",
    difficulty:"Hard", category:"Deforestation",
    explanation:"Slash-and-burn clears forest quickly but destroys soil nutrients. After a few years the land becomes useless, and farmers move on to burn more forest." },
  { question:"About what percentage of global CO2 emissions come from deforestation?",
    options:["About 1%","About 10%","About 50%","About 75%"], correctAnswer:"About 10%",
    difficulty:"Hard", category:"Deforestation",
    explanation:"Deforestation accounts for roughly 10% of all human-caused carbon emissions — more than all the cars in the world combined!" },
  { question:"If you plant a forest using only one type of tree (monoculture), why is it dangerous?",
    options:["Trees fight each other","One disease could wipe out the whole forest","They produce less oxygen","They grow too fast"], correctAnswer:"One disease could wipe out the whole forest",
    difficulty:"Hard", category:"Deforestation",
    explanation:"In a monoculture, all trees share the same weaknesses. One disease or pest can spread through the entire forest. Diversity is nature's defence!" },
  { question:"What is a 'carbon sink'?",
    options:["A kitchen sink made of carbon","Something that absorbs more CO2 than it releases","A hole in the ozone layer","A type of charcoal"], correctAnswer:"Something that absorbs more CO2 than it releases",
    difficulty:"Hard", category:"Climate",
    explanation:"Forests, oceans, and soil are carbon sinks. A healthy forest absorbs millions of tons of CO2 per year, slowing climate change." },
  { question:"When a tree is burned, what happens to the carbon stored inside it?",
    options:["It disappears","It's released into the atmosphere as CO2","It turns into gold","Nothing happens"], correctAnswer:"It's released into the atmosphere as CO2",
    difficulty:"Medium", category:"Climate",
    explanation:"Trees store carbon in their wood, leaves, and roots. Burning releases all that stored carbon back as CO2, accelerating global warming." },
  { question:"What is the 'greenhouse effect'?",
    options:["Growing plants in greenhouses","Gases in atmosphere trap heat, warming Earth","Painting houses green","Green light from the sun"], correctAnswer:"Gases in atmosphere trap heat, warming Earth",
    difficulty:"Medium", category:"Climate",
    explanation:"CO2 and methane act like a blanket around Earth, trapping the sun's heat. Some is natural and necessary, but too much causes dangerous warming." },
  { question:"How much CO2 can one mature tree absorb per year?",
    options:["About 2 grams","About 2 kg","About 22 kg","About 220 kg"], correctAnswer:"About 22 kg",
    difficulty:"Hard", category:"Climate",
    explanation:"A mature tree absorbs about 22 kg of CO2 yearly while producing enough oxygen for 2 people. That's why planting trees fights climate change!" },
  { question:"Trees cool surroundings by releasing water vapor. What is this called?",
    options:["Perspiration","Transpiration","Evaporation","Condensation"], correctAnswer:"Transpiration",
    difficulty:"Hard", category:"Climate",
    explanation:"Transpiration is like trees 'sweating'. A large oak can release 400 litres of water daily, cooling the air like a natural air conditioner!" },
  { question:"Why are old-growth (ancient) forests especially important for climate?",
    options:["They look pretty","They store enormous carbon built up over centuries","They're easier to cut down","They don't need water"], correctAnswer:"They store enormous carbon built up over centuries",
    difficulty:"Hard", category:"Climate",
    explanation:"Old-growth forests contain massive carbon stores in their thick trunks, deep roots, and rich soil. Destroying them releases centuries of stored carbon." },
  { question:"What does 'biodiversity' mean?",
    options:["A type of fuel","The variety of different living things in an area","A brand of cereal","A kind of biology test"], correctAnswer:"The variety of different living things in an area",
    difficulty:"Medium", category:"Biodiversity",
    explanation:"Biodiversity includes all living things — plants, animals, fungi, and microorganisms. High biodiversity makes ecosystems resilient and healthy." },
  { question:"What percentage of land-based animal species live in forests?",
    options:["About 10%","About 30%","About 50%","About 80%"], correctAnswer:"About 80%",
    difficulty:"Medium", category:"Biodiversity",
    explanation:"Forests are the most biodiverse land habitats on Earth. Tropical forests alone contain over half of all known species!" },
  { question:"Why is a diverse forest healthier than one with only one species?",
    options:["It looks nicer","It's more resistant to disease and climate change","It's easier to chop down","There's no difference"], correctAnswer:"It's more resistant to disease and climate change",
    difficulty:"Medium", category:"Biodiversity",
    explanation:"Different species have different strengths. If one species is attacked by disease, others survive. This is why your game gives a biodiversity bonus!" },
  { question:"What do we call a species that no longer exists ANYWHERE on Earth?",
    options:["Endangered","Extinct","Rare","Invisible"], correctAnswer:"Extinct",
    difficulty:"Easy", category:"Biodiversity",
    explanation:"Once a species is extinct, it's gone forever. Deforestation drives many species toward extinction by destroying their only habitat." },
  { question:"Trees share nutrients underground through fungal networks. What is this nicknamed?",
    options:["The Root Highway","Tree-Fi","The Wood Wide Web","The Bark Net"], correctAnswer:"The Wood Wide Web",
    difficulty:"Hard", category:"Biodiversity",
    explanation:"Mycorrhizal fungi connect tree roots underground, allowing them to share water, nutrients, and even warning signals about insect attacks!" },
  { question:"What is a 'keystone species'?",
    options:["A species that builds walls","A species that many others depend on","The oldest species in a forest","A species that collects stones"], correctAnswer:"A species that many others depend on",
    difficulty:"Hard", category:"Biodiversity",
    explanation:"Remove a keystone species and the whole ecosystem can collapse. For example, wolves keep deer populations in check, protecting forests from overgrazing." },
  { question:"Which part of the tree anchors it and drinks water?",
    options:["Leaves","Bark","Branches","Roots"], correctAnswer:"Roots",
    difficulty:"Easy", category:"Water & Soil",
    explanation:"Roots can spread wider than the tree's canopy! They absorb water and minerals, anchor the tree, and prevent soil from washing away." },
  { question:"How do healthy forests help prevent dangerous floods?",
    options:["Leaves act like umbrellas","Roots soak up massive amounts of rainwater","Trunks block water like dams","They don't help"], correctAnswer:"Roots soak up massive amounts of rainwater",
    difficulty:"Medium", category:"Water & Soil",
    explanation:"Forest soil and roots act like a giant sponge, absorbing rainfall slowly. Without forests, water rushes across bare ground causing flash floods." },
  { question:"Trees prevent 'erosion'. What is erosion?",
    options:["When soil washes or blows away","When the sun gets too hot","When animals eat leaves","When a forest catches fire"], correctAnswer:"When soil washes or blows away",
    difficulty:"Medium", category:"Water & Soil",
    explanation:"Tree roots hold soil in place like a net. Without trees, rain and wind strip away topsoil, making land barren and unfarmable." },
  { question:"What happens to rivers when nearby forests are cut down?",
    options:["Rivers get cleaner","More flooding and pollution, rivers may dry up","Nothing changes","Fish become happier"], correctAnswer:"More flooding and pollution, rivers may dry up",
    difficulty:"Hard", category:"Water & Soil",
    explanation:"Forests filter and regulate water flow. Without them, soil washes into rivers (silting), floods increase, and during dry periods streams can disappear." },
  { question:"How do forests affect local rainfall?",
    options:["They stop rain","Trees release moisture that helps create rain","No effect","They push clouds away"], correctAnswer:"Trees release moisture that helps create rain",
    difficulty:"Hard", category:"Water & Soil",
    explanation:"Through transpiration, trees release water vapor that forms clouds and falls as rain. The Amazon generates up to 50% of its own rainfall!" },
  { question:"Healthy forest soil contains billions of what in one handful?",
    options:["Diamonds","Microorganisms (tiny living things)","Seeds","Worms"], correctAnswer:"Microorganisms (tiny living things)",
    difficulty:"Hard", category:"Water & Soil",
    explanation:"One teaspoon of forest soil can contain more bacteria than people on Earth! These microorganisms decompose leaves and recycle nutrients." },
  { question:"What is the proper name for a very young tree?",
    options:["A sproutlet","A sapling","A branchling","A shrub"], correctAnswer:"A sapling",
    difficulty:"Easy", category:"Tree Science",
    explanation:"A sapling is a young tree with a thin trunk. The word comes from 'sap' — the liquid that flows through trees carrying nutrients." },
  { question:"What is photosynthesis?",
    options:["Taking photos of plants","Plants use sunlight, water and CO2 to make food and oxygen","A type of camera","When plants sleep at night"], correctAnswer:"Plants use sunlight, water and CO2 to make food and oxygen",
    difficulty:"Medium", category:"Tree Science",
    explanation:"Photo = light, synthesis = making. Plants are the only organisms that can convert sunlight directly into food. We owe all our oxygen to this process!" },
  { question:"How can you tell the age of a cut tree?",
    options:["Measure its height","Count the rings in the trunk","Look at its color","Ask a biologist"], correctAnswer:"Count the rings in the trunk",
    difficulty:"Easy", category:"Tree Science",
    explanation:"Each ring represents one year of growth. Wide rings mean good growing conditions; narrow rings mean drought or cold. It's like a diary!" },
  { question:"What are 'deciduous' trees?",
    options:["Trees that stay green all year","Trees that lose their leaves in autumn","Trees that only grow near water","Very small trees"], correctAnswer:"Trees that lose their leaves in autumn",
    difficulty:"Medium", category:"Tree Science",
    explanation:"Deciduous trees (like oak and birch) shed leaves to conserve water in winter. Evergreens (like pine) keep their needles all year round." },
  { question:"Which part of the tree does most photosynthesis happen in?",
    options:["The roots","The bark","The leaves","The trunk"], correctAnswer:"The leaves",
    difficulty:"Easy", category:"Tree Science",
    explanation:"Leaves contain chlorophyll (the green pigment) which captures sunlight energy. The flat shape of leaves maximises their sun-catching area." },
  { question:"What is the tallest type of tree in the world?",
    options:["European Oak","Coconut Palm","Coast Redwood (Sequoia)","African Baobab"], correctAnswer:"Coast Redwood (Sequoia)",
    difficulty:"Medium", category:"Tree Science",
    explanation:"The tallest known tree 'Hyperion' is a Coast Redwood at 115.9 meters — taller than the Statue of Liberty (93m) and Big Ben (96m)!" },
  { question:"Bamboo is actually not a tree. What is it classified as?",
    options:["A flower","A grass","A fern","A mushroom"], correctAnswer:"A grass",
    difficulty:"Hard", category:"Tree Science",
    explanation:"Despite growing over 30 meters tall, bamboo is a member of the grass family (Poaceae). It's the fastest-growing plant, adding up to 91cm per day!" },
  { question:"Which massive rainforest is called the 'Lungs of the Earth'?",
    options:["The Congo Basin","The Daintree","The Amazon","The Black Forest"], correctAnswer:"The Amazon",
    difficulty:"Medium", category:"Geography",
    explanation:"The Amazon spans 5.5 million km² across 9 South American countries. It generates huge amounts of oxygen and absorbs billions of tons of CO2." },
  { question:"The famous Sonian Forest near Brussels is known for which tree?",
    options:["Oak","Beech","Pine","Birch"], correctAnswer:"Beech",
    difficulty:"Medium", category:"Belgium & Forests",
    explanation:"The Sonian Forest's cathedral-like beech groves are a UNESCO World Heritage site. It once covered much of what is now Belgium!" },
  { question:"About what percentage of Belgium is covered by forests?",
    options:["About 5%","About 22%","About 50%","About 75%"], correctAnswer:"About 22%",
    difficulty:"Medium", category:"Belgium & Forests",
    explanation:"Belgium has around 667,000 hectares of forest — about 22% of the country. Compare that to Finland at 73%! Every hectare counts." },
  { question:"The Hallerbos forest in Belgium is famous for its stunning carpet of which flower?",
    options:["Roses","Tulips","Bluebells","Sunflowers"], correctAnswer:"Bluebells",
    difficulty:"Easy", category:"Belgium & Forests",
    explanation:"Every spring (mid-April to May), the Hallerbos near Halle transforms into a magical purple-blue carpet of wild bluebells — it's called the 'Blue Forest'!" },
  { question:"Belgium's largest forested region is found in which area?",
    options:["Flanders","The Ardennes","Brussels","The coast"], correctAnswer:"The Ardennes",
    difficulty:"Medium", category:"Belgium & Forests",
    explanation:"The Ardennes in southern Belgium is a vast area of dense forests, rolling hills, and river valleys. Much of it was replanted after deforestation in the 1800s." },
  { question:"What happened to the Hallerbos forest during World War I?",
    options:["It doubled in size","It was mostly destroyed","Nothing happened","It was turned into a lake"], correctAnswer:"It was mostly destroyed",
    difficulty:"Hard", category:"Belgium & Forests",
    explanation:"WWI devastated the Hallerbos. From the 1930s to 1950s, Belgians replanted it with native beech and oak — a great example of real-life reforestation!" },
  { question:"Nearly 90% of Belgium's imported deforestation risk comes from which products?",
    options:["Cars and electronics","Coffee, cocoa, soy, palm oil, tobacco, and cattle","Flowers and cheese","Wood and paper"], correctAnswer:"Coffee, cocoa, soy, palm oil, tobacco, and cattle",
    difficulty:"Hard", category:"Belgium & Forests",
    explanation:"Belgium's consumption of these six commodities drives tropical deforestation far away. Choosing sustainable products helps protect forests worldwide!" },
  { question:"Does Belgium have any completely untouched 'primary' (original) forests left?",
    options:["Yes, lots","Yes, a few small areas","No, none at all","Only underwater forests"], correctAnswer:"No, none at all",
    difficulty:"Hard", category:"Belgium & Forests",
    explanation:"Belgium has zero primary forest remaining — all its forests have been managed, cut, or replanted at some point. That's why protecting what we have is so important!" },
  { question:"Belgium committed €200 million to fight deforestation mainly in which country?",
    options:["Brazil","Indonesia","Congo","Australia"], correctAnswer:"Congo",
    difficulty:"Hard", category:"Belgium & Forests",
    explanation:"Belgium has historical ties to the Congo. The Congo Basin is the world's second-largest rainforest and is under serious threat from logging and farming." },
  { question:"In the Belgian Ardennes, what type of trees replaced many original deciduous forests around 1900?",
    options:["Palm trees","Coniferous (evergreen) trees","Bamboo","Fruit trees"], correctAnswer:"Coniferous (evergreen) trees",
    difficulty:"Hard", category:"Belgium & Forests",
    explanation:"Spruce and pine were planted for timber production, replacing natural beech and oak. Today, Belgium is working to restore more diverse, natural forests." },
  { question:"The Sonian Forest near Brussels was given UNESCO World Heritage status in which decade?",
    options:["The 1990s","The 2000s","The 2010s","The 1970s"], correctAnswer:"The 2010s",
    difficulty:"Hard", category:"Belgium & Forests",
    explanation:"In 2017, the Sonian Forest's ancient beech groves were recognised as part of UNESCO's 'Primeval Beech Forests of Europe'. It's a treasure right next to Brussels!" },
  { question:"What rare butterflies can be found in Belgium's Hallerbos forest?",
    options:["Monarch and Swallowtail","Purple Emperor and Brown Hairstreak","Blue Morpho and Atlas Moth","There are no butterflies in Belgium"], correctAnswer:"Purple Emperor and Brown Hairstreak",
    difficulty:"Hard", category:"Belgium & Forests",
    explanation:"The Hallerbos is home to rare butterfly species like the Purple Emperor and Brown Hairstreak. Healthy forests with diverse plants support diverse wildlife!" },
  { question:"The Tervuren Forest near Brussels was heavily deforested in the 1800s. Who ordered the trees cut down?",
    options:["Napoleon","King Leopold I","Professor Bommer","The local mayor"], correctAnswer:"King Leopold I",
    difficulty:"Medium", category:"Belgium & Forests",
    explanation:"King Leopold I bought the Tervuren domain in 1848 and cut down most of the ancient Capuchin Wood to make farmland. His son later began replanting it." },
  { question:"In 1902, the Tervuren Arboretum was created to test trees from around the world. How large is it?",
    options:["About 5 hectares","About 30 hectares","About 120 hectares","About 500 hectares"], correctAnswer:"About 120 hectares",
    difficulty:"Hard", category:"Belgium & Forests",
    explanation:"The Tervuren Arboretum covers 120 hectares and contains trees from Europe, North America, and Asia. Professor Charles Bommer designed it to test which species could thrive in Belgium!" },
  { question:"What is the largest forest biome on Earth?",
    options:["Tropical Rainforest","The Taiga (Boreal Forest)","The Sahara","Temperate Forest"], correctAnswer:"The Taiga (Boreal Forest)",
    difficulty:"Hard", category:"Geography",
    explanation:"The Taiga stretches across Russia, Canada, and Scandinavia — it's even bigger than the Amazon! It stores more carbon than any other biome." },
  { question:"Which European country has the highest forest coverage?",
    options:["Germany","France","Finland","Italy"], correctAnswer:"Finland",
    difficulty:"Hard", category:"Geography",
    explanation:"About 73% of Finland is covered in forest! Finns practice sustainable forestry, replanting more trees than they harvest each year." },
  { question:"The Congo Basin rainforest is on which continent?",
    options:["South America","Asia","Africa","Australia"], correctAnswer:"Africa",
    difficulty:"Medium", category:"Geography",
    explanation:"The Congo Basin is the world's second-largest tropical rainforest. It's home to gorillas, forest elephants, and thousands of unique plant species." },
  { question:"If the Amazon Rainforest were a country, where would it rank in size?",
    options:["Top 3","About 9th","About 50th","The smallest"], correctAnswer:"About 9th",
    difficulty:"Hard", category:"Geography",
    explanation:"At 5.5 million km², the Amazon would be the 9th largest country — bigger than India! It contains 10% of all species on Earth." },
  { question:"What is it called when we plant trees where a forest was destroyed?",
    options:["Deforestation","Afforestation","Reforestation","Preservation"], correctAnswer:"Reforestation",
    difficulty:"Medium", category:"Solutions",
    explanation:"Reforestation restores forests that were cut down. That's exactly what you're doing in this game — rebuilding forest ecosystems!" },
  { question:"What is 'afforestation'?",
    options:["Cutting all trees","Planting trees where there was no forest before","Studying ants","A type of deforestation"], correctAnswer:"Planting trees where there was no forest before",
    difficulty:"Hard", category:"Solutions",
    explanation:"Afforestation creates NEW forests on land that wasn't previously forested. Reforestation RESTOREs forests. Both help fight climate change!" },
  { question:"What does the FSC label on wood products mean?",
    options:["Fast Shipping Company","It comes from responsibly managed forests","It's made of plastic","Fire Safety Certified"], correctAnswer:"It comes from responsibly managed forests",
    difficulty:"Hard", category:"Solutions",
    explanation:"The Forest Stewardship Council (FSC) certifies that wood products come from forests managed sustainably. Look for the FSC logo when shopping!" },
  { question:"What is 'sustainable forestry'?",
    options:["Cutting all trees quickly","Managing forests so they keep providing without being destroyed","Only planting one species","Never touching any tree"], correctAnswer:"Managing forests so they keep providing without being destroyed",
    difficulty:"Hard", category:"Solutions",
    explanation:"Sustainable forestry means harvesting trees at a rate the forest can regrow. It balances human needs with forest health for future generations." },
  { question:"Recycling one ton of paper saves approximately how many trees?",
    options:["1 tree","5 trees","17 trees","100 trees"], correctAnswer:"17 trees",
    difficulty:"Medium", category:"Solutions",
    explanation:"Recycling also saves 26,000 litres of water and 4,000 kWh of electricity per ton. Using recycled paper is one of the easiest ways to help forests!" },
  { question:"What is 'agroforestry'?",
    options:["Farming only in winter","Combining farming with tree planting","Growing trees in space","A type of video game"], correctAnswer:"Combining farming with tree planting",
    difficulty:"Hard", category:"Solutions",
    explanation:"Agroforestry grows crops alongside trees. The trees provide shade, prevent erosion, and improve soil, while farmers still produce food. Win-win!" }
];

// ===== ECO FACTS =====
const ECO_FACTS = [
  "🌍 A single mature tree can absorb about 22 kg of CO2 per year!",
  "🌳 The world's oldest tree is over 5,000 years old — a bristlecone pine named Methuselah!",
  "🐝 About 80% of flowering plants depend on pollinators like bees and butterflies.",
  "💧 A large oak tree can absorb up to 400 litres of water per day!",
  "🌲 Forests cover about 31% of Earth's land surface — 4 billion hectares!",
  "🐒 More than half of all land-based animal species live in tropical forests.",
  "🇧🇪 Belgium's Sonian Forest once covered a massive area of northern Europe!",
  "📚 One tree can produce enough paper for about 8,000 sheets!",
  "🌡️ Trees can cool a city street by up to 10°C through shade and transpiration.",
  "🍄 Trees share nutrients underground through fungal networks — the 'Wood Wide Web'!",
  "🌊 Mangrove forests protect coastlines from tsunamis and storm surges.",
  "💊 Over 25% of modern medicines originally came from tropical rainforest plants.",
  "🔥 We lose about 10 million hectares of forest every year — the size of South Korea!",
  "♻️ Recycling one ton of paper saves 17 trees and 26,000 litres of water.",
  "🌱 A Sequoia can grow over 90 meters tall — taller than the Statue of Liberty!",
  "🌿 Trees release phytoncides that boost our immune system — try 'forest bathing'!",
  "🏗️ Bamboo is stronger than steel by weight and can grow 91 cm per DAY!",
  "🐜 A teaspoon of forest soil has more microorganisms than people on Earth!",
  "🌳 Some trees 'warn' neighbours about insect attacks through chemical signals!",
  "🦇 Bats pollinate over 500 plant species including bananas and mangoes!",
  "🌲 The Taiga is the world's largest land biome — even bigger than the Amazon!"
];

// ===== CONFIG =====
const QUIZ_REWARDS   = { Easy:100, Medium:300, Hard:600 };
const QUIZ_RP        = { Easy:1, Medium:2, Hard:3 };
const BASE_QUIZ_COOLDOWN = 30;
const FIELD_STUDY_INTERVAL = 90;
const ECO_FACT_INTERVAL = 40;
const POSITIVE_EVENT_INTERVAL = 50;
const AUTOSAVE_INTERVAL = 30;
const DISEASE_CHECK_INTERVAL = 80;
const DISEASE_SPREAD_INTERVAL = 25;

// ===== GAME STATE =====
let gameState = {
  playerName:"Alex", o2Credits:200, totalO2Produced:0, researchPoints:0,
  activeTool:"hand", plantingTool:"trowel", wateringTool:"can",
  ownedPlantingTools:["trowel"], ownedWateringTools:["can"],
  hiredStaff:{ volunteer:0, biologist:0, ranger:0 },
  gridSize:10, landLevel:0, forestMap:[],
  tickCount:0, quizCooldown:0, quizStreak:0, maxQuizStreak:0,
  totalQuizzesCorrect:0, totalTreesPlanted:0, threatsDefeated:0, totalStaffHired:0,
  activeThreats:[],
  ecoFactTimer:ECO_FACT_INTERVAL, fieldStudyTimer:FIELD_STUDY_INTERVAL, fieldStudyCell:-1,
  positiveEventTimer:POSITIVE_EVENT_INTERVAL, diseaseTimer:DISEASE_CHECK_INTERVAL,
  answeredQuestions:[], unlockedAchievements:[], reachedMilestones:[], seenFacts:[],
  tutorialStep:0, tutorialComplete:false, storyShown:false,
  season:0, seasonTimer:SEASON_DURATION,
  victoryAchieved:false, freePlay:false,
  soundEnabled:true,
  firstTreeBonusLeft:5,
  gameVersion:8
};

// ===== DOM =====
const dom = {};
function cacheDom() {
  const ids = ["o2-credits","total-o2-value","o2-per-sec","player-name","player-rank","rp-value",
    "ecosystem-bar-fill","ecosystem-label","biodiversity-value","biodiversity-bonus",
    "forest-grid","active-tool-emoji","active-tool-name",
    "seed-shop","planting-shop","watering-shop","fence-shop","hire-shop",
    "staff-volunteers","staff-biologists","staff-rangers","staff-cost",
    "stat-trees","stat-saplings","stat-dead","stat-fenced","stat-watered","stat-carbon",
    "quiz-btn","quiz-cooldown-text","quiz-streak","quiz-modal","quiz-category","quiz-difficulty",
    "quiz-question","quiz-options","quiz-result","quiz-explanation","quiz-close-btn","quiz-lifeline",
    "leaderboard-btn","leaderboard-modal","leaderboard-list","leaderboard-close-btn","save-score-btn",
    "tree-info-modal","tree-info-content","tree-info-close-btn",
    "land-expand-btn","land-info","eco-ticker-text","notifications",
    "tutorial-banner","tutorial-text","tutorial-step-num","tutorial-skip",
    "season-display","sound-toggle",
    "mission-list","achievements-list",
    "victory-modal","victory-stats","victory-continue","victory-newgame",
    "practice-quiz-btn",
    "story-modal","story-start-btn",
    "journal-btn","journal-modal","journal-list","journal-close-btn","journal-count",
    "hint-btn"];
  ids.forEach(id => { dom[id.replace(/-./g, c => c[1].toUpperCase())] = document.getElementById(id); });
}

// ===== INIT =====
function createCell(id) {
  return { id, state:"empty", treeType:null, hasWater:false, waterTimer:0, protection:null, growthProgress:0, threat:null, hasOwl:false, diseased:false };
}
function initGrid() {
  gameState.forestMap = [];
  for (let i = 0; i < gameState.gridSize * gameState.gridSize; i++) gameState.forestMap.push(createCell(i));
}
function buildGrid() {
  dom.forestGrid.innerHTML = "";
  dom.forestGrid.style.gridTemplateColumns = `repeat(${gameState.gridSize}, 1fr)`;
  for (let i = 0; i < gameState.forestMap.length; i++) {
    const d = document.createElement("div");
    d.className = "grid-cell empty"; d.dataset.id = i;
    d.addEventListener("click", () => handleCellClick(i));
    d.innerHTML = '<span class="cell-emoji"></span><span class="cell-overlay"></span>';
    dom.forestGrid.appendChild(d);
  }
}
function buildAllShops() {
  buildShop(dom.seedShop, TREE_SPECIES, "seed", (k,v)=>`${v.emoji} ${v.name}`, (k,v)=>`${v.o2PerSec} O2/s · ${formatTime(v.growthTime)}`, (k,v)=>formatNum(v.cost), k=>"seed_"+k);
  buildToolShop(dom.plantingShop, PLANTING_TOOLS, "ptool", "🔧", gameState.ownedPlantingTools, buyPlantingTool);
  buildToolShop(dom.wateringShop, WATERING_TOOLS, "wtool", "💧", gameState.ownedWateringTools, buyWateringTool);
  buildShop(dom.fenceShop, FENCE_TYPES, "fence", (k,v)=>`🛡️ ${v.name}`, (k,v)=>v.desc, (k,v)=>formatNum(v.cost), k=>"fence_"+k);
  buildStaffShop();
}
function buildShop(container, data, dataKey, nameFn, infoFn, costFn, toolFn) {
  container.innerHTML = "";
  for (const [k,v] of Object.entries(data)) {
    const locked = gameState.researchPoints < v.rp;
    const btn = document.createElement("button");
    btn.className = "shop-btn" + (locked ? " locked" : "");
    btn.dataset[dataKey] = k; btn.disabled = locked;
    if (locked) btn.title = `Locked — earn ${v.rp} Research Points (RP) from quizzes to unlock`;
    btn.innerHTML = locked
      ? `<span class="btn-name">🔒 ${v.name}<span class="btn-info">Requires ${v.rp} RP (from quizzes)</span></span><span class="btn-cost">${costFn(k,v)}</span>`
      : `<span class="btn-name">${nameFn(k,v)}<span class="btn-info">${infoFn(k,v)}</span></span><span class="btn-cost">${costFn(k,v)}</span>`;
    btn.addEventListener("click", () => { if (!locked) { Sound.click(); selectTool(toolFn(k)); } });
    container.appendChild(btn);
  }
}
function buildToolShop(container, data, dataKey, icon, ownedArr, buyFn) {
  container.innerHTML = "";
  for (const [k,v] of Object.entries(data)) {
    const locked = gameState.researchPoints < v.rp, owned = ownedArr.includes(k);
    const btn = document.createElement("button");
    btn.className = "shop-btn" + (locked?" locked":"") + (owned?" owned":"");
    btn.dataset[dataKey] = k; btn.disabled = locked;
    if (locked) btn.title = `Locked — earn ${v.rp} Research Points (RP) from quizzes to unlock`;
    btn.innerHTML = locked
      ? `<span class="btn-name">🔒 ${v.name}<span class="btn-info">Requires ${v.rp} RP (from quizzes)</span></span><span class="btn-cost">${formatNum(v.cost)}</span>`
      : `<span class="btn-name">${icon} ${v.name}<span class="btn-info">${v.desc}</span></span><span class="btn-cost">${owned?"Owned":(v.cost===0?"Free":formatNum(v.cost))}</span>`;
    btn.addEventListener("click", () => { if (!locked) buyFn(k); });
    container.appendChild(btn);
  }
}
function buildStaffShop() {
  dom.hireShop.innerHTML = "";
  for (const [k,v] of Object.entries(STAFF_TYPES)) {
    const locked = gameState.researchPoints < v.rp, atCap = gameState.hiredStaff[k] >= STAFF_CAP;
    const btn = document.createElement("button");
    btn.className = "shop-btn" + (locked?" locked":"") + (atCap?" owned":"");
    btn.disabled = locked || atCap;
    if (locked) btn.title = `Locked — earn ${v.rp} Research Points (RP) from quizzes to unlock`;
    btn.innerHTML = locked
      ? `<span class="btn-name">🔒 ${v.name}<span class="btn-info">Requires ${v.rp} RP (from quizzes)</span></span><span class="btn-cost">Hire</span>`
      : `<span class="btn-name">${v.emoji} ${v.name} (${gameState.hiredStaff[k]}/${STAFF_CAP})<span class="btn-info">${v.desc} · ${formatNum(v.costPerMin)} O2/min</span></span><span class="btn-cost">${atCap?"Max":"Hire"}</span>`;
    btn.addEventListener("click", () => { if (!locked && !atCap) hireStaff(k); });
    dom.hireShop.appendChild(btn);
  }
}
function initGame() {
  Sound.init(); cacheDom();
  const loaded = loadGame();
  if (!loaded) initGrid();
  buildGrid(); buildAllShops(); setupListeners(); setupCollapsiblePanels();
  updateLandUI(); updateMission(); updateAchievements(); updateUI();
  setInterval(gameTick, 1000);
  scheduleNextThreat();
  if (!loaded) {
    if (!gameState.storyShown) showStory();
    showTutorialStep();
  } else {
    notify("💾 Game loaded! Welcome back, Commander!","good");
    if (gameState.tutorialComplete) hideTutorial();
    else showTutorialStep();
  }
  setInterval(() => saveGame(), AUTOSAVE_INTERVAL * 1000);
}

// ===== STORY INTRO =====
function showStory() { dom.storyModal.classList.add("visible"); }
function closeStory() { dom.storyModal.classList.remove("visible"); gameState.storyShown = true; }

// ===== TUTORIAL =====
function showTutorialStep() {
  if (gameState.tutorialComplete || gameState.tutorialStep >= TUTORIAL_STEPS.length) { hideTutorial(); return; }
  const step = TUTORIAL_STEPS[gameState.tutorialStep];
  dom.tutorialBanner.classList.remove("hidden");
  document.body.classList.add("tutorial-active");
  dom.tutorialText.innerHTML = step.text;
  dom.tutorialStepNum.textContent = `Step ${gameState.tutorialStep + 1} of ${TUTORIAL_STEPS.length}`;
  const arrow = dom.tutorialBanner.querySelector(".tutorial-arrow");
  if (arrow) arrow.textContent = step.arrow || "👇";
}
function advanceTutorial(action) {
  if (gameState.tutorialComplete) return;
  const step = TUTORIAL_STEPS[gameState.tutorialStep];
  if (!step || step.action !== action) return;
  gameState.tutorialStep++;
  showTutorialStep();
  const next = TUTORIAL_STEPS[gameState.tutorialStep];
  if (next && next.action === "done") {
    showTutorialStep();
    setTimeout(hideTutorial, 6000);
  } else if (gameState.tutorialStep >= TUTORIAL_STEPS.length) {
    gameState.tutorialComplete = true;
    setTimeout(hideTutorial, 5000);
  }
}
function hideTutorial() { dom.tutorialBanner.classList.add("hidden"); document.body.classList.remove("tutorial-active"); gameState.tutorialComplete = true; }

// ===== SAVE / LOAD =====
function saveGame() {
  try {
    const data = JSON.parse(JSON.stringify(gameState, (k,v) => v === Infinity ? "__INF__" : v));
    localStorage.setItem("canopyGame", JSON.stringify(data));
  } catch(e) {}
}
function loadGame() {
  try {
    const raw = localStorage.getItem("canopyGame");
    if (!raw) return false;
    const data = JSON.parse(raw, (k,v) => v === "__INF__" ? Infinity : v);
    if (!data.gameVersion || data.gameVersion < 8) {
      localStorage.removeItem("canopyGame");
      return false;
    }
    Object.assign(gameState, data);
    return true;
  } catch(e) { return false; }
}
function resetGame() { localStorage.removeItem("canopyGame"); location.reload(); }

// ===== COLLAPSIBLE PANELS =====
function setupCollapsiblePanels() {
  document.querySelectorAll("[data-collapsible]").forEach(title => {
    title.addEventListener("click", () => {
      const panel = title.closest(".panel") || title.closest(".shop-section");
      if (panel) { panel.classList.toggle("collapsed"); Sound.click(); }
    });
  });
  document.querySelectorAll(".collapsed-hint").forEach(hint => {
    hint.addEventListener("click", () => {
      const panel = hint.closest(".panel") || hint.closest(".shop-section");
      if (panel && panel.classList.contains("collapsed")) { panel.classList.remove("collapsed"); Sound.click(); }
    });
  });
  autoRevealPanels();
}
function autoRevealPanels() {
  const gs = gameState;
  if (gs.totalStaffHired > 0) document.getElementById("staff-panel")?.classList.remove("collapsed");
  if (gs.unlockedAchievements.length > 0) document.getElementById("achievements-panel")?.classList.remove("collapsed");
}
function revealPanel(id) { document.getElementById(id)?.classList.remove("collapsed"); }

// ===== LISTENERS =====
function setupListeners() {
  document.addEventListener("click", () => Sound.resume(), { once:true });
  dom.playerName.addEventListener("click", () => {
    const n = prompt("Enter your name:", gameState.playerName);
    if (n && n.trim()) { gameState.playerName = n.trim(); dom.playerName.textContent = gameState.playerName; }
  });
  document.querySelectorAll(".quick-btn").forEach(b => b.addEventListener("click", () => { Sound.click(); selectTool(b.dataset.tool); }));
  dom.quizBtn.addEventListener("click", () => openQuiz(false));
  dom.practiceQuizBtn.addEventListener("click", () => openQuiz(false, true));
  dom.quizCloseBtn.addEventListener("click", closeQuiz);
  dom.quizLifeline.addEventListener("click", useLifeline);
  dom.leaderboardBtn.addEventListener("click", openLeaderboard);
  dom.leaderboardCloseBtn.addEventListener("click", closeLeaderboard);
  dom.saveScoreBtn.addEventListener("click", saveScore);
  dom.treeInfoCloseBtn.addEventListener("click", closeTreeInfo);
  dom.landExpandBtn.addEventListener("click", expandLand);
  dom.tutorialSkip.addEventListener("click", hideTutorial);
  dom.storyStartBtn.addEventListener("click", closeStory);
  dom.journalBtn.addEventListener("click", openJournal);
  dom.journalCloseBtn.addEventListener("click", closeJournal);
  dom.hintBtn.addEventListener("click", showHint);
  dom.soundToggle.addEventListener("click", () => {
    gameState.soundEnabled = !gameState.soundEnabled; Sound.enabled = gameState.soundEnabled;
    dom.soundToggle.textContent = gameState.soundEnabled ? "🔊" : "🔇";
  });
  dom.victoryContinue.addEventListener("click", () => { gameState.freePlay = true; dom.victoryModal.classList.remove("visible"); });
  dom.victoryNewgame.addEventListener("click", resetGame);
  document.querySelectorAll(".modal-backdrop").forEach(b => b.addEventListener("click", e => {
    const modal = e.target.closest(".modal");
    if (modal && modal.id !== "story-modal") modal.classList.remove("visible");
  }));
  document.addEventListener("keydown", e => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    const map = { "1":"seed_birch","2":"seed_pine","3":"seed_oak","4":"seed_bamboo","5":"seed_mahogany","6":"seed_sequoia",
      h:"hand", w:"water", r:"remove", q:"quiz", Escape:"close" };
    const action = map[e.key];
    if (!action) return;
    if (action === "quiz") { openQuiz(false); return; }
    if (action === "close") { closeQuiz(); closeLeaderboard(); closeTreeInfo(); closeJournal(); return; }
    selectTool(action);
  });
}

// ===== TOOL SELECTION =====
function selectTool(tool) {
  if (tool.startsWith("seed_") && TREE_SPECIES[tool.replace("seed_","")]?.rp > gameState.researchPoints) return;
  gameState.activeTool = tool;
  updateToolDisplay(); updateShopHighlights();
  if (tool.startsWith("seed_")) advanceTutorial("select_seed");
}
function updateToolDisplay() {
  const t = gameState.activeTool;
  let emoji="✋", name="Hand (click tree for info)";
  if (t==="water") { emoji="💧"; name=WATERING_TOOLS[gameState.wateringTool].name; }
  else if (t==="remove") { emoji="🪓"; name="Remove / Clear"; }
  else if (t.startsWith("seed_")) { const s=TREE_SPECIES[t.replace("seed_","")]; emoji=s.emoji; name=s.name+" Seed"; }
  else if (t.startsWith("fence_")) { emoji="🛡️"; name=FENCE_TYPES[t.replace("fence_","")].name; }
  dom.activeToolEmoji.textContent = emoji; dom.activeToolName.textContent = name;
}
function updateShopHighlights() {
  document.querySelectorAll(".shop-btn.selected").forEach(b=>b.classList.remove("selected"));
  document.querySelectorAll(".quick-btn").forEach(b=>b.classList.remove("active"));
  const t = gameState.activeTool;
  if (["hand","water","remove"].includes(t)) { const q=document.querySelector(`.quick-btn[data-tool="${t}"]`); if(q) q.classList.add("active"); }
  if (t.startsWith("seed_")) { const s=document.querySelector(`.shop-btn[data-seed="${t.replace("seed_","")}"]`); if(s) s.classList.add("selected"); }
  else if (t.startsWith("fence_")) { const f=document.querySelector(`.shop-btn[data-fence="${t.replace("fence_","")}"]`); if(f) f.classList.add("selected"); }
}

// ===== PURCHASES =====
function buyPlantingTool(k) {
  const t = PLANTING_TOOLS[k];
  if (gameState.ownedPlantingTools.includes(k)) { gameState.plantingTool=k; notify(`🔧 Equipped ${t.name}`,"info"); return; }
  if (gameState.o2Credits < t.cost) { notify("❌ Not enough O2!","bad"); return; }
  gameState.o2Credits -= t.cost; gameState.ownedPlantingTools.push(k); gameState.plantingTool = k;
  Sound.plant(); notify(`🔧 Bought ${t.name}!`,"good"); buildAllShops(); updateUI();
}
function buyWateringTool(k) {
  const t = WATERING_TOOLS[k];
  if (gameState.ownedWateringTools.includes(k)) { gameState.wateringTool=k; notify(`💧 Equipped ${t.name}`,"info"); return; }
  if (gameState.o2Credits < t.cost) { notify("❌ Not enough O2!","bad"); return; }
  gameState.o2Credits -= t.cost; gameState.ownedWateringTools.push(k); gameState.wateringTool = k;
  Sound.water(); notify(`💧 Bought ${t.name}!`,"good"); buildAllShops(); updateUI();
}
function hireStaff(k) {
  const s = STAFF_TYPES[k];
  if (gameState.hiredStaff[k] >= STAFF_CAP) { notify(`👥 ${s.name} team is full!`,"info"); return; }
  if (gameState.o2Credits < s.costPerMin) { notify("❌ Not enough O2!","bad"); return; }
  gameState.hiredStaff[k]++; gameState.totalStaffHired++;
  Sound.click(); notify(`${s.emoji} Hired ${s.name}! (${gameState.hiredStaff[k]}/${STAFF_CAP})`,"good");
  revealPanel("staff-panel"); buildStaffShop(); updateUI();
}

// ===== LAND =====
function expandLand() {
  const nl = gameState.landLevel + 1;
  if (nl >= LAND_LEVELS.length) { notify("🌍 Maximum size reached!","info"); return; }
  const lv = LAND_LEVELS[nl];
  if (gameState.researchPoints < lv.rp) { notify(`🔒 Need ${lv.rp} RP (you have ${gameState.researchPoints})`,"bad"); return; }
  if (gameState.o2Credits < lv.cost) { notify(`❌ Need ${formatNum(lv.cost)} O2`,"bad"); return; }
  gameState.o2Credits -= lv.cost;
  const oldS = gameState.gridSize, newS = lv.size, oldMap = [...gameState.forestMap], newMap = [];
  for (let r=0; r<newS; r++) for (let c=0; c<newS; c++) {
    if (r<oldS && c<oldS) { const oc = oldMap[r*oldS+c]; oc.id = r*newS+c; newMap.push(oc); }
    else newMap.push(createCell(r*newS+c));
  }
  gameState.gridSize=newS; gameState.landLevel=nl; gameState.forestMap=newMap;
  buildGrid(); updateLandUI(); updateUI();
  Sound.achieve(); notify(`🌍 Expanded to ${newS}×${newS} — ${lv.name}!`,"gold");
}
function updateLandUI() {
  const nl = gameState.landLevel + 1;
  if (nl >= LAND_LEVELS.length) { dom.landExpandBtn.textContent="🌍 Max Size!"; dom.landExpandBtn.disabled=true; dom.landInfo.textContent=LAND_LEVELS[gameState.landLevel].name; }
  else { const lv=LAND_LEVELS[nl]; dom.landExpandBtn.textContent=`🌍 Expand ${lv.size}×${lv.size}`; dom.landExpandBtn.disabled=false; dom.landInfo.textContent=`${formatNum(lv.cost)} O2 + ${lv.rp} RP`; }
}

// ===== CELL CLICK =====
function handleCellClick(i) {
  Sound.resume();
  const cell = gameState.forestMap[i], tool = gameState.activeTool;
  if (cell.hasOwl) { cell.hasOwl=false; gameState.fieldStudyCell=-1; updateCellVisual(i); openQuiz(true); return; }
  if (cell.threat) { defeatThreat(i); return; }
  if (tool==="hand") { showCellInfo(cell); return; }
  if (tool==="water") { waterCells(i); return; }
  if (tool==="remove") { removeTree(i); return; }
  if (tool.startsWith("seed_")) {
    const type = tool.replace("seed_","");
    if ((cell.state==="dead"||cell.state==="empty"||(cell.state!=="empty"&&cell.diseased))) { plantSeeds(i, type); }
    else if (cell.state==="empty") { plantSeeds(i, type); }
    else { notify("❌ This plot is occupied! Use Remove first, or click an empty plot.","info"); }
    return;
  }
  if (tool.startsWith("fence_")) { placeFence(i, tool.replace("fence_","")); return; }
}
function showCellInfo(cell) {
  if (cell.state==="empty") { notify("📍 Empty plot — select a seed to plant here!","info"); return; }
  if (cell.state==="dead") { notify("🪵 Dead tree — use Remove to clear, then replant.","info"); return; }
  if (cell.diseased) { notify("🤢 Diseased tree! Remove it before it spreads!","bad"); return; }
  const t = TREE_SPECIES[cell.treeType];
  if (cell.state==="sapling") notify(`🌱 ${t.name} — ${Math.floor(cell.growthProgress)}% grown${cell.hasWater?" 💧":""}`,"info");
  else if (cell.state==="mature") { notify(`${t.emoji} ${t.name} — ${t.o2PerSec} O2/sec`,"info"); openTreeInfo(cell.treeType); }
}
function openTreeInfo(type) {
  const t=TREE_SPECIES[type];
  dom.treeInfoContent.innerHTML=`<div class="tree-info-header">${t.emoji} ${t.name}</div><div class="tree-info-origin">🗺️ Origin: ${t.origin}</div><div class="tree-info-stats">🍃 O2: ${t.o2PerSec}/sec · ⏱️ Growth: ${formatTime(t.growthTime)}${t.tropical?" · ⚠️ Tropical (frost sensitive)":""}</div><span class="tree-info-label">📚 Learn about this tree</span><p class="tree-info-text">${TREE_INFO[type]}</p>`;
  dom.treeInfoModal.classList.add("visible");
}
function closeTreeInfo() { dom.treeInfoModal.classList.remove("visible"); }

// ===== REMOVE =====
function removeTree(i) {
  const cell = gameState.forestMap[i];
  if (cell.state==="empty") { notify("📍 Already empty.","info"); return; }
  const t = cell.treeType ? TREE_SPECIES[cell.treeType] : null;
  let refund = cell.state==="mature" && t && !cell.diseased ? Math.floor(t.cost*0.25) : 0;
  const name = t ? t.name : "tree";
  cell.state="empty"; cell.treeType=null; cell.growthProgress=0; cell.hasWater=false; cell.waterTimer=0; cell.protection=null; cell.diseased=false;
  if (refund>0) { gameState.o2Credits+=refund; notify(`🪓 Removed ${name}. Recycled +${formatNum(refund)} O2`,"info"); }
  else notify(`🧹 Cleared ${name}.`,"info");
  Sound.click(); updateCellVisual(i); updateUI();
}

// ===== PLANT / WATER / FENCE =====
function plantSeeds(start, type) {
  const t=TREE_SPECIES[type], max=PLANTING_TOOLS[gameState.plantingTool].count;
  const cells=getPlantable(start,max);
  if (!cells.length) { notify("❌ No empty plots nearby!","bad"); return; }
  const afford = Math.min(cells.length, Math.floor(gameState.o2Credits/t.cost));
  if (!afford) { notify("❌ Not enough O2!","bad"); return; }
  const toPlant=cells.slice(0,afford), cost=toPlant.length*t.cost;
  gameState.o2Credits-=cost;
  toPlant.forEach(idx => {
    const c=gameState.forestMap[idx];
    c.state="sapling"; c.treeType=type; c.growthProgress=0; c.diseased=false;
    if (gameState.firstTreeBonusLeft > 0 && type==="birch") { c.growthProgress = 50; gameState.firstTreeBonusLeft--; }
    updateCellVisual(idx);
  });
  gameState.totalTreesPlanted+=toPlant.length;
  Sound.plant(); notify(`🌱 Planted ${toPlant.length} ${t.name}${toPlant.length>1?"s":""} (-${formatNum(cost)} O2)`,"good");
  if (!gameState.plantedSpecies) gameState.plantedSpecies = [];
  if (!gameState.plantedSpecies.includes(type)) {
    gameState.plantedSpecies.push(type);
    const facts = { birch:"📚 Birch trees were the first to recolonise land after the last Ice Age!",
      pine:"📚 Pine trees keep their needles all year — that's why they're called 'evergreens'!",
      oak:"📚 A single oak tree supports over 2,000 species of insects, birds, and fungi!",
      bamboo:"📚 Bamboo isn't a tree — it's a grass! And the fastest-growing plant on Earth!",
      mahogany:"📚 Mahogany is so valuable that illegal logging threatens the Amazon rainforest!",
      sequoia:"📚 Giant Sequoias can live 3,000+ years — they're the largest living things on Earth!" };
    if (facts[type]) setTimeout(() => notify(facts[type], "gold"), 1500);
  }
  advanceTutorial("plant_tree"); updateUI();
}
function waterCells(start) {
  const tool=WATERING_TOOLS[gameState.wateringTool], targets=getWaterable(start,tool.count);
  if (!targets.length) { notify("💧 Nothing to water here!","info"); return; }
  targets.forEach(idx => { const c=gameState.forestMap[idx]; c.hasWater=true; c.waterTimer=TREE_SPECIES[c.treeType]?.waterDur||30; updateCellVisual(idx); });
  Sound.water(); notify(`💧 Watered ${targets.length} plot${targets.length>1?"s":""}`,"good");
  advanceTutorial("water_tree");
}
function placeFence(i,type) {
  const f=FENCE_TYPES[type];
  if (gameState.o2Credits<f.cost) { notify("❌ Not enough O2!","bad"); return; }
  gameState.o2Credits-=f.cost;
  gameState.forestMap[i].protection={type, strength:f.strength, timeLeft:f.duration};
  Sound.click(); notify(`🛡️ Placed ${f.name} (-${formatNum(f.cost)} O2)`,"good"); updateCellVisual(i); updateUI();
}

// ===== HELPERS =====
function getPlantable(start, max) {
  const r=[], s=gameState.forestMap[start];
  if (s.state==="empty"||s.state==="dead"||s.diseased) r.push(start);
  if (max<=1) return r;
  const vis=new Set(r), q=[start], gs=gameState.gridSize;
  while(q.length&&r.length<max) { const cur=q.shift(); for(const n of getNeighbors(cur,gs)) { if(vis.has(n))continue; vis.add(n); const nc=gameState.forestMap[n]; if(nc.state==="empty"||nc.state==="dead"||nc.diseased){r.push(n);if(r.length>=max)break;} q.push(n); } }
  return r;
}
function getWaterable(start, max) {
  const r=[], s=gameState.forestMap[start];
  if ((s.state==="sapling"||s.state==="mature")&&!s.hasWater) r.push(start);
  if (max<=1) return r;
  const vis=new Set(r), q=[start], gs=gameState.gridSize;
  while(q.length&&r.length<max) { const cur=q.shift(); for(const n of getNeighbors(cur,gs)) { if(vis.has(n))continue; vis.add(n); const nc=gameState.forestMap[n]; if((nc.state==="sapling"||nc.state==="mature")&&!nc.hasWater){r.push(n);if(r.length>=max)break;} q.push(n); } }
  return r;
}
function getNeighbors(i,gs) {
  const n=[], row=Math.floor(i/gs), col=i%gs;
  if(row>0)n.push(i-gs); if(row<gs-1)n.push(i+gs); if(col>0)n.push(i-1); if(col<gs-1)n.push(i+1);
  return n;
}

// ===== GAME LOOP =====
function gameTick() {
  gameState.tickCount++;
  processIncome(); processGrowth(); processWater(); processFences(); processStaff();
  processThreats(); processQuizCooldown(); processEcoFacts(); processFieldStudy();
  processSeason(); processSeasonEvents(); processPositiveEvents(); processDisease();
  processMonoWarning(); processMilestones(); processQuizReminder();
  if (gameState.tickCount%3===0) spawnFloatingVisuals();
  checkAchievements(); checkVictory();
  updateUI();
}
function processIncome() {
  let income=0;
  const springBonus = gameState.season===0 ? 1.3 : 1;
  gameState.forestMap.forEach(c => { if(c.state==="mature"&&c.treeType&&!c.diseased) income+=TREE_SPECIES[c.treeType].o2PerSec; });
  const bio=getBiodiversityBonus(), eco=getEcosystemMult();
  const total=income*(1+bio/100)*eco*springBonus;
  gameState.o2Credits+=total; gameState.totalO2Produced+=total;
}
function processGrowth() {
  const bioMult=1+(0.2*gameState.hiredStaff.biologist), seasonMult=SEASONS[gameState.season].growthMult;
  gameState.forestMap.forEach(c => {
    if(c.state!=="sapling"||!c.treeType||c.diseased) return;
    const t=TREE_SPECIES[c.treeType], base=100/t.growthTime, water=c.hasWater?2:1;
    c.growthProgress+=base*water*bioMult*seasonMult;
    if(c.growthProgress>=100) { c.state="mature"; c.growthProgress=100; Sound.grow(); updateCellVisual(c.id); }
  });
}
function processWater() {
  gameState.forestMap.forEach(c => { if(!c.hasWater)return; c.waterTimer--; if(c.waterTimer<=0){c.hasWater=false;c.waterTimer=0;} });
  const wt=WATERING_TOOLS[gameState.wateringTool];
  if(wt.auto) {
    const saps=gameState.forestMap.filter(c=>(c.state==="sapling"||c.state==="mature")&&!c.hasWater);
    saps.sort(()=>Math.random()-0.5).slice(0,Math.min(saps.length,wt.count)).forEach(c=>{c.hasWater=true;c.waterTimer=TREE_SPECIES[c.treeType]?.waterDur||30;});
  }
}
function processFences() { gameState.forestMap.forEach(c => { if(!c.protection||c.protection.timeLeft===Infinity)return; c.protection.timeLeft--; if(c.protection.timeLeft<=0)c.protection=null; }); }
function processStaff() {
  const st=gameState.hiredStaff;
  const cps=(st.volunteer*STAFF_TYPES.volunteer.costPerMin+st.biologist*STAFF_TYPES.biologist.costPerMin+st.ranger*STAFF_TYPES.ranger.costPerMin)/60;
  if(cps>0) { if(gameState.o2Credits>=cps) gameState.o2Credits-=cps; else { if(gameState.tickCount%60===0) notify("⚠️ Can't afford staff!","bad"); return; } }
  if(st.volunteer>0&&gameState.tickCount%5===0) {
    const empty=gameState.forestMap.filter(c=>c.state==="empty");
    empty.sort(()=>Math.random()-0.5).slice(0,Math.min(st.volunteer,empty.length)).forEach(c=>{c.state="sapling";c.treeType="birch";c.growthProgress=0;gameState.totalTreesPlanted++;updateCellVisual(c.id);});
  }
}
function processThreats() {
  for(let i=gameState.activeThreats.length-1;i>=0;i--) {
    const info=gameState.activeThreats[i], cell=gameState.forestMap[info.cellIndex];
    if(!cell.threat){gameState.activeThreats.splice(i,1);continue;}
    cell.threat.timer--;
    updateCellVisual(info.cellIndex);
    if(cell.threat.timer<=0) { destroyTree(info.cellIndex); cell.threat=null; gameState.activeThreats.splice(i,1); updateCellVisual(info.cellIndex); }
  }
}
function processQuizCooldown() { if(gameState.quizCooldown>0)gameState.quizCooldown--; }
function processEcoFacts() { gameState.ecoFactTimer--; if(gameState.ecoFactTimer<=0){showEcoFact();gameState.ecoFactTimer=ECO_FACT_INTERVAL;} }
function processFieldStudy() {
  gameState.fieldStudyTimer--;
  if(gameState.fieldStudyCell>=0) {
    const oc=gameState.forestMap[gameState.fieldStudyCell];
    if(oc&&oc.hasOwl&&gameState.fieldStudyTimer<=FIELD_STUDY_INTERVAL-30) { oc.hasOwl=false; updateCellVisual(gameState.fieldStudyCell); gameState.fieldStudyCell=-1; notify("🦉 The owl flew away!","info"); }
  }
  if(gameState.fieldStudyTimer<=0) { spawnFieldStudy(); gameState.fieldStudyTimer=FIELD_STUDY_INTERVAL; }
}
function processSeason() {
  gameState.seasonTimer--;
  if(gameState.seasonTimer<=0) {
    gameState.season=(gameState.season+1)%4; gameState.seasonTimer=SEASON_DURATION;
    const s = SEASONS[gameState.season];
    notify(`${s.emoji} ${s.name} has arrived! ${s.desc}`,"info");
  }
}
function processSeasonEvents() {
  if(gameState.tickCount%20!==0) return;
  const season = gameState.season;
  if (season===3) {
    gameState.forestMap.forEach(c => {
      if((c.state==="sapling"||c.state==="mature")&&c.treeType&&TREE_SPECIES[c.treeType].tropical&&!c.hasWater) {
        if(Math.random()<0.03) {
          c.state="dead"; c.growthProgress=0;
          notify(`❄️ Frost killed an unwatered ${TREE_SPECIES[c.treeType].name}! Water tropical trees in winter!`,"bad");
          updateCellVisual(c.id);
        }
      }
    });
  }
  if (season===1) {
    const trees=gameState.forestMap.filter(c=>(c.state==="sapling"||c.state==="mature")&&!c.hasWater&&!c.protection);
    if(trees.length>0&&Math.random()<0.02) {
      const t=trees[Math.floor(Math.random()*trees.length)];
      t.state="dead"; t.growthProgress=0;
      notify(`🔥 Wildfire destroyed a ${TREE_SPECIES[t.treeType]?.name||"tree"}! Water or fence trees to protect them!`,"bad");
      updateCellVisual(t.id);
    }
  }
}
function processPositiveEvents() {
  gameState.positiveEventTimer--;
  const interval = gameState.season===1 ? POSITIVE_EVENT_INTERVAL/2 : POSITIVE_EVENT_INTERVAL;
  if(gameState.positiveEventTimer<=0) { spawnPositiveEvent(); gameState.positiveEventTimer=Math.floor(interval); }
}
function processDisease() {
  gameState.diseaseTimer--;
  if(gameState.diseaseTimer<=0) {
    gameState.diseaseTimer=DISEASE_CHECK_INTERVAL;
    if(Math.random()<0.12) {
      const targets=gameState.forestMap.filter(c=>(c.state==="sapling"||c.state==="mature")&&!c.diseased);
      if(targets.length>5) {
        const t=targets[Math.floor(Math.random()*targets.length)];
        t.diseased=true;
        Sound.disease(); notify(`🤢 A ${TREE_SPECIES[t.treeType]?.name||"tree"} is diseased! Remove it before it spreads!`,"bad");
        updateCellVisual(t.id);
      }
    }
  }
  if(gameState.tickCount%DISEASE_SPREAD_INTERVAL===0) {
    gameState.forestMap.forEach(c => {
      if(!c.diseased||c.state==="empty"||c.state==="dead") return;
      const bio=gameState.hiredStaff.biologist;
      if(bio>0&&Math.random()<0.25*bio) return;
      if(Math.random()>0.3) return;
      const neighbors=getNeighbors(c.id,gameState.gridSize);
      for(const n of neighbors) {
        const nc=gameState.forestMap[n];
        if((nc.state==="sapling"||nc.state==="mature")&&!nc.diseased) { nc.diseased=true; updateCellVisual(n); notify("🤢 Disease is spreading!","bad"); break; }
      }
    });
  }
}
function processMonoWarning() {
  if(gameState.tickCount%60!==0) return;
  const counts={}; let total=0;
  gameState.forestMap.forEach(c=>{if((c.state==="sapling"||c.state==="mature")&&c.treeType){counts[c.treeType]=(counts[c.treeType]||0)+1;total++;}});
  if(total<10) return;
  for(const[type,count] of Object.entries(counts)) {
    if(count/total>0.8) { notify(`⚠️ ${Math.round(count/total*100)}% ${TREE_SPECIES[type].name}! Monocultures are vulnerable to disease. Plant different species!`,"bad"); break; }
  }
}
function processQuizReminder() {
  if (gameState.tutorialComplete && gameState.quizCooldown === 0 && gameState.tickCount % 90 === 0 && gameState.totalQuizzesCorrect < 10) {
    const msgs = [
      "🦉 The Quiz Owl is ready! Test your forest knowledge and earn RP!",
      "🧠 Did you know? Quizzes unlock new trees and tools! Press Q to try one.",
      "📚 Want to learn more about forests? The O2 Quiz is waiting for you!",
      "🔬 Need Research Points? Answer quiz questions to earn RP and unlock items!"
    ];
    notify(msgs[Math.floor(Math.random() * msgs.length)], "gold");
  }
}
function processMilestones() {
  if(gameState.tickCount%5!==0) return;
  for(const m of MILESTONES) {
    if(gameState.reachedMilestones.includes(m.id)) continue;
    if(m.check(gameState, gameState.forestMap)) {
      gameState.reachedMilestones.push(m.id);
      Sound.achieve(); notify(m.text,"gold");
    }
  }
}

// ===== THREATS =====
function scheduleNextThreat() {
  const living = gameState.forestMap.filter(c=>c.state==="sapling"||c.state==="mature").length;
  const interval = Math.max(8, 25 - living/8) + Math.random()*10;
  setTimeout(()=>{
    threatPreWarning();
    setTimeout(()=>{spawnThreat();scheduleNextThreat();}, 5000);
  }, interval*1000);
}
function threatPreWarning() {
  const types=["Rabbit","Deer","Logger"];
  const autumnBoost = gameState.season===2;
  const t = autumnBoost&&Math.random()<0.5 ? "Logger" : types[Math.floor(Math.random()*types.length)];
  notify(`⚠️ A ${t} was spotted near the forest...`,"bad");
}
function spawnThreat() {
  const trees=gameState.forestMap.filter(c=>(c.state==="sapling"||c.state==="mature")&&!c.threat&&!c.diseased);
  if(!trees.length) return;
  const target=trees[Math.floor(Math.random()*trees.length)];
  let key;
  if(gameState.season===2&&Math.random()<0.4) key="logger";
  else if(target.state==="sapling") key=Math.random()<0.6?"rabbit":"deer";
  else key=Math.random()<0.4?"logger":"deer";
  const threat=THREAT_TYPES[key];
  if(gameState.hiredStaff.ranger>0) { notify(`🛡️ Ranger stopped a ${threat.name} ${threat.emoji}!`,"good"); gameState.threatsDefeated++; return; }
  if(target.protection&&target.protection.strength>=threat.strength) {
    notify(`🛡️ Fence blocked a ${threat.name} ${threat.emoji}!`,"info");
    if(target.protection.timeLeft!==Infinity){target.protection.timeLeft=Math.max(0,target.protection.timeLeft-30);if(target.protection.timeLeft<=0){target.protection=null;notify("⚠️ Fence broke!","bad");}}
    updateCellVisual(target.id); return;
  }
  target.threat={type:key, emoji:threat.emoji, timer:threat.timer};
  gameState.activeThreats.push({cellIndex:target.id});
  Sound.threat(); notify(`${threat.emoji} ${threat.name} attacking! Click to stop! (${threat.timer}s)`,"bad");
  updateCellVisual(target.id);
}
function defeatThreat(i) {
  const cell=gameState.forestMap[i]; if(!cell.threat)return;
  cell.threat=null;
  const idx=gameState.activeThreats.findIndex(t=>t.cellIndex===i);
  if(idx!==-1) gameState.activeThreats.splice(idx,1);
  gameState.threatsDefeated++;
  Sound.click(); notify("✅ Threat stopped!","good"); updateCellVisual(i);
}
function destroyTree(i) {
  const cell=gameState.forestMap[i], name=TREE_SPECIES[cell.treeType]?.name||"tree";
  cell.state="dead"; cell.growthProgress=0; cell.hasWater=false; cell.waterTimer=0; cell.threat=null; cell.diseased=false;
  notify(`💀 ${name} destroyed!`,"bad"); updateCellVisual(i);
}

// ===== POSITIVE EVENTS =====
function spawnPositiveEvent() {
  const trees=gameState.forestMap.filter(c=>c.state==="mature"&&!c.diseased);
  if(trees.length<3) return;
  const roll=Math.random();
  if(roll<0.35) {
    const bonus=Math.floor(20+trees.length*2);
    gameState.o2Credits+=bonus; gameState.totalO2Produced+=bonus;
    notify(`🐝 Bees visited your forest! +${bonus} O2 bonus!`,"gold");
  } else if(roll<0.6) {
    gameState.researchPoints++;
    notify("🐦 A rare bird nested in your forest! +1 RP!","gold");
    buildAllShops(); updateLandUI();
  } else if(roll<0.85) {
    const saps=gameState.forestMap.filter(c=>c.state==="sapling"&&!c.diseased);
    saps.slice(0,3).forEach(c=>{c.growthProgress=Math.min(100,c.growthProgress+25);if(c.growthProgress>=100){c.state="mature";}});
    notify("🍄 Mushrooms appeared! Saplings grew faster!","gold");
  } else {
    const diseased=gameState.forestMap.filter(c=>c.diseased);
    if(diseased.length>0) { diseased[0].diseased=false; updateCellVisual(diseased[0].id); notify("🦎 A gecko ate the bugs! One diseased tree was cured!","gold"); }
    else { gameState.o2Credits+=50; gameState.totalO2Produced+=50; notify("🦎 A gecko visited! +50 O2 bonus!","gold"); }
  }
}

// ===== FIELD STUDY =====
function spawnFieldStudy() {
  const trees=gameState.forestMap.filter(c=>(c.state==="sapling"||c.state==="mature")&&!c.threat&&!c.hasOwl&&!c.diseased);
  if(!trees.length) return;
  const t=trees[Math.floor(Math.random()*trees.length)];
  t.hasOwl=true; gameState.fieldStudyCell=t.id;
  updateCellVisual(t.id); notify("🦉 An owl appeared! Click it for a bonus quiz!","gold");
}

// ===== QUIZ =====
let currentQuiz=null;
function openQuiz(isField, isPractice) {
  if(!isField&&!isPractice&&gameState.quizCooldown>0) { notify(`🦉 Quiz in ${gameState.quizCooldown}s`,"info"); return; }
  let pool=quizQuestions.filter(q=>!gameState.answeredQuestions.includes(q.question));
  if(!pool.length){pool=quizQuestions;gameState.answeredQuestions=[];}
  const q=pool[Math.floor(Math.random()*pool.length)];
  currentQuiz={...q, isField:!!isField, isPractice:!!isPractice, lifelineUsed:false};
  dom.quizCategory.textContent=q.category;
  dom.quizDifficulty.textContent=q.difficulty;
  dom.quizDifficulty.className="difficulty-badge "+q.difficulty.toLowerCase();
  dom.quizQuestion.textContent=q.question;
  dom.quizOptions.innerHTML="";
  [...q.options].sort(()=>Math.random()-0.5).forEach(opt=>{
    const b=document.createElement("button"); b.className="quiz-option-btn"; b.textContent=opt;
    b.addEventListener("click",()=>checkQuizAnswer(opt,b)); dom.quizOptions.appendChild(b);
  });
  dom.quizResult.style.display="none"; dom.quizExplanation.style.display="none"; dom.quizCloseBtn.style.display="none";
  dom.quizLifeline.style.display="inline-block"; dom.quizLifeline.disabled=false;
  dom.quizModal.classList.add("visible");
  advanceTutorial("take_quiz");
}
function useLifeline() {
  if(!currentQuiz||currentQuiz.lifelineUsed) return;
  if(gameState.o2Credits<50) { notify("Need 50 O2 for 50:50!","bad"); return; }
  gameState.o2Credits-=50; currentQuiz.lifelineUsed=true;
  const btns=[...document.querySelectorAll(".quiz-option-btn")].filter(b=>b.textContent!==currentQuiz.correctAnswer&&!b.disabled);
  btns.sort(()=>Math.random()-0.5).slice(0,2).forEach(b=>{b.disabled=true;b.classList.add("eliminated");});
  dom.quizLifeline.disabled=true; Sound.click();
}
function checkQuizAnswer(answer,btn) {
  if(!currentQuiz) return;
  document.querySelectorAll(".quiz-option-btn").forEach(b=>{b.disabled=true;if(b.textContent===currentQuiz.correctAnswer)b.classList.add("correct");});
  const correct=answer===currentQuiz.correctAnswer;
  if(!currentQuiz.isPractice) gameState.answeredQuestions.push(currentQuiz.question);
  dom.quizExplanation.textContent=currentQuiz.explanation;
  dom.quizExplanation.style.display="block";
  dom.quizLifeline.style.display="none";
  if(correct) {
    Sound.correct();
    if(!currentQuiz.isPractice) {
      gameState.quizStreak++; gameState.totalQuizzesCorrect++;
      gameState.maxQuizStreak=Math.max(gameState.maxQuizStreak,gameState.quizStreak);
      const sm=Math.min(gameState.quizStreak,5);
      const reward=(QUIZ_REWARDS[currentQuiz.difficulty]||100)*sm;
      const rp=(QUIZ_RP[currentQuiz.difficulty]||1)*Math.min(sm,3);
      const field=currentQuiz.isField?Math.floor(reward*0.5):0;
      const wasZeroRP = gameState.researchPoints === 0;
      gameState.o2Credits+=reward+field; gameState.totalO2Produced+=reward+field; gameState.researchPoints+=rp;
      if (wasZeroRP && rp > 0) notify("🔬 You earned your first Research Points (RP)! RP unlocks new trees, tools, and staff in the shops. Keep quizzing!","gold");
      let msg=`🎉 Correct! +${formatNum(reward)} O2, +${rp} RP`;
      if(gameState.quizStreak>1) msg+=` (${sm}x streak!)`;
      if(field) msg+=` +${formatNum(field)} field bonus!`;
      dom.quizResult.textContent=msg; dom.quizResult.className="quiz-result show win";
      spawnConfetti(dom.quizModal.querySelector(".modal-content"));
      buildAllShops(); updateLandUI();
    } else { dom.quizResult.textContent="🎉 Correct! (Practice — no rewards)"; dom.quizResult.className="quiz-result show win"; }
  } else {
    Sound.wrong();
    if(!currentQuiz.isPractice) gameState.quizStreak=Math.max(0, gameState.quizStreak-1);
    btn.classList.add("wrong");
    dom.quizResult.textContent=`❌ Wrong! Answer: ${currentQuiz.correctAnswer}`;
    dom.quizResult.className="quiz-result show lose";
  }
  dom.quizResult.style.display="block"; dom.quizCloseBtn.style.display="inline-block";
  if(!currentQuiz.isPractice) gameState.quizCooldown = Math.min(BASE_QUIZ_COOLDOWN, 15 + gameState.totalQuizzesCorrect);
  currentQuiz=null; updateUI();
}
function closeQuiz(){dom.quizModal.classList.remove("visible");currentQuiz=null;}

// ===== ECO FACTS + JOURNAL =====
function showEcoFact() {
  const f=ECO_FACTS[Math.floor(Math.random()*ECO_FACTS.length)];
  dom.ecoTickerText.textContent=f;
  dom.ecoTickerText.classList.remove("ticker-animate"); void dom.ecoTickerText.offsetWidth; dom.ecoTickerText.classList.add("ticker-animate");
  if(!gameState.seenFacts.includes(f)) { gameState.seenFacts.push(f); notify(f,"gold"); }
  updateJournalCount();
}
function openJournal() {
  dom.journalList.innerHTML=gameState.seenFacts.length
    ? gameState.seenFacts.map(f=>`<div class="journal-entry">${f}</div>`).join("")
    : '<div class="journal-empty">Facts you discover will appear here!</div>';
  dom.journalModal.classList.add("visible");
}
function closeJournal() { dom.journalModal.classList.remove("visible"); }
function updateJournalCount() { dom.journalCount.textContent=`${gameState.seenFacts.length}/${ECO_FACTS.length}`; }

// ===== ACHIEVEMENTS =====
function checkAchievements() {
  const gs=gameState, map=gs.forestMap;
  const checks = {
    first_seed:gs.totalTreesPlanted>=1, green_thumb:map.filter(c=>c.state==="mature").length>=10,
    quiz_whiz:gs.totalQuizzesCorrect>=10, diversity:getUniqueSpecies()>=6, defender:gs.threatsDefeated>=5,
    o2_100k:gs.totalO2Produced>=100000, streak5:gs.maxQuizStreak>=5, expander:gs.landLevel>=1,
    team_leader:gs.totalStaffHired>=3, eco_75:getEcosystemHealth()>=75, scholar:gs.totalQuizzesCorrect>=25,
    reforester:map.filter(c=>c.state==="mature"||c.state==="sapling").length>=100
  };
  for(const[id,met] of Object.entries(checks)) {
    if(met && !gs.unlockedAchievements.includes(id)) {
      gs.unlockedAchievements.push(id);
      const a=ACHIEVEMENTS.find(a=>a.id===id);
      Sound.achieve(); notify(`🏅 Achievement: ${a.icon} ${a.name}!`,"gold");
      revealPanel("achievements-panel");
    }
  }
}
function updateAchievements() {
  if(!dom.achievementsList) return;
  dom.achievementsList.innerHTML=ACHIEVEMENTS.map(a=>{
    const done=gameState.unlockedAchievements.includes(a.id);
    return `<div class="ach-item ${done?"done":""}" title="${a.desc}">${a.icon} <span>${a.name}</span></div>`;
  }).join("");
}

// ===== VICTORY =====
function checkVictory() {
  if(gameState.victoryAchieved||gameState.freePlay) return;
  if(VICTORY_CONDITIONS.every(vc=>vc.check(gameState))) {
    gameState.victoryAchieved=true; Sound.victory(); setTimeout(showVictoryScreen, 1000);
  }
}
function showVictoryScreen() {
  const trees=gameState.forestMap.filter(c=>c.state==="mature").length;
  const cd=Math.floor(gameState.totalO2Produced/1000);
  dom.victoryStats.innerHTML=`
    <div class="v-stat">🌳 ${trees} mature trees grown</div>
    <div class="v-stat">🍃 ${formatNum(Math.floor(gameState.totalO2Produced))} total O2 produced</div>
    <div class="v-stat">🔬 ${gameState.researchPoints} Research Points earned</div>
    <div class="v-stat">🦉 ${gameState.totalQuizzesCorrect} quizzes answered correctly</div>
    <div class="v-stat">🏅 ${gameState.unlockedAchievements.length}/${ACHIEVEMENTS.length} achievements</div>
    <div class="v-stat">📖 ${gameState.seenFacts.length}/${ECO_FACTS.length} facts discovered</div>
    <div class="v-stat">🫁 ${getCarbonText(cd)}</div>
    <hr>
    <p class="v-learned"><b>As Forest Commander, you learned about:</b></p>
    <p class="v-topics">🌿 Photosynthesis & oxygen production · 🌍 Biodiversity & ecosystem health · 🪓 Deforestation threats · 💧 Water cycles & soil protection · ♻️ Conservation & reforestation · 🤢 Disease & monoculture risks · ❄️ Seasonal cycles in nature</p>
    <p class="v-message">The farmland next to the Tervuren Forest is a forest once more! Every real tree planted makes a difference — go be a Forest Guardian in Belgium and beyond! 🇧🇪🌍</p>
    <p class="v-credit">🎮 Canopy Commander was created by <b>Alex</b> from <b>Class 6S</b></p>`;
  dom.victoryModal.classList.add("visible");
}
function updateMission() {
  if(!dom.missionList) return;
  const total=VICTORY_CONDITIONS.length, done=VICTORY_CONDITIONS.filter(vc=>vc.check(gameState)).length;
  dom.missionList.innerHTML=`<div class="mission-progress"><div class="mission-progress-fill" style="width:${done/total*100}%"></div></div>`+
    VICTORY_CONDITIONS.map(vc=>{
      const d=vc.check(gameState);
      return `<div class="mission-item ${d?"done":""}"><span class="mission-check">${d?"✅":"⬜"}</span> ${vc.label}</div>`;
    }).join("");
}

// ===== FLOATING VISUALS =====
function spawnFloatingVisuals() {
  const matures=gameState.forestMap.filter(c=>c.state==="mature"&&c.treeType&&!c.diseased);
  if(!matures.length) return;
  const picks=matures.sort(()=>Math.random()-0.5).slice(0,Math.min(3,matures.length));
  picks.forEach(c=>{
    const el=dom.forestGrid.children[c.id]; if(!el) return;
    const rect=el.getBoundingClientRect();
    const f=document.createElement("div"); f.className="floating-number";
    f.style.left=(rect.left+rect.width/2)+"px"; f.style.top=rect.top+"px";
    if(Math.random()<0.2&&matures.length>5) {
      f.textContent=["🦋","🐝","🐦","🐿️"][Math.floor(Math.random()*4)]; f.classList.add("wildlife");
    } else { f.textContent="+"+TREE_SPECIES[c.treeType].o2PerSec; }
    document.body.appendChild(f); setTimeout(()=>f.remove(),1800);
  });
}

// ===== BIODIVERSITY & ECOSYSTEM =====
function getUniqueSpecies() { const s=new Set(); gameState.forestMap.forEach(c=>{if((c.state==="sapling"||c.state==="mature")&&c.treeType&&!c.diseased)s.add(c.treeType);}); return s.size; }
function getBiodiversityBonus() { return BIODIVERSITY_BONUSES[Math.min(getUniqueSpecies(),6)]||0; }
function getEcosystemHealth() {
  const total=gameState.forestMap.length; if(!total) return 0;
  let alive=0,watered=0,fenced=0;
  gameState.forestMap.forEach(c=>{if((c.state==="sapling"||c.state==="mature")&&!c.diseased){alive++;if(c.hasWater)watered++;if(c.protection)fenced++;}});
  return Math.min(Math.round(Math.min(alive/total*100,40)+Math.min(getUniqueSpecies()*5,30)+(alive?Math.min(watered/alive*15,15):0)+(alive?Math.min(fenced/alive*15,15):0)),100);
}
function getEcosystemMult() { return 1+getEcosystemHealth()/200; }

// ===== LEADERBOARD =====
function openLeaderboard(){renderLeaderboard();dom.leaderboardModal.classList.add("visible");}
function closeLeaderboard(){dom.leaderboardModal.classList.remove("visible");}
function saveScore(){
  const scores=JSON.parse(localStorage.getItem("canopyScores")||"[]");
  scores.push({name:gameState.playerName,score:Math.floor(gameState.totalO2Produced),rp:gameState.researchPoints,date:new Date().toLocaleDateString()});
  scores.sort((a,b)=>b.score-a.score); if(scores.length>10)scores.length=10;
  localStorage.setItem("canopyScores",JSON.stringify(scores));
  notify("💾 Score saved!","good"); renderLeaderboard();
}
function renderLeaderboard(){
  const scores=JSON.parse(localStorage.getItem("canopyScores")||"[]");
  dom.leaderboardList.innerHTML=scores.length?scores.map((s,i)=>`<div class="lb-entry"><span class="lb-rank">#${i+1}</span><span class="lb-name">${escapeHtml(s.name)}</span><span class="lb-score">${formatNum(s.score)} O2</span></div>`).join(""):'<div class="lb-empty">No scores yet!</div>';
}

// ===== CARBON HELPERS =====
function getCarbonText(cd) {
  if(cd>=100) return `Air for a classroom of 30 for ${Math.floor(cd/30)} days!`;
  if(cd>=30) return `Like planting ${Math.floor(cd/3)} real trees!`;
  if(cd>=10) return `Offset ${Math.floor(cd/2)} car trips to school!`;
  if(cd>=1) return `Canceled CO2 from charging ${cd*50} phones!`;
  return "Keep planting!";
}

// ===== UI UPDATE =====
function updateUI() {
  dom.o2Credits.textContent=formatNum(Math.floor(gameState.o2Credits));
  dom.totalO2Value.textContent=formatNum(Math.floor(gameState.totalO2Produced));
  dom.rpValue.textContent=gameState.researchPoints;
  let rank=PLAYER_RANKS[0].title;
  for(const r of PLAYER_RANKS) if(gameState.researchPoints>=r.rp) rank=r.title;
  dom.playerRank.textContent=rank;
  let base=0;
  gameState.forestMap.forEach(c=>{if(c.state==="mature"&&c.treeType&&!c.diseased)base+=TREE_SPECIES[c.treeType].o2PerSec;});
  dom.o2PerSec.textContent=formatNum(Math.floor(base*(1+getBiodiversityBonus()/100)*getEcosystemMult()));
  const health=getEcosystemHealth();
  dom.ecosystemBarFill.style.width=health+"%"; dom.ecosystemLabel.textContent=health+"%";
  dom.biodiversityValue.textContent=getUniqueSpecies()+"/6";
  const bio=getBiodiversityBonus();
  dom.biodiversityBonus.textContent=bio>0?`+${bio}% O2`:"—";
  dom.staffVolunteers.textContent=gameState.hiredStaff.volunteer;
  dom.staffBiologists.textContent=gameState.hiredStaff.biologist;
  dom.staffRangers.textContent=gameState.hiredStaff.ranger;
  const sc=gameState.hiredStaff.volunteer*STAFF_TYPES.volunteer.costPerMin+gameState.hiredStaff.biologist*STAFF_TYPES.biologist.costPerMin+gameState.hiredStaff.ranger*STAFF_TYPES.ranger.costPerMin;
  dom.staffCost.textContent=formatNum(sc)+" O2/min";
  let trees=0,saplings=0,dead=0,fenced=0,watered=0;
  gameState.forestMap.forEach(c=>{if(c.state==="mature")trees++;if(c.state==="sapling")saplings++;if(c.state==="dead")dead++;if(c.protection)fenced++;if(c.hasWater)watered++;});
  dom.statTrees.textContent=trees; dom.statSaplings.textContent=saplings; dom.statDead.textContent=dead; dom.statFenced.textContent=fenced; dom.statWatered.textContent=watered;
  const cd=Math.floor(gameState.totalO2Produced/1000);
  dom.statCarbon.textContent=getCarbonText(cd);
  // streak visual
  const s=gameState.quizStreak;
  if(s>=5) dom.quizStreak.innerHTML='<span class="streak-fire">💥🔥🔥🔥 '+s+'</span>';
  else if(s>=3) dom.quizStreak.innerHTML='<span class="streak-fire">🔥🔥🔥 '+s+'</span>';
  else if(s>=2) dom.quizStreak.innerHTML='<span class="streak-fire">🔥🔥 '+s+'</span>';
  else if(s>=1) dom.quizStreak.innerHTML='<span class="streak-fire">🕯️ '+s+'</span>';
  else dom.quizStreak.textContent="";
  if(gameState.quizCooldown>0) { dom.quizBtn.disabled=true; dom.quizBtn.classList.remove("available"); dom.quizCooldownText.textContent=`${Math.floor(gameState.quizCooldown/60)}:${(gameState.quizCooldown%60).toString().padStart(2,"0")}`; }
  else { dom.quizBtn.disabled=false; dom.quizBtn.classList.add("available"); dom.quizCooldownText.textContent="Ready!"; }
  const sn=SEASONS[gameState.season];
  dom.seasonDisplay.innerHTML=`${sn.emoji} ${sn.name} (${gameState.seasonTimer}s)<span class="season-desc">${sn.desc}</span>`;
  dom.soundToggle.textContent=gameState.soundEnabled?"🔊":"🔇"; Sound.enabled=gameState.soundEnabled;
  updateMission(); updateAchievements(); updateJournalCount();
  updateGridVisuals();
}
function updateGridVisuals(){const cells=dom.forestGrid.children;for(let i=0;i<gameState.forestMap.length;i++)updateCellDom(cells[i],gameState.forestMap[i]);}
function updateCellVisual(i){const el=dom.forestGrid.children[i],c=gameState.forestMap[i];if(el&&c)updateCellDom(el,c);}
function updateCellDom(el,cell) {
  el.className="grid-cell";
  const em=el.querySelector(".cell-emoji"), ov=el.querySelector(".cell-overlay");
  let emoji="", overlay="";
  const ob=el.querySelector(".growth-bar"); if(ob)ob.remove();
  if(cell.treeType) el.classList.add("species-"+cell.treeType);
  switch(cell.state) {
    case"empty": el.classList.add("empty"); break;
    case"sapling":
      el.classList.add("sapling");
      emoji = cell.treeType ? TREE_SPECIES[cell.treeType].emoji : "🌱";
      if(cell.growthProgress>=50) el.classList.add("growing");
      const bar=document.createElement("div"); bar.className="growth-bar";
      bar.innerHTML=`<div class="growth-bar-fill" style="width:${Math.min(100,cell.growthProgress)}%"></div>`;
      el.appendChild(bar); break;
    case"mature": el.classList.add("mature"); emoji=TREE_SPECIES[cell.treeType]?.emoji||"🌳"; break;
    case"dead": el.classList.add("dead"); emoji="🪵"; break;
  }
  if(cell.hasWater) el.classList.add("watered");
  if(cell.protection){el.classList.add("fenced-"+cell.protection.type); overlay="🛡️";}
  if(cell.diseased){el.classList.add("diseased"); emoji="🤢";}
  if(cell.threat){
    el.classList.add("threatened");
    emoji=cell.threat.emoji;
    overlay=cell.threat.timer+"s";
  }
  if(cell.hasOwl){el.classList.add("has-owl"); emoji="🦉";}
  em.textContent=emoji; ov.textContent=overlay;
  // tooltip
  if(cell.state==="empty") el.title="Empty plot";
  else if(cell.state==="dead") el.title="Dead tree — clear with Remove";
  else if(cell.diseased) el.title="🤢 Diseased! Remove before it spreads!";
  else if(cell.treeType) {
    const t=TREE_SPECIES[cell.treeType];
    el.title=`${t.name}${cell.state==="sapling"?" ("+Math.floor(cell.growthProgress)+"%)":" — "+t.o2PerSec+" O2/s"}${cell.hasWater?" 💧":""}${t.tropical?" ⚠️ Tropical":""}`;
  }
}

// ===== NOTIFICATIONS =====
function notify(msg,type){
  const d=document.createElement("div");d.className="notification "+(type||"info");d.innerHTML=msg;
  dom.notifications.appendChild(d);setTimeout(()=>{if(d.parentNode)d.remove();},4500);
  while(dom.notifications.children.length>3) dom.notifications.removeChild(dom.notifications.firstChild);
}

// ===== HINT SYSTEM =====
function showHint() {
  const map = gameState.forestMap;
  const trees = map.filter(c=>c.state==="sapling"||c.state==="mature").length;
  const saplings = map.filter(c=>c.state==="sapling").length;
  const watered = map.filter(c=>c.hasWater&&(c.state==="sapling"||c.state==="mature")).length;
  const species = new Set(map.filter(c=>c.treeType&&(c.state==="sapling"||c.state==="mature")).map(c=>c.treeType)).size;
  const diseased = map.filter(c=>c.diseased).length;
  if (trees===0) { notify("💡 <b>Tip:</b> Pick a seed from the Seed Shop on the left, then click an empty brown plot to plant!","info"); return; }
  if (saplings>0&&watered===0) { notify("💡 <b>Tip:</b> Your saplings need water! Click the 💧 Water button, then click your saplings.","info"); return; }
  if (diseased>0) { notify("💡 <b>Tip:</b> You have diseased trees (🤢)! Use the 🪓 Remove tool to clear them before they spread!","info"); return; }
  if (gameState.quizCooldown===0&&gameState.researchPoints<5) { notify("💡 <b>Tip:</b> Take the 🦉 O2 Quiz to earn Research Points and unlock new trees and tools!","info"); return; }
  if (species<3&&trees>5) { notify("💡 <b>Tip:</b> Try planting different tree species! Biodiversity makes your forest stronger and earns bonus O2.","info"); return; }
  if (gameState.hiredStaff.volunteer===0&&gameState.o2Credits>200) { notify("💡 <b>Tip:</b> Hire staff in the 👷 Hire Shop! Volunteers auto-water trees for you.","info"); return; }
  notify("💡 <b>Tip:</b> Keep planting, watering, and quizzing! Check 🎯 Your Mission for goals.","info");
}

// ===== QUIZ CONFETTI =====
function spawnConfetti(container) {
  const colors=["#4caf50","#ffc107","#64b5f6","#ff9800","#e91e63","#8bc34a","#00bcd4","#ff5722"];
  const div=document.createElement("div"); div.className="quiz-confetti";
  for(let i=0;i<30;i++){
    const p=document.createElement("div"); p.className="confetti-piece";
    p.style.background=colors[Math.floor(Math.random()*colors.length)];
    p.style.left=Math.random()*100+"%"; p.style.animationDelay=Math.random()*0.5+"s";
    p.style.animationDuration=(1+Math.random())+"s";
    p.style.width=(5+Math.random()*6)+"px"; p.style.height=p.style.width;
    div.appendChild(p);
  }
  container.appendChild(div);
  setTimeout(()=>div.remove(),2000);
}

// ===== UTILITIES =====
function formatNum(n){if(n>=1e6)return(n/1e6).toFixed(1)+"M";if(n>=1e3)return(n/1e3).toFixed(1)+"K";return Math.floor(n).toLocaleString();}
function formatTime(s){if(s<60)return s+"s";if(s<3600)return Math.floor(s/60)+"m";return Math.floor(s/3600)+"h "+Math.floor(s%3600/60)+"m";}
function escapeHtml(s){const d=document.createElement("div");d.textContent=s;return d.innerHTML;}

// ===== START =====
window.addEventListener("DOMContentLoaded", initGame);
window.addEventListener("beforeunload", saveGame);
