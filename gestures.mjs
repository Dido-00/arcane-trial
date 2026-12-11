// Gesture geometry and spell finite-state machine. No DOM dependencies.
export const CONFIG={armMs:300,transitionMs:130,fullChargeMs:2000,lossMs:350,swipeSpeed:.55,swipeDistance:.075,swipeWindow:260,readyTimeout:12000};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const sub=(a,b)=>[a.x-b.x,a.y-b.y,a.z-b.z];
function angle(a,b){const l=Math.hypot(...a)*Math.hypot(...b);return l<1e-8?180:Math.acos(Math.max(-1,Math.min(1,a.reduce((s,x,i)=>s+x*b[i],0)/l)))*180/Math.PI;}
// Use world landmarks for angles when available; aspect-correct image points otherwise.
export function classify(image,world,aspect=4/3){
 const p=world?.length===21?world:image.map(v=>({x:v.x*aspect,y:v.y,z:v.z*aspect}));
 const size=Math.max(.00001,dist(p[0],p[9]));
 const fingers=[[5,6,7,8],[9,10,11,12],[13,14,15,16],[17,18,19,20]].map(([m,j,k,t])=>{
  const bend=angle(sub(p[j],p[m]),sub(p[t],p[j]));
  const reach=dist(p[t],p[0])/Math.max(.00001,dist(p[j],p[0]));
  return bend<54&&reach>1.08;
 });
 const thumb=angle(sub(p[2],p[1]),sub(p[4],p[2]))<65 && dist(p[4],p[5])/size>.53;
 const pinch=dist(p[4],p[8])/size<.25;
 const [i,m,r,l]=fingers; const others=!m&&!r&&!l;
 let gesture='OTHER';
 if(pinch&&others&&dist(p[8],p[0])/size>1.05)gesture='PINCH';
 else if(i&&m&&r&&l)gesture='PALM'; // tolerate thumb occlusion
 else if(i&&others)gesture=thumb?'SEVEN':'ONE';
 else if(!i&&others&&!thumb)gesture='FIST';
 const palm={x:1-(image[0].x+image[5].x+image[9].x+image[13].x+image[17].x)/5,y:(image[0].y+image[5].y+image[9].y+image[13].y+image[17].y)/5};
 return {gesture,palm,tip:{x:1-image[8].x,y:image[8].y},pinchRatio:dist(p[4],p[8])/size};
}
export class SpellMachine{
 constructor(emit=()=>{}){this.emit=emit;this.reset();}
 reset(){this.state='IDLE';this.candidate='OTHER';this.candidateAt=0;this.lastSeen=null;this.entered=0;this.armedAt=0;this.fistUntil=0;this.path=[];this.block=false;this.blockGesture=null;this.lastTick=null;}
 change(state,t){this.state=state;this.entered=t;this.emit({type:'state',state});}
 stop(t,gesture=null){if(this.state==='LIGHT_ACTIVE')this.emit({type:'lightStop'});this.change('IDLE',t);this.block=true;this.blockGesture=gesture;this.path=[];this.candidate='OTHER';this.candidateAt=t;}
 tick(input,t){
  const dt=this.lastTick===null?0:Math.min(.1,Math.max(0,(t-this.lastTick)/1000));this.lastTick=t;
  if(!input){if(this.lastSeen!==null&&t-this.lastSeen>=CONFIG.lossMs&&(!this.block||this.state!=='IDLE'))this.stop(t);return;}
  if(this.lastSeen!==null&&t-this.lastSeen>=CONFIG.lossMs){this.stop(t);}
  this.lastSeen=t;
  const g=input.gesture;
  if(g!==this.candidate){this.candidate=g;this.candidateAt=t;}
  const stable=t-this.candidateAt;
  if(this.block){if(stable>=CONFIG.transitionMs&&((this.blockGesture&&g!==this.blockGesture)||(!this.blockGesture&&['OTHER','PALM'].includes(g)))){this.block=false;this.blockGesture=null;this.candidateAt=t;}return;}
  if(this.state==='IDLE'){
   if(stable<CONFIG.armMs)return;
   if(g==='FIST'){this.change('FIRE_READY',t);this.armedAt=t;this.fistUntil=t;this.emit({type:'arm',spell:'fire'});}
   else if(g==='SEVEN'){this.change('LIGHT_READY',t);this.emit({type:'arm',spell:'light'});}
   else if(g==='ONE'){this.change('WIND_READY',t);this.emit({type:'arm',spell:'wind'});}
   return;
  }
  if(this.state!=='LIGHT_ACTIVE'&&t-this.entered>CONFIG.readyTimeout){this.stop(t,g);return;}
  if(this.state==='FIRE_READY'){
   if(g==='FIST')this.fistUntil=t;
   if(g==='PALM'&&stable>=CONFIG.transitionMs){const damage=this.fistUntil-this.armedAt>=CONFIG.fullChargeMs?60:30;this.emit({type:'cast',spell:'fire',damage});this.stop(t,g);}
   else if(!['FIST','PALM'].includes(g)&&t-this.fistUntil>850)this.stop(t,g);
  }else if(this.state==='LIGHT_READY'){
   if(g==='PALM'&&stable>=CONFIG.transitionMs){this.change('LIGHT_ACTIVE',t);this.emit({type:'lightStart'});}
   else if(g==='FIST'&&stable>=CONFIG.transitionMs)this.stop(t,g);
  }else if(this.state==='LIGHT_ACTIVE'){
   if(g==='FIST'&&stable>=CONFIG.transitionMs){this.stop(t,g);return;}
   if(g!=='FIST')this.emit({type:'lightTick',damage:20*dt});
  }else if(this.state==='WIND_READY'){
   if(g==='PINCH'&&stable>=80){this.change('WIND_PINCH',t);this.path=[{...input.palm,t}];}
   else if(g==='FIST'&&stable>=CONFIG.transitionMs)this.stop(t,g);
  }else if(this.state==='WIND_PINCH'){
   if(g!=='PINCH'){this.path=[];if(stable>=CONFIG.transitionMs)this.change('WIND_READY',t);return;}
   this.path.push({...input.palm,t});this.path=this.path.filter(v=>t-v.t<=CONFIG.swipeWindow);
   for(const p of this.path){const d=(t-p.t)/1000,dx=input.palm.x-p.x,dy=input.palm.y-p.y;if(d>=.045&&Math.abs(dx)>=CONFIG.swipeDistance&&Math.abs(dx)/d>=CONFIG.swipeSpeed&&Math.abs(dx)>1.5*Math.abs(dy)){this.emit({type:'cast',spell:'wind',damage:40,direction:Math.sign(dx),start:{x:p.x,y:p.y},end:{...input.palm}});this.stop(t,g);break;}}
  }
 }
}
