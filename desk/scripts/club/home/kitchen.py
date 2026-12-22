"""Warm working kitchen behind the loading door."""
from mesh import *
from cheese import refrigerator
from plants import herbs, trailing, paradise

oyster, porcelain, pine, sage = 0xdcd1bb, 0xf2eee3, 0x254942, 0x6a8566
tomato, butter, jade, copper = 0xb63b23, 0xf1ad25, 0x72a78c, 0xce6c3e


def cup(x,y,z,paint=porcelain,a=0):
    with group(None,(x,y,z),a):
        lathe(origin,Y,[(0,.034),(.003,.036),(.026,.039),(.086,.042),(.091,.041),
                        (.092,.037),(.015,.031)],paint,GLAZE,14)
        tube((0,.055,0),(0,.077,0),.037,0x331915,MATTE,14)
        curve([(.035,.075,0),(.059,.071,0),(.064,.046,0),(.053,.028,0),(.035,.025,0)],.006,paint,GLAZE)


def carafe(x,y,z,h,paint,label):
    # One continuous silhouette. The paper replaces a band of the bottle
    # wall so there is no second surface behind it at a distance.
    def row(height,radius):
        return [(x+sin(i*tau/16)*radius*h,y+height*h,z+cos(i*tau/16)*radius*h)
                for i in range(-3,14)]
    base = row(.17,.186)
    top = row(.54,.186)
    strip([row(0,.152),row(.035,.181),row(.063,.186),base],paint,GLAZE,True)
    strip([top,row(.63,.186),row(.684,.161),row(.791,.093),row(.827,.067),
           row(.935,.067),row(.935,.085),row(1,.085),row(1,.061)],paint,GLAZE,True)
    strip([base[6:],top[6:]],choose((milk,ink,oyster)),FABRIC,True)
    faces=[(i,i+1,i+8,i+7) for i in range(6)]
    mesh(base[:7]+top[:7],faces,0xffffff,PRINT,True,
         uv=[(741+label*94+i*14,v) for v in (2031,1959) for i in range(7)])
    tube((x,y+h*.91,z),(x,y+h*1.05,z),h*.064,ash,TIMBER,12)
    ring((x,y+h*.904,z),Y,h*.067,h*.006,brass,STEEL,16,4)


def bowl(x,y,z,r,paint):
    lathe((x,y,z),Y,[(a*r,b*r) for a,b in ((0,.45),(.05,.46),(.15,.63),(.41,.938),
                        (.625,1),(.625,.94),(.4,.86),(.08,.38))],paint,GLAZE,18)


def counter():
    # Dark rails between lacquer fronts and the pale stone top.
    box(-4.785,.406,-17.731,5.786,.798,.594,ink)
    box(-4.812,.874,-17.711,5.857,.065,.713,oyster,TERRAZZO,.011)
    for i in range(9):
        x = -7.376+i*.623+(.095 if i==8 else 0)
        if i in (4,5): continue
        count = 3 if i in (0,1,6,8) else 1
        for j in range(count):
            h=.734/count
            y=.098+h*(j+.5)
            box(x,y,-17.416,.803 if i==8 else .613,h-.009,.061,pine,PAINT,.009)
            tube((x-.139,y+h*.5-.056,-17.356),(x+.139,y+h*.5-.056,-17.356),.009,brass,CHROME)
            for s in (-1,1):
                tube((x+s*.111,y+h*.5-.056,-17.385),(x+s*.111,y+h*.5-.056,-17.356),.007,brass,CHROME)
    box(-4.804,1.66,-18.032,5.821,1.681,.087,0x94b19a,ZELLIGE)
    for s in (-1,1):
        # High open oak shelves with concealed work lights.
        x = -6.524 if s<0 else -2.874
        span = 2.447 if s<0 else 1.957
        bracket = span*.36
        for y in (1.711,2.218):
            box(x,y,-17.822,span,.05,.35,oak,TIMBER,.009)
            box(x,y-.028,-17.719,span-.123,.007,.018,0xffd294,BULB)
            for sign in (-1,1):
                box(x+sign*bracket,y-.039,-17.845,.029,.03,.325,brass,CHROME)
                box(x+sign*bracket,y+.054,-17.961,.029,.21,.03,brass,CHROME)
        with group(None,(x+s*(bracket+.056),1.736,-17.81)): herbs(.419,clay)
        trailing((x-s*(bracket+.028),2.245,-17.706),.624,.13,milk)
        for j in range(7):
            carafe(x-.49+.158*j,2.243,-17.826,uniform(.183,.355),
                   choose((jade,brass,pine,clay,graphite)),(j+(s>0))%4)
        for j in range(4):
            cup(x+j*.139-.68,1.736,-17.763,choose((milk,copper,pine)),uniform(-.81,.18))
        for j in range(7):
            tube((x+.07,1.736+j*.019,-17.803),(x+.07,1.753+j*.019,-17.803),.112,porcelain,GLAZE,16,.146)
        for j in range(4):
            bowl(x+.524,1.736+j*.041,-17.804,.129,choose((jade,oyster,clay)))
    # Tall pantry and enamel fridge at the ends of the run.
    with group(None,(-8.53,0,-17.606)):
        box(0,1.257,0,1.39,2.514,.772,walnut,TIMBER,.012)
        for i in range(22):
            box((i-10.5)*.062,1.313,.399,.051,2.363,.062,0xa97048,TIMBER,.005)
        for x in (-.063,.063):
            tube((x,.824,.457),(x,1.527,.457),.011,brass,CHROME)
    with group('ColdStore',(-1.419,0,-17.615)):
        refrigerator()
        with group(None,(0,1.967,-.045)): paradise(.977,copper)


def cooker():
    with group(None,(-4.57,0,-17.683)):
        box(0,.45,.009,1.236,.803,.612,graphite,STEEL,.034)
        box(0,.404,.32,1.193,.616,.067,alloy,STEEL,.017)
        box(0,.394,.364,1.025,.426,.032,tyre,GLAZE,.013)
        for side in (-1,1):
            box(.505*side,.649,.369,.052,.049,.107,steel,CHROME,.005)
        tube((-.525,.649,.419),(.525,.649,.419),.023,brass,CHROME)
        for i in range(7):
            x = (i-3)*.153
            tube((x,.788,.305),(x,.788,.391),.044,ink,RUBBER,14)
            box(x,.818,.392,.009,.021,.005,paper)
        box(0,.916,-.018,1.189,.028,.561,tyre,GLAZE,.009)
        for x in (-.382,0,.382):
            for z in (-.132,.134):
                tube((x,.919,z),(x,.948,z),.084,graphite,STEEL,14)
                for i in range(4):
                    with group(None,(x,.954,z),i*pi*.5):
                        box(.09,0,0,.089,.036,.012,ink,STEEL)
        # Enameled Dutch oven and lid.
        with group(None,(-.367,.97,.031)):
            lathe(origin,Y,[(0,.109),(.028,.141),(.121,.143),(.129,.138)],tomato,GLAZE,20)
            lathe(origin,Y,[(.131,.144),(.149,.144),(.172,.05)],tomato,GLAZE)
            tube((0,.17,0),(0,.196,0),.03,brass,CHROME)
            for s in (-1,1): box(s*.159,.098,0,.064,.021,.068,tomato,GLAZE,.007)
        box(0,2.663,-.084,.581,1.235,.393,0x2d3e37,STEEL,.017)
        lathe((0,1.914,-.042),Y,[(0,.39),(.129,.398),(.484,.191)],pine,STEEL,4,smooth=False)
        box(0,1.916,-.004,1.459,.125,.648,0x33483f,STEEL,.014)
        box(0,1.848,-.004,1.473,.03,.664,brass,CHROME,.005)
        for s in (-1,1):
            box(.38*s,1.831,0,.362,.008,.083,0xffe6be,BULB)
        for j in range(5):
            box(j*.051+.254,1.898,.322,.03,.019,.016,alloy,STEEL)

def kettle():
    # Enamel belly and rolled rim, whistling cap, bent bail with oak grip.
    lathe(origin,Y,[(0,.098),(.008,.123),(.033,.134),(.076,.131),(.121,.112),
                    (.149,.089),(.156,.076)],0xe6a022,PAINT,24)
    ring((0,.013,0),Y,.127,.005,alloy,CHROME)
    lathe(origin,Y,[(.152,.076),(.158,.081),(.168,.078),(.178,.033)],0xf2bd54,PAINT,22)
    tube((0,.176,0),(0,.199,0),.018,ink,STEEL,14,.026)
    pts=[(.088,.076,0),(.137,.088,0),(.159,.113,0),(.183,.149,0),(.196,.17,0)]
    curve(pts,[.048,.038,.03,.024,.021],alloy,CHROME,14)
    lathe(pts[-1],(.44,.9,0),[(-.013,.026),(0,.027),(.017,.023),(.018,.012)],ink,STEEL,14)
    tube((.212,.188,0),(.164,.209,0),.008,ink)
    for s in (-1,1):
        a,b = (.107*s,.102,0),(.132*s,.169,0)
        ball(a,(.024,.022,.023),steel,CHROME)
        curve([a,b,(.12*s,.224,0),(.079*s,.271,0),(.055*s,.28,0)],.009,ink,STEEL,9)
    curve([(-.086,.263,0),(-.066,.279,0),(0,.292,0),(.066,.279,0),(.086,.263,0)],.016,oak,TIMBER,12)


def chemex():
    # Six-cup glass brewer, half-full on a scale. Raise the lip at the
    # pour channel and wrap two cords around the split wooden collar.
    box(0,.012,0,.187,.024,.244,ink,STEEL,.008)
    box(0,.026,-.013,.181,.009,.202,graphite,RUBBER,.004)
    box(0,.025,.104,.062,.003,.018,tyre,GLAZE)
    for j in range(5): box((j-2)*.009,.027,.104,.005,.002,.009,0xace1d7,LED)
    with group(None,(0,.031,-.018),.25):
        profile=[(.001,.062),(.006,.072),(.017,.078),(.036,.077),(.084,.056),
                 (.124,.036),(.157,.038),(.207,.059),(.253,.081)]
        rows=[]
        for y,r in profile:
            ringpts = []
            for j in range(33):
                a=tau*j/32
                pour = max(0,cos(a))**49*max(0,(y-.062)/.191)
                ringpts.append((cos(a)*r+.014*pour,y+.01*pour,-sin(a)*r))
            rows.append(ringpts)
        strip(rows,0xeafcfe,GLASS,True)
        curve(rows[-1],.0029,0xd3e3df,GLAZE,6)
        ring((0,.006,0),Y,.071,.003,0xaab7a8,GLAZE,24,5)
        for a in (1.22,2.1,4.22):
            curve([(r*cos(a),y,-r*sin(a)) for y,r in profile],.00135,0xdbeee8,GLAZE,5)
        lathe(origin,Y,[(.004,.058),(.009,.071),(.024,.075),(.039,.072),(.065,.061)],0x4d250e,GLAZE,24)
        tube((0,.063,0),(0,.066,0),.062,0x25110a,GLAZE,24)
        lathe(origin,Y,[(.096,.055),(.101,.056),(.124,.047),(.14,.045),(.164,.05),(.179,.058),(.186,.054)],ash,TIMBER,24)
        for y in (.127,.134,.141): ring((0,y,0),Y,.046,.0026,0x774026,FABRIC,24,5)
        for s in (-1,1):
            curve([(0,.136,.045),(-.003*s,.12,.058),(.021*s,.109,.061),(.03*s,.069,.076)],.0024,walnut)
        ball((0,.116,.058),(.009,.009,.009),oak,TIMBER)
        # One folded paper filter above the mouth.
        lathe(origin,Y,[(.17,.029),(.257,.078),(.278,.088),(.278,.086),(.217,.052)],paper,FABRIC,22)
        mesh([(-.071,.275,.051),(.024,.275,.084),(-.004,.341,.11)],[(0,1,2)],paper,FABRIC)


def bag(i, paint):
    h = uniform(.262,.312)
    # Gusseted bottom and a folded heat-sealed seam.
    shape = [(-.059,.054),(-.076,.035),(-.072,0),(-.076,-.042),(-.058,-.053),
             (.058,-.053),(.075,-.042),(.07,0),(.076,.036),(.058,.054),(-.059,.054)]
    strip([[(x*width,y,z*depth) for x,z in shape] for width,y,depth in
           ((.93,.001,.89),(1,.025,1),(.98,h*.59,.957),(1.05,h*.87,.154),(1.05,h,.073))],paint,FABRIC)
    box(0,h-.006,0,.161,.021,.015,paint,FABRIC,.003)
    box(0,h-.038,.009,.149,.007,.006,brass,STEEL)
    placard((0,.105,.057),.111,.126,(1120+i*151,1788,144,210),tilt=-.021)


def breakfast():
    with group('Tea',(-6.457,.908,-17.683)):
        box(-.599,.041,-.157,1.139,.081,.187,oak,TIMBER,.008)
        for j,hue in enumerate((0xe1b775,0x193a3c,clay,0xffedcd,0x77968b,0x242126)):
            with group(None,(-1.049+.18*j,.081,uniform(-.165,-.139)),uniform(-.13,.14)):
                bag(j,hue)
        with group(None,(-.795,0,.109),.041): chemex()
        with group(None,(-.252,.016,.111),.31): kettle()
        tube((-.252,0,.111),(-.252,.016,.111),.149,walnut,TIMBER,24)
        # Two boxes facing outward, including the print on the lids.
        for j,hue in enumerate((0xb92f22,0x2a5535)):
            with group(None,(.236+j*.253,.002,.046),(-.095,.079)[j]):
                box(0,.092,0,.227,.184,.174,hue,MATTE,.003)
                rect=(16+j*346,1600,332,236)
                placard((0,.092,.0905),.227,.183,rect)
                placard((0,.1875,0),.225,.17,rect,tilt=-pi/2)
                box(0,.156,0,.23,.004,.176,milk)
                for k in range(6):
                    box(-.114,.061+k*.013,0,.003,.003,.103,milk)
        with group(None,(.929,0,-.071)): herbs(.403,clay)
        cup(.747,0,.147,pine,.46)
        cup(-1.037,0,.174,porcelain,2.283)
        tube((-.645,.006,.003),(-.552,.006,.219),.005,alloy,CHROME,8)
        ball((-.649,.008,-.01),(.017,.006,.026),alloy,CHROME)
    with group(None,(-3.514,.907,-17.776)):
        tube((0,0,0),(0,.194,0),.083,clay,GLAZE,18)
        for i in range(7):
            with group(None,((i-3)*.016,.136,uniform(-.043,.038)),roll=(3-i)*.152):
                tube(origin,(0,.211,0),.011,ash,TIMBER,8)
                ball((0,.25,0),(.032,.068,.018),ash,TIMBER,8,4)
        box(.493,.102,.056,.37,.206,.23,milk,PAINT,.045)
        for j in (-1,1): box(.493,.205,.055+.047*j,.231,.009,.032,tyre)
        with group(None,(1.195,0,0)): herbs(.552,clay)


def island():
    with group('Island',(-4.495,0,-15.35)):
        box(0,.444,-.079,3.012,.843,.83,oak,TIMBER,.006)
        box(0,.088,-.079,2.857,.168,.701,ink,STEEL)
        for i in range(40):
            box((i-19.5)*.075,.496,.358,.051,.77,.081,walnut,TIMBER,.006)
        for s in (-1,1):
            box(1.571*s,.469,0,.099,.932,1.087,0xe3dac4,TERRAZZO,.012)
        for i in range(5):
            box((i-2)*.593,.46,-.49,.586,.795,.04,pine,PAINT,.005)
            box((i-2)*.593,.777,-.531,.321,.021,.05,brass,CHROME,.004)
        box(0,.917,0,3.264,.095,1.127,0xe3dac4,TERRAZZO,.013)
        # Recessed sink and a brass swan-neck mixer.
        box(-.646,.97,-.113,.687,.016,.471,steel,STEEL,.013)
        box(-.646,.979,-.113,.637,.005,.432,0x343b3c,STEEL,.008)
        tube((-.657,.982,-.11),(-.657,.986,-.11),.048,steel,STEEL,16)
        curve([(-.64,.961,.168),(-.64,1.235,.168),(-.64,1.295,.146),(-.64,1.321,.083),
               (-.64,1.321,.035),(-.64,1.301,-.018),(-.64,1.255,-.043),(-.64,1.197,-.043)],.016,brass,CHROME,10)
        tube((-.64,.969,.168),(-.64,1.091,.168),.024,brass,CHROME)
        tube((-.64,1.048,.168),(-.548,1.111,.168),.009,brass,CHROME)
        with group(None,(-1.236,.965,-.043)): herbs(.42,milk)
        with group(None,(.959,.965,-.07),-.282):
            box(0,.019,0,.73,.038,.472,ash,TIMBER,.019)
            box(.228,.047,.097,.253,.016,.018,steel,CHROME)
            box(.326,.047,.097,.107,.019,.027,graphite,STEEL,.005)
            bowl(-.091,.038,-.049,.203,clay)
            for i in range(8):
                with group(None,(-.091+sin(i*2.39)*.101,.129+i*.013,-.049+cos(i*2.39)*.102),i):
                    ball(origin,(.059,.063,.071),choose((butter,0xe3791b,0x8caa3c)),MATTE,10)
                    tube((0,.053,0),(.02,.086,0),.007,pine)
            cup(.287,.04,-.104,porcelain,.47)
        # Three tapered stools and slatted brass pendant shades.
        for j in (-1,0,1):
            with group(None,(j*1.01,0,.754),j*.155):
                lathe(origin,Y,[(.611,.185),(.655,.216),(.68,.207),(.691,.178)],oak,TIMBER,20)
                for k in range(4):
                    with group(None,yaw=k*pi/2+.726):
                        tube((.176,.007,0),(.124,.642,0),.018,iron,STEEL,8,.014)
                ring((0,.217,0),Y,.158,.013,brass,CHROME,18)
            with group(None,(j*1.032,2.126,0)):
                tube((0,.337,0),(0,1.144,0),.009,ink)
                tube((0,1.113,0),(0,1.142,0),.071,brass,STEEL)
                lathe(origin,Y,[(0,.245),(.018,.244),(.08,.191),(.311,.077),(.336,.045),
                                (.398,.037)],pine,STEEL,24)
                tube((0,-.005,0),(0,.006,0),.241,0xffdb9c,BULB,22)
                ring(origin,Y,.244,.011,brass,CHROME)
                ball((0,.004,0),(.079,.071,.079),0xffda8c,BULB)


def cookware():
    # A copper battery on brass S hooks, with the smaller saucepans
    # closest to the pantry. The wall on the other side holds two prints.
    with group(None,(-9.374,2.067,-15.733),pi/2):
        tube((-.994,0,.074),(.994,0,.074),.016,brass,CHROME)
        for s in (-1,1):
            x = s*.96
            tube((x,0,0),(x,0,.086),.021,brass,CHROME)
            tube((x,0,-.004),(x,0,.019),.046,brass,CHROME)
            for dy in (-.033,.033): tube((x,dy,0),(x,dy,.021),.006,steel)
        for i,r in enumerate((.092,.108,.138,.17,.154,.106)):
            with group(None,((i-2.5)*.342,0,.074)):
                curve([(0,-.018,-.024),(0,.018,-.019),(0,.026,.008),(0,.011,.021),
                       (0,-.063,-.004),(0,-.075,.011),(0,-.06,.044)],.0048,brass,CHROME)
                ring((0,-.092,.025),Z,.022,.0057,graphite,STEEL,14)
                h = r*2.7+.047
                tube((0,-.111,.025),(0,-h+r*.91,.025),.012,iron,STEEL,8,.017)
                tube((0,-h+r*1.173,.025),(0,-h+r*.942,.025),.019,brass,STEEL)
                d = .104 if i<2 else .057
                lathe((0,-h,.016),Z,[(-.07,r),(-.024,r*.964),(d-.014,r*.866),(d,r*.779)],
                      copper,STEEL,27)
                ring((0,-h,-.07),Z,r,.004,bright,CHROME)
                tube((0,-h,d),(0,-h,d+.004),r*.714,0xaa572f,STEEL,27)
                ring((0,-h,d+.005),Z,r*.26,.0026,brass,STEEL)
    # Discovery, exploded isometric. Float a linen mat inside a slim
    # walnut frame so the linework reads against the brick at a distance.
    with group('Discovery',(-.83,1.634,-15.15),-pi/2):
        box(0,0,.024,2.073,1.465,.062,walnut,TIMBER,.009)
        box(0,0,.054,2.008,1.4,.011,ink,MATTE)
        box(0,0,.058,1.99,1.382,.009,paper,FABRIC)
        placard((0,0,.066),1.838,1.225,(16,2080,1440,960))


def kitchen():
    with group('Kitchen'):
        counter()
        cooker()
        breakfast()
        cookware()
        with group(None,(-8.499,0,-13.968)): paradise(2.06,clay)
    island()
