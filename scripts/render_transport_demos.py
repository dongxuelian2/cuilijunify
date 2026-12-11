from pathlib import Path
import sys
import numpy as np
from PIL import Image

def render(path):
    with Image.open(path) as im:
        first=np.array(im.convert('RGB'));im.seek(im.n_frames-1);last=np.array(im.convert('RGB'))
    h,w,_=first.shape;n=h*w
    def code(a):return a.reshape(-1,3).astype(np.uint32)@np.array([65536,256,1],np.uint32)
    colors,si=np.unique(code(first),return_inverse=True);ti=np.searchsorted(colors,code(last));assert np.array_equal(colors[ti],code(last));assert np.array_equal(np.bincount(si),np.bincount(ti))
    ids=np.arange(n,dtype=np.int32);x=ids%w;y=ids//w
    def spread(v):
        v=v.astype(np.uint32)
        for shift,mask in [(8,0x00ff00ff),(4,0x0f0f0f0f),(2,0x33333333),(1,0x55555555)]:v=(v|(v<<shift))&mask
        return v
    z=spread(x)|(spread(y)<<1);moving=ids[si!=ti];a=moving[np.lexsort((z[moving],si[moving]))];b=moving[np.lexsort((z[moving],ti[moving]))];dest=ids.copy();dest[a]=b
    assert np.array_equal(si[a],ti[b]) and np.array_equal(np.sort(dest),ids)
    sx,sy=x.astype(np.float32),y.astype(np.float32);tx,ty=(dest%w).astype(np.float32),(dest//w).astype(np.float32)
    dx,dy=tx-sx,ty-sy;d=np.hypot(dx,dy);safe=np.maximum(d,1)
    bend=np.where(((ids.astype(np.uint32)*np.uint32(2654435761))>>16)&1,1,-1)*np.minimum(d*.16,min(w,h)*.045)
    cx=np.clip((sx+tx)/2-dy/safe*bend,0,w-1).astype(np.float32);cy=np.clip((sy+ty)/2+dx/safe*bend,0,h-1).astype(np.float32)
    delay=(.22*(1-d/max(1,np.hypot(w-1,h-1)))).astype(np.float32)
    rgb=np.stack([colors>>16,(colors>>8)&255,colors&255],axis=1).astype(np.uint8);assert len(rgb)<=256
    order=np.argsort(-(rgb.astype(np.int32)@np.array([54,183,19]))[si],kind='stable');rank=np.empty(n,np.int32);rank[order]=ids
    si=si.astype(np.uint8);ti=ti.astype(np.uint8);bg=int(np.argmin(((rgb.astype(np.int32)-242)**2).sum(axis=1)));palette=rgb.ravel().tolist()+[0]*(768-rgb.size)
    def image(a):
        im=Image.fromarray(a.reshape(h,w),'P');im.putpalette(palette);return im
    frames=[image(si)]
    for f in range(1,48):
        u=np.clip((f/48-delay)/(1-delay),0,1);u=u*u*(3-2*u);v=1-u
        xx=np.rint(v*v*sx+2*v*u*cx+u*u*tx).astype(np.int32);yy=np.rint(v*v*sy+2*v*u*cy+u*u*ty).astype(np.int32)
        winners=np.full(n,-1,np.int32);np.maximum.at(winners,yy*w+xx,rank);result=np.full(n,bg,np.uint8);m=winners>=0;result[m]=si[order[winners[m]]];frames.append(image(result))
    frames.append(image(ti));tmp=path.with_suffix('.tmp.gif')
    frames[0].save(tmp,save_all=True,append_images=frames[1:],duration=[1100]+[80]*47+[1600],loop=0,optimize=False,disposal=1)
    with Image.open(tmp) as im:
        assert np.array_equal(np.array(im.convert('RGB')),first);im.seek(im.n_frames-1);assert np.array_equal(np.array(im.convert('RGB')),last);print(path,im.size,im.n_frames,tmp.stat().st_size,flush=True)
    tmp.replace(path)
if __name__=='__main__':
    for arg in sys.argv[1:]:render(Path(arg))
