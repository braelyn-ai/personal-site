"""Wide-baffle studio monitors, component rack and a separate server cabinet."""
from mesh import *

teal, navy, ivory, orange, carbon = 0x145a50, 0x162742, 0xffe6b9, 0xe94e1c, 0x313336
centrex, centrez = -8.938, -3.18


def monitor():
    for s in (-1,1):
        for t in (-1,1):
            box(s*.194,.101,t*.162,.054,.202,.054,graphite,STEEL,.008)
    box(0,.044,0,.526,.036,.461,tyre,STEEL,.01)
    box(0,.697,0,.562,1.023,.49,0x874624,TIMBER,.014)
    box(0,.699,.244,.513,.971,.037,0x223342,PAINT,.009)
    # Fifteen inch paper woofer with surround, dust cap and mounting bolts.
    lathe((0,.499,.262),Z,[(0,.214),(.006,.214),(.011,.207),(.012,.19),(.03,.176),
          (.028,.167),(.023,.16),(.011,.067),(.028,.062),(.044,.045),(.049,.019)],ink,RUBBER,36)
    lathe((0,.499,.262),Z,[(.012,.059),(.026,.159),(.029,.165)],0xe4ddca,FABRIC,32,False)
    ring((0,.499,.275),Z,.202,.005,steel,CHROME,32,6)
    ball((0,.499,.281),(.071,.071,.044),tyre,RUBBER,20,7)
    for i in range(10):
        a=tau*i/10
        x,y = .196*sin(a),.499+.196*cos(a)
        tube((x,y,.273),(x,y,.281),.006,steel,CHROME,6)
    # Horn throat and two reflex ports.
    box(0,.97,.266,.409,.235,.025,ink,STEEL,.006)
    recess = [[(-w,.972-h,z),(w,.972-h,z),(w,.972+h,z),(-w,.972+h,z),(-w,.972-h,z)]
              for w,h,z in ((.049,.042,.28),(.083,.059,.289),(.187,.092,.331),(.195,.1,.325),(.196,.104,.276))]
    strip(recess,0x98562b,PAINT)
    box(0,.969,.28,.109,.081,.009,ink)
    for j in range(4): box(0,.912+.039*j,.316,.311,.006,.02,tyre,STEEL)
    for side in (-1,1):
        tube((.176*side,.763,.26),(.176*side,.763,.286),.051,graphite,STEEL,22)
        tube((.176*side,.763,.28),(.176*side,.763,.29),.045,ink,MATTE,22)
    tube((0,.781,.26),(0,.781,.28),.062,brass,CHROME,20)
    ring((0,.781,.28),Z,.046,.006,ink,STEEL,22)
    ball((0,.781,.286),(.026,.026,.014),tint(brass,1.18),CHROME)
    box(-.176,1.141,.267,.091,.031,.009,0xff5811,PAINT)
    for x in (-.032,.029,.087):
        tube((x,1.137,.262),(x,1.137,.279),.016,alloy,CHROME,12)


def direct_drive():
    with group('Turntable',(-.203,.741,.06)):
        for x in (-.19,.19):
            for z in (-.14,.14):
                tube((x,0,z),(x,.028,z),.027,tyre,RUBBER)
        box(0,.051,0,.47,.061,.387,ink,PAINT,.009)
        box(0,.082,0,.463,.021,.38,alloy,STEEL,.003)
        box(-.176,.095,.154,.059,.009,.038,steel,CHROME,.003)
        tube((-.204,.093,.092),(-.204,.126,.092),.019,ink,STEEL,14)
        ball((-.187,.114,.092),(.006,.006,.006),0xff3316,LED)
        for i in range(2):
            box(-.111+i*.031,.096,.155,.026,.006,.019,iron,STEEL)
            box(-.111+i*.031,.1,.155,.011,.002,.003,0x6ab7ea if i==0 else steel,LED)
        box(.197,.094,.049,.004,.002,.16,ink)
        box(.197,.1,.041,.036,.013,.012,graphite,PAINT,.002)
        for i in range(17):
            box(.205,.094,.046+.009*i-.069,.007,.002,.001,graphite)
        # Tonearm, counterweight and headshell.
        lathe((.143,.093,-.104),Y,[(0,.039),(.009,.039),(.026,.021),(.054,.021)],graphite,STEEL,20)
        tube((.128,.148,-.094),(.162,.148,-.159),.016,steel,CHROME,16)
        curve([(.147,.15,-.115),(.114,.155,-.027),(.129,.151,.03),(.11,.141,.077),
               (.065,.136,.099)],.004,bright,CHROME,8)
        with group(None,(.062,.137,.099),-.623):
            box(0,0,0,.02,.012,.033,tyre,RUBBER,.002)
            box(-.004,-.009,.008,.01,.01,.023,orange,PAINT)
            tube((-.004,-.013,.009),(-.004,-.02,.009),.001,steel)
    with group('Platter',(-.249,.833,.054)):
        lathe(origin,Y,[(0,.153),(.004,.164),(.023,.164),(.024,.158)],steel,CHROME,48)
        for j in range(3):
            ring((0,.006+j*.006,0),Y,.164,.0014,graphite,STEEL,44,4)
        tube((0,.024,0),(0,.031,0),.153,tyre,RUBBER,48)
        tube((0,.031,0),(0,.034,0),.15,0x131318,RECORD,48)
        tube((0,.034,0),(0,.035,0),.047,0xdb5568,MATTE,32)
        placard((0,.036,0),.092,.092,(1350,802,220,220),tilt=-pi/2)
        tube((0,.032,0),(0,.05,0),.004,alloy,CHROME,10)


def stereo():
    with group('Console',(centrex,0,centrez),pi/2):
        for s in (-1,1):
            with group(None,(s*1.442,0,.167),-s*.139):
                monitor()
            for j in (-1,1):
                beam((s*.931,0,.169*j),(s*.88,.182,.142*j),.052,.049,walnut,TIMBER)
            box(s*1.026,.445,0,.046,.55,.497,walnut,TIMBER)
            box(s*.36,.445,0,.032,.55,.497,walnut,TIMBER)
        box(0,.71,0,2.1,.062,.56,oak,TIMBER,.007)
        box(0,.174,0,2.1,.057,.509,walnut,TIMBER,.007)
        box(0,.426,-.233,2,.511,.022,0x29170d,TIMBER)
        box(0,.439,.015,.706,.031,.473,oak,TIMBER)
        for j in range(2):
            y = .317+j*.254
            box(0,y,.041,.658,.196,.413,tyre,STEEL,.008)
            box(0,y,.247,.665,.193,.018,alloy if j else ink,STEEL,.005)
            if j:
                for s in (-1,1):
                    box(.081*s,y+.039,.261,.137,.071,.012,ink)
                    box(.081*s,y+.039,.268,.124,.056,.003,amber,BULB)
                    for i in range(12):
                        box(.081*s+(i-5.5)*.009,y+.056,.27,.001,.012,.001,iron)
                    with group(None,(.081*s,y+.033,.272),roll=-.3*s):
                        box(0,0,0,.002,.042,.002,red)
                    tube((.246*s,y,.25),(.246*s,y,.309),.048,steel,CHROME,22)
                    box(.246*s,y+.032,.311,.002,.016,.005,ink)
            else:
                box(-.074,y+.019,.259,.412,.082,.026,graphite,GLAZE)
                for i in range(17):
                    box((i-8)*.02-.074,y+.025,.274,.001,.041,.002,0xb4e3ce,BULB)
                box(.041,y+.016,.274,.003,.065,.003,red,LED)
                tube((.227,y,.25),(.227,y,.313),.056,alloy,CHROME,18)
            for i in range(6):
                tube(((i-2.5)*.052,y-.051,.25),((i-2.5)*.052,y-.051,.28),.014,steel,STEEL)
        for s in (-1,1):
            p = .978
            while p>.424:
                depth = uniform(.008,.028)
                box(s*p,.409,uniform(-.043,.031),depth-.001,.411,.421,
                    choose((ink,teal,walnut,ink,navy,ink,ivory,red,carbon,bright)),FABRIC)
                box(s*p,.56,.241,depth*.7,.044,.001,choose((ink,ivory,red)))
                p -= depth
        direct_drive()
        # Now spinning. The second jacket rests flat on the stack to the
        # right so both records are easy to pick from above the console.
        with group('ColdEarth',(.33,.953,.003),yaw=-.09,tilt=-.212):
            box(0,0,0,.353,.353,.014,0xdb5568,MATTE,.003)
            placard((0,0,.008),.349,.349,(1472,2080,552,552))
            for s in (-1,1):
                curve([(.101*s,-.152,.031),(.101*s,-.191,.031),(.101*s,-.216,-.131),
                       (.101*s,.029,-.035)],.005,brass,CHROME)
        for j in range(3):
            with group(None,(.776,.75+.018*j,.017),yaw=(.046,-.024,.091)[j]):
                box(0,0,0,.334,.018,.334,choose((ivory,red,ink)),FABRIC,.002)
                box(0,0,.167,.311,.008,.001,paper)
        with group('MoonPalace',(.771,.802,.028),yaw=-.116,tilt=-pi/2):
            box(0,0,0,.336,.336,.014,navy,MATTE,.003)
            placard((0,0,.008),.332,.332,(660,782,640,640))
        # Walnut acoustic slats and three large framed prints.
        for j in range(39):
            box((j-19)*.096,1.67,-.423,.05,3.34,.075,walnut,TIMBER,.006)
        for j in range(3):
            with group(None,((j-1)*.722-.175,2.058,-.36)):
                box(0,0,0,.623,.82,.046,ink,STEEL,.006)
                box(0,0,.024,.597,.794,.008,paper)
                placard((0,0,.03),.525,.69,(1754,598+j*356,268,345))


def rack():
    with group('Rack',(-8.535,0,-.736),1.892):
        box(0,1.031,0,.657,2.046,.831,0x151b1b,STEEL,.013)
        for s in (-1,1):
            box(s*.313,1.037,.434,.048,2.05,.069,ink,STEEL,.007)
            box(0,1.022+.996*s,.424,.637,.048,.077,ink,STEEL)
            for j in range(18):
                box(s*.331,.406+j*.072,0,.005,.028,.525,tyre,STEEL)
        for i in range(17):
            y = .145+i*.108
            box(0,y,.426,.556,.096,.057,0x2d2e31 if i%4 else graphite,STEEL,.007)
            if i>=13:
                for n in range(12):
                    x = (n-5.5)*.04
                    box(x,y,.457,.035,.038,.024,alloy,STEEL)
                    box(x,y,.471,.026,.023,.02,ink)
                    box(x,y+.031,.462,.009,.006,.008,choose((0x8af359,ink,0x8af359,0xffba39)),LED)
                    if i%2==1 and n%4!=3:
                        curve([(x,y,.476),(x,y,.55),(x+.019,y-.069,.575),(x+.04,y-.107,.549),
                               (x+.04,y-.107,.48)],.006,choose((0x16478a,0xe9ac1c,0x1862af)),RUBBER)
            else:
                for x in (-.151,-.053,.045,.143):
                    box(x,y,.46,.089,.073,.021,tyre,STEEL,.003)
                    for j in range(4):
                        box(x+.004,y+.012*j-.018,.472,.06,.003,.003,ink)
                    box(x-.036,y,.472,.005,.037,.006,graphite)
            for j in range(2):
                tube((.228,y+j*.024-.008,.452),(.228,y+j*.024-.008,.467),.007,
                     choose((0x41c7db,0x82ff65,0x81d448,0x4ca3fa)),LED,8)
        box(0,1.972,.433,.543,.089,.057,iron,STEEL)
        box(0,1.975,.466,.177,.034,.018,0x41819a,LED)
        for x in (-.164,.164):
            tube((x,2.062,-.134),(x,2.066,-.134),.119,iron)
            for i in range(8):
                box(x,2.071,-.22+i*.021,.146,.006,.005,ink)
        for i in range(6):
            curve([(-.049+i*.014,1.931,-.394),(-.089+i*.023,2.223,-.408),(-.119+i*.012,2.44,-.632),
                   (-.088+i*.014,2.59,-.661),(-.039+i*.014,3.77,-.659)],.009,ink,STEEL,5)


def build_audio():
    stereo()
    rack()
