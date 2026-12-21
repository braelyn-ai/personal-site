"""Two full-face helmets with a common gold shield and different paint."""
from mesh import *

navy, cobalt, lake = 0x0d1739, 0x203e94, 0x5876c9
ochre, honey, mango = 0x9c6230, 0xffb52b, 0xffce58
orange, tangerine, deep = 0xff500b, 0xff8524, 0xb72d12

# Height above the chin, half width, overhang, tail and rise to the back.
# The skirts run up toward the back of the neck.
profile = [
    (.000,.101,.131,.121,.043),(.009,.109,.147,.129,.045),
    (.034,.125,.166,.144,.048),(.058,.132,.179,.154,.047),
    (.083,.137,.172,.158,.041),(.116,.141,.161,.161,.032),
    (.156,.141,.151,.16,.022),(.19,.132,.139,.15,.014),
    (.217,.12,.124,.135,.009),(.242,.098,.103,.112,.006),
    (.262,.067,.071,.074,.002),(.273,.032,.036,.035,0),
    (.276,0,0,0,0),
]


def shell(angle,level,lift=0):
    i = max(0,min(11,int(level)))
    t = level-i
    y,w,f,b,rise = [a*(1-t)+b*t for a,b in zip(profile[i],profile[i+1])]
    c,s = cos(angle),sin(angle)
    return ((w+lift)*s, y+rise*.5*(1-c)+lift*min(1,max(0,(level-6)*.32)),
            (lift+(f if c>0 else b))*c)


def paint_band(knots,hue,side=1,lift=.0015):
    rows = []
    for (a,y,h),(b,v,w) in zip(knots,knots[1:]):
        n = max(1,int(abs(a-b)*17),int(abs(y-v)*2))
        for i in range(n):
            t=i/n
            low,high = y*(1-t)+v*t,h*(1-t)+w*t
            rows.append([shell((a*(1-t)+b*t)*side,low+(high-low)*j/4,lift) for j in range(5)])
    a,y,h=knots[-1]
    rows.append([shell(a*side,y+(h-y)*j/4,lift) for j in range(5)])
    strip(rows,hue,PAINT,True)


def logo(a,level,width,height,rect,lift=.003):
    # Apply directly to the rounded surface, including both edges.
    u,v,w,h=rect
    cells=[(x/18,y/6) for y in range(7) for x in range(19)]
    mesh([shell(a+(x-.5)*width,level+(y-.5)*height,lift) for x,y in cells],
         quads(7,19),0xffffff,PRINT,True,[(u+x*w,v+(1-y)*h) for x,y in cells])


def shield():
    def lens(s,t):
        a = s*(1.297+.151*sin(pi*t)**.54)
        end = abs(s)**3
        y = 3.47+3.516*t+end*(.67-1.11*t)+.079*s*s
        # A continuous convex visor extending from hinge to hinge.
        x = .146*sin(a)*(1-.065*t*t+.029*sin(pi*t))
        z = (.184-.039*t+.009*sin(pi*t))*cos(a)
        return (x,shell(a,y)[1],z)
    angles = [i/16 for i in range(-16,17)]
    strip([[lens(s,j/9) for s in angles] for j in range(10)],0xffbe27,VISOR,True)
    for i in (0,1):
        curve([lens(s,i) for s in angles],.0035,ink,RUBBER)
    for s in (-1,1):
        curve([lens(s,j/9) for j in range(10)],.0025,ink,RUBBER)
        for x,r,color in ((.136,.022,ink),(.146,.016,steel),(.149,.01,navy)):
            tube((s*x,.146,.018),(s*(x+.004),.146,.018),r,color,STEEL,17)
        ball(lens(.806*s,.364),(.0038,.0038,.0038),alloy,CHROME)
    box(0,.075,.185,.049,.008,.01,ink,RUBBER,.003)


def vents(blue):
    # Flush chin latch, twin cheek ports and the brow intakes.
    hue = cobalt if blue else deep
    with group(None,(0,.043,.173),tilt=-.399):
        box(0,0,0,.079,.049,.015,navy if blue else ink,PAINT,.007)
        box(0,.006,.007,.072,.032,.006,ink,RUBBER,.002)
        for s in (-1,1):
            box(s*.019,0,.011,.029,.008,.008,hue,PAINT,.003)
            box(s*.017,-.015,.009,.026,.004,.006,graphite)
        box(0,.012,.013,.024,.024,.006,graphite,RUBBER,.002)
        for j in range(3): box(0,.007+j*.005,.016,.018,.002,.001,ink)
    for s in (-1,1):
        paint_band([(.432,7.23,7.23),(.383,8.38,8.714),(.537,9.23,9.72),(.804,9.24,9.263)],navy,s,.0051)
        paint_band([(.432,7.388,7.388),(.429,8.38,8.518),(.569,9.36,9.592),(.741,9.31,9.33)],hue,s,.0093)
        paint_band([(.955,2.184,2.195),(1.382,2.53,2.836),(1.473,2.63,2.65)],ink,s,.0036)
        for i in range(3):
            curve([shell(s*a,2.26+i*.091+(a-1.09)*.817,.0052) for a in [1.207,1.28,1.398]],.001,steel,STEEL)


def radio():
    with group(None,(.119,.061,.006),pi/2,roll=.17):
        box(0,0,.011,.103,.052,.022,ink,RUBBER,.009)
        box(0,.003,.026,.113,.048,.023,graphite,PAINT,.009)
        box(0,.002,.035,.106,.043,.015,0x151b27,PAINT,.006)
        box(-.009,-.009,.043,.086,.009,.002,steel,STEEL,.001)
        tube((.051,-.015,.035),(.051,.014,.035),.011,steel,STEEL,12)
        for i in range(5):
            ring((.051,-.01+i*.005,.035),Y,.011,.001,ink,RUBBER,12,4)
        placard((-.009,.003,.0436),.037,.011,(1771,1669,146,46))
        curve([(.039,-.019,.012),(.053,-.034,.017),(.03,-.048,.001),(.012,-.04,-.023)],
              .0015,ink,RUBBER)

def livery(blue):
    band = honey if blue else tangerine
    trim = ochre if blue else deep
    for s in (-1,1):
        paint_band([(.171,1.083,1.083),(.297,.31,2.77),(.704,.139,3.396),(1.116,.132,3.316),
                    (1.263,1.134,3.189),(1.568,2.633,2.655)],band,s,.0014)
        paint_band([(.415,2.761,2.761),(.852,2.782,3.308),(1.117,3.281,3.305)],mango if blue else orange,s,.0024)
        paint_band([(.173,.667,.683),(.593,.629,.785),(1.134,1.715,1.775)],trim,s,.0021)
        paint_band([(.673,.92,.962),(.957,2.14,2.866),(1.177,3.28,3.34)],navy if blue else deep,s,.00256)
        paint_band([(.69,1.118,1.122),(1.139,2.768,3.063),(1.527,3.328,3.387)],trim,s,.00286)
        paint_band([(.241,8.489,8.497),(.536,8.872,10.031),(.822,9.506,10.512),
                    (1.419,8.811,10.826),(2.28,9.417,10.419),(pi,10.383,11.44)],band,s,.00195)
        paint_band([(.775,9.018,9.044),(1.024,8.116,8.654),(1.46,8.346,8.876),
                    (1.82,7.355,8.796),(2.416,8.511,8.53)],lake if blue else deep,s,.00198)
        paint_band([(.442,7.66,7.682),(1.011,9.252,9.459),(1.41,8.619,8.836),
                    (1.834,9.059,9.084)],navy if blue else ink,s,.00278)
        paint_band([(1.559,5.866,5.886),(1.94,5.136,5.857),(2.43,4.099,6.324),
                    (2.788,5.693,6.194),(pi,6.174,7.792)],band,s,.00185)
        paint_band([(2.004,2.299,2.312),(2.461,4.932,5.243),(2.882,5.04,5.065)],trim,s,.00259)
        logo(s*1.715,4.312,.483,.926,(1211,667,254,104),.0032)
        logo(s*1.139,3.407,.458,.232,(1759,1722,258,41),.0032)
    logo(0,7.838,.789,1.183,(1211,667,254,104),.00373)
    logo(pi,8.261,.731,1.102,(1211,667,254,104),.0035)


def helmet(blue):
    with group('ShoeiBlue' if blue else 'ShoeiOrange',(-.019,.961,-.691),-.21 if blue else -.39):
        angles = [i*pi/24 for i in range(-24,25)]
        strip([[shell(a,t) for a in angles] for t in range(13)],cobalt if blue else orange,PAINT,True)
        curve([shell(a,.144) for a in angles],.005,ink,RUBBER)
        curve([shell(a,.344) for a in angles],.002,graphite,RUBBER)
        ball((0,.024,0),(.099,.024,.113),ink,RUBBER)
        livery(blue)
        shield()
        vents(blue)
        if blue: radio()
