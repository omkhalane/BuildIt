"""Regenerate original BuildIt illustrations and the silent feature film.
Optional maintainer tool: Python/Pillow, Inter regular/bold TTF, FFmpeg.
Use --regular and --bold to point to locally licensed Inter font files.
No network, user data, or external design assets are used.
"""
from pathlib import Path
import argparse, math, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFont
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "media"
parser = argparse.ArgumentParser()
parser.add_argument("--regular", required=True)
parser.add_argument("--bold", required=True)
parser.add_argument("--social-only", action="store_true", help="Regenerate only the Open Graph image")
args = parser.parse_args()
OUT.mkdir(parents=True, exist_ok=True)
W,H=960,540
INK="#201934"; MUTED="#625b75"; PURPLE="#5030ba"; LAV="#dbceff"; WHITE="#faf9ff"

def font(n,bold=False): return ImageFont.truetype(args.bold if bold else args.regular,n)
def txt(draw, pos, text, n=18, fill=INK, bold=False):
    draw.text(pos,text,font=font(n,bold),fill=fill)
def rect(draw, box, fill, rad=12, outline=None):
    draw.rounded_rectangle(box,rad,fill=fill,outline=outline,width=1)
def background(w,h):
    im=Image.new("RGB",(w,h)); px=im.load()
    for y in range(h):
        for x in range(w):
            mix=max(0.0,1-math.hypot((x-w*.83)/(w*.9),(y-h*.13)/(h*.95)))
            px[x,y]=(int(24+34*mix),int(19+19*mix),int(43+49*mix))
    return im
def mark(im,xy,size):
    icon=Image.open(ROOT/"public/app-icon-512.png").convert("RGB").resize((size,size),Image.Resampling.LANCZOS)
    mask=Image.new("L",(size,size));ImageDraw.Draw(mask).rounded_rectangle((0,0,size-1,size-1),radius=size//5,fill=255)
    im.paste(icon,xy,mask)
def stage(title,sub,view):
    im=background(W,H);d=ImageDraw.Draw(im)
    mark(im,(30,25),34);txt(d,(76,25),"BuildIt",25,"#ffffff",True)
    txt(d,(765,33),"ILLUSTRATED DEMO",12,"#e2d6ff",True)
    txt(d,(31,79),title,37,"#ffffff",True);txt(d,(32,128),sub,17,"#ded7f0")
    rect(d,(30,175,930,510),"#faf9ff",15)
    rect(d,(30,175,930,210),"#eeeaf6",15)
    for x in [52,67,82]:d.ellipse((x,188,x+7,195),fill="#aea4c4")
    txt(d,(350,185),"getbuildit.pages.dev / "+view,13,MUTED)
    return im,d
def heat(d,x,y,cols,rows,step=12):
    colors=["#edeaf4","#e3d8ff","#c1adf7","#9272e3","#6240bb"]
    for r in range(rows):
        for c in range(cols):
            level=(r*17+c*7+(r*c)%13)%5 if (c*11+r*3)%8<5 else 0
            rect(d,(x+c*step,y+r*step,x+c*step+step-3,y+r*step+step-3),colors[level],2)
def overview():
    im,d=stage("One workspace for your work.","Connect sources, organize projects and understand your coding activity.","dashboard")
    rect(d,(44,224,210,493),"#f0edf7",9)
    for i,label in enumerate(["Overview","Portfolio","Coding insights","Contests","Career tracker","Visual builder"]):
        if i==0:rect(d,(54,235,200,269),"#dbceff",6)
        txt(d,(64,242+i*37),label,14,PURPLE if i==0 else MUTED,i==0)
    txt(d,(237,227),"Good to see you, Alex",24,INK,True)
    for i,(label,v) in enumerate([("Public projects","24"),("Codeforces rating","1,642"),("Accepted problems","286")]):
        x=236+i*225
        rect(d,(x,266,x+213,329),"#fff",8,"#e1dce9")
        txt(d,(x+12,275),label,12,MUTED)
        txt(d,(x+12,291),v,24,INK,True)
    rect(d,(236,342,918,488),"#fff",8,"#e1dce9")
    txt(d,(251,353),"Coding activity",15,INK,True);txt(d,(746,356),"Example calendar",11,MUTED)
    heat(d,251,382,49,7,13)
    return im
def portfolio():
    im,d=stage("Make your work visible.","Publish a portfolio with selected projects, skills and career evidence.","portfolio")
    rect(d,(46,223,914,279),"#e1d8f9",9)
    for k in range(7):d.line((55+k*112,275,115+k*112,228),fill="#c5b5ec",width=2)
    rect(d,(63,253,122,312),"#5131b4",13)
    txt(d,(74,270),"AM",21,"#ffffff",True)
    txt(d,(143,291),"Alex Morgan",24,INK,True);txt(d,(144,322),"Software engineer · Example profile",13,MUTED)
    txt(d,(63,355),"Selected work",17,INK,True)
    for i,(title,desc,col) in enumerate([("Orbit UI","Accessible React components","#e4dcff"),("Pulse","Open-source analytics","#d8ebf0"),("Atlas","Developer tooling","#eadada")]):
        x=63+i*284
        rect(d,(x,382,x+271,492),"#fff",9,"#e2dce9")
        rect(d,(x+8,389,x+263,430),col,5)
        for k in range(4):rect(d,(x+18+k*18,416-5*k,x+29+k*18,425),"#8f75c8",2)
        txt(d,(x+12,438),title,16,INK,True);txt(d,(x+12,462),desc,12,MUTED)
    return im
def builder():
    im,d=stage("Make it unmistakably yours.","Choose a template, accent and layout before you publish.","visual builder")
    rect(d,(44,224,325,493),"#f0edf7",9)
    txt(d,(61,238),"Appearance",22,INK,True)
    txt(d,(61,280),"Template",14,MUTED,True)
    for i,label in enumerate(["Studio","Midnight","Terminal","Career","Maker"]):
        x=59+(i%2)*128;y=305+(i//2)*34
        rect(d,(x,y,x+120,y+27),"#ffffff" if i else "#d9caff",5,"#a99bc4")
        txt(d,(x+8,y+6),label,12,INK,i==0)
    txt(d,(61,421),"Accent",14,MUTED,True)
    for i,c in enumerate(["#6240bb","#168780","#b66830","#b34772","#454756"]):
        d.ellipse((61+i*43,448,89+i*43,476),fill=c,outline="#fff",width=2)
    rect(d,(340,224,917,493),"#fff",9,"#ddd7e7")
    rect(d,(354,238,902,302),"#d9caff",7)
    rect(d,(370,286,417,333),"#5131b4",11);txt(d,(379,301),"AM",16,"#fff",True)
    txt(d,(433,315),"Alex Morgan",22,INK,True);txt(d,(433,345),"Example developer portfolio",13,MUTED)
    txt(d,(370,379),"Selected work",15,INK,True)
    for i in range(2):
        x=370+i*258;rect(d,(x,404,x+245,478),"#f6f3fb",7,"#e2dce9")
        rect(d,(x+8,412,x+237,443),"#dfd5f8",5)
        txt(d,(x+12,450),["Orbit UI","Pulse"][i],13,INK,True)
    return im
frames=[overview(),portfolio(),builder()]
names=["buildit-workspace","buildit-portfolio","buildit-visual-builder"]
if not args.social_only:
    for name,im in zip(names,frames):im.save(OUT/(name+".webp"),"WEBP",quality=80,method=6)
    frames[0].save(OUT/"buildit-walkthrough-poster.webp","WEBP",quality=77,method=6)
# A branded social preview, designed specifically for a 1200×630 crop.
im=background(1200,630);d=ImageDraw.Draw(im)
mark(im,(62,54),55);txt(d,(132,56),"BuildIt",38,"#fff",True)
txt(d,(64,141),"Open-source developer portfolio builder",23,"#d9cfff",True)
txt(d,(60,205),"Build more.",71,"#fff",True)
txt(d,(60,289),"Show what",71,"#d4c7ff",True)
txt(d,(60,374),"matters.",71,"#d4c7ff",True)
rect(d,(64,491,405,551),"#d9cfff",12)
txt(d,(86,505),"Create your portfolio",26,"#201934",True)
d.line((357,521,380,521),fill="#201934",width=3)
d.line((369,510,380,521,369,532),fill="#201934",width=3,joint="curve")
txt(d,(65,568),"getbuildit.pages.dev",18,"#d9cfff")
mini=frames[1].crop((30,175,930,510)).resize((535,199),Image.Resampling.LANCZOS)
rect(d,(630,228,1182,443),"#c4b4f1",14)
im.paste(mini,(638,236))
txt(d,(639,460),"Illustrated portfolio preview",14,"#e7dfff")
im.save(ROOT/"public/social-card.png","PNG",optimize=True)
if args.social_only: raise SystemExit(0)
# 3 silent four-second scenes. Every claim is explained in the page transcript.
with tempfile.TemporaryDirectory() as temp:
    temp=Path(temp)
    for i,frame in enumerate(frames):frame.save(temp/f"scene{i}.png")
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",
        *[v for i in range(3) for v in ["-loop","1","-framerate","24","-t","4","-i",str(temp/f"scene{i}.png")]],
        "-filter_complex","[0:v][1:v][2:v]concat=n=3:v=1:a=0,format=yuv420p[v]",
        "-map","[v]","-c:v","libx264","-preset","slow","-crf","24","-movflags","+faststart",
        str(OUT/"buildit-walkthrough.mp4")],check=True)
# Repository-only campaign exports; not shipped in the web bundle.
campaign=ROOT/"media"/"signal";campaign.mkdir(parents=True,exist_ok=True)
for filename,w,h in [("x-header-1500x500.png",1500,500),("linkedin-personal-cover-1584x396.png",1584,396),("product-hunt-cover-1270x760.png",1270,760),("instagram-square-1080x1080.png",1080,1080)]:
    im=background(w,h);d=ImageDraw.Draw(im)
    if w/h>2:
        mark(im,(w//5,h//8),h//7);txt(d,(w//5+h//7+18,h//8+3),"BuildIt",h//10,"#fff",True)
        txt(d,(w//5,h//3),"Build more. Show what matters.",int(h*.105),"#fff",True)
        txt(d,(w//5,int(h*.59)),"Open-source developer portfolio builder",int(h*.055),"#d4c7ff")
        txt(d,(w//5,int(h*.77)),"getbuildit.pages.dev",int(h*.047),"#ded7f0")
    else:
        margin=int(w*.065);size=int(w*.065)
        mark(im,(margin,margin),size);txt(d,(margin+size+15,margin+6),"BuildIt",int(w*.042),"#fff",True)
        txt(d,(margin,int(h*.22)),"Build more.",int(w*.066),"#fff",True)
        txt(d,(margin,int(h*.33)),"Show what matters.",int(w*.066),"#d4c7ff",True)
        shot=frames[1].crop((30,175,930,510));shot.thumbnail((w-2*margin,int(h*.36)),Image.Resampling.LANCZOS)
        x=(w-shot.width)//2;y=int(h*.49)
        rect(d,(x-6,y-6,x+shot.width+6,y+shot.height+6),"#c4b4f1",10);im.paste(shot,(x,y))
        txt(d,(margin,int(h*.92)),"Open-source developer portfolio builder · getbuildit.pages.dev",int(w*.027),"#e5dfff")
    im.save(campaign/filename,"PNG",optimize=True)
