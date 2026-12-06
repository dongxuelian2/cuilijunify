import test from 'node:test';
import assert from 'node:assert/strict';
import {fast,exact,apply,inverse,error,swaps,swapPixels} from '../core.mjs';
const s=Uint8ClampedArray.from([10,20,30,100,200,0,0,255,0,255,0,4,60,70,80,255]);
const t=Uint8ClampedArray.from([0,255,0,255,60,70,80,255,10,20,30,255,200,0,0,255]);
for(const solver of [fast,exact])test(solver.name+' preserves all RGBA pixels and is reversible',()=>{
 const p=solver(s,t);assert.deepEqual([...p].sort((a,b)=>a-b),[0,1,2,3]);const o=apply(s,p);assert.deepEqual(apply(o,inverse(p)),s);
 const work=s.slice();for(const pair of swaps(p))swapPixels(work,...pair);assert.deepEqual(work,o);
});
test('exact matches exhaustive search',()=>{
 const target=t.slice();target[0]=123;target[4]=201;
 function* perms(a){if(!a.length){yield [];return;}for(let i=0;i<a.length;i++)for(const rest of perms(a.filter((_,j)=>j!==i)))yield [a[i],...rest];}
 const best=Math.min(...[...perms([0,1,2,3])].map(p=>error(s,target,p)));
 assert.equal(error(s,target,exact(s,target)),best);
});
test('exact recovers zero color cost',()=>assert.equal(error(s,t,exact(s,t)),0));
test('invalid sizes and exact limit',()=>{assert.throws(()=>fast(s,t.subarray(0,4)));assert.throws(()=>exact(new Uint8Array(4100),new Uint8Array(4100)));});
