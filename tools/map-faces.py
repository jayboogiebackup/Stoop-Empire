# map faces: small square crops of the finished boss pictures, so the map does not decode every full figure
import os, re; from PIL import Image
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','web',''); f=W+'js/art/raster.js'; s=open(f).read(); t=open(W+'js/ui/map.js').read()
C=re.search(r"const CROP = \{(.*?)\};",t)[1]; N=220; out=''
for i,x,y,k in re.findall(r"(\w+): \[(\d+), (\d+), (\d+)\]",C):
    x,y,k=map(int,(x,y,k))
    for m in ('','_mad'):
        e=re.search(rf"^  {i+m}: \{{ w: ([\d.]+), h: ([\d.]+), img: '([^']+)', at: \[([^\]]+)\]",s,re.M); a,b,w,h=map(float,e[4].split(',')); p=Image.open(W+e[3]).convert('RGBA'); q=N/k
        p=p.resize((round(w*q),round(h*q)),1); c=Image.new('RGBA',(N,N)); c.paste(p,(round((a-x+k/2)*q),round((b-y+k/2)*q))); c.save(W+f'art/mh_{i+m}.webp','WEBP',quality=88,method=6)
        out+=f"  mh_{i+m}: {{ w: 100, h: 100, img: 'art/mh_{i+m}.webp', at: [0, 0, 100, 100], px: 2.2 }},\n"
s=re.sub(r"^  mh_(b\d|rival).*\n","",s,flags=re.M).replace('\n};','\n'+out.rstrip()+'\n};',1); open(f,'w').write(s)
