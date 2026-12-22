"""The two supermotos against the window. Y up, +Z forward, dimensions in metres.
The EXC-F and FE share running gear, with different chassis, bodywork,
exhausts and graphics. The front wheels pivot with the forks.
"""
from mesh import *
from bikes import cowl, rotor

orange, tomato, navy, sulphur = 0xff5406, 0xf82e10, 0x18263f, 0xf9df12
porcelain, amber_tank, graphite_rim = 0xf8f8f6, 0xe9dbaf, 0x202126
gunmetal, magnesium, nickel = 0x494848, 0x9a8672, 0xbfb8a9
nose = V((0,.352,.744))
rear = V((0,.337,-.744))


def road_tyre(front):
    # 120/70 and 160/60 on 17" beads. Follow the actual tyre crown for
    # both the carcass and the fine alternating rain cuts on its shoulders.
    r,w = (.300,.060) if front else (.312,.080)
    profile = [(.79,0),(.928,.157),(1,.419),(.984,.555),(.919,.701),
               (.807,.8),(.601,.905),(.36,.968),(.19,.991),(0,1)]
    bead=.216
    lathe(origin,X,[(x*w,bead+h*(r-bead)) for x,h in
                    [(-x,h) for x,h in profile]+profile[-2::-1]],0x18181a,RUBBER,72,False)
    for i in range(24):
        for s in (-1,1):
            # Leave a slick centre strip. Reverse the chevrons at the front.
            cuts=[]
            a=(i+s*.15)*tau/24
            for (x,h),offset,half in zip(profile[-2:3:-1],(0,.039,.096,.134,.151),
                                         (.002,.006,.009,.006,.001)):
                angle=a+offset*(-1 if front else 1)
                rad=bead+(r-bead)*h+.00064
                cuts.append([(s*x*w,rad*cos(b),rad*sin(b)) for b in (angle-half,angle+half)])
            strip(cuts[(i+(s>0))%2:],0x070709,RUBBER)
    for s in (-1,1):
        for i in (1,2):
            x,h=profile[i]
            ring((s*x*w,0,0),X,bead+h*(r-bead),.0014,0x2a292c,RUBBER,48,4)


def wheel(front,exc):
    hub = nose if front else rear
    finish = orange if exc else 0x1957b7
    with group(None,hub):
        road_tyre(front)
        # Wide black drop-centre rims with anodised edges, valve and
        # flanged hubs. Alternate leading and trailing spokes on each side.
        w=.048 if front else .065
        lathe(origin,X,[(x*w,r) for x,r in ((-1,.221),(-1,.207),(-.68,.204),
                       (-.52,.194),(.52,.194),(.68,.204),(1,.207),(1,.221))],
              graphite_rim,STEEL,48,False)
        for s in (-1,1):
            lathe((s*w,0,0),s*X,[(.001,.218),(.001,.211)],finish,PAINT,48,False)
            ring((s*w,0,0),X,.208,.001,steel,STEEL,48,4)
        tube((0,.195,0),(0,.169,0),.005,ink,RUBBER,7)
        tube((0,.169,0),(0,.16,0),.0056,alloy,STEEL,7)
        lathe(origin,X,[(-.07,.02),(-.042,.029),(-.039,.042),(-.031,.042),(-.025,.025),
                       (.025,.025),(.031,.042),(.039,.042),(.042,.029),(.07,.02)],finish,STEEL,20)
        for i in range(36):
            s = 1 if i%2 else -1
            a = (i+.5)*tau/36
            b = a + (.879 if i%4<2 else -.879)
            start = V((s*.036,.035*cos(b),.035*sin(b)))
            end = V((s*.009,.197*cos(a),.197*sin(a)))
            tube(start,end,.0016,nickel,STEEL,4,caps=False)
            tube(end.lerp(start,.084),end,.0037,steel,STEEL,5,caps=False)
        # A floating 320 mm front disc and radial four-piston caliper.
        s = 1 if front else -1
        radius=.16 if front else .11
        rotor(.056*s,radius,s)
        tube((s*.049,0,0),(s*.058,0,0),.048,iron,STEEL,16)
        for i in range(6):
            with group(None,tilt=i*tau/6):
                tube((s*.057,.034,0),(s*.062,.034,0),.005,alloy,STEEL,6)
        tube((-.119,0,0),(.119,0,0),.014,alloy,CHROME,9)
        for sign in (-1,1):
            tube((sign*.115,0,0),(sign*.126,0,0),.019,steel,STEEL,6)
            tube((sign*.126,0,0),(sign*.127,0,0),.009,ink,STEEL,7)
        if front:
            beam((.09,.018,-.015),(.08,.095,-.112),.028,.018,steel,STEEL)
        with group(None,(s*.06,.081 if front else .063,-.121 if front else .076),
                   tilt=-.972 if front else .88):
            box(0,0,0,.048,.057,.091 if front else .073,gunmetal,STEEL,.009)
            for z in (-.021,.021):
                tube((s*.02,0,z),(s*.029,0,z),.02 if front else .014,nickel,STEEL,10)
                tube((s*.029,0,z),(s*.03,0,z),.012,graphite,STEEL,9)
            box(s*.028,.005,0,.009,.012,.05,finish,PAINT,.002)


def transmission(exc):
    # Machined swingarm faces, chain guide, adjusters and brake hose.
    for s in (-1,1):
        a,b = (V((s*.097,.339,-.757)),V((s*.108,.467,-.19)))
        beam(a,b,.036,.067,alloy,SATIN)
        beam((s*.098,.307,-.75),(s*.092,.378,-.19),.031,.02,nickel,STEEL)
        beam((s*.1,.347,-.402),(s*.09,.348,-.203),.03,.026,steel,STEEL)
        box(s*.105,.339,-.738,.034,.057,.107,nickel,STEEL,.006)
        box(s*.124,.338,-.731,.007,.024,.062,graphite,STEEL)
        tube((s*.119,.338,-.744),(s*.136,.338,-.744),.016,alloy,CHROME,6)
        for y in (.378,.425):
            tube((s*.091,y,-.211),(s*.127,y,-.211),.012,steel,STEEL,7)
        tube((s*.089,.363,-.163),(s*.201,.363,-.163),.013,steel,STEEL,7)
        box(s*.166,.362,-.163,.095,.019,.058,alloy,STEEL,.005)
        for i in range(5):
            box(s*(.139+i*.014),.373,-.163,.006,.006,.05,graphite,STEEL)
    # Live side of the final drive is above the swing arm.
    x=.076
    for rise,r,z in ((.337,.113,-.744),(.458,.044,-.121)):
        lathe((x,rise,z),X,[(-.008,r),(-.008,r*.79),(.008,r*.79),(.008,r)],
              steel,STEEL,28,False)
        for i in range(7):
            a=i*tau/7
            beam((x,rise,z),(x,rise+r*.865*cos(a),z+r*.865*sin(a)),.01,.017,gunmetal,STEEL)
    for s in (-1,1):
        a,b=V((x,.337+s*.114,-.744)),V((x,.458+s*.044,-.121))
        beam(a,b,.019,.016,iron,STEEL)
        for j in range(29):
            q=a.lerp(b,j/29)
            tube(q,q+X*.012,.0045,nickel,STEEL,5)
    box(.082,.235,-.605,.045,.043,.114,ink,RUBBER,.008)
    curve([(-.063,.404,-.663),(-.104,.391,-.606),(-.117,.469,-.301),
           (-.116,.481,-.154),(-.11,.451,-.095)],.005,tyre,RUBBER,5)
    # WP shock. PDS attaches directly to the KTM arm, the FE uses a linkage.
    with group(None,(.035 if exc else 0,.422,-.319),tilt=.321):
        tube((0,-.065,0),(0,.337,0),.027,alloy,CHROME,10)
        tube((0,.207,0),(0,.359,0),.046,steel,SATIN,10)
        curve([(.043*cos(i*.62),.031+.0033*i,.043*sin(i*.62)) for i in range(64)],
              .008,bright if exc else sulphur,PAINT,5)
        for y in (.027,.246):
            tube((0,y,0),(0,y+.016,0),.052,ink if exc else navy,STEEL,10)
    if not exc:
        beam((0,.324,-.366),(0,.392,-.197),.045,.033,alloy,STEEL)
        tube((-.064,.332,-.349),(.064,.332,-.349),.018,steel,STEEL,8)


def powerplant(exc):
    # Single cylinder, clutch and stator housings, coolant hoses and
    # a visible header that crosses in front of the cylinder.
    cowl([(-.18,.065,.37,.515),(-.113,.116,.338,.564),(.029,.119,.335,.592),
          (.138,.09,.387,.564),(.15,.077,.433,.49)],nickel,STEEL)
    with group(None,(0,.485,.058),tilt=.229):
        box(0,.121,0,.177,.223,.171,gunmetal,STEEL,.019)
        for i in range(5):
            box(0,.069+i*.026,0,.182,.008,.176,alloy,STEEL,.003)
        box(0,.221,0,.209,.103,.179,alloy,SATIN,.014)
        box(0,.272,0,.196,.03,.184,graphite,STEEL,.009)
        for s in (-1,1):
            box(s*.097,.081,.013,.024,.185,.049,nickel,STEEL,.008)
    for s in (-1,1):
        radius=.091 if s==-1 else .079
        p=V((s*.092,.468,-.032 if s==-1 else .007))
        lathe(p,X*s,[(0,radius+.019),(.031,radius+.018),(.039,radius+.004),
                     (.046,radius),(.051,radius-.009)],alloy,STEEL,17)
        cover=gunmetal if exc else magnesium
        lathe(p,X*s,[(.05,radius),(.056,radius),(.069,radius*.92),(.083,radius*.7),
                     (.085,radius*.58)],cover,SATIN,18)
        for j in range(8):
            a=tau*(j+.21)/8
            q=p+V((0,cos(a),sin(a)))*(radius+.009)
            tube(q+X*s*.028,q+X*s*.047,.009,steel,STEEL,8)
            tube(q+X*s*.047,q+X*s*.052,.006,bright,CHROME,6)
        ring(p+X*s*.085,X,radius*.455,.002,tint(cover,.78),STEEL,16,4)
        placard(p+X*s*.086,.059 if exc else .043,.016 if exc else .043,
                (409,1852,208,74) if exc else (1472,2896,154,154),
                yaw=s*pi/2,color=0x9e9c94 if exc else 0x574434)
        tube((s*.103,.447,.086),(s*.13,.447,.086),.041,steel,SATIN,11)
        tube((s*.13,.447,.086),(s*.137,.447,.086),.032,nickel,SATIN,11)
        tube((s*.137,.447,.086),(s*.142,.447,.086),.012,steel,STEEL,6)
        curve([(s*.093,.672,.099),(s*.133,.635,.122),(s*.126,.544,.076),
               (s*.137,.521,.048),(s*.129,.47,.057)],.012,graphite,RUBBER,7)
        with group(None,(s*.108,.753,.289),tilt=-.382):
            box(0,0,0,.133,.328,.065,steel,SATIN,.007)
            box(0,0,.038,.119,.287,.021,tyre,RUBBER)
            for i in range(5):
                box((i-2)*.026,0,.058,.004,.293,.051,graphite,STEEL)
            for j in range(7):
                box(0,(j-3)*.042,.059,.127,.005,.041,ink)
        curve([(s*.091,.598,.279),(s*.114,.545,.25),
               (s*.093,.541,.146),(s*.064,.647,.153)],.017,ink,RUBBER,6)
    # Downpipes around a small expansion section up to the silencer.
    curve([(-.032,.651,.151),(-.023,.631,.201),(-.018,.59,.229),
           (-.038,.534,.242),(-.091,.503,.237),(-.137,.501,.198),
           (-.161,.533,.173),(-.163,.58,.134),(-.161,.595,.073),
           (-.159,.603,.014),(-.143,.606,-.063),(-.104,.597,-.143),
           (-.088,.607,-.196),(-.114,.636,-.312),(-.142,.687,-.405)],
          [.028,.026,.024,.023,.023,.023,.024,.024,.026,.028,.029,.028,.023,.024,.023],
          0xb69a7c,SATIN,10)
    can=V((-.14,.678,-.368))
    axis=V((-.024,.421,-.907)).normalized()
    lathe(can,axis,[(0,.025),(.04,.031),(.064,.061),(.078,.066),(.423,.069),
                    (.468,.066),(.493,.04)],gunmetal if exc else graphite_rim,SATIN,12)
    for t,la,r in ((.058,.047,.067),(.407,.02,.07),(.445,.055,.067)):
        lathe(can+axis*t,axis,[(0,r),(la*.72,r+.002),(la,r-.012)],
              alloy if t>.44 else steel,SATIN,12)
    lathe(can+axis*.495,axis,[(0,.049),(.036,.031),(.036,.024),(.014,.019)],ink,STEEL,11)
    for j in range(3):
        q=can+axis*(.373+j*.03)-X*.068
        tube(q,q-X*.003,.005,alloy,CHROME,6)
    # Cast cradle and skid plate guard the underside, leaving the motor exposed.
    cowl([(-.151,.081,.336,.356),(-.094,.134,.321,.347),
          (.119,.121,.328,.352),(.17,.126,.356,.418),
          (.214,.086,.423,.498)],tyre if exc else graphite_rim,RUBBER,False)


def chassis(exc):
    chassis_color=0x343338 if exc else navy
    # Central spine, cradle, upper stays, side stand and frame guards.
    tube((0,.728,-.134),(0,1.008,.33),.047,chassis_color,STEEL,10)
    tube((0,.859,.36),(0,1.04,.277),.048,chassis_color,STEEL,12)
    for s in (-1,1):
        curve([(s*.097,.46,-.213),(s*.092,.544,-.177),(s*.091,.736,-.087),
               (s*.082,.875,.111),(s*.052,.963,.258),(s*.018,.988,.308)],
              .029,chassis_color,STEEL,8)
        curve([(s*.105,.472,-.191),(s*.093,.359,-.134),(s*.091,.337,-.031),
               (s*.098,.34,.087),(s*.079,.394,.153),(s*.053,.477,.199),
               (s*.042,.632,.242),(s*.031,.844,.334)],.019,chassis_color,STEEL,8)
        beam((s*.088,.55,-.181),(s*.122,.92,-.739),.051,.042,chassis_color,STEEL)
        beam((s*.093,.777,-.074),(s*.122,.93,-.781),.038,.047,chassis_color,STEEL)
        curve([(s*.139,.348,-.16),(s*.133,.437,-.178),(s*.119,.553,-.167),
               (s*.113,.672,-.119)],[.034,.058,.045,.033],chassis_color,RUBBER,8)
        for y,z in ((.371,-.16),(.454,-.175),(.53,-.154)):
            tube((s*.144,y,z),(s*.176,y,z),.014,ink,STEEL,9)
            tube((s*.176,y,z),(s*.178,y,z),.009,nickel,STEEL,6)
    pad=.06084 if exc else .06168
    curve([(.149,.418,-.14),(.177,.327,-.167),(.253,.112,-.223),(.274,pad+.005,-.268)],
          [.017,.014,.011,.014],steel,STEEL,7)
    with group(None,(.274,pad,-.268),tilt=-.015,roll=.082):
        box(0,0,0,.065,.014,.058,steel,STEEL,.003)
    tube((.17,.339,-.129),(.239,.171,-.193),.009,alloy,CHROME,6)
    # Brake and gear levers either side of the footpegs.
    for s in (-1,1):
        beam((s*.186,.355,-.133),(s*.181,.389,-.003),.011,.016,steel,STEEL)
        tube((s*.177,.391,0),(s*.21,.391,0),.012,ink,RUBBER,7)


def panel(outline,color,kind=PLASTIC,depth=.009):
    """Fold back the edges of a paired plastic panel, in side elevation."""
    for side in (-1,1):
        p=[(x*side,y,z) for z,y,x in outline]
        face=tuple(range(len(p)))
        mesh(p,[face if side>0 else face[::-1]],color,kind)
        if depth:
            strip([[((x-depth*inset)*side,y,z) for z,y,x in outline+[outline[0]]]
                   for inset in (0,1)],tint(color,.82),kind)


def graphics(rect,pts):
    # Labels read left to right on both sides. Match the four corners to
    # their panel instead of floating a rectangular decal off the surface.
    x,y,w,h=rect
    for side in (-1,1):
        u,v=(x,x+w) if side<0 else (x+w,x)
        mesh([((a+.002)*side,b,c) for c,b,a in pts],[(0,1,2,3)],0xffffff,PRINT,
             uv=[(u,y),(v,y),(v,y+h),(u,y+h)])


def plastics(exc):
    shell = orange if exc else porcelain
    # Tail, inner wheel arch, air box and translucent fuel cell.
    cowl([(-1.059,.067,.944,.976),(-.923,.121,.918,.974),(-.767,.129,.888,.967),
          (-.579,.13,.854,.961),(-.269,.107,.795,.913)],shell,PLASTIC,False)
    cowl([(-.985,.106,.909,.943),(-.778,.14,.877,.925),
          (-.486,.134,.817,.891),(-.22,.117,.702,.845)],ink,RUBBER)
    cowl([(-.483,.117,.759,.892),(-.422,.144,.686,.908),(-.305,.139,.632,.929),
          (-.168,.122,.668,.919),(-.075,.109,.787,.938)],graphite_rim,RUBBER,False)
    # Corrugated intake boot bridges the air box and the throttle body.
    nipple=V((0,.687,-.212))
    intake=V((0,-.078,1)).normalized()
    lathe(nipple,intake,[(0,.044),(.07,.056),(.124,.044),(.145,.04)],tyre,RUBBER,10)
    for j in range(5):
        ring(nipple+intake*(.054+.013*j),intake,.054-.001*j,.005,ink,RUBBER,10,5)
    tube(nipple+intake*.115,nipple+intake*.25,.043,steel,STEEL,10)
    cowl([(-.12,.084,.815,.913),(.022,.116,.752,.953),(.145,.147,.704,1.017),
          (.224,.137,.732,1.057),(.309,.083,.814,.989)],amber_tank,MATTE)
    tube((0,1.023,.179),(0,1.064,.179),.043,tyre,RUBBER,12)
    tube((0,1.064,.179),(0,1.069,.179),.036,graphite,RUBBER,12)
    curve([(0,1.066,.18),(0,1.101,.191),(.003,1.116,.242),(.011,1.099,.304),
           (.022,1.058,.328)],.005,graphite_rim,RUBBER,6)
    # The outer mouldings flare toward the bars. Lay up the graphics
    # on the very same plane as the side shroud so they stay flush.
    def face(*points):
        return [(z,y,.176+.081*z) for z,y in points]

    if exc:
        # EXC-F: cutaway over the subframe, recessed vent and a hard
        # crease in the number board just above the silencer.
        panel([(-.878,.942,.13),(-.54,.893,.161),(-.248,.814,.173),
               (-.376,.746,.177),(-.652,.862,.158)],orange)
        panel([(-.652,.862,.158),(-.376,.746,.177),(-.224,.793,.172),
               (-.195,.611,.151),(-.43,.689,.143)],0xfa4606)
        panel([(-.827,.949,.137),(-.649,.913,.155),(-.314,.829,.179),
               (-.546,.869,.174)],tomato)
        panel([(-.667,.913,.16),(-.28,.898,.155),(-.06,.824,.154),
               (-.248,.818,.18)],graphite_rim)
        panel([(-.326,.842,.183),(-.068,.829,.171),(-.215,.776,.172)],orange)
        panel([(-.256,.786,.179),(-.198,.784,.18),(-.207,.691,.165)],ink,RUBBER)
        panel([(-.234,.774,.184),(-.205,.769,.181),(-.213,.732,.178)],nickel,STEEL)
        panel(face((-.275,.838),(.061,.994),(.268,.939),(.319,.939),
                   (.303,.819),(.176,.807),(-.001,.818)),orange)
        panel([(.058,.992,.183),(.186,.964,.196),(.318,.94,.203),
               (.478,.93,.153),(.295,.922,.203)],graphite_rim)
        panel([(.317,.94,.201),(.485,.931,.151),(.3,.814,.2),(.155,.807,.188),
               (.286,.855,.2)],tomato)
        panel([(.21,.863,.191),(.471,.924,.155),(.272,.656,.175),(.206,.627,.17)],orange)
        panel([(.212,.778,.195),(.455,.91,.162),(.239,.686,.181)],0xc62125)
        panel([(.206,.85,.195),(.308,.855,.204),(.445,.917,.164),
               (.286,.811,.203),(.204,.788,.195)],0x901431)
        panel([(-.206,.838,.166),(.168,.82,.194),(.225,.805,.197)],graphite_rim)
        graphics((1472,2664,530,134),face((-.054,.925),(.255,.923),(.255,.853),(-.054,.855)))
        graphics((1472,2816,381,55),face((-.009,.853),(.152,.851),(.152,.826),(-.009,.828)))
    else:
        # FE: separate airbox cover and white panels with a cut-through
        # above the yellow stripe. The tank is visible through the slot.
        panel([(-.787,.932,.135),(-.351,.85,.154),(-.192,.812,.14),
               (-.22,.633,.128),(-.422,.673,.163)],porcelain)
        panel([(-.634,.915,.154),(-.209,.915,.144),(-.033,.859,.125),
               (-.148,.814,.147),(-.386,.85,.159)],navy)
        panel([(-.416,.886,.161),(-.119,.848,.161),(-.19,.831,.162)],sulphur)
        panel([(-.286,.847,.162),(.024,.819,.159),(-.087,.676,.158),
               (-.275,.725,.169),(-.307,.76,.17)],0xebece9)
        panel([(-.287,.842,.166),(-.039,.794,.17),(-.068,.749,.171),
               (-.304,.79,.177)],navy)
        graphics((1640,2978,324,54),[(-.26,.829,.174),(-.073,.793,.174),
                  (-.075,.762,.174),(-.263,.799,.177)])
        panel(face((-.207,.858),(.109,1.003),(.145,.969),(.097,.956),
                   (.07,.933),(.047,.891),(.015,.797)),porcelain,depth=.022)
        panel(face((.109,1.003),(.329,.966),(.263,.949),(.194,.965),
                   (.145,.969)),porcelain,depth=.018)
        panel(face((.07,.933),(.147,.922),(.209,.922),(.263,.949),(.329,.966),
                   (.366,.962),(.297,.817),(.015,.797),(.047,.891)),porcelain,depth=.022)
        panel([(.326,.966,.202),(.464,.925,.149),(.297,.817,.2)],porcelain)
        panel([(.171,.857,.195),(.33,.957,.208),(.371,.938,.21),(.192,.83,.198)],sulphur)
        # Fold the leading edge in at the radiator. A single twisted
        # polygon here can cut back through the white panel on export.
        upper,lower=(.362,.927,.217),(.306,.718,.212)
        panel([(.19,.835,.203),upper,lower,(.256,.645,.204),(.185,.677,.202)],navy)
        panel([upper,(.451,.914,.173),lower],navy)
        graphics((1472,2896,154,154),[(.197,.793,.206),(.296,.801,.215),
                  (.295,.705,.212),(.196,.697,.205)])
        graphics((1640,2898,370,60),face((-.022,.88),(.159,.863),(.159,.832),(-.022,.849)))
    for s in (-1,1):
        for z,y,x in ((-.435,.786,.169),(-.565,.851,.16),(.26,.9,.206)):
            tube((s*(x-.027),y,z),(s*x,y,z),.008,ink,STEEL,7)
            tube((s*x,y,z),(s*(x+.002),y,z),.004,steel,STEEL,6)
    # Continuous textured seat with flatter front and rolled edges.
    seat = 0x28272a if exc else 0x343c55
    cowl([(-.762,.081,.955,.985),(-.675,.109,.922,.993),
          (-.493,.126,.896,.982),(-.338,.122,.874,.972),(-.201,.114,.853,.963),
          (-.097,.099,.882,.961),(.045,.09,.945,.989),(.116,.083,.987,1.017)],seat,HIDE)
    for s in (-1,1):
        curve([(s*x,y,z) for x,y,z in ((.075,.978,-.729),(.1,.973,-.669),
               (.118,.951,-.491),(.115,.936,-.334),(.108,.933,-.199),
               (.093,.936,-.097),(.084,.975,.044))],.0023,tint(seat,1.29),HIDE,4)
    # Tucked plate under the end of the short tail, with twin hinge pins.
    box(0,.935,-1.022,.134,.032,.066,ink,RUBBER,.009)
    box(0,.936,-1.058,.115,.019,.009,0xb61017,GLAZE,.004)
    with group(None,(0,.897,-.988),tilt=-1.227):
        box(0,-.045,0,.179,.104,.007,tyre,RUBBER)
        box(0,-.045,-.004,.172,.095,.002,0xb8b8b2,STEEL)
        tube((-.057,0,0),(.057,0,0),.011,steel,STEEL,9)


def fork(exc):
    shell=orange if exc else porcelain
    leg=orange if exc else navy
    # Inverted tubes, fork guards and upper and lower triple clamps.
    for s in (-1,1):
        p=nose+X*.094*s
        axis=V((0,.9,-.438)).normalized()
        lathe(p,axis,[(-.037,.028),(.043,.029),(.054,.022),(.373,.022)],alloy,CHROME,12)
        lathe(p,axis,[(.334,.031),(.353,.034),(.38,.031),(.66,.031),(.681,.027),
                     (.916,.027),(.927,.028)],nickel,SATIN,12)
        for t,h,r,c in ((.33,.019,.032,tyre),(.377,.01,.032,steel),
                        (.69,.07,.036,gunmetal),(.864,.043,.036,gunmetal),(.918,.011,.029,steel)):
            tube(p+axis*t,p+axis*(t+h),r,c,STEEL,11)
        with group(None,p,tilt=-.453):
            # Leave the back open to reveal the polished stanchion.
            strip([[(r*sin(a),h,r*cos(a)) for a in ((i-4)*.52 for i in range(9))]
                   for h,r in ((-.019,.034),(.046,.036),(.29,.042),(.322,.04))],leg,PAINT,True)
            box(s*.037,.38,-.006,.016,.088,.028,ink,STEEL,.006)
            box(s*.046,.38,-.006,.005,.081,.023,0xf38708,GLAZE)
            box(s*.04,.246,.003,.004,.094,.013,tomato if exc else sulphur,PAINT)
        for h in (.014,.044):
            q=p+axis*h+X*s*.033
            tube(q,q+X*s*.007,.005,alloy,CHROME,6)
    for y,z in ((.999,.427),(1.151,.357)):
        box(0,y,z,.218,.048,.118,graphite_rim,STEEL,.011)
        for s in (-1,1):
            box(s*.058,y+.031,z,.024,.021,.062,steel,STEEL)
    # A thin, raised mudguard with a centre rib and folded lower lips.
    rows=[]
    for z,w,y,h in ((.248,.058,.803,.053),(.353,.093,.891,.065),(.46,.101,.967,.079),
                    (.522,.099,.987,.073),(.63,.097,.988,.05),(.725,.092,.969,.039),
                    (.803,.089,.949,.05),(.865,.08,.91,.028),(.962,.064,.874,.017)):
        rows.append([(x*w,y-k*h,z+.03*(1-abs(x))*(z>.8))
                     for x,k in ((-1,1),(-.95,.49),(-.58,.11),(0,0),(.58,.11),(.95,.49),(1,1))])
    strip(rows,shell,PLASTIC,True)
    strip([[p,(p[0],p[1]-.006,p[2])] for p in rows[-1]],shell,PAINT)
    if not exc:
        # Crown on the shallow bevel at the end of the front mudguard.
        placard((0,.897,.937),.058,.061,(1472,2896,154,154),tilt=-1.227,color=navy)
    # Rising brake line bows above the mask, held by clips at the strut.
    curve([(.066,.434,.623),(.103,.467,.623),(.13,.62,.55),(.12,.79,.495),
           (.129,.922,.478),(.131,1.091,.414),(.14,1.234,.384),(.105,1.306,.326),
           (.044,1.31,.298),(-.078,1.201,.296),(-.218,1.249,.243)],.0055,tyre,RUBBER,5)


def bars(exc):
    # Full-width grips and wraparound hand guards.
    for s in (-1,1):
        curve([(0,1.199,.319),(s*.108,1.199,.319),(s*.162,1.242,.293),
               (s*.223,1.258,.269),(s*.417,1.25,.214)],.014,ink,STEEL,9)
        tube((s*.062,1.137,.342),(s*.062,1.202,.319),.021,steel,STEEL,8)
        box(s*.066,1.199,.314,.048,.051,.056,steel,STEEL,.006)
        a,b=V((s*.282,1.255,.252)),V((s*.415,1.25,.215))
        axis=(b-a).normalized()
        lathe(a,axis,[(0,.029),(.008,.028),(.011,.019),(.117,.017),(.122,.023),
                      (.132,.023),(.136,.019)],tyre,RUBBER,11)
        tube(a-axis*.033,a,.028,graphite_rim,RUBBER,9)
        box(s*.259,1.271,.257,.022,.021,.036,tomato if s<0 else steel,STEEL,.005)
        box(s*.212,1.262,.275,.047,.046,.054,graphite,STEEL,.006)
        curve([(s*.219,1.263,.283),(s*.261,1.26,.322),
               (s*.319,1.255,.321),(s*.401,1.244,.298)],.006,alloy,SATIN,6)
        ball((s*.401,1.244,.298),(.009,.009,.009),steel,STEEL,7,4)
        beam((s*.21,1.24,.27),(s*.244,1.236,.371),.017,.023,ink)
        for j in range(5):
            q=a+axis*(.029+j*.018)
            ring(q,axis,.018,.002,graphite_rim,RUBBER,10,4)
        curve([(s*.194,1.241,.255),(s*.129,1.248,.233),(s*.08,1.18,.238),
               (s*.091,1.109,.296),(s*.086,1.021,.285)],.006,tyre,RUBBER,5)
    plate=orange if exc else porcelain
    panel([(.394,1.276,.169),(.375,1.318,.302),(.315,1.333,.446),
           (.345,1.287,.436),(.389,1.257,.289)],plate)
    panel([(.394,1.276,.169),(.389,1.257,.289),(.345,1.287,.436),
           (.318,1.229,.42),(.379,1.211,.233)],tint(plate,.85))
    # Small tripmeter and handlebar pad.
    with group(None,(0,1.227,.357),tilt=.961):
        box(0,0,0,.117,.068,.035,ink,RUBBER,.007)
        box(0,0,-.019,.096,.043,.005,0xa0ad97,GLAZE)
        placard((0,0,-.022),.093,.041,(1872,2811,155,68),yaw=pi)
    box(0,1.219,.283,.158,.074,.086,graphite_rim if exc else navy,RUBBER,.014)
    placard((0,1.221,.238),.098 if exc else .121,.029 if exc else .022,
            (409,1852,208,74) if exc else (407,1937,321,66),yaw=pi)


def headlight(exc):
    shell=orange if exc else porcelain
    trim=tomato if exc else sulphur
    # Faceted mask with a recessed trapezoidal reflector and running light.
    def lens(stations,paint,finish=PAINT):
        strip([[(-w,y,z-d),(0,y,z),(w,y,z-d)] for y,z,w,d in stations],paint,finish)
    lens([(.973,.53,.069,.021),(1.054,.504,.099,.027),(1.17,.449,.126,.041),
          (1.244,.407,.124,.038),(1.261,.38,.074,.024)],shell)
    panel([(.373,1.242,.124),(.304,1.186,.104),(.399,1.038,.114),
           (.51,.975,.069),(.479,1.064,.099),(.407,1.17,.126)],shell)
    panel([(.51,.975,.07),(.399,1.038,.115),(.407,1.095,.12),(.466,1.107,.11),
           (.522,1.033,.079)],trim)
    # Black weather seal, a scalloped multi-facet reflector and a flat
    # LED bridge. Each horizontal station is narrower at the bottom.
    lens([(.986,.54,.051,.011),(1.022,.53,.065,.016),
          (1.139,.475,.087,.019),(1.152,.469,.074,.016)],graphite_rim,RUBBER)
    lens([(.995,.543,.046,.008),(1.038,.529,.06,.012),
          (1.135,.485,.08,.014),(1.144,.479,.072,.014)],bright,CHROME)
    lens([(1.004,.543,.04,.008),(1.06,.522,.056,.011),
          (1.129,.493,.074,.016)],0x8c9498,LENS)
    for s in (-1,1):
        for j in range(5):
            # The flutes catch different parts of the window as you pass.
            strip([[(s*w*(j+t)*.2,y,z-(j+t)*.002+ridge) for t,ridge in
                    ((0,0),(.52,.004),(1,0))]
                   for y,z,w in ((1.009,.544,.039),(1.061,.524,.058),(1.127,.495,.074))],
                  alloy if j%2 else steel,CHROME)
    with group(None,(0,1.073,.527),tilt=-.402):
        box(0,0,0,.127,.032,.011,graphite_rim,LENS,.004)
        box(0,.01,.006,.117,.006,.005,paper,GLAZE)
        for j in (-1,0,1):
            box(j*.029,-.004,.006,.026,.014,.006,bright,CHROME,.002)
            box(j*.029,-.004,.01,.014,.007,.003,0xdbe1d8,LENS)
        box(0,-.041,-.001,.043,.039,.013,graphite,LENS,.006)
        box(0,-.039,.006,.033,.026,.006,bright,CHROME,.003)
        box(0,-.039,.01,.018,.012,.003,0x69787f,GLAZE,.001)
    for s in (-1,1):
        curve([(s*.046,1.01,.537),(s*.075,1.135,.469),
               (s*.067,1.143,.463),(0,1.144,.482)],.003,paper,GLAZE,5)
        tube((s*.114,1.136,.366),(s*.188,1.136,.369),.012,tyre,RUBBER,7)
        ball((s*.192,1.136,.375),(.036,.017,.019),steel,GLAZE,8,4)
        ball((s*.203,1.136,.386),(.018,.009,.012),0xef7719,GLAZE,7,4)


def build_enduros():
    for exc,x,z,yaw,steer in ((True,7.593,-2.556,-1.826,.187),
                              (False,7.235,-3.295,-1.795,.109)):
        # Steering the front wheel on the lean changes the contact point.
        # Pitch around the axles until both tyres and the foot meet the slab.
        height,pitch=(-.03492,.01397) if exc else (-.03622,.01572)
        with group('EXC500' if exc else 'FE501',(x,height,z),yaw,tilt=pitch,roll=-.082):
            wheel(False,exc)
            transmission(exc)
            powerplant(exc)
            chassis(exc)
            plastics(exc)
            pivot=V((0,1.03,.319))
            with group(None,pivot,yaw=steer):
                with group(None,-pivot):
                    wheel(True,exc)
                    fork(exc)
                    headlight(exc)
                    bars(exc)
