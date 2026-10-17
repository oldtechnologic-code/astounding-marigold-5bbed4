"""QA/offline asset preparation only; Pillow supplied externally, no app dependency."""
from PIL import Image
from collections import Counter
import colorsys, json, hashlib, os
os.makedirs('public/brand',exist_ok=True)
os.makedirs('docs/logo-ca0215/asset-proofs',exist_ok=True)
source='public/images/logo-ahmed-red-cars-CA0215.png'
im=Image.open(source).convert('RGBA')
# Crop ONLY transparent margins, then add transparent horizontal breathing room.
# Original artwork pixels are neither resampled nor recolored.
crop=im.crop(im.getbbox()); framed=Image.new('RGBA',(1910,472));framed.paste(crop,(9,0));framed.save('public/brand/logo-ahmed-red-cars-CA0215-framed.png',optimize=True)
report={'sourceSHA256':hashlib.sha256(open(source,'rb').read()).hexdigest(),'crop':list(im.getbbox()),'canvas':list(framed.size),'offset':[9,0],'assets':[]}
target=colorsys.rgb_to_hls(202/255,2/255,21/255)
for old,new in [('src/app/icon.png','public/brand/icon-CA0215.png'),('src/app/apple-icon.png','public/brand/apple-icon-CA0215.png'),('public/favicon.ico','public/brand/favicon-CA0215.ico')]:
 image=Image.open(old).convert('RGBA'); data=list(image.getdata())
 red=[(r,g,b) for r,g,b,a in data if a>240 and r>120 and r>g*2 and r>b*2]
 dominant=Counter(red).most_common(1)[0][0]
 # Quantized mode stabilizes small JPEG-like legacy car pixels.
 q=Counter(tuple(min(255,round(c/8)*8) for c in rgb) for rgb in red).most_common(1)[0][0]
 origin=colorsys.rgb_to_hls(*(c/255 for c in q)); dh=(target[0]-origin[0]+.5)%1-.5
 out=[]; changed=0
 for r,g,b,a in data:
  h,l,s=colorsys.rgb_to_hls(r/255,g/255,b/255); d=min(h,1-h)*360
  if d>=25 or s==0:out.append((r,g,b,a));continue
  x=max(0,min(1,(s-.05)/.75)); saturation_weight=x*x*(3-2*x)
  hue_weight=1 if d<=15 else ((25-d)/10)**2*(3-2*(25-d)/10)
  w=saturation_weight*hue_weight
  nr,ng,nb=colorsys.hls_to_rgb((h+dh*w)%1,max(0,min(1,l+(target[1]-origin[1])*w)),max(0,min(1,s+(target[2]-origin[2])*w)))
  color=(round(nr*255),round(ng*255),round(nb*255),a);out.append(color);changed+=color!=(r,g,b,a)
 result=Image.new('RGBA',image.size);result.putdata(out)
 assert all(a[3]==b[3] for a,b in zip(data,out))
 assert all(a==b for a,b in zip(data,out) if a[0]==a[1]==a[2])
 if new.endswith('.ico'):result.save(new,sizes=[image.size])
 else:result.save(new,optimize=True)
 after=Counter((r,g,b)for r,g,b,a in out if a>240 and r>120 and r>g*2 and r>b*2).most_common(1)
 report['assets'].append({'source':old,'output':new,'size':image.size,'dominantBefore':dominant,'quantizedAnchor':q,'dominantAfter':after,'changedPixels':changed,'alphaAndGraysUnchanged':True})
 for name,bg in [('black','#000000'),('white','#ffffff'),('dark-red','#2b050a')]:
  back=Image.new('RGBA',result.size,bg);back.alpha_composite(result);back.resize((result.width*4,result.height*4),Image.Resampling.NEAREST).convert('RGB').save('docs/logo-ca0215/asset-proofs/'+os.path.basename(new)+f'-{name}-400.png')
json.dump(report,open('docs/logo-ca0215/assets.json','w'),indent=2)
