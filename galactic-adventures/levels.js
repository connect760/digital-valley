/* Original fictional campaign, not astronomical claims. Rewards for stages 1–9 prepare the next mission; stage 10 grants the final master suit. */
export const LEVELS = [
{ name:'Awakening on Planet America',world:'Planet America',brief:'Collect crystals, build two modules and reach the departure gate.',sky:0x152751,ground:0x51648f,accent:0x69edff,ore:3,build:2,foes:0,reward:'Titanium Miner',tool:'Crystal mining cannon'},
{ name:'Surviving the Unknown',world:'Lunar frontier',brief:'Mine minerals, place a bridge and reach the beacon.',sky:0x21194d,ground:0x6a667b,accent:0xd2a5fa,ore:4,build:2,foes:1,reward:'Industrial Engineer',tool:'Molecular construction beam'},
{ name:'Building the First Colony',world:'Emerald colony',brief:'Collect resources and assemble four habitat modules.',sky:0x083f40,ground:0x306a64,accent:0x78f7c4,ore:5,build:4,foes:1,reward:'Thermal Guardian',tool:'Solar pulse blaster'},
{ name:'Battle of the Volcanic World',world:'Volcanic frontier',brief:'Cross the molten world and defeat the alien sentries.',sky:0x4a172a,ground:0x57313c,accent:0xff8546,ore:4,build:2,foes:3,reward:'Glacier Pilot',tool:'Ion disruptor'},
{ name:'The Frozen Frontier',world:'Ice world',brief:'Find and rescue ZYLO from the research station; finish the route together.',sky:0x123d74,ground:0x5e94bb,accent:0xa8f5ff,ore:4,build:2,foes:2,reward:'Planetary Ranger',tool:'Quantum energy launcher'},
{ name:'Secrets of the Alien Civilization',world:'Amethyst ruins',brief:'Follow ZYLO, recover the crystals and clear the guardians.',sky:0x35204c,ground:0x725479,accent:0xec9aff,ore:5,build:2,foes:3,reward:'Science Officer',tool:'Gravity manipulator'},
{ name:'The Lost Scientific Laboratory',world:'Research world',brief:'Restore the lab by collecting resources and placing modules.',sky:0x101e4a,ground:0x426580,accent:0xffdc7d,ore:6,build:4,foes:3,reward:'Network Commander',tool:'Electromagnetic pulse emitter'},
{ name:'The Galactic Alliance',world:'Alliance moon',brief:'Secure the relay and gather the final navigation fragments.',sky:0x14454b,ground:0x3a6768,accent:0x79ffd0,ore:6,build:3,foes:4,reward:'Planet Architect',tool:'Matter transformation cannon'},
{ name:'Guardians of the Lost Starship',world:'Obsidian citadel',brief:'Cross the guardian stronghold and unlock the starship location.',sky:0x2f1644,ground:0x46355a,accent:0xff937a,ore:7,build:3,foes:5,reward:'Starship Commander',tool:'Cosmic energy staff'},
{ name:'The Journey Home',world:'Lost starship',brief:'Collect repair crystals, restore the spacecraft and board it with ZYLO.',sky:0x0a2851,ground:0x456b94,accent:0xffe596,ore:8,build:4,foes:6,reward:'Golden Galactic Master',tool:'Galactic master beacon'}
];
export const COLORS=[0xf7e7c0,0xf43f53,0x88e5ff,0xaa83fa];
export const REWARD_COLORS=[0xffd479,0xb6d6e9,0x66efb4,0xff583d,0x9eeeff,0x7ff7a0,0x70ceff,0xd6edf2,0xb885ff,0xffe181];
export const fresh=(level=0)=>({level,ore:0,placed:[],mined:[],defeated:[],rescued:level>4,finished:false});
export const complete=(run)=>{const l=LEVELS[run.level];return !!l&&run.mined.length>=l.ore&&run.placed.length>=l.build&&run.defeated.length>=l.foes&&(run.level!==4||run.rescued)};
