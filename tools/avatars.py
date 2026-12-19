from PIL import Image, ImageDraw
import base64, io, json

def av(bg1, bg2, skin, hair, shirt, style):
    S=320
    im=Image.new('RGBA',(S,S),(0,0,0,0))
    d=ImageDraw.Draw(im)
    # خلفية متدرجة
    for y in range(S):
        t=y/S
        c=(int(bg1[0]+(bg2[0]-bg1[0])*t), int(bg1[1]+(bg2[1]-bg1[1])*t), int(bg1[2]+(bg2[2]-bg1[2])*t),255)
        d.line([(0,y),(S,y)],fill=c)
    # كتفين
    d.ellipse([S*0.13,S*0.62,S*0.87,S*1.25],fill=shirt)
    d.ellipse([S*0.13,S*0.62,S*0.87,S*1.25],outline=(0,0,0,30),width=2)
    # رقبة
    d.rectangle([S*0.42,S*0.50,S*0.58,S*0.68],fill=skin)
    # وش
    d.ellipse([S*0.28,S*0.18,S*0.72,S*0.72],fill=skin)
    # شعر
    if style=='short':
        d.chord([S*0.26,S*0.13,S*0.74,S*0.62],180,360,fill=hair)
        d.rectangle([S*0.26,S*0.30,S*0.30,S*0.42],fill=hair)
        d.rectangle([S*0.70,S*0.30,S*0.74,S*0.42],fill=hair)
    elif style=='long':
        d.ellipse([S*0.22,S*0.10,S*0.78,S*0.70],fill=hair)
        d.rectangle([S*0.22,S*0.40,S*0.32,S*0.78],fill=hair)
        d.rectangle([S*0.68,S*0.40,S*0.78,S*0.78],fill=hair)
        d.ellipse([S*0.30,S*0.22,S*0.70,S*0.66],fill=skin)
    elif style=='curly':
        for i in range(14):
            import math
            a=math.pi*(0.05+0.9*i/13)
            cx=S*0.5+math.cos(a)*S*0.235
            cy=S*0.40-math.sin(a)*S*0.20
            d.ellipse([cx-S*0.075,cy-S*0.075,cx+S*0.075,cy+S*0.075],fill=hair)
    # عينين
    d.ellipse([S*0.38,S*0.38,S*0.44,S*0.45],fill=(40,28,20,255))
    d.ellipse([S*0.56,S*0.38,S*0.62,S*0.45],fill=(40,28,20,255))
    # حواجب
    d.arc([S*0.36,S*0.33,S*0.46,S*0.40],200,340,fill=hair,width=4)
    d.arc([S*0.54,S*0.33,S*0.64,S*0.40],200,340,fill=hair,width=4)
    # ابتسامة
    d.arc([S*0.42,S*0.48,S*0.58,S*0.60],20,160,fill=(120,60,50,255),width=5)
    # خدود
    d.ellipse([S*0.33,S*0.47,S*0.40,S*0.53],fill=(230,120,110,70))
    d.ellipse([S*0.60,S*0.47,S*0.67,S*0.53],fill=(230,120,110,70))
    b=io.BytesIO(); im.convert('RGB').save(b,'JPEG',quality=88)
    return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()

people=[
 av((60,120,110),(24,60,55),(226,178,140),(38,26,20),(232,236,240),'curly'),   # حسام
 av((40,70,120),(18,32,60),(198,146,108),(24,18,16),(226,232,240),'short'),    # مروان
 av((120,60,90),(60,24,44),(236,192,156),(60,36,28),(240,232,236),'long'),     # نور
 av((90,80,50),(44,38,20),(210,160,120),(30,22,18),(236,226,210),'short'),     # يوسف
]
json.dump(people, open('assets/avatars.json','w'))
print('avatars', len(people), [len(x) for x in people])
