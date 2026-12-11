import test from 'node:test';
import assert from 'node:assert/strict';
import {apply,fast,exact} from '../core.mjs';
import {makeTransport,position,rasterTransport} from '../transport.mjs';
const source=Uint8ClampedArray.from([10,20,30,255,220,0,50,255,100,30,0,0,0,40,200,128,255,255,255,255,20,30,40,255]);
const target=Uint8ClampedArray.from([20,30,40,255,255,255,255,255,0,40,200,255,100,30,0,255,220,0,50,255,10,20,30,255]);
for(const solve of [fast,exact])test(solve.name+' transport preserves exact endpoints and pixel identities',()=>{
 const p=solve(source,target),plan=makeTransport(source,p,3,2);
 const buf=new Uint32Array(6);
 rasterTransport(plan,0,1,buf);assert.deepEqual(new Uint8ClampedArray(buf.buffer),source);
 rasterTransport(plan,1,1,buf);assert.deepEqual(new Uint8ClampedArray(buf.buffer),apply(source,p));
 for(let j=0;j<p.length;j++){
  const i=p[j];assert.deepEqual([...position(plan,i,0)],[i%3,Math.floor(i/3)]);
  assert.deepEqual([...position(plan,i,1)],[j%3,Math.floor(j/3)]);
  let previous=position(plan,i,0);
  for(let t=1;t<=100;t++){const next=position(plan,i,t/100);assert.ok(next[0]>=-1e-8&&next[0]<=2+1e-8&&next[1]>=-1e-8&&next[1]<=1+1e-8);assert.ok(Math.hypot(next[0]-previous[0],next[1]-previous[1])<.2);previous=next;}
 }
});
test('scaled raster endpoints reproduce each pixel in its own square',()=>{
 const p=Uint32Array.from([5,4,3,2,1,0]),plan=makeTransport(source,p,3,2),buf=new Uint32Array(24);
 for(const t of [0,1]){
  rasterTransport(plan,t,2,buf);const expected=new Uint32Array((t?apply(source,p):source).buffer);
  for(let y=0;y<4;y++)for(let x=0;x<6;x++)assert.equal(buf[y*6+x],expected[Math.floor(y/2)*3+Math.floor(x/2)]);
 }
});
test('stationary identity paths do not move',()=>{
 const plan=makeTransport(source,Uint32Array.from([0,1,2,3,4,5]),3,2);
 for(let i=0;i<6;i++)assert.ok(Math.hypot(position(plan,i,.5)[0]-i%3,position(plan,i,.5)[1]-Math.floor(i/3))<1e-7);
});
test('rejects duplicate destinations and mismatched raster sizes',()=>{
 assert.throws(()=>makeTransport(source,[0,0,1,2,3,4],3,2));
 const p=makeTransport(source,[0,1,2,3,4,5],3,2);assert.throws(()=>rasterTransport(p,.5,2,new Uint32Array(6)));
});
