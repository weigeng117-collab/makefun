D4 = [(-1, -1), (-1, 1), (1, -1), (1, 1)]
FWD = {1: [(-1, 1), (1, 1)], -1: [(-1, -1), (1, -1)]}
def _sq(i):
    r = i // 4; k = i % 4
    return 2 * k + (r & 1), r
SQ = [_sq(i) for i in range(32)]
def idx(c, r):
    return r * 4 + (c >> 1)
def owner(v):
    return 1 if v > 0 else -1 if v < 0 else 0
def init_board():
    b = [0] * 32
    for i in range(32):
        r = SQ[i][1]
        if r < 3: b[i] = 1
        elif r > 4: b[i] = -1
    return b
def simple_moves(b, p):
    m = []
    for i in range(32):
        v = b[i]
        if owner(v) != p: continue
        dirs = D4 if abs(v) == 2 else FWD[p]
        c, r = SQ[i]
        for dc, dr in dirs:
            nc, nr = c + dc, r + dr
            if 0 <= nc < 8 and 0 <= nr < 8:
                j = idx(nc, nr)
                if b[j] == 0: m.append((i, j))
    return m
def apply_simple(b, i, j):
    nb = b[:]; v = nb[i]; nb[i] = 0
    r = SQ[j][1]
    if abs(v) == 1 and r == (7 if v > 0 else 0): v = 2 * (1 if v > 0 else -1)
    nb[j] = v
    return nb
def captures_from(b, p, i, path):
    v = b[i]; c, r = SQ[i]; out = []
    for dc, dr in D4:
        mc, mr = c + dc, r + dr
        if not (0 <= mc < 8 and 0 <= mr < 8): continue
        j = idx(mc, mr)
        if owner(b[j]) != -p: continue
        lc, lr = mc + dc, mr + dr
        if not (0 <= lc < 8 and 0 <= lr < 8): continue
        k = idx(lc, lr)
        if b[k] != 0: continue
        nb = b[:]; nb[i] = 0; nb[j] = 0
        promo = abs(v) == 1 and lr == (7 if v > 0 else 0)
        nb[k] = (2 * (1 if v > 0 else -1)) if promo else v
        np_ = path + [k]
        if promo:
            out.append((np_, nb))
        else:
            deeper = captures_from(nb, p, k, np_)
            out.extend(deeper) if deeper else out.append((np_, nb))
    return out
def legal_moves(b, p):
    caps = []
    for i in range(32):
        if owner(b[i]) == p: caps.extend(captures_from(b, p, i, [i]))
    if caps: return caps
    return [((i, j), apply_simple(b, i, j)) for i, j in simple_moves(b, p)]
def evaluate(b, p):
    s = 0
    for i in range(32):
        v = b[i]
        if not v: continue
        val = 100 if abs(v) == 1 else 160
        if abs(v) == 1:
            r = SQ[i][1]
            val += 3 * (r if v > 0 else 7 - r)
        s += val if owner(v) == p else -val
    return s
LOSS = -100000
def negamax(b, p, d, a, be, nc, bud):
    nc[0] += 1
    mv = legal_moves(b, p)
    if not mv: return LOSS
    if d == 0 or nc[0] >= bud: return evaluate(b, p)
    best = LOSS - 1
    for path, nb in mv:
        v = -negamax(nb, -p, d - 1, -be, -a, nc, bud)
        if v > best: best = v
        if best > a: a = best
        if a >= be: break
    return best
def search(b, p, bud):
    best, depth = None, 1
    while depth <= 40:
        nc = [0]
        mv = legal_moves(b, p)
        if not mv: break
        cur, curval = None, LOSS - 1
        for path, nb in mv:
            v = -negamax(nb, -p, depth - 1, LOSS, -LOSS, nc, bud)
            if v > curval: curval, cur = v, path
        best = cur
        if nc[0] >= bud: break
        depth += 1
    return best
def name(c, r):
    return chr(97 + c) + str(r + 1)
def mv_str(path):
    return "".join(name(*SQ[i]) for i in path)
def str_mv(s):
    return [idx(ord(s[k]) - 97, int(s[k + 1]) - 1) for k in range(0, len(s), 2)]
BUDGET = 8000
def main():
    import os, json, urllib.request as U
    url = os.environ.get("MAKEFUN_ENV_URL", "").rstrip("/")
    def call(path, data=None):
        body = json.dumps(data).encode() if data is not None else None
        req = U.Request(url + path, data=body, headers={"Content-Type": "application/json"})
        with U.urlopen(req) as r: return json.loads(r.read())
    g = call("/game"); me = g.get("player", 1)
    while True:
        st = call("/state")
        if st.get("done"): break
        if st.get("to_move") == me:
            path = search(st["board"], me, BUDGET)
            if path is None: break
            call("/move", {"move": mv_str(path)})
if __name__ == "__main__":
    main()
