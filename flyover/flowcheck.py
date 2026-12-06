"""Check a fly-over preview with optical flow before the final render.

    .venv/Scripts/python flowcheck.py out/<site>/preview-30fps.mp4

Measures, frame pair by frame pair (Farneback flow at half resolution):
  - the glide speed down the page: every pixel's vertical flow is turned back into page
    px/s with the camera's tilt, distance and zoom rate for its row; the flat page is the
    slowest strong peak of those values (lifted pieces are nearer, so they read faster); it must never dip while the camera cruises (0-7.3 s; it eases off by design
    after that)
  - the horizontal scale rate (right side of the frame against the left); during the
    flight and the rise everything must keep shrinking: a positive rate is a zoom-in
Vertical flow is read only on horizontal edges and horizontal flow only on vertical
edges, where each is well defined; flat and blurred areas do not count.
"""
import json
import math
import sys

import cv2
import numpy as np

if len(sys.argv) < 2:
    sys.exit('usage: flowcheck.py out/<site>/preview-30fps.mp4')
VIDEO = sys.argv[1]
FOCAL, TILT = 1880.0, math.radians(56)
FLIGHT_END, RISE_END, CRUISE_END = 8.2, 9.25, 7.3

# the film's glide curve (film.js): share of cruising speed, and the camera distance
def share(t):
    i1 = lambda x: 3 * x * x - 2 * x ** 3            # derivative of x^3 - x^4/2
    if t < 0.6: return 0.5 * i1(t / 0.6)
    if t < 1.25: return 0.5
    if t < 1.6: return 0.5 + 0.5 * i1((t - 1.25) / 0.35)
    if t < 7.3: return 1.0
    if t < 8.3: return 1.0 - 0.88 * i1(t - 7.3)
    return 0.12

def distance(t):                                     # before the rise starts at 7.75 s
    u = min(1.0, max(0.0, t / 7.75))
    return 1360 + 340 * u * u * (3 - 2 * u)

def distance_rate(t):
    u = min(1.0, max(0.0, t / 7.75))
    return 340 * 6 * u * (1 - u) / 7.75

def page_speed(v):
    # every flat page pixel gives the same answer, a sharp peak in the histogram. Lifted
    # pieces are nearer the lens, so they always read faster and form peaks above it: take
    # the slowest peak that holds at least 30% of the biggest, refined by the mean around it.
    hist, edges = np.histogram(v, bins=np.arange(-300, 1600, 4))
    hist = np.convolve(hist, np.exp(-0.5 * (np.arange(-6, 7) / 2.0) ** 2), mode='same')
    big = hist.max()
    j = next(k for k in range(1, len(hist) - 1)
             if hist[k] >= 0.3 * big and hist[k] >= hist[k - 1] and hist[k] >= hist[k + 1])
    peak = edges[j] + 2
    near = v[np.abs(v - peak) < 14]
    return float(near.mean()) if near.size else float(peak)

def main():
    cap = cv2.VideoCapture(VIDEO)
    fps = cap.get(cv2.CAP_PROP_FPS)
    ok, frame = cap.read()
    if not ok:
        sys.exit(f'cannot read {VIDEO}')
    prev = cv2.cvtColor(cv2.resize(frame, (960, 540), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    xs = np.arange(960)[None, :].repeat(540, 0)
    sy = (np.arange(540)[:, None] * 2 + 1.0).repeat(960, 1)          # full-res row of each pixel
    c, s = math.cos(TILT), math.sin(TILT)
    rows_, cols_ = slice(30, 510), slice(80, 880)
    rows = []
    i = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        i += 1
        cur = cv2.cvtColor(cv2.resize(frame, (960, 540), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
        flow = cv2.calcOpticalFlowFarneback(prev, cur, None, 0.5, 4, 21, 3, 7, 1.5, 0)
        g = cv2.GaussianBlur(prev, (0, 0), 1.2).astype(np.float32)
        hedge = np.abs(cv2.Sobel(g, cv2.CV_32F, 0, 1)) > 40              # horizontal edges
        vedge = np.abs(cv2.Sobel(g, cv2.CV_32F, 1, 0)) > 40              # vertical edges
        t = (i - 0.5) / fps

        # glide speed: flow_y = -f c (D v + d D') / (D - d s)^2 for a page point d rows from
        # the look-at point, so v = (-flow_y (D - d s)^2 / (f c) - d D') / D
        speed = None
        m = hedge[rows_, cols_]
        if t < 7.75 and m.sum() > 300:
            D, Dp = distance(t), distance_rate(t)
            a = sy[rows_, cols_][m] - 540
            d = a * D / (FOCAL * c + a * s)
            fy = flow[rows_, cols_, 1][m] * 2 * fps                         # full-res px/s
            speed = page_speed((-fy * (D - d * s) ** 2 / (FOCAL * c) - d * Dp) / D)

        # horizontal scale rate: median x-flow on the right side minus the left side
        sl, sr = (slice(30, 420), slice(60, 400)), (slice(30, 420), slice(560, 900))
        ml, mr = vedge[sl], vedge[sr]
        scale = None
        if ml.sum() > 150 and mr.sum() > 150:
            dl, dr = np.median(flow[sl][..., 0][ml]), np.median(flow[sr][..., 0][mr])
            xl, xr = np.median(xs[sl][ml]), np.median(xs[sr][mr])
            scale = float((dr - dl) / (xr - xl) * fps)                     # 1/s, < 0 shrinking
        rows.append({'t': round(t, 4), 'speed': speed, 'scale': scale})
        prev = cur

    # glide: compare with the design curve and look for dips while cruising
    sp = [(r['t'], r['speed']) for r in rows if r['speed'] is not None]
    ts = np.array([a for a, _ in sp]); vs = np.array([b for _, b in sp])
    # cruising speed in page px/s, from the measured hold (2-7 s)
    hold = (ts > 2.0) & (ts < 7.0)
    cruise = float(np.median(vs[hold]))
    smooth = np.array([np.median(vs[max(0, k - 2):k + 3]) for k in range(len(vs))])
    print(f'{VIDEO}: {len(rows)} frame pairs at {fps:g} fps, measured cruise {cruise:.0f} page px/s')
    print('   t   speed(page px/s)  design   scale(1/s)')
    for r in rows[::max(1, round(fps / 4))]:
        d = cruise * share(r['t'])
        s = f"{r['speed']:7.0f}" if r['speed'] is not None else '      -'
        z = f"{r['scale']:+.4f}" if r['scale'] is not None else '   -'
        print(f"{r['t']:5.2f}   {s}          {d:6.0f}    {z}")

    # the brief holds the cruise between 0.94 and 1.1 of cruising speed; a dip is the glide
    # falling below that band (or below the design curve on the ramps). Lifted pieces only
    # ever read faster than the page (they are nearer the lens), never slower.
    ratio = [(t, v / (cruise * share(t))) for t, v in zip(ts, smooth) if 0.3 < t < CRUISE_END]
    low = min(ratio, key=lambda p: p[1])
    high = max((p for p in ratio if p[0] > 1.7), key=lambda p: p[1])
    ramp = [v for t, v in zip(ts, smooth) if 0.3 < t < 1.6]
    ramp_drop = max(0.0, max(1 - ramp[k] / max(ramp[:k + 1]) for k in range(len(ramp))))
    print(f'glide: slowest {low[1]:.3f} of the design speed (at {low[0]:.2f} s), fastest while cruising '
          f'{high[1]:.3f} (at {high[0]:.2f} s); the brief allows 0.94-1.10')
    print(f'glide: largest drop while speeding up (0.3-1.6 s): {ramp_drop * 100:.1f}%')

    # the camera starts at rest, and the overhead hold after the rise creeps 3.5% closer by design
    zs = [(r['t'], r['scale']) for r in rows if r['scale'] is not None and 0.1 < r['t'] < RISE_END - 1 / fps]
    peak = max(zs, key=lambda p: p[1])
    flight = [s for t, s in zs if t <= FLIGHT_END]
    print(f'zoom: scale rate never above {peak[1]:+.4f}/s (at {peak[0]:.2f} s) during flight and rise; '
          f'flight range {min(flight):+.4f} to {max(flight):+.4f}/s')
    ok_glide, ok_zoom = low[1] >= 0.94 and high[1] <= 1.10 and ramp_drop < 0.03, peak[1] <= 0.0
    print('PASS' if ok_glide and ok_zoom else 'CHECK', '- glide never dips' if ok_glide else '- glide dips',
          '/ zoom never turns into a zoom-in' if ok_zoom else '/ zoom turns into a zoom-in')
    with open(VIDEO.rsplit('.', 1)[0] + '-flow.json', 'w') as fh:
        json.dump(rows, fh)

if __name__ == '__main__':
    main()
