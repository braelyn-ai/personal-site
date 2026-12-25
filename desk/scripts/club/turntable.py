"""Shared Audio-Technica AT-LP140XP, in mm from the rear left of the top plate.

X points right and Z towards the operator. Keep positions in sync with
dev/src/club/decks.ts. The home platter lives in its own moving group.
"""
from math import cos, sin, tau

black = 0x191a1d
rubber = 0x101115
gun = 0x41444b
steel = 0x868790
bright = 0xc6c7cb
blue = 0x249bff
amber = 0xff4924


def player(box, tube, drop=59, slider=0, fixed_arm=True):
    def post(x, z, y, h, r, color, n=16, r2=None, led=False):
        tube((x,y,z),(x,y+h,z),r,color,n,r2,led)

    # Dampers and cast plinth with a stepped lip and hinge points.
    for x in (41,411):
        for z in (38,314):
            post(x,z,-drop,13,28,rubber,20,25)
            post(x,z,12-drop,8,24,gun,20)
    box(226,-(drop-5)*.5,176,440,drop-31,338,rubber)
    box(226,-14,176,452,11,352,gun)
    box(226,-6,176,450,9,350,black)
    box(226,-1,176,448,2,348,gun,plate=True)
    for x in (94,358):
        box(x,-7,-4,36,19,10,black)
        tube((x-13,1,-7),(x+13,1,-7),4,steel,10)
    # Recessed 45 adapter and a storage socket for a spare headshell.
    post(37,36,0,1.3,22,rubber,24)
    post(37,36,1,6,19,bright,24,17)
    post(37,36,7,.6,4,rubber)
    post(317,29,0,3,6,steel)
    post(317,29,3,.6,4,black)
    # Power dial, projecting strobe and circular start/stop.
    post(27,280,0,7,15,black,20)
    post(27,280,7,7,14,amber,20,13,True)
    post(27,280,14,6,15,black,20)
    post(27,280,20,1,13,gun,20)
    box(18,21.5,279,6,1,1.4,bright)
    post(29,324,0,1.4,18.3,rubber,28)
    post(29,324,1,4,17,steel,28,16)
    post(29,324,5,.9,15.5,bright,28)
    for j in range(3):
        box(29,6,321+j*2.7,(10,6,11)[j],.4,.74,black)
    # Speed and pitch range selectors.
    for pair in (85,414):
        box(pair,1,335,50,2,12,rubber)
        for offset in (-12,12):
            x=pair+offset
            box(x,3.8,335,22.4,4.7,9.7,steel)
            box(x,6.3,335,21.5,.75,9.1,bright)
            box(x,6.94,335,7.8,.72,2,blue if offset<0 else gun,led=offset<0)
    # Target lamp and spring-loaded switch.
    post(260,334,0,3,8,black)
    post(260,334,3,34,6.8,bright)
    post(260,334,37,2,6,gun)
    tube((260,31,328),(260,31,326.3),3,0xffedc3,12,None,True)
    post(275,334,0,6,5.6,steel)
    # Pitch slider inset in a removable silver surround.
    box(413,1,258,21,2.4,124,steel)
    box(413,2.45,258,4,.9,119,black)
    box(413,6.5,258+slider,23,9,9,black)
    box(413,11,258+slider,23,.9,1.7,bright)
    for x,z in [(413,181),(378,302)]:
        post(x,z,0,2,9,rubber)
        post(x,z,2,4,7.4,bright,16,6.8)
        post(x,z,6,1,1.83,blue if x==378 else gun,10,led=x==378)
    # Height-adjustable base and lock, pivot, anti-skate and cueing lever.
    for y,h,r,col in ((0,6,49,black),(6,3,48,steel),(9,6,48,gun),(15,4,45,black),
                      (19,3,36,steel),(22,18,17,gun),(40,16,13,bright)):
        post(385,94,y,h,r,col,28)
    for i in range(16):
        a=i*tau/16
        post(385+40*cos(a),94+40*sin(a),19,.8,1.17,bright,8)
    post(420,98,19,11,10,black)
    post(420,98,30,1,8.5,gun)
    box(417,31,98,6,.86,1,bright)
    tube((398,34,121),(406,44,143),1.6,bright,8)
    tube((406,44,143),(409,47,151),2.7,black,10)
    post(384,163,0,38,5.4,black)
    box(384,40,163,19,4,6,black)
    for x in (376,392):
        box(x,46,163,3,11,5,black)
    for x in (364,406):
        box(x,40,94,6,39,12,gun)
    tube((360,53,94),(410,53,94),6,steel,16)
    tube((369,53,94),(401,53,94),10,black,16)
    post(385,94,62,2,6,gun)
    if fixed_arm:
        tonearm(tube)


def tonearm(tube):
    # The first bend clears the platter, the second makes the cartridge
    # tangent to the groove. The stylus meets the record at y = 28 mm.
    axis=(.5914,-.8064)
    def rear(s):
        return (385+s*axis[0],53,94+s*axis[1])
    tube(rear(0),rear(61),6,steel,12)
    for a,b,r,col in ((22,28,15,black),(28,31,16,bright),(31,48,16,gun),
                      (48,50,16,bright),(50,56,15,gun)):
        tube(rear(a),rear(b),r,col,20)
    pipe=[(385,53,94),(308.7,50,198),(305,50,205.3),(304.3,50,213.4),
          (304.4,49,226.7),(301.9,49,233.3),(297.5,48,239.5),(279.9,46,254.1),(268.7,45,262.8)]
    for a,b in zip(pipe,pipe[1:]):
        tube(a,b,4.15,bright,12)
    tube(pipe[-3],pipe[-2],6.1,black,14)
    tube((286.1,47,249.3),(281.1,46,253.3),6.6,steel,14)
    # Bayonet collar, finger lift, headshell, AT-XP series cartridge.
    tube((277.3,46,256.6),(250.4,44,276.2),9,black,8)
    tube((274.9,47,267.3),(286.4,55,280.1),2.1,black,8)
    tube((286.4,55,280.1),(291,56,278),2.25,steel,8)
    for x,y,z in [(266.4,52,273.6),(258.5,52,262.6)]:
        tube((x,y,z),(x,y+1.9,z),1.8,bright,8)
    tube((272.5,37,259.6),(251.6,35,275.4),5.6,0x293853,8)
    tube((259.9,34,270.1),(251.4,33,276.4),4.45,0x497cbe,8)
    tube((255,31,274.1),(252.4,27.8,276.6),.67,bright,8)
    # Four short cartridge leads loop back into the headshell.
    for i,colour in enumerate((0xc94730,0x346abe,0xe3e0cb,0x228a65)):
        h=i-1.5
        a=(269+h,36,260+1.5*h)
        b=(273+h,34,256+1.5*h)
        c=(277+h,37,254+1.5*h)
        tube(a,b,.65,colour,6)
        tube(b,c,.65,colour,6)
    # Knurled index and a white sight mark on the counterweight collar.
    for s in (33,36,39,42,45):
        tube(rear(s),rear(s+1),16.38,black,20)
    tube((404,69,69),(409,69,62),.82,bright,6)


def record(tube, label):
    def layer(y, h, r, color, top=None, n=72):
        tube((180,y,176),(180,y+h,176),r,color,n,top)
    layer(0,4,167,rubber)
    layer(4,2,165,steel,164)
    layer(6,13,164,gun,160)
    layer(19,1.7,160,bright,159)
    layer(20.7,2,159,black,153)
    layer(22.7,3,153,rubber)
    if label is not None:
        vinyl(tube,label)
    layer(25.6,11.4,3.62,bright,3.47,12)
    layer(37,1,3.47,bright,2.46,12)


def vinyl(tube,label):
    tube((180,25.7,176),(180,28,176),150,0x101115,72)
    tube((180,28,176),(180,29,176),49,label,48)
