#!/bin/bash
G=$1
python3 - "$G" <<'PY'
import json,sys
g=sys.argv[1]
ts=json.load(open(f'/tmp/fr-{g}.json'))
n=len(ts); lines=[]
for i in range(n):
    dur=(ts[i+1]-ts[i]) if i+1<n else 1.2
    dur=max(0.015,min(0.6,dur))
    lines.append(f"file '/tmp/fr-{g}/{i:05d}.jpg'")
    lines.append(f"duration {dur:.4f}")
lines.append(f"file '/tmp/fr-{g}/{n-1:05d}.jpg'")
open(f'/tmp/cat-{g}.txt','w').write('\n'.join(lines)+'\n')
print('frames',n)
PY
/opt/instinct/media/bin/ffmpeg -y -f concat -safe 0 -i /tmp/cat-$G.txt -i /tmp/audio-$G.wav -vf "fps=30,scale=720:-2:flags=lanczos,format=yuv420p" -c:v libx264 -preset veryfast -crf 20 -c:a aac -b:a 128k -shortest -movflags +faststart /downloads/aq-$G.mp4 2>&1 | tail -2
ls -la /downloads/aq-$G.mp4
