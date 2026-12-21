"""Hand-painted sunset over the Golden Gate on the original brick."""
from mesh import *
from interior import book, pad
from plants import herbs

graphite_blue = 0x182b39
twilight = 0x264654
haze = 0x824139
sunset = 0xd95329
sand = 0xf3be65


def stroke(a,b,width,hue,layer):
    d = V((a[1]-b[1],b[0]-a[0],0)).normalized()*width*.5
    add = V((0,0,.005*layer))
    a,b = V((*a,0))+add, V((*b,0))+add
    mesh([a-d,b-d,b+d,a+d],[(0,1,2,3)],hue,MURAL)


def shore(points,base,color,layer):
    strip([[(x,y,.005*layer),(x,base,.005*layer)] for x,y in points],color,MURAL)


def sun():
    # Three broad inks in the upper half, thinning into bands at the waterline.
    r = 2.084
    for i,(bottom,top,color) in enumerate((
        (-1.89,-1.842,haze),(-1.763,-1.676,twilight),(-1.62,-1.519,twilight),(-1.45,-1.341,haze),
        (-1.283,-1.162,haze),(-1.106,-.952,haze),(-.901,-.711,0xb64327),(-.66,-.42,0xc84819),
        (-.38,-.16,sunset),(-.124,.225,0xdd5920),(.253,.673,0xe47525),(.7,1.15,0xf1952f),
        (1.173,1.681,0xf0af45),(1.688,2.084,sand))):
        rows = []
        for j in range(13):
            y=bottom+j*(top-bottom)/12
            w=sqrt(max(.0,r*r-y*y))
            rows.append([(-w,y,0),(w,y,0)])
        strip(rows,color,MURAL)
    # Distant headlands and a little skyline in the Mission light.
    shore([(-2.828,-1.233),(-2.71,-.946),(-2.251,-.681),(-1.989,-.628),(-1.63,-.832),
           (-1.489,-.824),(-1.19,-1.049),(-.882,-1.113),(-.761,-1.233)],-1.234,haze,1)
    shore([(.298,-1.171),(.764,-1.074),(1.244,-.97),(1.76,-.848),(1.901,-.756),
           (2.281,-.899),(2.661,-1.09),(2.856,-1.173)],-1.174,haze,1)
    for i in range(24):
        x=.893+i*.068
        h=uniform(.13,.41)-.106*abs(x-1.58)
        panel(x,-1.16+.5*h,.01,.069,h,haze,MURAL)
    mesh([(1.561,-.961,.015),(1.773,-.961,.015),(1.668,-.291,.015)],[(0,1,2)],haze,MURAL)
    for i in range(7):
        x=uniform(-.189,.967)
        y=uniform(.643,1.358)
        w=uniform(.07,.178)
        for s in (-1,1):
            mesh([(x,y,.005),(x+w*.452*s,y+.047,.005),(x+w*s,y+.074,.005),
                  (x,y+.025,.005)],[(0,1,2,3)],twilight,MURAL)


def suspension():
    color=graphite_blue
    for x,y,h,w in ((-1.062,-1.584,3.124,.443),(1.061,-1.276,1.644,.209)):
        for s in (-1,1):
            v=x+s*w*.5
            stroke((v,y),(v,y+h),w*.193,color,4)
        for i in range(6):
            v=y+h*(.12+i*.168)
            stroke((x-w*.5,v),(x+w*.5,v),w*.164,color,4)
        stroke((x-w*.821,y-.017),(x+w*.821,y-.017),w*.351,color,5)
    for s in (-1,1):
        for x1,x2,y1,y2,dip in ((-2.938,-1.062,-.499,1.511,.505),(-1.062,1.061,1.511,.348,1.025),
                                 (1.061,2.824,.348,-1.018,.304)):
            def path(t):
                x=x1+(x2-x1)*t
                w=.164-.057*x
                return (x+s*w,y1*(1-t)+y2*t-4*dip*t*(1-t))
            for i in range(48): stroke(path(i/48),path((i+1)/48),.021,color,3)
            for i in range(1,20):
                x,y=path(i/20)
                deck=-.752-.167*x
                if y>deck: stroke((x,y),(x,deck),.015,color,3)
    stroke((-3.003,-.251),(2.719,-1.207),.043,color,5)
    stroke((-3.003,-.361),(2.719,-1.243),.043,color,5)
    for i in range(69):
        x=-2.998+.081*i
        stroke((x,-.252-.167*(x+3)),(x+.086,-.36-.154*(x+3)),.016,color,5)
    shore([(-3.044,-1.484),(-3.044,-.312),(-2.66,-.422),(-2.553,-.697),(-2.401,-.738),
            (-2.184,-1.151),(-1.897,-1.273),(-1.738,-1.389),(-1.314,-1.484)],-1.493,color,6)
    for i in range(15):
        x=uniform(-2.857,-2.548)
        y=uniform(-.322,-.219)
        h=uniform(.037,.329)
        mesh([(x-.043,y,.039),(x,y+h,.039),(x+.043,y,.039)],[(0,1,2)],color,MURAL)
    for i in range(9):
        x=uniform(-1.991,-.258)
        panel(x,-1.68-i*.035,.039,uniform(.178,.737),.016,graphite_blue,MURAL)
    for i in range(17):
        panel(uniform(-.377,.629),uniform(-1.744,-1.087),.041,uniform(.07,.56),.016,sand,MURAL)

def clock():
    with group(None,(1.368,2.911,-.087),pi):
        lathe(origin,Z,[(-.06,.332),(-.035,.373),(.03,.373),(.056,.353),(.054,.331)],iron,STEEL,30)
        tube((0,0,.048),(0,0,.056),.337,0xe8dac0,MATTE,32)
        for i in range(60):
            with group(None,roll=i*tau/60):
                if i%5: box(0,.307,.06,.005,.021,.005,iron)
                else: box(0,.286,.06,.019,.058,.005,ink)
        for a,w,h,d,hue in ((-.605,.015,.25,.07,ink),(1.339,.027,.194,.082,iron),(-2.346,.006,.299,.094,red)):
            with group(None,roll=a):
                box(0,h*.433,d,w,h,.008,hue)
        tube((0,0,.056),(0,0,.104),.024,red,PAINT)


def bench():
    with group(None,(4.51,0,-.496),pi):
        for s in (-1,1):
            box(s*1.572,.222,0,.168,.448,.441,walnut,TIMBER,.018)
        box(0,.448,0,3.504,.117,.591,oak,TIMBER,.017)
        box(0,.161,0,3.11,.052,.455,0x714431,TIMBER)
        for i in range(3):
            x=-.351+.412*i
            box(x,.281,.012,.373,.193,.387,0x364437,FABRIC,.014)
            box(x,.332,.208,.124,.044,.012,ink)
        pad((-.766,.564,0),(1.844,.164,.541),0x6a6443,.307,True)
        for j,hue in enumerate((milk,iron,red)):
            book(.541,.511+.056*j,.035,.373,.055,.284,hue,uniform(-.189,.127))
        with group(None,(1.399,.511,0)): herbs(.531,milk)
        # A pair of tall black engineer boots below the seat.
        for s in (-1,1):
            with group(None,(-.994+.119*s,.187,.034),s*.17):
                pad((0,.027,.02),(.139,.041,.329),ink,.369,False,RUBBER)
                pad((0,.064,.019),(.134,.084,.307),tyre,.631,False,RUBBER)
                tube((0,.061,-.058),(0,.199,-.058),.067,tyre,RUBBER,12,.079)
                tube((0,.114,-.058),(0,.142,-.058),.079,ink,RUBBER,12)
                box(.054*s,.128,-.003,.038,.033,.016,steel,CHROME,.005)
        # The blue Mazdatrix tape also turns up on a couple of smaller parts orders.
        for i in range(2):
            box(1.116,.267+i*.113,0,.552,.11,.342,0xc0a074,FABRIC,.009)
            placard((1.116,.269+i*.113,.174),.509,.071,(648,1440,523,147))


def build_mural():
    with group('Gate',(4.713,3.271,-.023),pi):
        sun()
        suspension()
    with group('Foyer'):
        clock()
        bench()
