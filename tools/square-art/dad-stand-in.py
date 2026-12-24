# Sera's dad, stand-in: the dock worker's drawing, squared up, no cap/hook, one arm dark red.
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, random
A=np.array(Image.open('assets/sprites/dockworker.png').convert('RGBA')); c=142; y0=88
r=A[y0:,c:]; w=r.shape[1]; pad=24; W=2*(w+pad); o=np.zeros((516,W,4),np.uint8); m=w+pad
o[y0:,m:m+w]=r; o[y0:,m-w:m]=r[:,::-1]
im=Image.fromarray(o)
# head only
h=np.array(Image.fromarray(A)); hh=h[:98].copy(); H=Image.fromarray(hh); mask=Image.new('L',H.size,0); d=ImageDraw.Draw(mask)
import sys
# head spans x ~ (35..104)+? in dad0 = original x + (87-142)*-1... orig = x0 + 55
d.polygon([(85,0),(165,0),(165,60),(152,84),(147,98),(96,98),(95,70),(85,45)],fill=255)
H.putalpha(Image.fromarray(np.minimum(np.array(mask),np.array(H)[:,:,3])))
im.alpha_composite(H.rotate(-9,center=(122,90),resample=Image.BICUBIC),(max(0,m-124),6))
P=np.array(im).astype(float); X=np.arange(W)[None,:].repeat(516,0); Y=np.arange(516)[:,None].repeat(W,1)
# shirt: stained grey green; leave the rest
rgb=P[:,:,:3]; lum=rgb.mean(2); sat=rgb.max(2)-rgb.min(2)
shirt=(Y>88)&(Y<232)&(sat<70)&(lum>90); P[shirt,:3]=rgb[shirt]*[.66,.70,.70]
# the arm: right of the picture, bare skin
arm=(X>m+36)&(Y>193)&(Y<306)&(lum>45)&(rgb[:,:,0]>rgb[:,:,2]+18); arm&=~((X<m+50)&(Y>228))
g=(lum/170)[...,None].clip(0,1.15)
P[arm,:3]=(np.array([96,20,28])*g+np.array([18,4,10]))[arm]
im=Image.fromarray(P.clip(0,255).astype(np.uint8))
random.seed(4); v=Image.new('RGBA',im.size,(0,0,0,0)); d=ImageDraw.Draw(v)
for i in range(9):
    x=m+48+random.random()*26; y=196+random.random()*20; pts=[(x,y)]
    for k in range(9): x+=random.uniform(-4,5); y+=random.uniform(7,13); pts.append((x,y))
    d.line(pts,fill=(34,4,14,255) if i%3 else (150,34,38,255),width=2 if i%2 else 1)
va=np.array(v); am=np.array(Image.fromarray((arm*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))); va[:,:,3]=np.minimum(va[:,:,3],am); im.alpha_composite(Image.fromarray(va))
bb=im.getbbox(); print(bb); im=im.crop((bb[0],0,bb[2],bb[3])); im.save('assets/sprites/seraDad.png'); 
