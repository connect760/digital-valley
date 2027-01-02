// H1 engineering-learning atlas. Entries are conceptual component positions,
// not a validated bill of materials. Paired parts use explicit L/R names.
const G=(id,label,side,anchor,items)=>({id,label,side,anchor,items});
const I=(name,type)=>({name,type});
const pairs=(side,items)=>items.map(([name,type])=>I(side+" "+name,type));
const arm=[
["shoulder outer shell","shell"],["shoulder joint housing","housing"],["shoulder actuator concept","motor"],["shoulder reduction stage","gear"],["shoulder bearing set","bearing"],["shoulder encoder","sensor"],["shoulder retaining fastener","bolt"],["upper-arm structural link","link"],["upper-arm protective plate","shell"],["upper-arm wiring guide","wire"],["elbow joint housing","housing"],["elbow actuator concept","motor"],["elbow reducer","gear"],["elbow bearing set","bearing"],["elbow position sensor","sensor"],["elbow retention fastener","bolt"],["forearm structural link","link"],["forearm cover","shell"],["forearm cable harness","wire"],["wrist coupler","connector"]
];
const hand=[
["wrist rotation housing","housing"],["wrist actuator concept","motor"],["wrist position sensor","sensor"],["wrist bearing","bearing"],["wrist shell","shell"],["palm chassis","link"],["palm cover","shell"],["palm force sensor","sensor"],["finger controller board","board"],
["thumb proximal segment","link"],["thumb distal segment","link"],["thumb drive concept","motor"],["thumb joint pin","bolt"],
["index proximal segment","link"],["index middle segment","link"],["index distal segment","link"],["index tendon path","wire"],
["middle proximal segment","link"],["middle middle segment","link"],["middle distal segment","link"],["middle tendon path","wire"],
["ring finger segment set","link"],["ring tendon path","wire"],["little finger segment set","link"],["little tendon path","wire"],["finger tactile pad set","pad"],["hand harness connector","connector"]
];
const leg=[
["hip joint housing","housing"],["hip actuator concept","motor"],["hip reduction stage","gear"],["hip bearing set","bearing"],["hip encoder","sensor"],["hip retaining fastener","bolt"],["upper-leg load path concept","link"],["thigh shell","shell"],["thigh cable channel","wire"],["knee joint housing","housing"],["knee actuator concept","motor"],["knee reducer","gear"],["knee bearing set","bearing"],["knee position sensor","sensor"],["knee pad","shell"],["lower-leg structural link","link"],["shin shell","shell"],["lower-leg cable channel","wire"],["ankle joint housing","housing"],["ankle coupler","connector"]
];
const foot=[
["ankle actuator concept","motor"],["ankle bearing","bearing"],["ankle angle sensor","sensor"],["foot frame","link"],["foot shell","shell"],["heel contact pad","pad"],["forefoot contact pad","pad"],["pressure sensing array","sensor"],["foot harness","wire"],["foot retention fastener","bolt"]
];
const g=[
G("head","HEAD & PERCEPTION","left",140,[
I("Facial exterior shell","shell"),I("White hair exterior","shell"),I("Head rear enclosure","shell"),I("Cranial support frame","link"),I("Left optical cover","lens"),I("Right optical cover","lens"),I("Left iris surround","lens"),I("Right iris surround","lens"),I("Left imaging lens concept","lens"),I("Right imaging lens concept","lens"),I("Left image sensor concept","sensor"),I("Right image sensor concept","sensor"),I("Depth perception module","sensor"),I("Proximity sensing module","sensor"),I("Left microphone element","sensor"),I("Right microphone element","sensor"),I("Audio output module","speaker"),I("Head processing interface","board"),I("Optical alignment bracket","link"),I("Head power interface","connector"),I("Head data interface","connector"),I("Head harness","wire"),I("Service cover fastener","bolt"),I("Optical seal","seal")]),
G("neck","NECK & HEAD MOTION","right",240,[
I("Neck collar shell","shell"),I("Neck support link","link"),I("Yaw actuator concept","motor"),I("Pitch actuator concept","motor"),I("Yaw reduction concept","gear"),I("Pitch reduction concept","gear"),I("Upper bearing set","bearing"),I("Lower bearing set","bearing"),I("Neck angular sensor","sensor"),I("Neck harness","wire"),I("Neck strain relief","seal"),I("Neck retention fastener","bolt")]),
G("thorax","THORAX & COMPUTING","left",370,[
I("Chest armor shell","shell"),I("Rear thorax shell","shell"),I("DV crest assembly","crest"),I("Thorax central support frame","link"),I("Left shoulder mount","link"),I("Right shoulder mount","link"),I("Main computing board concept","board"),I("AI inference module concept","board"),I("Memory module concept","board"),I("Storage module concept","board"),I("Motion coordination board","board"),I("Sensor aggregation board","board"),I("Communications module","board"),I("Service diagnostics interface","connector"),I("Emergency stop input concept","switch"),I("Safety supervisor concept","board"),I("Internal communications bus","wire"),I("Torso power bus","wire"),I("Torso cable guide","link"),I("Computing mount plate","link"),I("Service access cover","shell"),I("Thorax vibration isolator","pad"),I("Chest retention fastener","bolt"),I("Rear enclosure retention fastener","bolt")]),
G("power","POWER & THERMAL SYSTEM","right",470,[
I("Battery enclosure concept","shell"),I("Energy storage module A","cell"),I("Energy storage module B","cell"),I("Energy storage module C","cell"),I("Energy storage module D","cell"),I("Battery monitoring board","board"),I("Power distribution board","board"),I("Main isolator concept","switch"),I("Protection fuse concept","fuse"),I("Battery service connector","connector"),I("Charge interface concept","connector"),I("Insulation partition","pad"),I("Positive bus link","link"),I("Return bus link","link"),I("Power cable harness","wire"),I("Thermal transfer plate","link"),I("Heat sink concept","fan"),I("Cooling airflow module","fan"),I("Temperature sensor A","sensor"),I("Temperature sensor B","sensor"),I("Thermal interface pad","pad"),I("Battery mount bracket","link"),I("Enclosure seal","seal"),I("Enclosure retention fastener","bolt")]),
G("pelvis","CORE, WAIST & PELVIS","right",640,[
I("Front abdominal shell","shell"),I("Rear abdominal shell","shell"),I("Waist support structure","link"),I("Torso rotation housing","housing"),I("Torso rotation concept","motor"),I("Waist reduction stage","gear"),I("Waist bearing set","bearing"),I("Waist angular sensor","sensor"),I("Pelvic support frame","link"),I("Pelvic front shell","shell"),I("Pelvic rear shell","shell"),I("Left hip mount","link"),I("Right hip mount","link"),I("Core cable guide","wire"),I("Pelvis service panel","shell"),I("Pelvic retention fastener","bolt")]),
G("left-arm","LEFT ARM ASSEMBLY","left",480,pairs("Left",arm)),
G("right-arm","RIGHT ARM ASSEMBLY","right",480,pairs("Right",arm)),
G("left-hand","LEFT HAND & FINGERS","left",740,pairs("Left",hand)),
G("right-hand","RIGHT HAND & FINGERS","right",740,pairs("Right",hand)),
G("left-leg","LEFT LEG ASSEMBLY","left",1050,pairs("Left",leg)),
G("right-leg","RIGHT LEG ASSEMBLY","right",1050,pairs("Right",leg)),
G("left-foot","LEFT FOOT & BALANCE","left",1460,pairs("Left",foot)),
G("right-foot","RIGHT FOOT & BALANCE","right",1460,pairs("Right",foot))
];
let n=0;
export const groups=g.map(group=>({...group,items:group.items.map(p=>({...p,id:++n,region:group.id,regionLabel:group.label}))}));
export const parts=groups.flatMap(g=>g.items);
export const partTypes={
 shell:["Exterior enclosure","Protects or covers an exterior region; the exact material, thickness and attachment design are not specified."],
 link:["Structural or mounting element","Illustrates a possible load path or mounting interface; no verified dimensions or load capacity are provided."],
 lens:["Optical element","A conceptual optical surface or imaging element; optical specifications are not defined."],
 sensor:["Sensing element","Represents a possible perception or feedback component; sensor selection and validation remain future engineering."],
 speaker:["Audio element","Conceptual audio output module; no electronics or wiring specifications supplied."],
 board:["Electronics module","A functional board or compute module position for learning; the processor, circuit and software are not specified."],
 connector:["Interface or coupler","Illustrative mechanical or electrical interface; no connector standard or pinout is implied."],
 wire:["Harness or signal path","Conceptual cable routing or tendon path; no wiring plan, routing clearance or electrical ratings supplied."],
 bolt:["Retention feature","Represents a possible fastener position or family; no fastener dimensions, torque or quantity are validated."],
 seal:["Seal or strain relief","Illustrative protective or routing element; no ingress protection rating is claimed."],
 housing:["Joint housing","Represents a possible visual joint enclosure, not a completed mechanical assembly."],
 motor:["Actuation concept","A conceptual movement source; motor model, torque, control and energy ratings are unspecified."],
 gear:["Transmission concept","A possible motion-transfer stage; ratios, tolerances, loads and materials are not specified."],
 bearing:["Bearing concept","Illustrates joint support and low-friction movement; actual bearings and loads require engineering."],
 pad:["Contact or isolation element","Possible contact or cushioning material position; grip, force and wear are not validated."],
 crest:["Brand identity","Original Digital Valley exterior heraldic identity; this decorative geometry exists in the visual mesh."],
 switch:["Control or isolation element","Conceptual control or isolation function; no electrical or safety certification is implied."],
 cell:["Energy-storage group concept","Illustrative energy-storage group rather than an individual battery build specification."],
 fuse:["Electrical protection concept","Illustrative protection function; no electrical ratings or component selection supplied."],
 fan:["Thermal management concept","Represents potential heat treatment or airflow hardware; no heat capacity or thermal performance verified."]
};
if(parts.length!==254)throw new Error("Unexpected conceptual atlas count: "+parts.length);
