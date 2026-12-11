import assert from 'node:assert/strict';import {SpellMachine,classify} from './gestures.mjs';
let events=[],m,t;function setup(){events=[];m=new SpellMachine(e=>events.push(e));t=0;}function hold(gesture,ms,x=.5,y=.45){for(let i=0;i<=ms;i+=20){m.tick({gesture,palm:{x,y}},t);t+=20;}}function casts(){return events.filter(e=>e.type==='cast');}
setup();hold('PALM',1000);assert.equal(casts().length,0);hold('FIST',300);assert.equal(m.state,'FIRE_READY');hold('FIST',500);hold('PALM',200);assert.equal(casts()[0].damage,30);hold('PALM',1000);assert.equal(casts().length,1);
setup();hold('FIST',2400);hold('PALM',200);assert.equal(casts()[0].damage,60);
setup();hold('SEVEN',340);assert.equal(m.state,'LIGHT_READY');hold('PALM',1300);assert.equal(m.state,'LIGHT_ACTIVE');assert.ok(events.filter(e=>e.type==='lightTick').reduce((n,e)=>n+e.damage,0)>20);hold('FIST',1000);assert.equal(m.state,'IDLE');assert.equal(events.filter(e=>e.type==='arm').length,1);hold('OTHER',200);hold('FIST',400);assert.equal(m.state,'FIRE_READY');
setup();hold('ONE',340);hold('PINCH',120,.4);assert.equal(m.state,'WIND_PINCH');hold('PINCH',400,.4);assert.equal(casts().length,0);for(let i=0;i<8;i++){m.tick({gesture:'PINCH',palm:{x:.4+i*.025,y:.45}},t);t+=20;}assert.equal(casts()[0].damage,40);
setup();hold('FIST',500);m.tick(null,t+400);assert.equal(m.state,'IDLE');t+=450;hold('PALM',500);assert.equal(casts().length,0);
setup();hold('ONE',340);hold('PINCH',120,.4,.35);for(let i=0;i<8;i++){m.tick({gesture:'PINCH',palm:{x:.4,y:.35+i*.025}},t);t+=20;}assert.equal(casts().length,0);
console.log('PASS: short/long fire, safety, lightning damage and stop, wind swipe and vertical rejection, tracking loss');
