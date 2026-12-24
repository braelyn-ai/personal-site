"""The entry bench below the Golden Gate piece on the brickwork."""
from mesh import *
from interior import book, pad
from plants import herbs
from wardrobe import buckle, boot
from ellie import combat_boot, form, spline


def clock():
    with group(None,(1.217,3.389,-.087),pi):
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


def aerosol(colour, capped=False):
    """A 400 ml can with a printed wrap, a rolled steel rim and a colour ring."""
    lathe(origin,Y,[(.001,.031),(.005,.033),(.154,.033),(.159,.031),
                    (.171,.022),(.174,.011)],ink,PAINT,20)
    for y in (.004,.155):
        ring((0,y,0),Y,.0327,.0016,alloy,STEEL,20,4)
    for y,h in ((.009,.017),(.142,.006)):
        tube((0,y,0),(0,y+h,0),.0333,colour,PAINT,20)
    # Vertical label printed across the curved face. Match graphics.ts.
    pts,uv=[],[]
    for end in (0,1):
        for j in range(9):
            a=(j-4)*.205
            pts.append((.03365*sin(a),.029+.11*end,.03365*cos(a)))
            uv.append((756+156*end,1912+31*j/8))
    mesh(pts,quads(2,9),paper,PRINT,True,uv)
    if capped:
        lathe(origin,Y,[(.157,.033),(.192,.033),(.195,.03)],colour,PLASTIC,18)
    else:
        lathe(origin,Y,[(.161,.031),(.166,.031),(.174,.021),(.175,.013)],colour,PAINT,20)
        ring((0,.176,0),Y,.012,.002,steel,CHROME,14,4)
        tube((0,.176,0),(0,.187,0),.008,milk,PLASTIC,12)
        tube((0,.182,.007),(0,.182,.009),.003,red,PLASTIC,8)
        tube((0,.182,.009),(0,.182,.0095),.0014,ink,MATTE,6)
        for a,l in ((-.76,.031),(-.98,.017)):
            with group(None,yaw=a):
                curve([(0,.169,.028),(0,.156,.034),(0,.156-l,.0336)],.0011,colour,PAINT,4)


def paint_kit():
    coral,sea,cream=0xee4726,0x138d91,0xf6d8a2
    for x,z,a,hue,lid in ((.824,.036,-.32,sea,False),(.922,-.028,.45,coral,False),
                          (1.03,-.067,2.1,cream,False),(1.144,-.118,-.13,ink,True),
                          (.808,-.091,-.83,0xf7902e,True)):
        with group(None,(x,.5065,z),a):
            aerosol(hue,lid)
    with group(None,(1.196,.541,.134),-.14,roll=pi/2):
        aerosol(coral,True)
    with group(None,(.906,.5065,.162),.46):
        lathe(origin,Y,[(0,.033),(.034,.033),(.034,.031),(.002,.031),(.002,.001)],sea,PLASTIC,16,False)
        tube((.053,0,.013),(.053,.013,.013),.008,milk,PLASTIC,10)
        tube((.053,.007,.02),(.053,.007,.022),.003,red,PAINT,7)


def pack():
    # Worn black canvas with a rounded crown, overstuffed front pocket,
    # zip tape and two slack shoulder straps spilling out onto the seat.
    canvas,piping,strap=0x302d36,0x15151c,0x24232b
    pad((0,.194,0),(.34,.394,.174),canvas,.51,False,FABRIC,24)
    pad((-.018,.335,-.008),(.312,.219,.164),canvas,.74,False,FABRIC,24)
    pad((.005,.047,0),(.343,.087,.184),piping,.51,False,HIDE)
    pad((.003,.126,.103),(.271,.182,.106),strap,.56,False,FABRIC)
    top=spline([(-.169,.138,.03),(-.169,.306,.033),(-.133,.396,.03),
                (-.034,.444,.024),(.071,.428,.02),(.141,.372,.03),(.166,.288,.03),(.17,.137,.03)],3)
    curve(top,.008,piping,FABRIC)
    curve([(x,y,z+.006) for x,y,z in top],.0034,0x615e64,STEEL,4)
    # Piping follows the edge of the U-shaped front panel.
    seam=spline([(-.134,.145,.072),(-.142,.3,.071),(-.096,.38,.074),
                 (-.021,.414,.067),(.076,.389,.065),(.132,.31,.073),(.141,.136,.07)],4)
    curve(seam,.004,piping,FABRIC)
    curve([(x,y,z+.004) for x,y,z in seam],.0013,0x645d61,FABRIC,4)
    pocket=spline([(-.134,.087,.123),(-.124,.175,.136),(-.107,.197,.139),
                   (.115,.197,.137),(.136,.17,.12),(.14,.08,.113)],3)
    curve(pocket,.0065,piping)
    curve([(x,y+.002,z+.005) for x,y,z in pocket],.0018,steel,STEEL,4)
    curve([(-.066,.413,-.019),(-.056,.474,-.021),(-.017,.492,-.027),
           (.038,.484,-.029),(.043,.417,-.015)],.011,strap,FABRIC,7)
    for s in (-1,1):
        belt=spline([(.087*s,.385,-.058),(.141*s,.35,-.137),(.18*s,.237,-.177),
                     (.24*s,.081,-.132),(.244*s,.014,-.05),(.219*s,.011,.047),
                     (.174*s,.039,.037),(.145*s,.097,-.038)],3)
        strip([[(x+i*.024,y+.006*(1-i*i),z+i*.009) for i in (-1,0,1)] for x,y,z in belt],
              piping,FABRIC,True)
        curve(belt,.008,strap,FABRIC,5)
        for y in (.093,.15):
            box(s*.089,y,.151,.078,.024,.009,piping,FABRIC)
            for x in (-.023,.022):
                box(s*.089+x,y,.156,.002,.023,.002,graphite)
        # Cinch straps with sliders and folded pull tabs.
        with group(None,(s*.133,.277,.057),s*.61):
            box(0,0,0,.104,.033,.014,strap,FABRIC,.003)
            buckle((0,0,.012),.027,.032)
        for x,y,z in ((.112*s,.396,.032),(-.091,.191,.146)):
            if x<0 and s==1: continue
            ring((x,y,z),Z,.009,.002,alloy,CHROME,9,4)
            beam((x,y-.006,z),(x+.009*s,y-.035,z+.017),.008,.003,steel)
    # A small removable patch and a loop of reflective shock cord.
    with group(None,(-.017,.312,.082),roll=.09):
        box(0,0,0,.101,.038,.007,piping,PLASTIC,.003)
        placard((0,0,.004),.092,.029,(928,1912,151,31))
    for s in (-1,1):
        curve([(s*.085,.15,.159),(-s*.085,.096,.159),(s*.058,.056,.158)],.0026,0x76737b,FABRIC,5)
    ring((.105,.255,.094),Z,.023,.003,alloy,CHROME,14,5)
    for i in range(6):
        ring((.112+.008*sin(.9*i),.231-.011*i,.106+.007*i),Z if i%2 else X,
             .008,.0018,alloy,CHROME,8,4)

def platform(h, side, oxblood=False):
    """High platforms with a treaded heel, hollow shafts and a laced vamp."""
    hide=0x5c202b if oxblood else 0x26242c
    welt=0x2a2029 if oxblood else 0x16141a
    # Deep lugs fall away at the instep. A rolled welt holds the upper.
    for i,w in enumerate((.107,.139,.133,.119,.149,.158,.15,.117)):
        z=-.098+.038*i
        for s in (-1,1):
            with group(None,(s*w*.235,.016+(.022 if i==3 else 0),z),s*.17):
                box(0,0,0,w*.51,.032,.029,ink,RUBBER)
    rim=form([(.026,.073,.147,.027),(.039,.077,.156,.031),(.084,.076,.157,.031),
              (.092,.076,.157,.031),(.097,.071,.152,.031)],welt,RUBBER,18,factor=.69)
    for k in (3,6):
        curve(rim[k],.0026,graphite if k==6 else ink,RUBBER,4)
    form([(.094,.071,.15,.031),(.122,.071,.148,.031),(.148,.069,.13,.017),
          (.171,.062,.1,-.005),(.197,.058,.078,-.033)],hide,HIDE,16,factor=.78)
    curve([(.07*sin(a),.111+.032*cos(a),.114+.041*cos(a)) for a in
           ((j-6)*pi/13 for j in range(13))],.0023,welt,HIDE,5)
    # A soft crease over the ankle. Turn the leather in at the top to
    # expose the dark lining, including on the boot lying on its side.
    lathe((0,0,-.041),Y,[(.142,.071),(.174,.078),(.199,.069),(.209,.072),(.223,.065),
          (.235,.07),(.252,.065),(h-.062,.081),(h-.009,.082),(h,.081),(h,.074),
          (h-.015,.074)],hide,HIDE,16,False)
    lathe((0,0,-.041),Y,[(h-.011,.074),(.25,.06),(.17,.057),(.17,0)],0x0b0b0d,FABRIC,14,False)
    for y in (.202,.252,h-.044):
        r=.073 if y<.27 else .084
        lathe((0,y,-.041),Y,[(-.017,r-.005),(-.017,r),(.016,r),(.016,r-.005)],
              welt,HIDE,16,False)
        with group(None,(0,y,-.041),side*1.18):
            buckle((0,0,r),.039,.028)
            box(-.037*side,0,r-.003,.043,.019,.005,ink,HIDE)
    # Eyelets, alternating crossovers, and a metal ring on the tongue.
    holes=[(.145,.121),(.162,.091),(.18,.059),(.203,.032),(.225,.029),
           (.25,.032)]+[(.27+j*.026,.031+.01*j*.026/(h-.27)) for j in range(int((h-.266)/.026)+1)]
    for s in (-1,1):
        rail=[(s*.026,y,z) for y,z in holes]
        curve(rail,.004,welt,HIDE,4)
        for j,(x,y,z) in enumerate(rail):
            ring((x,y,z+.004),Z,.0053,.0018,steel,CHROME,8,4)
            if j:
                curve([(x,y,z+.006),(0,(y+rail[j-1][1])*.5,z+.013+.002*s),
                       (-x,rail[j-1][1],rail[j-1][2]+.006)],.0037,ink,FABRIC,4)
    ring((0,h-.043,.06),Z,.021,.0034,alloy,CHROME,16,4)
    curve([(0,h-.066,-.118),(0,h+.016,-.14),(0,h+.032,-.122),
           (0,h+.016,-.113),(0,h-.03,-.112)],.007,welt,FABRIC,5)


def boot_pile():
    # Keep the whole pile in the recess at the end of the bench. One tall
    # boot has flopped against the other and a pair lies across the toes.
    with group(None,(1.863,0,-.213),.139):
        platform(.557,1)
    with group(None,(1.872,.007,.111),-.82,roll=.087):
        platform(.557,-1)
    with group(None,(1.168,.003,.406),-.925,tilt=.018,scale=.954):
        platform(.377,1,True)
    with group(None,(1.616,.246,.36),.073,roll=2.093,scale=.954):
        platform(.377,-1,True)
    with group(None,(1.952,.065,.364),.15,roll=pi/2):
        boot(.40)
    with group(None,(1.003,.065,.351),-.101,roll=pi/2):
        boot(.40)
    with group(None,(.502,.001,.379),-1.11,scale=.89):
        combat_boot(-1)
    with group(None,(.752,.173,.371),.226,roll=-1.38,scale=.89):
        combat_boot(1)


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
        for j,hue in enumerate((milk,iron)):
            book(-1.041,.646+.056*j,-.086,.373,.055,.284,hue,uniform(-.189,.127))
        # Red Mars lies across the other books, spine towards the aisle.
        with group(None,(-1.03,.758,-.053),pi/2+uniform(-.189,.127)):
            book(0,0,0,.222,.052,.337,0x971f18)
            placard((0,.0544,0),.337,.222,(17,1963,165,108),tilt=-pi/2,roll=pi/2)
            placard((-.117,.026,0),.333,.05,(204,1968,181,27),-pi/2)
        with group(None,(1.454,.507,-.047)): herbs(.531,milk)
        with group(None,(.466,.51,.049),-.222,tilt=-.085): pack()
        paint_kit()
        boot_pile()
        for i in range(2):
            box(1.116,.245+i*.113,0,.552,.11,.342,0xc0a074,FABRIC,.009)
            placard((1.116,.25+i*.113,.174),.509,.071,(648,1440,523,147))


def build_mural():
    # The paint is sampled on the original brick in daylight.frag.
    with group('Foyer'):
        clock()
        bench()
