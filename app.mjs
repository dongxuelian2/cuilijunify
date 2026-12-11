import {fast,exact,apply,inverse,error} from './core.mjs';
import {makeTransport,rasterTransport} from './transport.mjs';
const $=id=>document.getElementById(id);
const status=$('status'),run=$('run');let output=null,permutation=null,n=0;
const frame=()=>new Promise(r=>requestAnimationFrame(r));
async function sample(file,canvas,n){
  const bitmap=await createImageBitmap(file);canvas.width=canvas.height=n;
  const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(bitmap,0,0,n,n);bitmap.close();return c.getImageData(0,0,n,n).data;
}
function paint(p){const c=$('result');c.width=c.height=n;c.getContext('2d').putImageData(new ImageData(p,n,n),0,0);}
async function animateTransport(source,permutation,n){
  const plan=makeTransport(source,permutation,n);
  const scale=n<=256?2:1;
  const canvas=$('result'),size=n*scale;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  const image=ctx.createImageData(size,size);
  const buffer=new Uint32Array(image.data.buffer);
  const draw=p=>{rasterTransport(plan,p,scale,buffer);ctx.putImageData(image,0,0);};
  draw(0);
  await frame();
  const start=performance.now(),duration=3600;
  for(;;){
    await frame();
    const p=Math.min(1,(performance.now()-start)/duration);
    draw(p);
    if(p===1)break;
  }
}
$('solver').onchange=()=>{if($('solver').value==='exact')$('size').value='32';};
run.onclick=async()=>{
  const sf=$('sf').files[0],tf=$('tf').files[0];if(!sf||!tf){status.textContent='Select both images first.';return;}
  n=Number($('size').value);const solver=$('solver').value,animate=$('animate').checked;
  if(solver==='exact'&&n>32){status.textContent='Exact mode requires 32 × 32 or smaller.';return;}
  const controls=['run','sf','tf','size','solver','animate','save','undo'].map($);
  for(const el of controls)el.disabled=true;output=null;permutation=null;
  try{
    const [s,t]=await Promise.all([sample(sf,$('source'),n),sample(tf,$('target'),n)]);
    status.textContent='Solving…';await frame();await frame();
    const start=performance.now();permutation=(solver==='exact'?exact:fast)(s,t);
    const ms=performance.now()-start;output=apply(s,permutation);
    if(animate){status.textContent='Moving pixels to their assigned destinations…';await animateTransport(s,permutation,n);}
    paint(output);status.textContent='Solver: '+ms.toFixed(1)+' ms | RGB squared error per pixel: '+error(s,t,permutation).toFixed(2)+' | '+permutation.length+' pixels preserved.';
  }catch(e){output=null;permutation=null;status.textContent=String(e);}
  finally{for(const el of controls)el.disabled=false;$('save').disabled=$('undo').disabled=!output;}
};
$('undo').onclick=()=>{if(output){paint(apply(output,inverse(permutation)));status.textContent='Original working pixel array restored.';}};
$('save').onclick=()=>{$('result').toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='permutation.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'image/png');};
