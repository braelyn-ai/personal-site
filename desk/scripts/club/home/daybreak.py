"""Daybreak, an original 33 1/3 RPM side for the workshop.

Run with Python, numpy, scipy, pyloudnorm and soundfile. No source audio.
Aiming for a warm rolling break with a dubby second half. Each bar is
exactly 61,440 samples. The reverb and delay returns wrap over the join.
"""
import sys
import numpy as np
from scipy import signal
import soundfile as sf
import pyloudnorm as pyln

rng = np.random.default_rng(1308)
rand = rng.uniform
rate, step, bars = 44100, 3840, 80
length = step*16*bars
tau = np.pi*2
sine, exp = np.sin, np.exp


def note(key):
    return 440 * 2**((key-69)/12)


def clock(seconds):
    return np.arange(round(seconds*rate))/rate


def filter_band(wave, cutoff, mode='lowpass', order=2):
    sos = signal.butter(order,cutoff,mode,fs=rate,output='sos')
    return signal.sosfilt(sos,wave,axis=0).astype(np.float32)


def noise(t, low, high):
    wave = filter_band(rng.normal(size=len(t)),(low,high),'bandpass')
    return wave / np.std(wave)


def pluck(t, release, attack=.0004):
    return exp(-t/release)*(1-exp(-t/attack))


def smooth(t, attack, release):
    return np.minimum(1,t/attack)*np.minimum(1,(t[-1]-t)/release)


def track():
    return np.zeros((length,2),dtype=np.float32)


def add(out, tick, wave, gain=1., pan=0.):
    start = round(tick*step) % length
    n = min(len(wave),length-start)
    stereo = wave[:,None] if wave.ndim == 1 else wave
    stereo = stereo * (gain * np.sqrt([1.-pan,1.+pan]))
    out[start:start+n] += stereo[:n]
    if n < len(stereo): out[:len(stereo)-n] += stereo[n:]


def room(src, duration, tone, gap):
    t = clock(duration)
    wet = track()
    for i in [0,1]:
        ir = noise(t,320,tone)*exp(-6*t/duration)
        ir[t<gap] = 0
        ir /= np.linalg.norm(ir)
        # Circular convolution without disturbing the dry transient.
        a = np.r_[src[-len(ir):,i], src[:,i]]
        wet[:,i] = signal.oaconvolve(a,ir)[len(ir):len(a)]
    return wet


def kick(key):
    t = clock(.337)
    phase = tau*(key*t + 1.84*(1-exp(-t/.0165))+.216*(1-exp(-t/.0019)))
    shell = sine(phase)+.135*sine(2*phase-.3)*exp(-t/.045)
    body = shell*pluck(t,.092,.00055)*smooth(t,.0001,.222)
    attack = .28*noise(t,2300,8800)*pluck(t,.004)+.27*noise(t,430,2100)*pluck(t,.012)
    return np.tanh(1.86*body+attack)


def snare(base):
    t = clock(.294)
    shell = sine(tau*(base*t+.5*(1-exp(-t/.006)))) * pluck(t,.054)
    shell += .29*sine(tau*(base*1.508*t+.382*(1-exp(-t/.005))))*pluck(t,.029)
    head = .2*noise(t,710,1780)*pluck(t,.045)+.27*noise(t,2470,9000)*pluck(t,.017)
    wires = noise(t,2100,12400)*pluck(t,.056,.002)
    clap = sum(.21*noise(t,935,6600)*pluck(np.maximum(0,t-s),.024)
               for s in (.003,.009,.023))
    return np.tanh(1.61*shell+head+clap+.39*wires)*smooth(t,.0002,.098)


def hat(seconds):
    t = clock(seconds*5)
    bells = sum(sine(2.07*tau*t*hz+2.7*sine(tau*hz*t)) for hz in
                (1211,1736,2107,1621,2397,2821))
    metal = filter_band(bells,5970,'highpass')
    dust = noise(t,5180,14200)+.57*noise(t,8700,15250)
    return (.41*metal+dust)*pluck(t,seconds,.0016)*smooth(t,.0008,seconds)


def roll(out, duck):
    kicks = [kick(key) for key in (48,56,70)]
    back = [snare(f) for f in (190,195,185)]
    ghosts = [filter_band(snare(f),5134) for f in (231,246,199)]
    hats = [hat(d) for d in (.024,.03,.042,.113,.238)]
    ride = hat(.37)
    for bar in range(bars):
        off = bar*16
        drop = bar in (15,39,47,71,79)
        quiet = 40 <= bar < 44 or bar == 79
        soft = bar<8 or 40<=bar<48 or bar>=76
        level = .65 if soft else 1.
        if bar in (0,8,16,32,40,48,64,72):
            add(out,off,ride,.052,-.17)
        if quiet:
            add(out,off+.09,hats[3],.038)
            add(out,off+11.92,ghosts[1],.049)
            continue
        groove = bar%8
        pulse = [(0,.774)]
        if not drop:
            pulse += [(10 if groove not in (2,7) else 9.5,.709)]
            if groove in (1,5): pulse += [(14.08,.32)]
            if groove in (3,7): pulse += [(6,.304)]
            if 48<=bar<72 and groove == 6: pulse += [(3,.382)]
        for t,g in pulse:
            add(out,off+t,kicks[0 if g>.4 else 1],level*g)
            start = round((off+t)*step)
            pump = 1.-g*.953*exp(-clock(.285)/.085)
            m = min(len(pump),length-start)
            duck[start:start+m] = np.minimum(duck[start:start+m],pump[:m])
        for t in (4,12):
            if drop and t==12: continue
            add(out,off+t+.018,back[(bar+(t>>3))%3],.625*level)
            add(out,off+t+.067,ghosts[1],.15*level,.26)
        if groove == 7 or drop:
            fills = [(6.13,.185),(9.05,.311),(10,.219),(11.09,.238),(14.16,.19),(15,.154)]
        elif groove%2:
            fills = [(2.95,.126),(7.13,.163),(8.05,.122),(11.13,.098),(15.13,.182)]
        else:
            fills = [(5.17,.083),(7.1,.169),(9.11,.106),(14.03,.099)]
        for i,(t,g) in enumerate(fills):
            if drop and t>10: continue
            add(out,off+t,ghosts[(bar+i)%3],level*g,rand(-.237,.25))
        for t in range(16):
            if drop and t>=12: break
            late = .053*(t%2)+rand(-.019,.025)
            open_hat = (t==6 or (t==14 and bar%2==1))
            amp = [.031,.023,.058,.02][t%4]
            add(out,off+t+late,hats[3 if open_hat else (t+bar)%3],
                amp*rand(.79,1.08)*level,(-.17 if t%2 else .207))
            if t%2 and not soft:
                add(out,off+t+.114,hats[0],.024,-.36)
            if t%4==0 and 24<=bar<40 or t%4==2 and 56<=bar<72:
                add(out,off+t+.012,ride,.029, .355)
    # A short wood room glues the accents into the shuffles.
    out[:] = np.tanh(out*1.27)
    out += .097*room(out,.326,7460,.006)


# Four two-bar changes. Upper voices are intentionally open.
harmony = [(29,(48,56,63,67)),(25,(48,53,60,63)),(32,(51,55,60,67)),(27,(46,53,58,65))]


def bassline(midi, ticks, weight, to=0):
    t = clock(ticks*step/rate)
    freq = note(midi)
    bend = np.maximum(0.,1-(t[-1]-t)/.133)**1.56
    phase = tau*np.cumsum(freq*(1+bend*(2**(to/12)-1)))/rate
    phase += .125*sine(t*4.63)
    low = np.tanh(1.42*(sine(phase)+.073*sine(2*phase)))
    # Wide, detuned overtones sit above a mono fundamental.
    def edge(side):
        flutter = side*2.85*t+.08*sine(t*5.7)
        air = .075 + weight*(.467+.32*sine(t*6.86-.43))
        reese = sum(sine(phase*h+flutter*h)*exp(-h*(.54-.37*air))/h**.52 for h in range(2,13))
        rasp = np.tanh(reese*1.9)
        return low+.35*weight*rasp+.105*sine(phase*3.+flutter*1.08)
    return np.column_stack((edge(-1),edge(1)))*smooth(t,.019,.075)[:,None]


def subs():
    out = track()
    for i in range(bars):
        if 39<=i<44 or i>=78: continue
        key = harmony[(i//2)%4][0]
        strong = 16<=i<40 or 48<=i<72
        gain = .461 if strong else .235
        if i%2==0:
            line = [(0,9.85,0,0),(10,4.35,0,0),(14.53,1.44,12,-5)]
        elif i%8==7:
            line = [(.0,5.62,0,0),(6,2.4,7,0),(9.5,2.4,5,0),(12,3,2,0)]
        elif i%4==1:
            line = [(0,4.44,0,0),(5.87,2.06,12,0),(8.01,5.3,0,-2),(14,1.91,-2,0)]
        else:
            line = [(0,5.83,0,0),(6,3.8,7,-7),(10,5.97,0,0)]
        if not strong: line = [(0,13 if i%2 else 15.95,0,0)]
        if i in (15,47,71): line = [(0,7,0,-5)]
        for start,count,delta,glide in line:
            add(out,16*i+start,bassline(key+delta,count,rand(.67,1.) if strong else .24,glide),gain)
    return filter_band(out,23,'highpass')


def keys(key, sec, soft=False):
    # Tine with a struck reed overtone that drops away after the onset.
    t = clock(sec)
    phase = tau*t*note(key) + .061*sine(t*13.4)
    partial = sine(3.008*phase+ .27*sine(phase*6.92))
    hit = sine(phase+partial*exp(-t/.053)*(.52 if soft else 1.37))
    hit += .14*sine(phase*1.998+.2)*exp(-t/.32)
    return hit*pluck(t,.37 if soft else .48,.007)*smooth(t,.001,.198)


def clouds(key):
    t = clock(4.14)
    freq = note(key)
    speed = rand(.97,2.4)
    env = (.77+.19*sine(speed*t)+.06*sine(6.7*t))*smooth(t,.627,1.04)
    def thread():
        hz = freq*rand(.996,1.004)
        phase = tau*hz*t+rand(0,tau)+.27*sine(speed*t+rand(0,tau))
        return sine(phase)+.27*sine(2*phase+.54)+.22*sine(3*phase)+.053*sine(5*phase)
    both = thread()*.72
    return np.column_stack([env*(both+.49*thread()+.36*thread()) for _ in range(2)])


def arrange():
    pad, piano = track(), track()
    for block in range(bars//2):
        root, voices = harmony[block%4]
        take = (block//4)%4
        at = block*32
        bright = block in range(20,24) or block<4 or block>=36
        if block%4==3 and take%2: voices = (46,53,60,67)
        for i,k in enumerate(voices):
            add(pad,at-2,clouds(k),(.048 if bright else .031)*.91**i,pan=rand(-.27,.27))
        for tick,amp in [(0,.104),(7.13,.052),(18,.068),(26.07,.049)]:
            if tick==7.13 and not bright or tick==18 and block%2: continue
            if block in (19,23,35,39) and tick>12: continue
            for i,k in enumerate(voices):
                add(piano,at+tick+.111*i,keys(k,1.28,True),amp*.91**i,pan=(i-1.6)*.19)
        # A two-bar motif answered by a different register each phrase.
        if take in (1,3) or block in (20,21,22):
            phrase = [
                [(2,72),(5,75),(9,79),(18,72),(24,68)],
                [(2,68),(9,67),(14,63),(18,65),(29,60)],
                [(2,63),(3,67),(9,70),(21,72),(26,75)],
                [(2,77),(9,75),(14,70),(18,67),(22,65)]][block%4]
            for i,(tk,midi) in enumerate(phrase):
                if take==3 and i%2: midi-=12
                if block%4==3 and block//4%2 and tk>14: continue
                add(piano,at+tk,keys(midi,1.32),rand(.093,.155),rand(-.44,.44))
        # Tails of a cymbal reversed into each new section.
        if block in (3,7,11,15,19,23,27,31,35,39):
            swell = hat(.558)[::-1]
            add(pad,at+32-len(swell)/step,swell,.059,.212)
    pad = filter_band(pad,123,'highpass')
    piano = filter_band(piano,112,'highpass')
    smear = filter_band(piano,(385,3700),'bandpass')
    for j in range(1,5):
        piano += np.roll(smear[:,::(-1)**j],step*3*j,axis=0)*.46**j
    pad += room(pad,3.8,7960,.032)*.377
    piano += room(piano,2.46,5070,.031)*.241
    return pad+piano


def surface():
    out = track()
    for i in range(2):
        out[:,i] = .00115*noise(out,450,6470)
    # A few small impulses repeat once per revolution, the rest are dust.
    for i in range(573):
        t = clock(rand(.0015,.0085))
        tick = noise(t,1030,13340)*exp(-t/.001)
        add(out,rand(0,bars*16),tick,rand(.0021,.021),rand(-.46,.46))
    pulse = noise(clock(.011),910,4550)*exp(-clock(.011)/.0017)
    for i in range(int(length/rate/1.8)):
        add(out,(.94+1.8*i)*rate/step,pulse,rand(.007,.012),-.19)
    return out


if __name__ == '__main__':
    drums, duck = track(), np.ones(length,dtype=np.float32)
    roll(drums,duck)
    other = subs()+arrange()
    audio = drums + other*duck[:,None] + surface()
    audio += .585*filter_band(audio,(619,5980),'bandpass')
    audio = .84*np.tanh(filter_band(audio,28,'highpass')*1.227)
    meter = pyln.Meter(rate)
    gain = min(.891/np.max(np.abs(audio)),10**((-13-meter.integrated_loudness(audio))/20))
    audio *= gain
    print('Duration, LUFS, sample peak', length/rate, meter.integrated_loudness(audio), np.max(np.abs(audio)))
    sf.write(sys.argv[1], audio, rate, subtype='PCM_24')
