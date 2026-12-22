"""The private room beyond the landing, in metres above the loft floor."""
from math import asin
from mesh import *
from interior import pad, book, bone

velvet, garnet, scarlet = 0x7d071b, 0x4c0719, 0xb61126
cast, jet, ebon, coal = 0x161317, 0x0d0a11, 0x251a20, 0x302831
gilt, wax = 0xb38a51, 0xffd998


def link(x,y,z,rx,ry,r,paint=cast,kind=STEEL,angle=0,n=16):
    curve([(x+rx*cos(a)*cos(angle),y+ry*sin(a),z-rx*cos(a)*sin(angle))
           for a in (i*tau/n for i in range(n+1))],r,paint,kind,6)


def scroll(path,z,r,side=1,paint=cast):
    curve([(x*side,y,z) for x,y in path],r,paint,STEEL)


def drop(p,h,r):
    lathe(p,-Y,[(0,r*.14),(.32*h,.54*r),(.73*h,r),(.9*h,.68*r),(h,.045*r)],
          0xa60823,GLAZE,7,True,False)
    ring(p,Y,.21*r,.003,gilt,CHROME,8,4)


def chandelier():
    # Blackened iron crown with an open centre, candle sleeves, chains
    # and alternating scrolled brackets. Local y=0 is the lower hoop.
    lathe((0,3.215-2.28,0),-Y,[(0,.147),(.037,.142),(.067,.074),(.108,.025)],cast,STEEL,24)
    for i in range(6):
        link(0,.808-.051*i,0,.022,.038,.007,cast,angle=pi/2*(i%2),n=10)
    lathe(origin,Y,[(-.281,.009),(-.223,.047),(-.213,.034),(-.152,.06),(-.14,.051),
          (-.117,.106),(-.087,.102),(-.041,.071),(.024,.043),(.092,.074),(.192,.031),
          (.32,.022),(.396,.063),(.431,.05),(.466,.078),(.501,.045),(.559,.019)],cast,STEEL,18)
    drop((0,-.268,0),.126,.04)
    for y,r in ((-.173,.052),(-.099,.106),(.459,.077)):
        ring((0,y,0),Y,r,.007,gilt,CHROME,16,5)
    lathe(origin,Y,[(-.047,.456),(-.04,.469),(.05,.469),(.058,.455),(.046,.445),
                    (-.042,.445),(-.047,.456)],cast,STEEL,48,False)
    for y in (-.039,.052):
        ring((0,y,0),Y,.467,.009,iron,STEEL,48,5)
    for i in range(8):
        with group(None,origin,(i+.17)*tau/8):
            # Two forged curls, one bearing the candle and one a glass drop.
            scroll([(.037,.104),(.09,.177),(.167,.178),(.222,.137),(.307,.013),
                    (.373,-.052),(.461,-.09),(.561,-.077),(.644,-.011),(.682,.062),(.68,.119)],
                   0,.016)
            scroll([(.092,-.088),(.227,-.141),(.321,-.155),(.385,-.139),(.419,-.098),
                    (.406,-.048),(.373,-.033),(.348,-.051),(.344,-.076)],0,.011)
            scroll([(.442,.017),(.493,.125),(.552,.143),(.606,.111),(.616,.062),(.589,.031),
                    (.551,.042),(.547,.073)],0,.009)
            if i%2==0:
                scroll([(.045,.469),(.099,.38),(.197,.253),(.331,.139),(.456,.062),(.456,.006)],0,.012)
                scroll([(.108,.374),(.089,.302),(.112,.245),(.162,.221),(.213,.231)],0,.01)
            lathe((.679,.096,0),Y,[(0,.025),(.032,.086),(.044,.088),(.049,.034),
                  (.112,.034),(.119,.041)],cast,STEEL,12)
            tube((.679,.213,0),(.679,.327,0),.024,0xf5c985,LAMP,10)
            lathe((.679,.323,0),Y,[(0,.012),(.021,.029),(.064,.021),(.103,.001)],wax,LED,10)
            tube((.308,-.154,0),(.308,-.184,0),.004,cast,STEEL,6)
            drop((.308,-.182,0),.112,.027)
            with group(None,origin,pi/8):
                tube((.457,.028,0),(.457,.123,0),.023,cast,STEEL,7,.001)
                ring((.469,.005,0),X,.025,.005,gilt,CHROME,10,4)
                ball((.47,.005,0),(.02,.023,.023),scarlet,GLAZE,7,4)
                drop((.457,-.042,0),.09,.024)
                curve([(.456*cos(a),-.061-.119*cos(a*4),-.456*sin(a))
                       for a in ((j-4)*pi/32 for j in range(9))],.005,cast,STEEL,5)

def gothic_arch(radius,spring,height,z=0,n=12):
    """Two equal circular arcs meet at the crown of the window."""
    distance=(height*height+radius*radius)/(2*radius)
    a=asin(height/distance)
    side=[(radius-distance*(1-cos(a*i/n)),spring+distance*sin(a*i/n),z) for i in range(n+1)]
    return [(-x,y,z) for x,y,z in side[:-1]]+side[::-1]


def trefoil(x,y,z,r,paint=cast):
    for i in range(3):
        a=i*tau/3
        ring((x+r*.512*sin(a),y+r*.512*cos(a),z),Z,r*.452,r*.071,paint,STEEL,14,4)


def drape(x,z,width,depth,top,bottom,side,paint,full=False):
    # A sheet in vertical pleats. Hold either edge in a cord and let
    # more fabric pool at the hem than at the heading.
    rails=[]
    for j in range(17):
        t=j/16
        gather=0 if full else max(0,1-abs(t-.632)*1.62)**2.32
        row=[]
        for i in range(29):
            u=i/28-.5
            w=width*(1-.727*gather+.085*t**3)
            shift=side*gather*.282*width
            a=tau*(u*5.31+t*.12+.026*cos(i*2.7+j*.32))
            row.append((x+shift+w*u,top-(top-bottom)*t+.026*cos(a)*t**3,
                        z+depth*(.72*cos(a)+.21*cos(1.9*a))*(1-gather*.686)+.043*t**5))
        rails.append(row)
    strip(rails,paint,FABRIC,True)
    curve([r[0 if side>0 else -1] for r in rails],.011,garnet if paint==jet else ebon,FABRIC,6)
    if full: return
    for j in (10,11):
        curve([V(p)+Z*.008 for p in rails[j]],.0125,gilt,STEEL,5)
    p=V(rails[10][10])+Z*.03
    curve([p,p+V((side*.022,-.145,.037)),p+V((.042*side,-.21,.029))],.006,gilt,STEEL)
    lathe(p+V((.042*side,-.2,.03)),-Y,[(0,.017),(.03,.033),(.063,.021),(.15,.052)],gilt,STEEL,9)


def window_tracery():
    # Keep narrow slivers of daylight around the drapes. Ruby lancets
    # and leaded glass sit just behind the silhouette of the headboard.
    box(0,.37,0,3.8,.74,.05,ebon,TIMBER)
    for i in (-1,0,1):
        with group(None,(i*.923,0,0)):
            path=gothic_arch(.452,1.843,.892)
            path=[(-.452,.65,0)]+path+[(.452,.65,0)]
            mesh(path,[tuple(range(len(path)))],0x89132b,LAMP)
            curve([V(p)+Z*.023 for p in path],.028,cast,STEEL)
            for s in (-1,1):
                with group(None,(s*.216,0,.03)):
                    arc=gothic_arch(.214,1.75,.382)
                    poly=[(-.214,.68,0)]+arc+[(.214,.68,0)]
                    mesh(poly,[tuple(range(len(poly)))],0xb91d2b,LAMP)
                    curve([V(p)+Z*.018 for p in poly],.018,cast,STEEL)
                    for j in range(4):
                        curve([(-.207,1.136+j*.175,.022),(0,1.317+j*.175,.022),
                               (.207,1.136+j*.175,.022)],.007,cast,STEEL,4)
            ring((0,2.218,.038),Z,.19,.021,cast,STEEL,24)
            trefoil(0,2.216,.061,.174,gilt)
            ball((0,2.219,.053),(.054,.054,.02),0xff8c54,BULB,9,4)


def headboard():
    # Scalloped frame and a buttoned wine-red insert.
    crown=[(-1.11,1.213),(-.993,1.192),(-.811,1.294),(-.685,1.472),
           (-.529,1.433),(-.363,1.474),(-.195,1.553),(0,1.741)]
    crown+=[(-x,y) for x,y in reversed(crown[:-1])]
    def rim(inset,z):
        return [(x*(1-inset*.69),y-inset,z) for x,y in crown]
    def field(inset,z,color,finish):
        pts=rim(inset,z)
        mesh([(-1.11*(1-inset*.69),.481,z)]+pts+[(1.11*(1-inset*.69),.481,z)],
             [tuple(range(17))],color,finish)
    field(0,-.074,jet,STEEL)
    strip([rim(0,-.074),rim(0,.04)],cast,TIMBER)
    strip([rim(0,.04),rim(.11,.055)],jet,TIMBER)
    curve(rim(.01,.055),.031,cast,STEEL,7)
    curve(rim(.077,.059),.009,gilt,STEEL,5)
    field(.103,.057,garnet,FABRIC)
    for j in range(4):
        for i in range(-5,6):
            x=(i+(j%2)*.5)*.177
            y=.793+j*.183
            if abs(x)+.212*j>1.17: continue
            pad((x,y,.054),(.228,.239,.088),velvet,.77,False,n=8)
            ball((x,y-.087,.099),(.015,.015,.009),gilt,STEEL,7,4)
    for s in (-1,1):
        lathe((s*1.092,0,0),Y,[(.071,.065),(.7,.058),(1.126,.057),(1.169,.087),
              (1.214,.069),(1.278,.037),(1.345,.061),(1.441,.003)],jet,STEEL,10)
    trefoil(0,1.614,.069,.083,gilt)

def bedding():
    box(0,.229,0,2.184,.252,2.291,jet,TIMBER,.024)
    pad((0,.445,0),(2.106,.324,2.208),garnet,.194,True,n=28)
    pad((0,.629,.195),(2.118,.209,1.743),jet,.331,True,n=32)
    with group(None,(0,0,-1.126)):
        headboard()
    for s in (-1,1):
        for j in range(2):
            with group(None,(s*.494,.891-.082*j,-.757+.224*j),s*.034,-.432+.11*j,.06*s):
                pad(origin,(.959,.568,.284),velvet if j==0 else coal,.395,True)
        with group(None,(s*.489,.933,-.308),s*.095,-.18,s*.012):
            pad(origin,(.482,.469,.246),scarlet,.414,True)
            ball((0,0,.119),(.031,.031,.013),garnet,FABRIC,8,4)
        for t in (-1,1):
            lathe((s*.986,0,t*1.032),Y,[(0,.06),(.081,.039),(.134,.065)],cast,TIMBER,10)
    with group(None,(0,.883,-.132),tilt=-.213):
        pad(origin,(.753,.318,.21),jet,.421,True)
        for x in (-.287,.287):
            link(x,0,.003,.117,.164,.009,velvet,FABRIC,pi/2)
        trefoil(0,0,.11,.082,gilt)
    # A generous turned-down damask quilt, following the mattress at each corner.
    folds=[]
    for j in range(32):
        t=j/31
        row=[]
        for i in range(55):
            u=(i-27)/27
            x=1.493*u
            over=max(0,abs(x)-1.059)
            z=.176+t*1.449+.023*sin(4*u-t*2)
            drop=max(0,z-1.095)
            h=(.79-.716*over**1.05-.788*drop+.011*sin(11*u+7*t)+.014*sin(39*u+3*t)+
               .047*max(0.,1-abs(t-.07)*15)+.0065*(sin(23*u+20*t)+sin(21*u-19*t)))
            row.append((x-.553*over**1.1*(1 if u>0 else -1),max(.076,h),z-.736*drop))
        folds.append(row)
    strip(folds,velvet,FABRIC,True)
    for j in (0,2,3,26,29,30,31):
        curve([V(p)+V((0,.006,.003)) for p in folds[j]],
              .005 if j in (3,29) else .012,gilt if j in (3,29) else jet,FABRIC,5)
    for k in (-2,1,-4,3):
        curve([V(row[k])+V((.004 if k<0 else -.004,.007,0)) for row in folds],.009,jet,FABRIC,6)
    for p in folds[-1][::2]:
        if abs(p[0])<1.084:
            lathe(p,-Y,[(0,.009),(.032,.014),(.044,.008),(.089,.021)],jet,FABRIC,6)


def cabinet(sign):
    box(0,.096,0,.554,.123,.458,jet,TIMBER,.017)
    box(0,.316,0,.523,.433,.426,ebon,TIMBER,.016)
    box(0,.548,0,.599,.074,.486,jet,TIMBER,.013)
    for j in range(2):
        box(0,.265+.154*j,.214,.479,.142,.046,coal,TIMBER,.006)
        ring((0,.235+.154*j,.249),Z,.032,.006,gilt,CHROME,12,4)
        ball((0,.267+.154*j,.246),(.021,.017,.021),gilt,CHROME,9,4)
    for i in range(2):
        book(-sign*.111,.586+i*.039,.098,.161,.038,.193,(garnet,jet)[i],sign*.21*i)
    lathe((sign*.075,.584,-.052),Y,[(0,.129),(.042,.122),(.071,.064),(.166,.048),
          (.241,.089),(.272,.051),(.31,.022),(.46,.018)],jet,STEEL,14)
    lathe((sign*.075,.963,-.052),Y,[(0,.181),(.284,.121)],0xbc1327,LAMP,18,False,False)
    for y,r in ((.965,.181),(1.247,.121)):
        ring((sign*.075,y,-.052),Y,r,.009,cast,STEEL)
    for i in range(18):
        x,z=sign*.075+.181*cos(i*tau/18),-.052+.181*sin(i*tau/18)
        tube((x,.963,z),(x,.906+(i%2)*.026,z),.004,cast,STEEL,5)


def tester():
    # A tall iron bed frame with one pair of tied curtains and a scalloped
    # valance at the foot. The central opening keeps the bedding visible.
    for s in (-1,1):
        for z in (-1.108,1.069):
            lathe((1.165*s,0,z),Y,[(0,.063),(.118,.06),(.154,.044),(.25,.056),(.324,.03),
                  (2.326,.024),(2.385,.062),(2.45,.056),(2.486,.033),(2.58,.051),(2.713,.003)],cast,STEEL,10)
            for y in (.16,.34,2.345,2.464):
                ring((1.165*s,y,z),Y,.043,.009,gilt,CHROME,12,4)
            tube((0,2.39,z),(s*1.165,2.39,z),.024,cast,STEEL)
        tube((1.165*s,2.39,-1.108),(1.165*s,2.39,1.069),.026,cast,STEEL)
        drape(s*1.077,1.111,.647,.072,2.438,.06,s,jet)
        drape(s*1.052,-1.039,.591,.085,2.438,.339,s,velvet)
        with group(None,(1.191*s,0,.81),s*pi/2):
            drape(0,0,.519,.058,2.421,.066,-s,velvet)
        path=[(1.151*s,2.188),(1.016*s,2.215),(.929*s,2.352),(.874*s,2.465),
              (.767*s,2.494),(.686*s,2.445),(.682*s,2.38)]
        scroll(path,1.114,.012)
    rows=[]
    for j in range(6):
        t=j/5
        rows.append([(1.232*u,2.428-t*(.11+.171*sin(pi*u)**2)+.016*cos(u*63),
                      1.091+.031*sin(62*u)+.059*t) for u in ((i-32)/32 for i in range(65))])
    strip(rows,velvet,FABRIC,True)
    curve(rows[-1],.012,jet,FABRIC,6)
    for side in (-1,1):
        x=side*1.231
        for delta in (-.063,.055):
            scroll([(x,2.411),(.961*side,2.477+delta),(.626*side,2.514+delta),
                    (.382*side,2.557+delta),(0,2.554)],1.073,.012,paint=cast)
    trefoil(0,2.562,1.08,.109,cast)

def cosmetics():
    # A lit tabletop, with a brush pot, open eye palette, compact,
    # atomisers and three different lipstick colours.
    gold=0xc89974
    tube((-.516,0,.065),(-.516,.134,.065),.06,jet,PAINT,16)
    ring((-.516,.133,.065),Y,.061,.004,gold,CHROME,16)
    for i in range(10):
        a=i*tau/10
        stem=V((-.516,.08,.065))
        p=stem+V((.098*cos(a),.188+(i%3)*.035,.068*sin(a)))
        d=(p-stem).normalized()
        tube(stem,p,.006,cast,PAINT,6)
        tube(p-d*.048,p,.009,gold,CHROME,7)
        lathe(p,d,[(0,.009),(.022,.021),(.045,.018),(.057,.003)],(0x9a6d61,coal,0xcdb297)[i%3],FABRIC,7)
    for j,color in enumerate((0x54162b,0x990c26,0xcd4541)):
        x=-.412+j*.054
        tube((x,0,.129),(x,.058,.129),.019,ebon,PAINT,9)
        tube((x,.058,.129),(x,.089,.129),.015,gold,CHROME,9)
        tube((x,.089,.129),(x,.112-.008*j,.129),.011,color,PAINT,9)
    with group(None,(-.072,0,.094),-.17):
        box(0,.012,0,.27,.024,.138,jet,PAINT,.005)
        shades=(0x211218,0x92494b,0xb47c65,0xd18d66,0xf5c4af,0x28182f,0x421234,0x652a40,0x933844,0xc55d51)
        for i,col in enumerate(shades):
            tube(((i%5-2)*.049,.021,(i//5-.5)*.056),((i%5-2)*.049,.029,(i//5-.5)*.056),.022,col,FABRIC,10)
        with group(None,(0,.02,-.067),tilt=-.413):
            box(0,.061,0,.267,.124,.013,cast,PAINT,.004)
            box(0,.061,.008,.247,.098,.005,0xb5998f,CHROME)
    tube((.166,0,.141),(.166,.036,.141),.071,gold,CHROME,16)
    tube((.166,.036,.141),(.166,.039,.141),.058,0xbb6d66,FABRIC,16)
    for i,(w,h,color) in enumerate(((.068,.17,0x641428),(.048,.258,0xd6815b),(.061,.139,0x26171e))):
        x,z=.343+i*.145,.047+.078*cos(i*2.7)
        lathe((x,0,z),Y,[(0,w*.71),(.027,w),(h*.71,w),(h*.84,w*.43),(h,.023)],color,GLAZE,8,True,False)
        tube((x,h,z),(x,h+.029,z),.023,gold,CHROME,10)
        ball((x,h+.044,z),(.041,.032,.035),0xb6988b if i==0 else jet,GLAZE,8,4)
        box(x,h*.444,z+w,.052,h*.382,.002,0xeccd9c)


def vanity():
    # Curved apron, tapered cabriole legs, cast oval and double bead rim.
    for s in (-1,1):
        for z in (-.173,.202):
            scroll([(.699,.016),(.648,.176),(.613,.38),(.662,.501),(.647,.614)],
                   z,[.032,.024,.031,.061,.076],s)
            ball((s*.69,.03,z),(.061,.034,.054),jet,STEEL,9,4)
        box(s*.487,.617,0,.471,.231,.492,ebon,TIMBER,.012)
        for j in (0,1):
            box(s*.485,.574+.094*j,.25,.432,.084,.043,jet,TIMBER,.005)
            ball((s*.485,.574+.094*j,.286),(.026,.021,.022),gilt,CHROME,8,5)
    box(0,.714,0,.512,.077,.477,jet,TIMBER,.012)
    box(0,.778,0,1.581,.097,.579,cast,TIMBER,.023)
    box(0,.818,0,1.6,.037,.58,jet,PAINT,.013)
    box(0,.779,.295,1.5,.008,.006,gilt,STEEL)
    with group(None,(0,.837,0)):
        cosmetics()
    with group(None,(0,1.463,-.203)):
        for s in (-1,1):
            lathe((s*.517,-.63,0),Y,[(0,.059),(.055,.041),(.093,.052),(.168,.026),(.494,.022),
                  (.575,.051),(.648,.039),(.729,.028),(.786,.044),(.849,.002)],jet,STEEL,10)
            tube((s*.401,0,0),(s*.556,0,0),.032,gilt,CHROME,10)
            scroll([(.14,.551),(.213,.602),(.334,.604),(.475,.503),(.513,.389),
                    (.495,.297),(.451,.289),(.421,.328),(.45,.351)],0,.019,s)
            scroll([(.039,.541),(.11,.681),(.224,.713),(.265,.654),(.235,.631),(.21,.661)],0,.017,s)
            scroll([(.411,-.167),(.469,-.291),(.513,-.392),(.484,-.484),(.389,-.49),
                    (.356,-.431),(.394,-.398),(.422,-.426)],0,.019,s)
        boundary=[(.391*cos(tau*i/44),.496*sin(tau*i/44),0) for i in range(44)]
        # A separate surface allows one small off-axis reflection pass.
        with group('LookingGlass'):
            mesh(boundary,[tuple(range(44))],0xb8a7ae,CHROME)
        link(0,0,.002,.412,.527,.064,jet,TIMBER,n=44)
        link(0,0,.033,.362,.48,.009,gilt,CHROME,n=44)
        link(0,0,.023,.47,.583,.016,cast,STEEL,n=44)
        for j in range(17):
            a=.5*pi+(j-8)*tau/19
            x,y=.416*cos(a),.538*sin(a)
            tube((x,y,.046),(x,y,.081),.029,cast,STEEL,9)
            ball((x,y,.092),(.033,.033,.032),0xffdaae,BULB,9,5)
        trefoil(0,.649,0,.112,cast)
        drop((0,.749,.018),.134,.028)
    with group(None,(.084,0,.698),.25):
        lathe((0,.336,0),Y,[(0,.244),(.026,.259),(.065,.25)],cast,TIMBER,24)
        pad((0,.448,0),(.553,.151,.553),scarlet,.636,True,n=24)
        ring((0,.433,0),Y,.275,.007,gilt,STEEL,24)
        for i in range(4):
            with group(None,origin,(i+.5)*pi/2):
                scroll([(.27,0),(.233,.102),(.171,.184),(.201,.311),(.196,.374)],
                       0,[.019,.026,.023,.034,.042])

def bathroom():
    # A lit en suite seen through a half-open panel door. Offset the
    # basin so it is in view from the stair landing on the right.
    for s,edge in ((-1,-2.31),(1,.951)):
        x=(s*.624+edge)/2
        w=abs(edge)-.624
        box(x,1.595,0,w,3.19,.175,garnet,STUCCO)
        if w>.4:
            wallpaper(x,.09,w,4)
        box(x,.66,.095,w,1.32,.048,ebon,TIMBER)
        for h in (.081,1.282,3.125):
            box(x,h,.118,w,.083,.061,cast,TIMBER,.008)
        for i in range(1,6):
            if w<.4: continue
            box(x+(i-3)*w/5,.67,.133,.036,1.14,.033,jet,TIMBER)
        box(.611*s,1.048,.08,.096,2.095,.138,jet,TIMBER,.008)
        box(.677*s,1.047,.096,.031,2.101,.092,gilt,STEEL)
    box(0,2.638,0,1.254,1.111,.174,garnet,STUCCO)
    box(0,2.109,.082,1.306,.101,.142,jet,TIMBER,.008)
    fan=[(.599*cos(a),2.14+.69*sin(a),.101) for a in (pi*i/22 for i in range(23))]
    mesh(fan,[tuple(range(len(fan)))],0x742031,LAMP)
    curve(fan,.048,cast,TIMBER)
    for i in range(1,6):
        tube((0,2.14,.13),fan[round(i*22/6)],.018,cast,STEEL,6)
    with group(None,(.615,0,-.076),-1.238):
        box(-.608,1.044,0,1.216,2.08,.067,ebon,TIMBER,.008)
        for x in (-.909,-.304):
            for y,h in ((.45,.63),(1.428,1.066)):
                box(x,y,.031,.459,h,.046,jet,TIMBER,.021)
                box(x,y,.051,.365,h-.081,.024,coal,TIMBER,.009)
        box(-1.133,1.027,.058,.068,.254,.028,gilt,STEEL,.007)
        ball((-1.133,1.049,.101),(.051,.059,.042),gilt,CHROME,9,5)
    box(.867,1.597,-1.022,.153,3.194,2.044,ebon,TIMBER)
    box(0,3.126,.135,1.318,.086,.084,cast,TIMBER,.008)
    box(-.74,1.579,-2.036,3.11,3.18,.091,0x353036,STUCCO)
    for j in range(10):
        for i in range(11):
            x=-2.115+i*.278
            box(x,.143+j*.284,-1.987,.272,.278,.026,0xc0babe if j!=4 else ebon,GLAZE)
    for j in range(7):
        for i in range(11):
            box(-2.127+i*.276,.014,-.154-j*.278,.273,.026,.275,coal if (j+i)%2 else 0xc8bcb2,GLAZE)
    x=-.361
    with group(None,(x,0,-1.708)):
        lathe(origin,Y,[(0,.223),(.091,.184),(.644,.091),(.7,.117),(.753,.219)],bone,GLAZE,18)
        pad((0,.761,0),(.828,.113,.474),bone,.329,kind=GLAZE)
        pad((0,.837,0),(.875,.089,.51),milk,.34,kind=GLAZE)
        pad((0,.884,.008),(.707,.011,.351),0x897e7d,.583)
        curve([(0,.869,-.166),(0,1.003,-.166),(0,1.073,-.111),(0,1.073,.003),(0,1.017,.041)],.018,steel,CHROME,9)
        for s in (-1,1):
            tube((s*.128,.856,-.17),(s*.128,.961,-.17),.019,steel,CHROME,10)
            box(s*.128,.962,-.17,.102,.017,.024,alloy,CHROME,.005)
            ball((s*.504,1.702,-.092),(.081,.081,.081),0xffead5,BULB,10)
            tube((s*.504,1.702,-.113),(s*.504,1.702,-.281),.021,gilt,STEEL)
        lathe((0,1.609,-.231),Z,[(0,.432),(.023,.421)],0x596573,CHROME,34)
        ring((0,1.609,-.206),Z,.44,.03,cast,STEEL,36)
    tube((-1.467,1.594,-1.838),(-.935,1.594,-1.838),.021,cast,STEEL,8)
    pad((-1.223,1.224,-1.834),(.417,.821,.078),velvet,.171)
    box(-1.223,.922,-1.786,.417,.033,.005,jet,FABRIC)
    box(-1.223,.88,-1.786,.417,.014,.005,gilt,FABRIC)
    box(-1.621,.602,-1.832,.543,.704,.21,milk,GLAZE,.04)
    pad((-1.621,.267,-1.517),(.534,.392,.719),milk,.62,kind=GLAZE)
    pad((-1.621,.472,-1.51),(.595,.1,.678),cast,.637,kind=GLAZE)


def wallpaper(x,z,w,count):
    for j in range(4):
        for i in range(count):
            placard((x+((i+.5)/count-.5)*w,1.341+.476*j,z),
                    w/count,.475,(10,1769,256,256),kind=DETAIL)


def chamber():
    # Painted wainscot, ceiling coves and ebonised boards.
    box(-5.09,3.197,-15.58,8.514,.034,5.113,ebon,STUCCO)
    for i in range(41):
        box(-9.28+i*.208,-.008,-15.58,.206,.041,5.096,tint(ebon,.76+(i*7%5)*.084),TIMBER)
    for s in (-1,1):
        with group(None,(-5.103+s*4.211,0,-15.613),-s*pi/2):
            box(0,1.589,0,5.096,3.178,.048,garnet,STUCCO)
            wallpaper(0,.028,5.06,12)
            box(0,.554,.044,5.093,1.091,.066,jet,TIMBER)
            for i in range(-5,6):
                box(i*.452,.5,.081,.398,.821,.027,ebon,TIMBER,.01)
            for y,w in ((.098,.097),(1.065,.047),(3.121,.122),(3.044,.045)):
                box(0,y,.077,5.114,w,.092,cast,TIMBER,.008)
            box(0,1.106,.094,5.112,.014,.043,gilt,STEEL)
    # Subdued red and black carpet with a stepped border.
    with group(None,(-4.267,0,-15.474)):
        box(0,.025,0,4.075,.023,4.094,jet,FABRIC,.008)
        for s in (-1,1):
            for dx,w,hue in ((1.978,.04,velvet),(1.91,.013,gilt),(1.713,.053,garnet)):
                box(dx*s,.037,0,w,.003,2*dx,hue,FABRIC)
                box(0,.037,dx*s,2*dx,.003,w,hue,FABRIC)
            for i in range(-10,11):
                for x,z in ((i*.171,1.822*s),(1.822*s,i*.171)):
                    with group(None,(x,.038,z),pi/4):
                        box(0,0,0,.082,.003,.082,velvet,FABRIC)
                        box(0,.003,0,.023,.003,.023,gilt,FABRIC)


def bedroom():
    with group('Bedroom',(0,3.52,0)):
        chamber()
        with group(None,(-7.029,0,-15.987)): bathroom()
        with group(None,(-1.564,0,-14.954),-1.263): vanity()
        with group(None,(-4.27,0,-17.973)): window_tracery()
        drape(-5.747,-17.76,.714,.108,3.096,.089,-1,velvet,True)
        drape(-1.979,-17.76,2.149,.108,3.096,.089,1,velvet,True)
        for s in (-1,1):
            drape(-4.253+s*1.432,-17.511,.715,.129,3.064,.093,s,jet)
        with group(None,(-4.267,.046,-15.956)):
            bedding()
            tester()
            for s in (-1,1):
                with group(None,(1.517*s,0,-.749)):
                    cabinet(s)
        with group(None,(-4.27,2.28,-14.345)):
            chandelier()
