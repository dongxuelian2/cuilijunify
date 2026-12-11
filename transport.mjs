// Render a fixed bijection as continuous, deterministic particle paths.
// The solver maps destination -> source; the animation follows source -> destination.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const smooth = t => t*t*(3-2*t);

export function makeTransport(source, permutation, width, height=width) {
  const count=width*height;
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||
     source.length!==count*4||permutation.length!==count) throw Error('Invalid transport dimensions');
  const dest=new Int32Array(count).fill(-1);
  for(let j=0;j<count;j++){
    const i=permutation[j];
    if(!Number.isInteger(i)||i<0||i>=count||dest[i]!==-1) throw Error('Invalid permutation');
    dest[i]=j;
  }
  const cx=new Float32Array(count),cy=new Float32Array(count),delay=new Float32Array(count);
  const bins=Array.from({length:256},()=>[]);
  const diagonal=Math.max(1,Math.hypot(width-1,height-1));
  for(let i=0;i<count;i++){
    const sx=i%width,sy=Math.floor(i/width),tx=dest[i]%width,ty=Math.floor(dest[i]/width);
    const dx=tx-sx,dy=ty-sy,d=Math.hypot(dx,dy);
    // Small deterministic bends; short routes remain short and the entire curve stays in bounds.
    const sign=((Math.imul(i+1,0x9e3779b1)>>>16)&1)?1:-1;
    const bend=sign*Math.min(d*.16,Math.min(width,height)*.045);
    cx[i]=clamp((sx+tx)/2-(d?dy/d*bend:0),0,width-1);
    cy[i]=clamp((sy+ty)/2+(d?dx/d*bend:0),0,height-1);
    delay[i]=.22*(1-d/diagonal);
    const k=i*4, lum=(54*source[k]+183*source[k+1]+19*source[k+2])>>8;
    bins[lum].push(i);
  }
  // Light particles first, dark detail last: moving text remains visible when paths cross.
  const order=new Uint32Array(count);let pos=0;
  for(let k=255;k>=0;k--)for(const i of bins[k])order[pos++]=i;
  const rgba=new Uint8ClampedArray(source);
  return {width,height,count,dest,cx,cy,delay,order,rgba,words:new Uint32Array(rgba.buffer)};
}

export function position(plan,i,progress,out=new Float64Array(2)){
  const {width,dest,cx,cy,delay}=plan;
  const sx=i%width,sy=Math.floor(i/width),tx=dest[i]%width,ty=Math.floor(dest[i]/width);
  const t=smooth(clamp((progress-delay[i])/(1-delay[i]),0,1)),u=1-t;
  out[0]=u*u*sx+2*u*t*cx[i]+t*t*tx;
  out[1]=u*u*sy+2*u*t*cy[i]+t*t*ty;
  return out;
}

// Rasterize the moving particles, not a sequence of swaps. Overlap and gaps are
// permitted during transit; at progress 0 and 1 the grid is exact.
export function rasterTransport(plan,progress,scale,buffer){
  const {width,height,count,order,words,rgba}=plan,w=width*scale,h=height*scale;
  if(!Number.isInteger(scale)||scale<1||buffer.length!==w*h)throw Error('Invalid raster dimensions');
  buffer.fill(0);
  const point=new Float64Array(2);
  for(let k=0;k<count;k++){
    const i=order[k];
    if(!rgba[4*i+3] && progress>0 && progress<1)continue;
    position(plan,i,progress,point);
    const x=clamp(Math.round(point[0]*scale),0,w-scale),y=clamp(Math.round(point[1]*scale),0,h-scale);
    const color=words[i];
    for(let row=0;row<scale;row++){
      const offset=(y+row)*w+x;
      for(let col=0;col<scale;col++)buffer[offset+col]=color;
    }
  }
  return buffer;
}
