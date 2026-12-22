"""Fitted corner closet. The rail follows the diagonal between the two
walls, facing the clear pane on the landing. Heights are above the floor."""
from mesh import *

ebony, cherry, plum = 0x221d25, 0x6e3d2c, 0x492439
sable, hide, wine, pewter = 0x1d1921, 0x231f28, 0x87243a, 0x959097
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
            beam((s*.009,1.665,.055),(s*.009,bottom+.013,.044),.006,.005,pewter)
    if jacket:
        for s in (-1,1):
            tube((s*.091,1.836,.052),(s*.091,1.836,.067),.008,alloy,STEEL,7)
            beam((s*.063,bottom+.07,.04),(s*.128,bottom+.163,.033),.009,.008,pewter)
            box(s*.125,bottom+.148,.041,.013,.024,.004,alloy)
        drape([(bottom,.161,.044),(bottom+.057,.168,.044)],sable,HIDE,4,0)
        buckle((0,bottom+.029,.048),.066,.038)


def skirt():
    hanger(.164)
    for s in (-1,1):
        box(s*.114,1.894,0,.022,.053,.024,pewter,STEEL)
    drape([(1.411,.203,.075),(1.69,.179,.046),(1.89,.145,.041)],
          0x392836,FABRIC,14,.14,.014)
    drape([(1.851,.155,.05),(1.903,.15,.05)],hide,HIDE,4,0)
    for j in range(9):
        x=(j-4)*.03
        ring((x,1.874,.054-.15*x*x),Z,.0068,.0028,pewter,STEEL,7,3)
    for drop in (.135,.174):
        curve([(-.123+.246*t,1.852-drop*sin(t*pi),.049+.022*sin(t*pi))
               for t in (j/18 for j in range(19))],.003,alloy,CHROME,4)


def buckle(p,w,h):
    with group(None,p):
        for s in (-1,1):
            box(s*w/2,0,0,.005,h,.005,alloy,CHROME)
            box(0,s*h/2,0,w,.005,.005,alloy,CHROME)
        box(.006,0,.004,w*.65,.004,.004,steel,CHROME)


def showpiece():
    # A front-facing lace-up bodice over a two-tier gathered skirt.
    # A short valet rod projects forward from the main rail.
    tube((0,hook,-.258),(0,hook,.027),.012,brass,STEEL,10)
    hanger(.161)
    for s in (-1,1):
        for z in (-.022,.028):
            beam((s*.147,1.939,0),(s*.137,1.806,z),.023,.007,sable,HIDE)
        box(s*.138,1.876,.022,.025,.009,.009,steel,STEEL)
    lower=drape([(.421,.249,.133),(.53,.239,.123),(.922,.197,.09),
                 (1.222,.159,.058),(1.407,.116,.048)],0x292131,FABRIC,14,.118,.049)
    curve(lower,.007,ebony,FABRIC,4)
    flounce=drape([(.868,.226,.103),(.956,.206,.091),(1.342,.145,.067),
                   (1.435,.128,.052)],0x19151d,FABRIC,11,.092,.068,.62)
    curve(flounce,.006,plum,FABRIC,4)
    drape([(1.351,.144,.069),(1.452,.116,.063),(1.592,.125,.061),
           (1.756,.167,.063),(1.817,.154,.052),(1.826,.139,.043)],
          wine,FABRIC,5,.029)
    for s in (-1,1):
        seam=[(s*x,y,d) for x,y,d in ((.126,1.358,.041),(.093,1.453,.046),
                (.094,1.573,.044),(.124,1.749,.048),(.108,1.816,.04))]
        curve(seam,.009,sable,HIDE,5)
        mesh([(s*.037,1.807,.062),(s*.151,1.834,.022),(s*.14,1.761,.046),
              (s*.055,1.729,.065)],[(0,1,2,3)],sable,HIDE)
        beam((s*.029,1.461,.066),(s*.041,1.817,.065),.026,.005,sable,HIDE)
        for k in range(7):
            x=s*(.028+.0019*k)
            y=1.505+k*.046
            tube((x,y,.069),(x,y,.073),.008,pewter,STEEL,6)
            if k<6:
                beam((x,y,.075),(-x,y+.046,.075),.005,.004,bright)
        drop=[(s*(.01+.138*t),1.408-.126*sin(pi*t),.088-.09*t*t)
              for t in (j/18 for j in range(19))]
        curve(drop,.0036,pewter,CHROME,4)
        for pt in drop[1::2]:
            ball(pt,(.006,.007,.006),bright,CHROME,5,3)
    drape([(1.397,.144,.077),(1.472,.13,.073)],sable,HIDE,4,0)
    buckle((0,1.434,.08),.078,.046)
    ring((0,1.389,.087),Z,.029,.006,bright,CHROME,13,4)
    curve([(0,1.815,.076),(-.05,1.867,.01),(0,1.912,-.008),(.05,1.867,.01),(0,1.815,.076)],
          .003,pewter,CHROME,4)
    box(0,1.792,.077,.009,.047,.006,bright,CHROME)
    box(0,1.799,.078,.031,.009,.006,bright,CHROME)


def boot(height):
    # Chunky platforms on the bottom shelf, with silver buckles.
    box(0,.037,.036,.114,.074,.271,sable,RUBBER,.021)
    for i in range(6):
        box(0,.01,-.072+.043*i,.117,.013,.028,ebony,RUBBER)
    ball((0,.086,.055),(.057,.053,.117),hide,HIDE,10,5)
    lathe((0,0,-.038),Y,[(.065,.059),(.128,.061),(.156,.051),
          (height*.86,.062),(height,.066),(height,.058),(height-.04,.055)],hide,HIDE,10,False)
    for y in (.16,height-.043):
        tube((0,y-.017,-.038),(0,y+.016,-.038),.066,sable,HIDE,9)
        buckle((0,y,.031),.041,.025)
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
            ('leather',0x342c36,1.316),('slip',0x542639,.691),('knit',0x423846,1.258),
            ('coat',0x16161b,.532),('knit',0x62455c,1.112),('dress',sable,.62),
            ('coat',0x302632,.7),('knit',0x443c44,1.172),('dress',0x531926,.513),
            ('coat',sable,.827),('knit',0x726573,1.261),('slip',0x391c28,.676),
            ('coat',0x26232a,.73),('leather',0x322930,1.329)]
        for i,(style,tone,bottom) in enumerate(garments[1:],1):
            s = 1 if i>=7 else -1
            d = abs(i-6.5)
            with group(None,(s*(.066+.079*d),0,-.258),-s*(1.331-.031*d+.12*sin(17*i))):
                rail_piece(i,style,tone,bottom)
        # Turn the two end hangers out on short swivels.
        for s in (-1,1):
            tube((s*.602,hook,-.258),(s*.692,hook,-.015),.009,brass,STEEL,7)
        with group(None,(-.668,0,-.054),.494):
            rail_piece(0,*garments[0])
        with group(None,(.655,0,-.066),-.276):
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
