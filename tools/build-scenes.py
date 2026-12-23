# 首頁的霧玻璃、貼上玻璃的手、牌桌的五個地點：全部由算式畫出來，沒有用生成圖片。
# 規則只有一條：離得越遠，越糊、越淡。需要 numpy、scipy、Pillow；重畫約 30 秒：python3 tools/build-scenes.py
import sys
import numpy as np
from pathlib import Path
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, zoom
OUT = Path(__file__).resolve().parents[1] / 'img' if len(sys.argv) < 2 else Path(sys.argv[1])  # 可另外指定輸出位置，後面加 places 只重畫五個地點
rng = np.random.default_rng(13)

# ---- 形狀：錐狀膠囊與橢圓，用平滑聯集黏成一個身體，沒有拼接的接縫 ----
def capsule(X, Y, a, b, ra, rb):
    ax, ay, bx, by = *a, *b; dx, dy = bx - ax, by - ay
    t = np.clip(((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
    return np.hypot(X - ax - t * dx, Y - ay - t * dy) - (ra + (rb - ra) * t)
def oval(X, Y, c, rx, ry):
    k = np.hypot((X - c[0]) / rx, (Y - c[1]) / ry); return (k - 1) * min(rx, ry)
def join(ds, k):
    d = ds[0]
    for e in ds[1:]:
        h = np.clip(.5 + .5 * (e - d) / k, 0, 1); d = e + (d - e) * h - k * h * (1 - h)
    return d
def chain(X, Y, pts, k=1.2): return join([capsule(X, Y, p[:2], q[:2], p[2], q[2]) for p, q in zip(pts, pts[1:])], k)
def mask(d, px): return np.clip(.5 - d / px, 0, 1)

# 人：眼睛在 (0,0)，身高約 100；手臂比一般人長一點（和牌面的人影相同）
def person(X, Y, tilt=0, lean=0, left=None, right=None, wide=1, hair=0):
    c, s = np.cos(tilt), np.sin(tilt); hx, hy = X * c + (Y - 9) * s, -X * s + (Y - 9) * c + 9
    X = X - lean * np.clip(Y - 9, 0, 60) / 60
    head = join([oval(hx, hy, (0, -1.6), 5, 6.3), oval(hx, hy, (0, 2.8), 4.1, 4.5), oval(hx, hy, (-4.9, .7), .9, 1.7), oval(hx, hy, (4.9, .7), .9, 1.7)] + ([oval(hx, hy, (0, 1), 6 + hair, 8), chain(hx, hy, [(-4.6, 2, 2), (-5, 14, 2.2)]), chain(hx, hy, [(4.6, 2, 2), (5, 14, 2.2)])] if hair else []), 1.6)
    trunk = join([chain(X, Y, [(0, 4, 3), (0, 12, 3.4)]), chain(X, Y, [(-10.4 * wide, 18, 2.7), (-4 * wide, 14.2, 2.6), (0, 12.6, 3), (4 * wide, 14.2, 2.6), (10.4 * wide, 18, 2.7)], 2.4),
                  chain(X, Y, [(-5 * wide, 22.5, 6.4), (-4 * wide, 46, 5.4), (-4.4 * wide, 60, 6.2), (-4.8, 98, 2.7)]), chain(X, Y, [(5 * wide, 22.5, 6.4), (4 * wide, 46, 5.4), (4.4 * wide, 60, 6.2), (4.8, 98, 2.7)])], 2.4)
    def arm(sg, p): return chain(X, Y, p or [(sg * 11.2 * wide, 19, 2.9), (sg * 14 * wide, 38, 2.4), (sg * 13.4 * wide, 60, 1.9), (sg * 13 * wide, 70, 1.7)], 1.5)
    return join([join([head, trunk], 1.8), arm(-1, left), arm(1, right)], 1.6)

# 手：掌心 (0,0)，單位是掌寬約 8；指節分三段，指尖略粗
def hand(X, Y, spread=1, curl=(0, 0, 0, 0, 0), long=1.12, wrist=16):
    P = [join([chain(X, Y, [(-2.5, -2.4, 1.45), (-1.7, 3.6, 1.9)]), chain(X, Y, [(-.8, -2.9, 1.5), (-.3, 4, 1.9)]), chain(X, Y, [(.9, -2.7, 1.5), (.7, 4, 1.9)]), chain(X, Y, [(2.6, -1.8, 1.4), (1.8, 3.6, 1.9)]), oval(X, Y, (-2.5, 2.2), 1.9, 2.9)], .9),
         chain(X, Y, [(0, 4, 2.7), (.1, 8.2, 2.2), (.3, wrist, 2.75)], 1.8)]
    for i, (bx, by, a, L, r) in enumerate([(-2.75, -2.9, -13, 6.9, 1.02), (-.92, -3.6, -4, 7.7, 1.06), (.95, -3.4, 5, 7.1, 1.02), (2.75, -2.3, 17, 5.5, .88)]):
        q, L, pts = np.radians(a * spread), L * long, [(bx, by, r * 1.05)]; x, y = bx, by
        for f, w in ((.44, .97), (.31, .93), (.25, .86)):
            x += np.sin(q) * L * f; y -= np.cos(q) * L * f; pts.append((x, y, r * w)); q += curl[i]
        P.append(chain(X, Y, pts, .9))
    q = np.radians(-52 * (.7 + .3 * spread)); a, b = (-2.9, 1.6), (-2.9 + np.sin(q) * 3.6, 1.6 - np.cos(q) * 3.6); q += .32 + curl[4]
    P.append(chain(X, Y, [(*a, 1.75), (*b, 1.2), (b[0] + np.sin(q) * 3.1 * long, b[1] - np.cos(q) * 3.1 * long, .92)], 1))
    d = P[0]
    for e in P[1:]: d = join([d, e], 1)
    return d

# 色階：夜 → 霧（和 style.css 的 --night --wall --raise --soft --fog 同一組）
RAMP = [(0, '0f191c'), (.16, '172528'), (.36, '2e4143'), (.6, '667d7b'), (.82, 'b1bcb6'), (1, 'e8ede7')]
def tone(v):
    x = [a for a, _ in RAMP]; c = np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for _, h in RAMP], float)
    return np.stack([np.interp(v, x, c[:, i]) for i in range(3)], -1)
def cloud(h, w, cell, seed):
    r = np.random.default_rng(seed); g = r.normal(size=(int(h / cell) + 4, int(w / cell) + 4)); z = zoom(g, cell, order=3)[int(cell):int(cell) + h, int(cell):int(cell) + w]; return z / z.std()

def hall(W=2200, H=1163):
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32); S = H / 1163
    # 光只有一個來源：玻璃後面偏右上方的一盞燈，往下被地面的暗吃掉
    L = .36 + .58 * np.exp(-(((X / W - .55) / .44) ** 2 + ((Y / H - .10) / .55) ** 2)) + .02 * cloud(H, W, 260, 3) + .012 * cloud(H, W, 90, 4)
    def put(L, x, y, s, far, dark, **k):
        d = person((X - x * W) / (s * S), (Y - y * H) / (s * S), **k) * s * S
        return L * (1 - dark * blur(mask(d, 2), far * S))
    # 最遠的一排：幾乎只剩一塊暗；間距、高度、朝向都不同
    for x, y, s, far, dark, k in [(.045, .20, 5.4, 26, .34, dict(tilt=.05)), (.275, .125, 5.2, 27, .30, dict(wide=.9)), (.43, .10, 4.9, 27, .26, dict(hair=.3)), (.665, .165, 4.7, 24, .34, dict(tilt=-.08, hair=.4)), (.79, .13, 5.3, 27, .32, dict(tilt=.06)), (.965, .19, 5.6, 27, .30, {})]: L = put(L, x, y, s, far, dark, **k)
    # 中間：看得出肩膀和頭的角度
    for x, y, s, far, dark, k in [(.155, .215, 7.2, 14, .62, dict(tilt=.16, lean=1)), (.335, .215, 6.6, 15, .56, dict(tilt=-.04, hair=.7, wide=.86)), (.60, .135, 7.3, 15, .58, dict(tilt=.03)), (.725, .275, 6.2, 14, .62, dict(tilt=.14, hair=.8, wide=.84)), (.875, .20, 7.3, 15, .58, dict(tilt=-.12))]: L = put(L, x, y, s, far, dark, **k)
    # 最近的一個：頭歪向一邊，只有一隻手貼上玻璃；身體退後一點，所以比手糊
    x, y, s = .505, .205, 9.6; u, v = (X - x * W) / (s * S), (Y - y * H) / (s * S)
    raised = [(-11.2, 19, 2.9), (-19.6, 37, 2.35), (-19.8, 22, 1.95)]
    m = mask(person(u, v, tilt=-.17, lean=-1.5, left=raised) * s * S, 2)
    a = -.08; hx, hy = u + 19.4, v - 6.4; hx, hy = hx * np.cos(a) - hy * np.sin(a), hx * np.sin(a) + hy * np.cos(a); q = .84
    h = hand(hx / q, hy / q, spread=1.1, curl=(0, .02, -.03, -.06, 0), wrist=20) * q * s * S; palm = mask(h, 2)
    far = np.clip((v - 14) / 30, 0, 1); back = blur(m, 8 * S) * (1 - far) + blur(m, 15 * S) * far            # 身體退後一點，越往下離得越遠
    lift = np.clip((hy / q - 4) / 14, 0, 1); front = blur(palm, 3 * S) * (1 - lift) + blur(palm, 9 * S) * lift    # 指尖貼著玻璃，手腕離開玻璃
    L = L * (1 - .93 * np.maximum(back, front))
    # 手周圍的霧氣被體溫蒸開一圈
    ring = blur(mask(h - 10 * S, 14 * S), 16 * S) - blur(palm, 8 * S); L *= 1 + .16 * np.clip(ring, 0, 1)
    L *= 1 - .82 * np.clip((Y / H - .30) / .60, 0, 1) ** 1.2      # 往下沉進夜色，標題與按鈕才清楚
    # 水痕：少數幾道，從不同高度開始、走走停停，擦過的地方看得比較清楚（比較暗的更暗、亮的更亮）
    clear = np.zeros_like(L); lit = np.zeros_like(L)
    for x0, y0, n, r in [(.232, .10, 430, 3.4), (.553, .04, 200, 2.6), (.655, .12, 520, 3.8), (.93, .10, 330, 3)]:
        px, py = x0 * W, y0 * H; n = int(n * S); t = np.arange(n); path = px + blur(np.cumsum(rng.normal(size=n)), 26) * .55
        for i in range(0, n, 2):
            q = r * S * (.45 + .55 * np.sin(i / 61 + x0 * 50) ** 2) * min(1, .15 + i / 120); cx, cy = path[i], py + i; b = int(q * 3 + 3); iy, ix = int(cy), int(cx)
            if not (b < iy < H - b and b < ix < W - b): continue
            sl = np.s_[iy - b:iy + b, ix - b:ix + b]; g = mask(np.hypot(X[sl] - cx, Y[sl] - cy) - q, 1.6); clear[sl] = np.maximum(clear[sl], g)
        cy = py + n; b = int(14 * S); iy, ix = int(cy), int(path[-1]); sl = np.s_[iy - b:iy + b, ix - b:ix + b]
        d = np.hypot((X[sl] - path[-1]) / 1, (Y[sl] - cy) / 1.35) - r * 1.75 * S; clear[sl] = np.maximum(clear[sl], mask(d, 1.6)); lit[sl] = np.maximum(lit[sl], mask(np.hypot(X[sl] - path[-1] + 1.4 * S, Y[sl] - cy - 2 * S) - 1.5 * S, 1.4))
    fade = np.clip(1.15 - Y / H * 1.25, 0, 1)
    clear = blur(clear, .8); L = L * (1 - .17 * clear * fade) + (.035 * np.roll(clear, int(3 * S) + 1, 1) * (1 - clear) + .22 * lit) * fade * np.clip(L * 1.6, .25, 1)
    return np.clip(L, 0, 1)


# ---- 牌桌的五個地點：和首頁同一條規則。每張只有一個光源、一個點綴色 ----
SUIT = dict(subway=('0C1B1E', '203D42', '0C737F', 'D8D0BF', 'D2B46A'), hospital=('0C1B1F', '373932', 'D0D4C3', 'C9D5C6', '85BC79'), radio=('19131D', '2B283C', '4D3B83', 'DDCEC0', 'D69551'),
            woods=('0F1B15', '423622', 'C1933F', 'E1CBC7', 'D26252'), theater=('1B1520', '3E2627', '832834', 'D9D0BF', 'C29F5C'))
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
def tint(v, key):
    a, b, c, d, _ = map(rgb, SUIT[key]); g = c.mean(); c = g + (c - g) * .8      # 環境彩度比牌面低一階，牌才會跳出來
    hi = np.clip(c * .45 + d * .55, 0, 255); x = [0, .3, .68, 1] if key != 'hospital' else [0, .3, .86, 1]
    c = np.stack([a, b, c, hi]); return np.stack([np.interp(v, x, c[:, i]) for i in range(3)], -1)
w0, h0, Q = 400, 570, 2
def grid(): Y, X = np.mgrid[0:h0 * Q, 0:w0 * Q].astype(np.float32) / Q; return X, Y
def soft(d, r=.6): return blur(mask(d, 1 / Q * 2), r * Q)
def glow(X, Y, x, y, r): return np.exp(-((X - x) ** 2 + (Y - y) ** 2) / r ** 2)
def man(X, Y, x, y, s, far, **k): return soft(person((X - x) / s, (Y - y) / s, **k) * s, far)
def over(L, m, v): return L * (1 - m) + v * m

def subway():
    X, Y = grid(); vx, vy = 214, 262; dx, dy = X - vx, Y - vy
    r = np.hypot(dx / 1.0, np.where(dy < 0, dy / 1.12, dy / 1.0)) / 40; z = 1 / np.maximum(r, .16)        # z：1 是盡頭附近，越小越近
    haze = np.clip(z, 0, 1) ** .9; L = .15 + .58 * haze
    d = 7.5 / np.maximum(r, .2); rib = np.exp(-((d - np.round(d)) / .10) ** 2); near = np.clip(r / 3, 0, 1)  # 環片：固定間距，遠的自然擠在一起
    L *= 1 - .46 * rib * near; L += .05 * np.exp(-((d - np.round(d) - .16) / .06) ** 2) * near
    a = np.arctan2(dx, -dy)
    for q, w in ((-1.18, .018), (-1.10, .010), (1.02, .02), (1.24, .012), (-.62, .008)): L *= 1 - .42 * np.exp(-((a - q) / w) ** 2) * near   # 沿著牆走的管線
    fl = np.clip((dy - .52 * 40 - .02 * np.abs(dx)) / 6, 0, 1) * (np.abs(dx) < dy * 1.32 + 10); L = over(L, blur(fl.astype(np.float32), 2), .09 + .34 * haze)
    tie = 26 * 40 / np.maximum(dy, 8); t = np.exp(-((tie - np.round(tie)) / .24) ** 2) * (dy > 24) * (np.abs(dx) < dy * .80); L += .13 * blur(t.astype(np.float32), 1.4) * np.clip((dy - 24) / 60, 0, 1) * (.45 + .55 * haze)
    for k in (-.52, .52): L += (.34 * np.clip(haze * 1.6, .22, 1)) * soft(np.abs(dx - k * dy) - np.maximum(dy, 0) * .017 - .3, .5) * (dy > 20)
    L += .50 * glow(X, Y, vx, vy - 6, 58) + .20 * glow(X, Y, vx, vy, 150)
    m = man(X, Y, vx - 4, vy - 30, .62, 1.3, tilt=.1); L = over(L, m * .92, .06)
    lamp = glow(X, Y, 74, 118, 17) + .30 * glow(X, Y, 74, 118, 62); core = glow(X, Y, 74, 118, 6)
    return L, [(np.clip(lamp * .85 + core, 0, 1), 1)]

def hospital():
    X, Y = grid(); vx, vy = 188, 270; dx, dy = X - vx, Y - vy; A, B = 48, 66
    r = np.maximum(np.abs(dx) / A, np.where(dy < 0, -dy / B, dy / (B * .98))); z = 1 / np.maximum(r, 1); side = np.abs(dx) / A >= np.where(dy < 0, -dy / B, dy / (B * .98)); up = (~side) & (dy < 0); down = (~side) & (dy > 0)
    L = np.where(side, np.where(dx > 0, .30, .40), np.where(up, .24, .33)) * (.42 + 1.0 * z) + .05
    L += .035 * cloud(h0 * Q, w0 * Q, 46, 21) * (1 - z) + .022 * cloud(h0 * Q, w0 * Q, 13, 22) * (1 - z)             # 牆上的水漬
    hh = dy * z / B                                                                                              # 牆面上的高度，-1 天花板、1 地板
    wall = side & (r > 1); L = np.where(wall & (hh > .30), L * .74, L); L = np.where(wall & (np.abs(hh - .30) < .025), L * .55, L)   # 腰線以下刷深色
    for sg, z0, z1, op in ((-1, .80, .66, .10), (-1, .47, .36, .95), (1, .72, .58, .12), (1, .42, .31, .10)):
        door = wall & (np.sign(dx) == sg) & (z < z0) & (z > z1) & (hh > -.52); L = np.where(door, L * .5 + (.42 if op > .5 else 0) * (.6 + .4 * hh), L)
    for z0, z1 in ((.90, .74), (.52, .40), (.29, .20)): p = up & (z < z0) & (z > z1) & (np.abs(dx) * z / A < .22); L = np.where(p, .30 if z0 < .6 else .74, L)      # 只有最裡面那盞還亮著
    L = blur(L, 1.1)
    end = soft(np.maximum(np.abs(dx) - A, np.abs(dy) - B), .7); L = over(L, end, .47); o = soft(np.maximum(np.abs(dx - 4) - 25, np.abs(dy - 12) - 54), .7); L = over(L, o, .98)
    L += .24 * np.exp(-(dx / (38 + np.maximum(dy, 0) * .30)) ** 2) * (dy > 62) * np.exp(-np.maximum(dy - 62, 0) / 170) + .22 * glow(X, Y, vx, vy, 95)
    m = man(X, Y, vx + 6, vy - 26, .93, .9, tilt=.12); L = over(L, m * .96, .05)
    shine = np.exp(-(dx / (13 + np.maximum(dy, 0) * .10)) ** 2) * np.exp(-((dy - 116) / 34) ** 2) * (.6 + .4 * np.sin(dy * .55 + 2 * np.sin(dx * .2)))
    return L, [(np.clip(shine, 0, 1) * .34, 1)]

def radio():
    X, Y = grid(); C = cloud(h0 * Q, w0 * Q, 150, 8) + .5 * cloud(h0 * Q, w0 * Q, 60, 9)
    mx, my = 262, 168; L = .22 + .20 * np.exp(-((Y - 300) / 210) ** 2) + .045 * C + .30 * glow(X, Y, mx, my, 120)
    disc = soft(np.hypot(X - mx, Y - my) - 43, .8); L = over(L, disc, .90 + .035 * cloud(h0 * Q, w0 * Q, 22, 12) - .10 * (X - mx + 43) / 86)
    band = np.exp(-((Y - 186 - 7 * np.sin(X / 47)) / 9) ** 2) + .8 * np.exp(-((Y - 143 - 5 * np.sin(X / 38 + 2)) / 5) ** 2); L = over(L, np.clip(band, 0, 1) * .55 * np.clip(glow(X, Y, mx - 26, my, 105) * 1.5, 0, 1), .38)
    def hill(L, base, amp, v, far, sd):
        r = np.random.default_rng(sd); f = sum(amp / k * np.sin(X / (150 / k) + r.uniform(0, 6)) for k in (1, 2, 3.7)); L = over(L, soft(base + f - Y, far), v)
        return L + .05 * np.exp(-((Y - base - 40) / 30) ** 2)
    L = hill(L, 424, 20, .30, 5, 1)
    tx, y0, y1 = 142, 92, 520; hw = lambda y: 2.2 + 30 * np.clip((y - y0) / (y1 - y0), 0, 1) ** 1.35; m = np.zeros_like(L)
    def bar(a, b, w): m[:] = np.maximum(m, mask(capsule(X, Y, a, b, w, w), 1))
    ys = [y0]; 
    while ys[-1] < y1 - 12: ys.append(min(y1, ys[-1] + 13 + hw(ys[-1]) * 1.05))
    for a, b in zip(ys, ys[1:]):
        p, q = hw(a), hw(b); w = .55 + (b - y0) / 430 * .8
        for u, v in (((-p, a), (-q, b)), ((p, a), (q, b)), ((-p, a), (q, b)), ((p, a), (-q, b)), ((-q, b), (q, b))): bar((tx + u[0], u[1]), (tx + v[0], v[1]), w * (1.25 if u[0] * v[0] > 0 and u[1] != v[1] else .7))
    bar((tx, 56), (tx, y0 + 4), .9)
    for y, w in ((170, 15), (262, 19)): bar((tx - w, y), (tx + w, y), 1.1); [bar((tx + k * w, y - 9), (tx + k * w, y + 7), .8) for k in (-1, 1)]
    L = over(L, blur(m, .5 * Q) * np.clip(1.25 - (Y - 330) / 330, 0, 1), .05); L = hill(L, 470, 26, .19, 2, 2)
    m = man(X, Y, 292, 404, .92, 1.1, tilt=-.1); L = over(L, m * .93, .05); L = hill(L, 512, 18, .09, 1, 3)
    return L, [(np.clip(glow(X, Y, tx, 54, 5) + .55 * glow(X, Y, tx, 54, 20) + .16 * glow(X, Y, tx, 54, 64), 0, 1), 1)]

def woods():
    X, Y = grid(); r = np.random.default_rng(17); L = .28 + .46 * np.exp(-(((X - 226) / 150) ** 2 + ((Y - 235) / 190) ** 2)) + .018 * cloud(h0 * Q, w0 * Q, 120, 5)
    ground = lambda y0, v, far: over(L, soft(y0 + 6 * np.sin(X / 61 + y0) + 3 * np.sin(X / 23) - Y, far), v)
    def trunk(x, w, v, far, foot, lean, n):
        bend = x + lean * (foot - Y) + w * .16 * np.sin(Y / 73 + x); ww = w * (1 - .18 * (foot - Y) / foot) + w * .9 * np.exp(-np.maximum(foot - Y, 0) / (w * .55)); d = np.maximum(np.abs(X - bend) - ww / 2, Y - foot - 3 * np.sin(X / 5))
        for _ in range(n):
            y = r.uniform(.04, .62) * foot; sg = r.choice([-1, 1]); q = r.uniform(1.5, 3.1) * w; bx = x + lean * (foot - y); my = y + r.uniform(-.2, .5) * w
            d = np.minimum(d, chain(X, Y, [(bx, y, w * .09), (bx + sg * q * .6, my, w * .05), (bx + sg * q, my + r.uniform(-.1, .8) * w, w * .018)], .6))
        return soft(d, far)
    for x in (22, 61, 118, 149, 201, 247, 268, 322, 371): L = over(L, trunk(x + r.uniform(-7, 7), r.uniform(7, 12), 0, 3.4, 372, r.uniform(-.02, .02), 2) * .5, .42)
    L = ground(372, .40, 7)
    for x in (88, 176, 296, 352): L = over(L, trunk(x + r.uniform(-9, 9), r.uniform(14, 19), 0, 1.7, 418, r.uniform(-.03, .03), 4) * .74, .25)
    L = ground(424, .27, 5); m = man(X, Y, 236, 306, 1.08, 1.6, tilt=.12); L = over(L, m * .93, .08)
    L += .10 * np.exp(-((Y - 408) / 30) ** 2) * glow(X, Y, 226, 408, 170)
    for x, w, k in ((38, 40, -.025), (357, 47, .03)): L = over(L, trunk(x, w, 0, .7, 520, k, 6) * .97, .075 + .05 * np.clip((X - x) / w + .5, 0, 1) * (x < 200) + .05 * np.clip((x - X) / w + .5, 0, 1) * (x > 200))
    L = ground(512, .085, 2.2)
    t = np.clip((X - 38) / 319, 0, 1); y = 388 + 34 * 4 * t * (1 - t) + 10 * t; rope = np.maximum(np.abs(Y - y) - 1.7, np.maximum(19 - X, X - 380)); tail = np.minimum(chain(X, Y, [(336, 399, 1.4), (332, 420, 1.2), (335, 441, .9)], .5), oval(X, Y, (336, 398), 4.2, 3.6))
    return L, [(np.maximum(soft(rope, .5), soft(tail, .5)) * (.72 + .28 * np.sin((X + Y * 1.3) * .9)), .74)]

def theater():
    X, Y = grid(); q = X + 5 * np.sin(Y / 160) ; f = .5 + .5 * np.sin(q / 6.6 + 1.1 * np.sin(q / 31) + .5 * np.sin(q / 13)); L = .22 + .24 * f ** 1.5
    ax, ay = 224, -30; t = (Y - ay) / 500; cone = np.exp(-((X - ax + 14 * t) / (26 + 96 * t)) ** 2 * 1.1); fl = 466
    L = L * (.55 + 1.05 * cone * (1 - .22 * t)) + .17 * cone * np.exp(-Y / 330) + .09 * cone
    stage = soft(fl - Y, .8); L = over(L, stage, .12 + .015 * cloud(h0 * Q, w0 * Q, 40, 6)); pool = np.exp(-(((X - 210) / 104) ** 2 + ((Y - 506) / 25) ** 2) ** 2); L += .70 * pool * stage
    for k, d in ((k, d) for k in range(-7, 12) for d in [0]): L *= 1 - .20 * soft(np.abs(X - 210 - (k * 44 - 88) * (1 + (Y - fl) / 95)) - .5, .4) * stage
    for sg in (-1, 1):                                                                                          # 兩側大幕：上寬下窄，腰間束起
        u = X if sg < 0 else w0 - X; edge = np.where(Y < 392, 116 - 78 * np.clip(Y / 392, 0, 1) ** 1.7, 38 + 22 * np.clip((Y - 392) / 90, 0, 1) ** .7); k = np.clip(u / np.maximum(edge, 1), 0, 1.2)
        fold = .5 + .5 * np.sin(k * 25 + .8 * np.sin(k * 9)); m = soft(np.maximum(u - edge, Y - 505), 1.2); L = over(L, m, .07 + .21 * fold ** 1.5 * (.45 + .55 * k)); L = over(L, soft(np.maximum(np.abs(Y - 392) - 4, u - 41), .7), .30)
    val = 46 + 11 * np.abs(np.sin(X / 42)); L = over(L, soft(Y - val, 1.2), .08 + .13 * (.5 + .5 * np.sin(X / 5.2 + .8 * np.sin(X / 19)))); L *= 1 - .4 * np.exp(-((Y - val - 6) / 9) ** 2) * (Y > val)
    c = lambda *p: chain(X, Y, [(a, b, w) for a, b, w in p], .6); x, y = 208, 508
    ch = np.minimum.reduce([c((x - 22, y, 2.3), (x - 21, y - 44, 2.5), (x - 25, y - 104, 2.3)), c((x + 22, y, 2.3), (x + 21, y - 44, 2.5), (x + 23, y - 104, 2.3)), c((x - 29, y + 11, 2.5), (x - 27, y - 42, 2.6)), c((x + 28, y + 11, 2.5), (x + 26, y - 42, 2.6)),
        c((x - 28, y - 43, 3.4), (x + 27, y - 43, 3.4)), c((x - 24, y - 50, 2.4), (x + 23, y - 50, 2.4)), c((x - 25, y - 100, 4.4), (x + 23, y - 100, 4.4)), c((x - 24, y - 80, 1.6), (x + 22, y - 80, 1.6)), c((x - 28, y - 15, 1.4), (x + 27, y - 15, 1.4))] + [c((x + k, y - 98, 1.4), (x + k * .9, y - 50, 1.4)) for k in (-12, 0, 12)])
    sh = soft(oval(X, Y, (x + 6, y + 9), 46, 7), 3); L = over(L, sh * .7, .10); L = over(L, soft(ch, .5) * .97, .06); L = over(L, soft(np.maximum(ch + .4, np.minimum(np.abs(Y - y + 103) - 1.2, np.abs(Y - y + 45.6) - 1.3)), .4) * .9, .74)      # 椅子上緣被燈照亮
    return L, [(soft(np.maximum(np.abs(X - x + 1) - 6, np.abs(Y - y + 100) - 2.6), .4) * .8, .8)]

def place(i, name):
    L, acc = globals()[name](); X, Y = grid(); L = blur(np.clip(L, 0, 1), .5); L *= 1 - .30 * np.clip(np.hypot((X - 200) / 300, (Y - 285) / 400) - .35, 0, 1)
    im = tint(np.clip(L, 0, 1), name); c = rgb(SUIT[name][4])
    for m, v in acc: im = im * (1 - m[..., None]) + c * v * m[..., None]
    im = im.reshape(h0, Q, w0, Q, 3).mean((1, 3)); g = blur(rng.normal(size=(h0, w0)), .6); im += (g / g.std() * 2)[..., None]     # 底片顆粒
    Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(OUT / f'place{i}.webp', quality=88, method=6)

if __name__ == '__main__':
    for i, k in enumerate(SUIT): place(i, k)
    if 'places' in sys.argv: sys.exit()
    L = hall(); im = tone(L) + rng.uniform(-.5, .5, L.shape)[..., None]          # 抖動，漸層才不會出現一圈一圈的色帶
    Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(OUT / 'hall.webp', quality=90, method=6)
    # 貼上玻璃的手：四種姿勢，單一暗色，指尖最實、往手腕淡掉
    POSE = [dict(spread=1.15), dict(spread=.55, curl=(.02, .03, 0, -.05, .1)), dict(spread=1.5, curl=(.1, .04, -.05, -.16, -.15), long=1.18), dict(spread=.85, curl=(-.12, .06, .02, .1, .2), long=1.24)]
    for i, p in enumerate(POSE, 1):
        w, h = 300, 470; Yh, Xh = np.mgrid[0:h, 0:w].astype(np.float32); k = 15; d = hand((Xh - w * .53) / k, (Yh - h * .52) / k, wrist=22, **p) * k
        m = blur(mask(d, 2), 2.2); core = blur(mask(d + 7, 14), 4); a = m * (.60 + .36 * core) * np.clip((h * .97 - Yh) / (h * .30), 0, 1) ** .9
        px = np.dstack([np.broadcast_to(np.array([15, 25, 28], np.uint8), (h, w, 3)), (np.clip(a, 0, 1) * 255).astype(np.uint8)])
        Image.fromarray(px, 'RGBA').save(OUT / f'hand{i}.webp', quality=80, method=6)
