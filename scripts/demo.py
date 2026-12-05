"""Render original demo loops with NumPy and FFmpeg."""
import subprocess
import numpy as np
from pathlib import Path

output = Path(__file__).resolve().parents[1] / 'public' / 'media'
output.mkdir(parents=True, exist_ok=True)
rate = 22050
for seed, name in enumerate(('vice','coast','wave','beat','tropical','talk','rock','after')):
    rng = np.random.default_rng(seed)
    t = np.arange(rate * 48) / rate
    beat = t * (2 + seed / 20)
    step = np.floor(beat).astype(int)
    phase = beat % 1
    notes = np.array([45, 45, 48, 45, 41, 41, 43, 43]) + seed % 3
    root = 440 * 2 ** ((notes[(step // 4) % len(notes)] - 69) / 12)
    bass = np.sin(2 * np.pi * np.cumsum(root) / rate)
    beat_time = phase / (2 + seed / 20)
    kick = np.sin(2*np.pi*(48*beat_time + 2*(1-np.exp(-beat_time*48)))) * np.exp(-phase*14)
    hat = rng.normal(0, 1, len(t)) * np.exp(-(beat * 2 % 1)*22)
    arp = np.array([0, 7, 12, 15, 12, 7, 3, 7])[(beat*2).astype(int)%8]
    lead_phase = 2 * np.pi * np.cumsum(root * 2 ** ((arp + 12) / 12)) / rate
    lead=(np.sin(lead_phase)+.27*np.sin(lead_phase*2)) * np.exp(-(beat*2%1)*3.5)
    bed = .055 * (np.sin(2*np.pi*np.cumsum(root*2)/rate)+np.sin(2*np.pi*np.cumsum(root*3)/rate))
    signal=.34*kick + .23*bass*(1-np.exp(-phase*10))*np.exp(-phase*1.2) + .065*hat + .11*lead + bed
    signal *= np.minimum(1,np.minimum(t,48-t)*12)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','-','-b:a','80k',str(output/(name+'.mp3'))],input=signal.astype('<f4').tobytes(),check=True)

stations = {
    'vice': 'Vice City F M',
    'wave': 'Wave one oh three',
    'beat': 'The Beat',
    'tropical': 'Tropical ninety eight point nine',
    'talk': 'East Coast Talk',
    'rock': 'Rock Leonida',
    'after': 'After Hours',
}
for name, station in stations.items():
    subprocess.run([
        'ffmpeg', '-loglevel','error','-y',
        '-i', str(output / (name + '.mp3')),
        '-f','lavfi','-i',f"flite=text=You're tuned to {station}. Keep driving.:voice=rms",
        '-filter_complex',
        '[0:a]atrim=duration=6,volume=0.25,afade=t=out:st=5:d=1[bed];'
        '[1:a]adelay=360,volume=0.85[voice];'
        '[bed][voice]amix=inputs=2:duration=first:normalize=0',
        '-ar',str(rate),'-b:a','64k',str(output / ('ident-' + name + '.mp3'))
    ], check=True)
