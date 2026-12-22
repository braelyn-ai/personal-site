"""Fitted corner closet. The rail follows the diagonal between the two
walls, facing the clear pane on the landing. Heights are above the floor."""
from mesh import *

ebony, cherry, plum = 0x221d25, 0x6e3d2c, 0x492439
sable, hide, wine, pewter = 0x17171c, 0x211f28, 0x772130, 0x959097
webbing, gunmetal, twill = 0x111217, 0x4f515c, 0x302f38
hook = 2.068


def hanger(width):
    curve([(-.023,hook-.006,0),(-.025,hook+.01,0),(-.014,hook+.024,0),
           (.009,hook+.024,0),(.022,hook+.006,0),(.016,hook-.014,0),
           (0,hook-.037,0),(0,hook-.076,0)],.0037,alloy,CHROME,4)
    for s in (-1,1):
        beam((0,hook-.067,0),(s*width,hook-.158,0),.023,.016,cherry,TIMBER)
    tube((-width,hook-.156,0),(width,hook-.156,0),.006,cherry,TIMBER,6)


def drape(profile,tone,kind=FABRIC,folds=6,pleat=.03,hem=0,phase=0):
    """Sewn shell from hem to neck. Narrower pleats near the waistband."""
    sections=[]
    n = folds*4
    for i,(y,w,d) in enumerate(profile):
        section=[]
        for j in range(n+1):
            a=tau*j/n
            flounce=cos(folds*a+phase+.14*i)
            radius=1+pleat*flounce*(1-.82*i/(len(profile)-1))
            dip=hem*(.27*flounce+.73*cos(a*3+phase)) if not i else 0
            section.append((w*radius*sin(a),y+dip,d*radius*cos(a)))
        sections.append(section)
    strip(sections,tone,kind,True)
    return sections[0]


def rail_piece(i,style,tone,bottom):
    jacket = style=='leather'
    long = style in ('coat','leather')
    width = .209 if long else .175
    material = HIDE if jacket else FABRIC
    hanger(width-.011)
    skirt = .221 if style=='dress' else .163
    if style=='slip':
        for s in (-1,1):
            curve([(s*.137,1.746,-.025),(s*.145,1.929,0),(s*.121,1.747,.021)],
                  .008,tone,FABRIC,4)
        edge=drape([(bottom,.221,.039),(1.398,.109,.035),(1.725,.147,.037),
                    (1.763,.137,.031)],tone,FABRIC,7,.122,.043,.2*i)
        curve(edge,.007,plum,FABRIC,4)
        return
    hem = drape([(bottom,skirt,.035), (bottom+.047,skirt-.004,.036),
                  (bottom+.47*(1.866-bottom),.15,.034),
                  (1.828,width-.012,.045),(1.907,width,.046),
                  (1.989,.072,.036),(1.993,.054,.024)],
                tone,material,4,.065,.019,i*1.7)
    if style in ('knit','dress'):
        curve(hem,.006,tint(tone,1.43),FABRIC,4)
    for s in (-1,1):
        end = (1.294 if long else 1.609)+.038*sin(i*2.7+s)
        cuff = width-.013+.017*cos(i)
        curve([(s*(width-.043),1.89,0),(s*(width-.017),1.865,0),
               (s*(width+.005),1.818,.003),(s*(width+.011),1.77,.005),
               (s*(width+.017),1.57 if long else 1.68,.016),
               (s*cuff,end,.029)], [.032,.052,.059,.046,.046,.032],tone,material,7)
        tube((s*cuff,end,.028),(s*(cuff-.002),end-.027,.03),
             .036,ebony if long else tint(tone,.81),material,8)
        if long:
            # Turned lapel and zipper tape.
            mesh([(s*.067,1.973,.038),(s*.139,1.907,.046),(s*.09,1.886,.059),
                  (s*.123,1.848,.056),(s*.008,1.661,.059)],
                 [(0,1,2),(0,2,4),(2,3,4)],tint(tone,1.48),material)
            if not jacket:
                beam((s*.009,bottom+.013,.044),(s*.009,1.665,.055),.006,.005,pewter)
        if long or (style=='knit' and i%2):
            for h in (end+.046,end+.103):
                tube((s*cuff,h-.014,.027),(s*cuff,h+.014,.027),.047,webbing,HIDE,10)
                box(s*cuff,h,.075,.031,.013,.008,pewter,STEEL)
    if jacket:
        beam((-.055,bottom+.045,.051),(.009,1.674,.06),.022,.008,webbing,HIDE)
        beam((-.055,bottom+.045,.056),(.009,1.674,.065),.006,.004,alloy,STEEL)
        box(.006,1.658,.069,.012,.031,.008,steel,CHROME)
        for s in (-1,1):
            for x,y,z in ((.091,1.836,.064),(.107,1.907,.055),(.06,1.777,.064)):
                tube((s*x,y,.045),(s*x,y,z),.006,alloy,STEEL,7)
            beam((s*.073,bottom+.07,.044),(s*.128,bottom+.163,.033),.017,.008,webbing,HIDE)
            beam((s*.073,bottom+.07,.05),(s*.128,bottom+.163,.039),.006,.004,pewter)
            box(s*.126,bottom+.149,.043,.012,.024,.004,alloy)
        drape([(bottom,.161,.044),(bottom+.057,.168,.044)],sable,HIDE,4,0)
        buckle((0,bottom+.029,.048),.066,.038)
        # A cropped motorcycle jacket, with riveted epaulettes and a
        # slanted ticket pocket. Only the outside hanger faces the room.
        if i==0:
            for s in (-1,1):
                beam((s*.186,1.897,.025),(s*.089,1.956,.023),.036,.025,sable,HIDE)
                for j in range(5):
                    x = s*(.109+j*.021)
                    y = 1.957-j*.012
                    tube((x,y,.019),(x,y+.026,.019),.008,pewter,CHROME,6,.001)
                for j in range(3):
                    x = s*(.067+j*.027)
                    ring((x,bottom+.029,.043-1.08*x*x),Z,.0068,.0022,pewter,STEEL,7,3)
                for j in range(3):
                    y=1.621+j*.049
                    tube((s*.22,y-.011,.014),(s*.22,y+.013,.014),.052,ink,HIDE,10)
                    box(s*.22,y,.067,.041,.008,.005,gunmetal,CHROME)
            beam((.057,1.645,.049),(.142,1.685,.038),.019,.008,webbing,HIDE)
            beam((.057,1.645,.055),(.142,1.685,.044),.005,.004,alloy,STEEL)
            ring((.063,1.634,.062),Z,.014,.0032,pewter,CHROME,10,4)


def skirt():
    hanger(.164)
    for s in (-1,1):
        box(s*.114,1.894,0,.022,.053,.024,pewter,STEEL)
    drape([(1.411,.203,.075),(1.69,.179,.046),(1.89,.145,.041)],
          0x292831,FABRIC,14,.14,.014)
    drape([(1.851,.155,.05),(1.903,.15,.05)],hide,HIDE,4,0)
    for j in range(9):
        x=(j-4)*.03
        ring((x,1.874,.054-1.11*x*x),Z,.0068,.0028,pewter,STEEL,7,3)
    for drop in (.143,.188):
        curve([(-.09+.21*t,1.866-drop*sin(t*pi),.043+.031*sin(t*pi))
               for t in (j/18 for j in range(19))],.0033,alloy,CHROME,4)
    pouch(-.085,1.648,.066)
    for j in (0,1):
        x=.067+j*.039
        beam((x,1.421,.083),(x,1.854,.043),.027,.01,webbing,HIDE)
        buckle((x,1.535+j*.041,.078-j*.004),.031,.024)
        ring((x,1.411,.089),Z,.017,.004,alloy,CHROME,10,4)
    beam((-.099,1.241,.064),(.067,1.397,.092),.027,.007,webbing,HIDE)
    beam((-.099,1.241,.064),(-.156,1.497,.045),.027,.007,webbing,HIDE)
    ring((-.099,1.238,.066),Z,.021,.005,steel,CHROME,10,4)


def pouch(x,y,z):
    with group(None,(x,y,z)):
        box(0,0,0,.129,.163,.052,twill,FABRIC,.008)
        box(0,.053,.029,.133,.063,.016,hide,HIDE,.004)
        for s in (-1,1):
            box(s*.035,.001,.04,.021,.126,.008,webbing,HIDE)
            box(s*.035,.009,.046,.026,.034,.008,gunmetal,STEEL)
            box(s*.035,.012,.05,.024,.005,.006,pewter,CHROME)


def buckle(p,w,h):
    with group(None,p):
        for s in (-1,1):
            box(s*w/2,0,0,.005,h,.005,alloy,CHROME)
            box(0,s*h/2,0,w,.005,.005,alloy,CHROME)
        box(.006,0,.004,w*.65,.004,.004,steel,CHROME)


def showpiece():
    # A harness top and a pair of articulated parachute trousers on a
    # short valet rail. Loops, vinyl binding and webbing sit above the
    # cloth so that the fittings read even from across the bedroom.
    tube((0,hook,-.258),(0,hook,.027),.012,brass,STEEL,10)
    hanger(.161)
    for s in (-1,1):
        for z in (-.03,.026):
            beam((s*.139,1.796,z),(s*.149,1.942,0),.026,.009,sable,HIDE)
        buckle((s*.143,1.862,.027),.029,.018)
        # Cinched cuffs, bellows at the knees and a wider thigh.
        with group(None,(s*.117,0,0),roll=s*.023):
            outline=[(.32,.069,.056),(.397,.071,.061),(.426,.096,.073),
                     (.503,.108,.073),(.769,.101,.063),(.826,.089,.073),
                     (.879,.105,.083),(.923,.091,.068),(.972,.11,.08),
                     (1.138,.118,.092),(1.256,.112,.082),(1.344,.097,.067)]
            drape(outline,twill,FABRIC,7,.069,.013,.59*s)
            for y,width,depth in ((.33,.073,.064),(.499,.11,.08),(.81,.106,.08),
                                    (1.02,.12,.099)):
                drape([(y,width,depth),(y+.035,width,depth)],webbing,HIDE,5,0)
                if y>.4:
                    buckle((s*.031,y+.017,depth+.003),.046,.023)
            for j in range(3):
                y=.855+j*.033
                curve([(-.082,y,.065),(-.045,y+.006,.084),(.01,y+.012,.093),
                       (.052,y+.015,.082),(.082,y+.02,.061)],.007,hide,HIDE,5)
            # Binding around the knee and calf. One leg has a cargo pouch,
            # the other a long drop strap with a carabiner.
            if s<0:
                pouch(-.029,1.172,.092)
                beam((-.069,.518,.084),(.059,.825,.082),.029,.008,webbing,HIDE)
                ring((-.067,.519,.091),Z,.018,.004,alloy,CHROME,10,4)
            else:
                beam((-.023,.528,.088),(.063,1.068,.095),.027,.007,webbing,HIDE)
                ring((-.023,.521,.092),Z,.02,.004,alloy,CHROME,10,4)
                for k in range(4):
                    y=.654+.032*k
                    tube((.0+.005*k,y,.089),(.0+.005*k,y,.095),.004,steel,STEEL,6)
    drape([(1.233,.197,.082),(1.31,.178,.081),(1.422,.144,.069)],twill,FABRIC,7,.044)
    drape([(1.417,.141,.069),(1.488,.115,.063),(1.592,.125,.061),
           (1.747,.165,.063),(1.793,.152,.056),(1.802,.134,.05)],wine,FABRIC,5,.029)
    ring((0,1.679,.085),Z,.034,.006,alloy,CHROME,18,5)
    for s in (-1,1):
        # Four-way harness, with the straps running through the centre ring.
        beam((s*.022,1.7,.077),(s*.137,1.815,.037),.031,.009,webbing,HIDE)
        beam((s*.092,1.447,.066),(s*.017,1.652,.077),.032,.009,webbing,HIDE)
        with group(None,(s*.059,1.537,.084),roll=s*.354):
            buckle((0,0,0),.039,.026)
        for k in range(3):
            x=s*(.038+k*.027)
            y=1.717+k*.027
            tube((x,y,.076-k*.011),(x,y,.082-k*.011),.0053,alloy,CHROME,7)
        ring((s*.109,1.344,.078),Z,.022,.005,alloy,CHROME,12,4)
        beam((s*.107,1.36,.075),(s*.095,1.414,.066),.025,.012,sable,HIDE)
        beam((s*.128,1.024,.103),(s*.109,1.325,.08),.029,.012,webbing,HIDE)
        buckle((s*.119,1.276,.099),.031,.023)
    beam((0,1.437,.072),(0,1.646,.074),.016,.005,webbing,HIDE)
    beam((0,1.437,.078),(0,1.646,.078),.005,.004,pewter,STEEL)
    drape([(1.37,.166,.094),(1.439,.15,.082)],sable,HIDE,5,0)
    buckle((0,1.405,.095),.078,.046)
    for j in (0,1):
        curve([(-.106+.214*t,1.336-(.078+.044*j)*sin(pi*t),.088+.036*sin(pi*t))
               for t in (i/20 for i in range(21))],.0034,pewter,CHROME,5)


def boot(height):
    # Chunky platforms on the bottom shelf, with silver buckles.
    box(0,.037,.036,.114,.074,.271,sable,RUBBER,.021)
    for i in range(6):
        box(0,.01,-.072+.043*i,.117,.013,.028,ebony,RUBBER)
    ball((0,.086,.055),(.057,.053,.117),hide,HIDE,10,5)
    lathe((0,0,-.038),Y,[(.065,.059),(.128,.061),(.156,.051),
          (height*.86,.062),(height,.066),(height,.058),(height-.04,.055)],hide,HIDE,10,False)
    for y in (.16,(height+.117)/2,height-.043):
        tube((0,y-.017,-.038),(0,y+.016,-.038),.066,sable,HIDE,9)
        buckle((0,y,.031),.041,.025)
    curve([(.055*sin(t),.082,.085+.087*cos(t)) for t in (-1.1,-.7,-.35,0,.35,.7,1.1)],
          .007,gunmetal,CHROME,5)
    for s in (-1,1):
        beam((s*.034,.116,.084),(s*.035,.129,.054),.013,.008,steel,STEEL)
    for i in range(4):
        z=.019+.011*i
        beam((-.029,.142-.005*i,z),(.029,.133-.005*i,z+.01),.006,.004,graphite)


def handbag():
    box(0,.137,0,.313,.244,.145,hide,HIDE,.046)
    for s in (-1,1):
        for t in (0,1):
            box(s*.105,.213-t*.097,.074,.024,.091,.005,sable,HIDE)
        buckle((s*.106,.166,.081),.036,.022)
    curve([(-.096,.244,0),(-.081,.341,0),(-.04,.37,0),(.04,.37,0),
           (.081,.341,0),(.096,.244,0)],.014,sable,HIDE)
    ring((0,.152,.083),Z,.025,.004,bright,CHROME,14,4)
    for i in range(7):
        tube(((i-3)*.033,.05,.07),((i-3)*.033,.05,.08),.005,alloy,STEEL,5)


def wardrobe():
    with group('Wardrobe',(-8.501,0,-15.045),yaw=pi/4):
        # A triangular carcass leaves the fanlight and door frame exposed.
        # Oak edging, soft rose backing and a narrow light above the rail.
        for s in (-1,1):
            with group(None,(s*.531,1.363,-.531),yaw=-s*pi/4):
                box(0,0,0,1.493,2.669,.04,0x985e57,TIMBER)
            box(1.02*s,1.353,0,.055,2.631,.114,ebony,TIMBER,.009)
            box(.997*s,1.36,.06,.008,2.607,.007,brass,STEEL)
        for y in (.097,2.176,2.66):
            mesh([(x,y+dy,z) for dy in (-.023,.023)
                  for x,z in ((-1.014,.055),(1.014,.055),(0,-.974))],
                 [(0,2,1),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)],cherry,TIMBER)
            box(0,y,.052,2.069,.061,.061,ebony,TIMBER,.006)
        box(0,.046,.017,2.051,.065,.074,ebony,TIMBER)
        box(0,2.133,.033,1.863,.015,.022,0xffcf9a,LAMP)
        tube((-.815,hook,-.258),(.815,hook,-.258),.015,brass,STEEL,12)
        for s in (-1,1):
            tube((s*.705,hook,-.258),(s*.705,2.161,-.258),.011,brass,STEEL,8)
        garments=[
            ('leather',0x302b33,1.316),('slip',0x412931,.691),('knit',0x423846,1.258),
            ('coat',0x16161b,.532),('knit',0x39393f,1.112),('dress',sable,.62),
            ('coat',0x252731,.7),('knit',0x443c44,1.172),('dress',0x531926,.513),
            ('coat',sable,.827),('knit',0x494850,1.261),('slip',0x26202e,.676),
            ('coat',0x26232a,.73),('leather',0x322930,1.329)]
        for i,(style,tone,bottom) in enumerate(garments[1:],1):
            s = 1 if i>=7 else -1
            d = abs(i-6.5)
            with group(None,(s*(.066+.079*d),0,-.258),-s*(1.331-.031*d+.12*sin(17*i))):
                rail_piece(i,style,tone,bottom)
        # Turn the two end hangers out on short swivels.
        for s in (-1,1):
            tube((s*.602,hook,-.258),(s*.702,hook,.074),.009,brass,STEEL,7)
        with group(None,(-.693,0,.041),.286):
            rail_piece(0,*garments[0])
        with group(None,(.691,0,.046),-.154):
            skirt()
        showpiece()
        for x,h in [(-.468,.383),(.429,.312)]:
            for s in (-1,1):
                with group(None,(x+s*.083,.121,-.09),.095*s-.1):
                    boot(h+s*.008)
        # Knitwear, an overnight bag and two ribboned shoeboxes.
        with group(None,(-.523,2.194,-.095),.08):
            handbag()
        for i,tone in enumerate([sable,plum,0x542236,sable,0x4a424e,0x251a2b]):
            with group(None,(.009*cos(i),2.223+i*.051,-.162),.073*sin(i*2)):
                box(0,0,0,.408-.009*i,.056,.326,tone,FABRIC,.021)
                box(.033,0,.162,.302,.008,.006,tint(tone,.76),FABRIC)
        for i in range(2):
            with group(None,(.516-.022*i,2.195+i*.152,-.139),.132*i):
                box(0,.071,0,.391,.142,.263,ebony,TIMBER,.006)
                box(0,.134,0,.399,.034,.271,0x61273b,TIMBER,.004)
                box(0,.071,.133,.097,.042,.005,0xcdab82)
                tube((0,.069,.136),(0,.069,.138),.011,ink,MATTE,8)
