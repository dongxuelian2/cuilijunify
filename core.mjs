const check = (s,t) => {
  if (!s.length || s.length !== t.length || s.length % 4) throw Error('Equal nonempty RGBA arrays required');
  return s.length/4;
};
export function cost(s,t,i,j) {
  let v=0;
  for(let c=0;c<3;c++){const d=s[4*i+c]-t[4*j+c];v+=d*d;}
  return v;
}
export function fast(s,t){
  const n=check(s,t), p=new Uint32Array(n);
  function split(a,b){
    if(a.length===1){p[b[0]]=a[0];return;}
    let axis=0, widest=-1;
    for(let c=0;c<3;c++){
      let lo=255,hi=0,lt=255,ht=0;
      for(const i of a){const x=s[4*i+c];lo=Math.min(lo,x);hi=Math.max(hi,x);}
      for(const j of b){const x=t[4*j+c];lt=Math.min(lt,x);ht=Math.max(ht,x);}
      const w=hi-lo+ht-lt;if(w>widest){widest=w;axis=c;}
    }
    a.sort((i,j)=>s[4*i+axis]-s[4*j+axis]||i-j);
    b.sort((i,j)=>t[4*i+axis]-t[4*j+axis]||i-j);
    const k=a.length>>1;
    split(a.slice(0,k),b.slice(0,k));split(a.slice(k),b.slice(k));
  }
  const a=Array.from({length:n},(_,i)=>i);split(a,a.slice());return p;
}
export function exact(s,t){
  const n=check(s,t);if(n>1024)throw Error('Exact solver is limited to 1024 pixels');
  const u=new Float64Array(n+1),v=new Float64Array(n+1),p=new Int32Array(n+1),way=new Int32Array(n+1);
  for(let i=1;i<=n;i++){
    p[0]=i;let j0=0;const min=new Float64Array(n+1).fill(Infinity),used=new Uint8Array(n+1);
    do{
      used[j0]=1;const i0=p[j0];let delta=Infinity,j1=0;
      for(let j=1;j<=n;j++)if(!used[j]){
        const cur=cost(s,t,i0-1,j-1)-u[i0]-v[j];
        if(cur<min[j]){min[j]=cur;way[j]=j0;}
        if(min[j]<delta){delta=min[j];j1=j;}
      }
      for(let j=0;j<=n;j++){if(used[j]){u[p[j]]+=delta;v[j]-=delta;}else min[j]-=delta;}
      j0=j1;
    }while(p[j0]!==0);
    do{const j1=way[j0];p[j0]=p[j1];j0=j1;}while(j0);
  }
  return Uint32Array.from(p.subarray(1),x=>x-1);
}
export function apply(s,p){
  if(s.length!==4*p.length)throw Error('Invalid dimensions');
  const o=new Uint8ClampedArray(s.length);
  for(let j=0;j<p.length;j++)o.set(s.subarray(4*p[j],4*p[j]+4),4*j);
  return o;
}
export function inverse(p){const q=new Uint32Array(p.length);for(let j=0;j<p.length;j++)q[p[j]]=j;return q;}
export function error(s,t,p){let sum=0;for(let j=0;j<p.length;j++)sum+=cost(s,t,p[j],j);return sum/p.length;}
export function* swaps(p){
  const a=Uint32Array.from(p,(_,i)=>i),pos=a.slice();
  for(let j=0;j<p.length;j++){
    const k=pos[p[j]];if(k===j)continue;
    const x=a[j],y=a[k];a[j]=y;a[k]=x;pos[x]=k;pos[y]=j;yield [j,k];
  }
}
export function swapPixels(s,j,k){for(let c=0;c<4;c++){const x=s[4*j+c];s[4*j+c]=s[4*k+c];s[4*k+c]=x;}}
