"""film.py <level> <name> <poster second> <crf> : steps the clock, takes every frame, and makes a small looping clip."""
import sys, base64, subprocess, time
from pathlib import Path
from playwright.sync_api import sync_playwright
lv, name, at, crf = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4]; t0 = time.time()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files']); g = b.new_page(); g.on('pageerror', lambda e: print('ERR', str(e)[:300]))
    g.goto((Path(__file__).parent / 'film.html').resolve().as_uri()); g.add_script_tag(url=f'js/{lv}.js'); g.evaluate("()=>Promise.all(['Limelight','Bowlby','Dela','Chango','Gochi'].map(f=>document.fonts.load('40px '+f)))")
    w, h, ln, fps = g.evaluate("(lv)=>{const L=eval(lv);window.L=L;window.c=document.createElement('canvas');c.width=L.w;c.height=L.h;window.x=c.getContext('2d');L.init&&L.init();return [L.w,L.h,L.len,L.fps]}", lv)
    n = round(ln * fps); pw = 1280; ph = round(pw * h / w / 2) * 2; flags = 'neighbor' if w < 700 else 'lanczos'
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(fps), '-c:v', 'png' if w < 700 else 'mjpeg', '-i', '-', '-vf', f'scale={pw}:{ph}:flags={flags}', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', crf, '-tune', 'animation', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', f'clips/{name}.mp4'], stdin=subprocess.PIPE)
    kind = 'image/png' if w < 700 else 'image/jpeg'
    for i in range(0, n, 12):
        for d in g.evaluate("([a,b,fps,k])=>{const o=[];for(let i=a;i<b;i++){x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;L.frame(x,i/fps);o.push(c.toDataURL(k,.94).split(',')[1])}return o}", [i, min(n, i + 12), fps, kind]): ff.stdin.write(base64.b64decode(d))
    ff.stdin.close(); ff.wait(); d = g.evaluate("([t])=>{x.setTransform(1,0,0,1,0,0);L.frame(x,t);const o=document.createElement('canvas');o.width=1280;o.height=Math.round(1280*L.h/L.w/2)*2;const q=o.getContext('2d');q.imageSmoothingEnabled=L.w>=700;q.drawImage(c,0,0,o.width,o.height);return o.toDataURL('image/jpeg',.84).split(',')[1]}", [at]); open(f'clips/{name}.jpg', 'wb').write(base64.b64decode(d)); b.close()
print(name, n, 'frames', round(time.time() - t0), 's')
