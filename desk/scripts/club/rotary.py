"""Render the RX-7's starter and ported two-rotor idle, including tacho data.

Run python scripts/club/rotary.py from desk/ with numpy, scipy and ffmpeg.
The event train, intake, exhaust, starter and reflections are all synthesized.
"""
import json
from pathlib import Path
import subprocess

import numpy as np
from scipy.signal import butter, sosfilt, lfilter

assets = Path(__file__).resolve().parents[2] / 'dev/src/club/assets'
rate = 44100
start, loop = 2.4, 12
end = start + loop
t = np.arange(round(rate*(end+.1))) / rate
rng = np.random.default_rng(13308)


def band(data, lo, hi):
    return sosfilt(butter(2, (lo, hi), btype='bandpass', fs=rate, output='sos'), data)


def smooth(time, a, b):
    x = np.clip((time-a)/(b-a), 0, 1)
    return x*x*(3-2*x)


def delay(data, seconds):
    offset = round(seconds*rate)
    return np.pad(data[:-offset], (offset, 0))


def phase(hz):
    return 2*np.pi*np.cumsum(hz)/rate


# The uneven idle comes from packets of strong and missed ignitions. The
# pulses speed up after a packet clears, then slow again under compression.
a = 2*np.pi*(t-start)/loop
beat = 43*a+.73*np.sin(3*a)+.46*np.sin(7*a+.9)+.25*np.sin(11*a+.5)
strength = np.exp(1.71*(np.cos(beat)-1))
lump = 1275+114*np.sin(beat-.55)+28*np.sin(beat*2-.6)+64*np.sin(a*2)+42*np.cos(a*5)
crank = smooth(t,.025,.095)*(222+21*np.sin(62*t))
rpm = crank+(lump-crank)*smooth(t,.186,.436)
rpm += 890*np.exp(-((t-.532)/.279)**2)*smooth(t,.167,.416)
rpm += 147*np.exp(-((t-1.026)/.22)**2)
shaft = phase(rpm/60)
noise = rng.standard_normal(len(t))

# Each rotor contributes once per eccentric-shaft revolution, 180 degrees
# apart. Vary pulse shape, port timing, pressure and burn independently.
stream, intake = np.zeros_like(t), np.zeros_like(t)
for i,n in enumerate(np.flatnonzero(np.diff(np.floor(shaft/np.pi)))):
    n += rng.integers(0,55)
    if n<rate*.178 or n+int(.03*rate)>=len(t):
        continue
    push = max(strength[n],1-smooth(t[n],.49,1.1))
    burn = (.112+.96*push)*rng.uniform(.8,1.15)*(1 if i%2 else .86)
    if rng.random()>.62+push:
        burn *= .22
    span = slice(n,n+int(.024*rate))
    u = t[:span.stop-n]*rng.uniform(.94,1.09)
    p = (1-np.exp(-u*3900))*np.exp(-u*(450-145*push))
    pop = p*(1-2.6*np.exp(-((u-.0033)/.00159)**2))
    stream[span] += burn*(pop+.405*noise[span]*p)
    intake[span] += (.045+.66*burn)*np.exp(-u*175)*noise[span]

# Collector and silencers. Inverted returns at the open end hollow out
# the mids. The two paths have slightly different acoustic lengths.
exhaust = stream-.4*delay(stream,.00306)+.18*delay(stream,.0063)
tail = exhaust-.54*delay(exhaust,.01179)-.29*delay(exhaust,.0127)
tail += .38*delay(exhaust,.0237)+.21*delay(exhaust,.0249)
block = band(tail,59,162)+.47*band(tail,175,309)+.37*band(tail,320,1540)
block = np.tanh(block*2.9)
body = .52*band(block,44,154)+.369*band(block,146,648)+.22*band(block,626,2687)
rasp = .87*band(intake,325,900)+.46*band(intake,1010,2960)+.16*band(intake,2800,5700)
tick = .011*np.sin(shaft*12.0+.51*np.sin(shaft*2))+.008*np.sin(shaft*8.0)
tick += .008*np.sin(shaft*4.0+.71*np.sin(shaft))
running = body+.62*rasp+tick*smooth(t,.23,.47)
running += .046*band(noise,148,3157)*smooth(t,.21,.56)
running += .092*delay(running,.013)+.08*delay(running,.049)-.076*delay(running,.025)
# Quick clack of the solenoid and the whirr of the starter disengaging.
motor = phase(251+90*smooth(t,.053,.085)+31*np.sin(87*t)+97*smooth(t,.17,.289))
whirr = (.024*np.sin(motor)+.016*np.sin(2*motor)+.122*band(noise,310,3400))
running += whirr*(.77+.38*np.sin(87*t))*smooth(t,.028,.051)*(1-smooth(t,.194,.319))
for at,amp in ((.018,1.),(.034,.32),(.234,.47)):
    pulse = np.exp(-np.maximum(t-at,0)*133)*(t>at)*amp
    running += pulse*(.33*band(noise,317,5126)+.123*np.sin(1085*t))

# A short overlap at a trough gives continuous pressure and derivative
# at the seam. Keep some audio either side for lossy decoder padding.
samples = np.tanh(1.61*band(running,38,6900))
period = rate*loop
cross = smooth(t,end-.194,end-.062)
samples = samples*(1-cross)+np.roll(samples,period)*cross
samples *= .85/np.abs(samples).max()
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','f32le',
                '-ar',str(rate),'-ac','1','-i','-','-b:a','112k','-c:a','libmp3lame',
                '-map_metadata','-1',str(assets/'rotary.mp3')],input=samples.astype('<f4').tobytes(),check=True)
# Dampen the readout as a mechanical needle would, then sample at 25 Hz.
k = 1-np.exp(-1/(.045*rate))
needle = lfilter([k],[1,k-1],rpm)
table = np.rint(needle[:int(end*rate):rate//25]).astype(int).tolist()
(assets/'rotary.json').write_text(json.dumps(dict(start=start,end=end,hz=25,rpm=table),
                                           separators=(',',':'))+'\n')
