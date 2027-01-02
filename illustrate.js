// Build-time illustrations. A saved item always has the same livery and geometry.
import * as icons from "lucide";
const signs=`CookingPot Printer Smartphone Wrench WashingMachine BookOpen IceCreamBowl Citrus Truck PawPrint Smile Film Shirt Snowflake Container Waves Hotel Wind Server Ship
Sprout Apple Droplet Milk Wheat Leaf Coffee
Sandwich Beef CupSoda Flame Fish Cake Utensils
ShoppingBasket Pencil Glasses Sparkles Watch Layers Gem
Mountain Car Sailboat Map Tent Trees Compass
Pill Eye Activity Salad Microscope Scan HeartPulse
Notebook Music SteeringWheel Palette Code GraduationCap Plane
Bike Bus KeyRound TramFront Package TrainFront Anchor
Briefcase Trophy Amphora Armchair Wine Cog PlaneTakeoff
Camera Mic Clapperboard Headphones Video Radio Tv
Laptop House Globe Gamepad2 Bot Cloud Cpu
Sun BatteryCharging Plug Factory WavesLadder PanelsTopLeft Fan
Grid2X2 PaintRoller Pipette Construction Hammer Drill HardHat
CircleDot Volleyball Goal Ruler Flag Medal Timer
Scissors Footprints Flower Calendar Heart Building2 Ticket
GlassWater FishSymbol FishingHook Refrigerator Shrimp Radar Droplets`.split(/\s+/);
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`;
const path=(d,c,s="none",w=1)=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round"/>`;
const disk=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const dark="#101831",paint="url(#paint)",glass="url(#glass)";
function motor(a,n){
 const bike=a.category==="Motorcycles",jet=a.category==="Airplanes";
 const wheel=(x,y,r)=>disk(x,y,r,"#090f20")+disk(x,y,r*.75,"#a7bdd3")+disk(x,y,r*.66,dark)+
 repeat(5+n%5,i=>`<g transform="rotate(${i*360/(5+n%5)} ${x} ${y})">${path(`M${x} ${y}l-3 -${r*.68}h6Z`,"#b7c9d8")}</g>`)+disk(x,y,5,paint);
 const shadow='<ellipse cx="201" cy="191" rx="161" ry="12" fill="#050d22" opacity=".65"/>';
 if(jet){
  const light=/classic|trainer|touring|Light aircraft/i.test(a.desc),tail=light?59:24+n%26;
  return path('M0 206L400 170M90 220L360 171','none','#c5e7fc',2)+shadow+
   path(`M189 118L96 ${tail}h28l124 92`,paint)+
   path(`M49 132L25 ${tail}h23l67 69H295Q337 93 374 125Q392 146 293 149H139Z`,"#e5f2ff",dark,2)+
   path(`M52 122L29 ${tail+5}h17l63 68 196 7-201 7Z`,paint)+
   path('M317 101L338 105L360 121H319Z',glass)+
   repeat(light?3:7+n%6,i=>rect(164+i*12,108,7,10,dark,3))+
   path(`M228 127L${91+n%23} 187H69L171 127Z`,paint,dark,2)+
   (light?path("M376 78v96","none","#eefaff",4):rect(81,106,62,29,paint,10)+disk(134,121,12,dark))+
   (light?wheel(128,163,11)+wheel(303,163,11):"");
 }
 if(bike){
  const h=54+n%29,b=83+n%18,f=294+n%16;
  return shadow+wheel(b,153,38)+wheel(f,153,38)+
   path(`M${b} 153l103 6 52 -56 -109 -6Z`,"none","#afc4db",9)+
   path(`M${f} 153L249 ${h}l-24 -6`,"none","#fdd377",9)+
   rect(159,111,66,56,dark,14)+disk(189,144,20,"#586580")+disk(189,144,10,dark)+
   path(`M64 ${h+10}L163 89Q212 45 256 90L210 123L137 106Z`,paint,dark,3)+
   path(`M69 ${h+6}L140 ${h+7}L168 92L118 91Z`,dark)+
   (/sport|twin/i.test(a.desc)?path("M197 99L260 48L303 91L263 99L231 166H169L217 123Z",paint,dark,2):disk(263,h+12,13,"#fff8c2"))+
   path("M179 168L63 128L62 143L162 179Z","#cad5ee")+rect(274,83,18,6,"#ebffff",3);
 }
 const coupe=/coupe/i.test(a.desc),small=/compact|kei|hatch/i.test(a.desc),tall=/SUV|wagon|crossover/i.test(a.desc);
 const roof=(coupe?74:tall?46:small?57:65)+n%11;
 const back=small||tall?62+n%15:109+n%25,front=small?206+n%17:224+n%23;
 const w=small?321:363+n%13,base=w-62;
 return shadow+path(`M33 163L39 104L${back} ${roof}H${front}L${w-78} 102Q${w} 106 ${w} 137V165L${w-29} 172H64Z`,paint,dark,3)+
 path(`M65 102L${back+4} ${roof+6}H${front-6}L${w-94} 102Z`,glass,"#bde0ff",2)+rect(front-57,roof+4,7,99-roof,dark)+
 path(`M43 112L${w-12} 122L${w-17} 128L88 119Z`,"#ffffff55")+
 (coupe&&n%2?path("M43 111L36 85H23V79H76L69 86H47L60 111Z",dark):"")+
 (tall?rect(back,roof-7,front-back,5,"#ced2ef",2):"")+
 (n%3===0?path("M131 147L258 125L225 143Z","#ffefae"):n%3===1?rect(130,145,129,4,"#ffffffa1"):"")+
 rect(39,112,28,12,"#ff5559",4)+rect(w-42,120,40,9,"#fffce2",4)+
 rect(w-21,146,21,12,dark,3)+rect(132,153,base-155,6,dark,2)+rect(front-40,114,18,4,dark,2)+
 wheel(96,160,tall?34:30)+wheel(base,160,tall?34:30);
}
function structure(a,n){
 const apt=/Apartments/.test(a.category),retail=/Commercial/.test(a.category);
 const levels=apt?4+n%3:retail?2+n%3:1+n%2+(a.c==="BE"?1:0);
 const cols=3+n%4,height=levels>3?24:38,top=185-height*levels,left=50+n%39;
 const w=268-n%29,side=41+n%15;
 return disk(312,46,27,"#ffe5b5")+path(`M${left} ${top}l${side} -17v185H${left}Z`,dark)+
 rect(left,top,w,185-top,n%2?"#ffdfbc":"#ebd9d8")+
 path(`M${left+w} ${top}l${side} -17v${185-top}l-${side} 17Z`,"#625474")+
 path(`M${left-7} ${top}l${side+7} -17h${w+5}l-${side} 17Z`,paint)+
 (!apt&&!retail&&n%3?path(`M${left-4} ${top}l${w*.4} -32L${left+w} ${top}Z`,paint):"")+
 repeat(levels,i=>rect(left-4,top+i*height,w+9,6,paint)+repeat(cols,j=>{
 const x=left+8+j*w/cols,y=top+i*height+9;
 return rect(x,y,w/cols-15,height-11,j===n%cols&&i===levels-1?dark:glass,2)+rect(x+3,y+2,3,height-16,"#ffd096");
 }))+
 (retail?repeat(cols*2,j=>rect(left+j*w/cols/2,151,w/cols/2,12,j%2?"white":paint,3)):"")+
 repeat(4,j=>{const x=j<2?35+j*22:330+j*21;return rect(x,144,5,48,dark)+disk(x,141+(j*n)%21,17+j,"#146363")+disk(x-4,134+j*n%21,13,"#3ca689")});
}
function crest(a,n){
 const shape=icons[signs[n-26]];
 if(!shape)throw Error(a.name+" missing crest "+signs[n-26]);
 const glyph=shape.map(([tag,attrs])=>"<"+tag+" "+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(" ")+"/>").join("");
 const sides=5+n%5;
 const seal=repeat(sides,i=>{const t=i*2*Math.PI/sides;return (i?"L":"M")+(200+85*Math.sin(t)).toFixed(1)+" "+(110-85*Math.cos(t)).toFixed(1)})+"Z";
 return path(seal,paint,"#ffefd4",3)+disk(200,110,61,dark)+
 `<g transform="translate(158 68) scale(3.5)" fill="none" stroke="#fff0c8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${glyph}</g>`;
}
export function illustrate(a){
 const n=Number(a.id.slice(1)),h=n*137%360;
 const color=(l)=>"hsl("+h+",82%,"+l+"%)";
 const gradient=(id,x,y,z)=>`<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${x}"/><stop offset=".55" stop-color="${y}"/><stop offset="1" stop-color="${z}"/></linearGradient>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="220" viewBox="0 0 400 220"><defs>${gradient("sky","#101832",color(32),"#fac88e")}${gradient("paint",color(86),color(53),color(29))}${gradient("glass","#172749","#315991","#75d8f9")}</defs>
 ${rect(0,0,400,220,"url(#sky)")}${repeat(18,i=>rect(i*24,65+(n*(i+1)*13)%92,23,125,"#0e163884"))}
 ${rect(0,174,400,46,"#1c2541")}${rect(0,178,400,2,color(60))}
 ${a.driver?crest(a,n):a.rent?structure(a,n):motor(a,n)}</svg>`;
}
