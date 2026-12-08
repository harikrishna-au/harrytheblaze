"""Build 50 deterministic cases per problem, checking all expected answers.

The first three editorial fixtures stay in place. The other 47 are generated
from valid small inputs and independently answered by oracle.py. A stable seed
and duplicate-input check make regeneration reproducible.
"""
import json
import random
from pathlib import Path

from oracle import answer


def matrix(rng, rows, cols, values=(0, 1)):
    return [[rng.choice(values) for _ in range(cols)] for _ in range(rows)]


def graph_edges(rng, n, chance=0.3):
    return [[a, b] for a in range(n) for b in range(a + 1, n) if rng.random() < chance]


def operations(rng, k, allow_empty_remove=False):
    out, depth = [], 0
    for i in range(2 + k % 12):
        if rng.random() < 0.35 and (depth or allow_empty_remove):
            out.append(-1)
            depth = max(0, depth - 1)
        else:
            out.append(1 + k + rng.randrange(1, 30))
            depth += 1
    return out


def candidate(q, k, rng):
    n = 1 + k % 13
    vals = [rng.randrange(0, 20 + k) for _ in range(n)]
    positive = [v + 1 for v in vals]
    if q == 1:
        a = [k + 1, 1000 + 10 * k, 2000 + 10 * k, 3 * k + 7]
        return {"prices": a, "amount": a[0] + a[3]}
    if q == 2:
        return {"sales": vals}
    if q == 3:
        return {"stalls": [rng.randrange(2) for _ in range(n + 2)] + [1] * (k % 5)}
    if q == 4:
        size = 2 + k % 49
        missing = 1 + k % size
        a = [v for v in range(1, size + 1) if v != missing]
        rng.shuffle(a)
        return {"numbers": a, "n": size}
    if q == 5:
        return {"boxes": [rng.choice([0, 0, k + 1, k + 2]) for _ in range(n)]}
    if q == 6:
        words = ["idli", "dosa", "vada", "samosa", "poha", f"snack{k}"]
        # Names must contain lowercase English letters only.
        words[-1] = "snack" + chr(97 + k % 26) + chr(97 + k // 26)
        return {"votes": [rng.choice(words) for _ in range(n + 2)]}
    if q == 7:
        return {"coins": vals, "change": k + 7}
    if q == 8:
        return {"tokens": vals + ([vals[k % len(vals)]] if k % 2 else [])}
    if q == 9:
        return {"a": vals, "b": [rng.randrange(0, 20 + k) for _ in range(n + 1)]}
    if q == 10:
        return {"hours": [rng.randrange(24) for _ in range(n + k % 6)]}
    if q == 11:
        a = sorted(set(vals))
        return {"tickets": a, "target": rng.choice(a) if k % 2 else 100 + k}
    if q == 12:
        return {"prices": sorted(vals), "amount": rng.randrange(0, 20 + k)}
    if q == 13:
        return {"prices": sorted(vals), "budget": rng.randrange(0, 20 + k)}
    if q == 14:
        a = [rng.randrange(1, 12) for _ in range(1 + k % 8)]
        return {"weights": a, "days": rng.randrange(1, len(a) + 3)}
    if q == 15:
        names = [f"Student{chr(65 + i)}{chr(65 + k % 26)}" for i in range(n)]
        return {"names": names, "scores": [rng.randrange(0, 101) for _ in names]}
    if q == 16:
        words = ["notice", "exam", "starts", f"day{k}", "today"]
        return {"title": " " * (k % 3) + (" " * (2 + k % 3)).join(words[:1 + k % 5]) + " " * (k % 4)}
    if q == 17:
        words = ["come", "home", "early", f"day{k}", "now"]
        return {"message": " " * (k % 3) + (" " * (2 + k % 3)).join(words[:1 + k % 5]) + " " * (k % 4)}
    if q == 18:
        a = "".join(rng.choice("aabcde") for _ in range(n))
        b = list(a)
        rng.shuffle(b)
        if k % 2:
            b[-1] = "z"
        return {"a": a, "b": "".join(b)}
    if q == 19:
        return {"message": "".join(rng.choice("abcdef") for _ in range(n + k % 6))}
    if q == 20:
        return {"note": "".join(rng.choice("abcxyz") for _ in range(n + k % 6))}
    if q == 21:
        return {"counts": vals}
    if q == 22:
        a = [rng.randrange(2) for _ in range(n)]
        return {"days": a, "k": rng.randrange(len(a) + 1)}
    if q == 23:
        return {"target": 1 + k + rng.randrange(1, 30), "sales": positive}
    if q == 24:
        a = vals
        return {"visitors": a, "k": rng.randrange(1, len(a) + 1), "limit": rng.randrange(0, 20 + k)}
    if q == 25:
        capacity = 4 + k % 15
        return {"groups": [rng.randrange(1, capacity + 4) for _ in range(n)], "capacity": capacity}
    if q == 26:
        chars = "()[]{}"
        return {"form": "".join(rng.choice(chars) for _ in range(n + k % 5))}
    if q == 27:
        return {"visitors": vals}
    if q == 28:
        return {"operations": operations(rng, k, allow_empty_remove=True)}
    if q == 29:
        return {"operations": operations(rng, k)}
    if q == 30:
        return {"operations": operations(rng, k)}
    if q == 31:
        rows, cols = k % 6, k % 9
        return {"seats": matrix(rng, rows, cols)}
    if q == 32:
        return {"seats": matrix(rng, 1 + k % 7, 1 + (k // 7) % 7)}
    if q == 33:
        return {"hall": matrix(rng, 1 + k % 6, 1 + (k // 6) % 6, (0, 0, 0, 1))}
    if q == 34:
        rows, cols = 1 + k % 5, 1 + (k // 5) % 5
        return {"chart": matrix(rng, rows, cols, (1, 2, 3)), "row": rng.randrange(rows), "col": rng.randrange(cols), "newColour": 1 + k % 5}
    if q == 35:
        size = k % 7
        return {"chart": matrix(rng, size, size, tuple(range(1, 10 + k)))}
    if q == 36:
        size = 1 + k % 8
        a = [[int(i == j) for j in range(size)] for i in range(size)]
        for i, j in graph_edges(rng, size, 0.25):
            a[i][j] = a[j][i] = 1
        return {"knows": a}
    if q == 37:
        size = 1 + k % 11
        return {"n": size, "edges": graph_edges(rng, size), "start": rng.randrange(size), "end": rng.randrange(size)}
    if q == 38:
        size = k % 12
        edges = graph_edges(rng, size)
        return {"n": size, "pairs": edges + edges[:k % 3]}
    if q == 39:
        size = 1 + k % 10
        edges = graph_edges(rng, size)
        if size > 1 and k % 4 == 0:
            edges.extend([[0, size - 1], [size - 1, 0]])
        return {"n": size, "requirements": [list(p) for p in sorted({tuple(e) for e in edges})]}
    if q == 40:
        size = k % 11
        return {"n": size, "edges": graph_edges(rng, size)}
    if q == 41:
        return {"n": k}
    if q == 42:
        return {"heights": vals}
    if q == 43:
        return {"values": vals}
    if q == 44:
        return {"coins": sorted(set(rng.randrange(1, 12) for _ in range(1 + k % 5))), "amount": k + rng.randrange(0, 30)}
    if q == 45:
        return {"costs": matrix(rng, 1 + k % 6, 1 + (k // 6) % 6, tuple(range(0, 10)))}
    if q == 46:
        return {"slots": [[start, start + rng.randrange(0, 8)] for start in vals]}
    if q == 47:
        return {"classes": [[start, start + rng.randrange(1, 9)] for start in vals]}
    if q == 48:
        return {"text": "".join(rng.choice("aabcde") for _ in range(n + k % 6))}
    if q == 49:
        return {"scores": vals, "k": rng.randrange(1, len(vals) + 1)}
    if q == 50:
        return {"n": k * 37 + 3}
    raise ValueError(q)


path = Path(__file__).with_name("fixtures.json")
fixtures = json.loads(path.read_text())
for q in range(1, 51):
    key = f"EIC-{q:02}"
    existing = fixtures[key][:3]
    for input_data, expected in existing:
        actual = answer(q, input_data)
        if actual != expected:
            raise AssertionError(f"{key} editorial fixture mismatch: {input_data}: {actual!r} != {expected!r}")
    cases = list(existing)
    seen = {json.dumps(item[0], sort_keys=True) for item in cases}
    attempts = 0
    if q == 41:
        indices = [n for n in range(50) if n not in {case[0]["n"] for case in cases}]
    else:
        indices = range(5000)
    for k in indices:
        if len(cases) == 50:
            break
        attempts += 1
        rng = random.Random(20261208 + q * 10000 + k)
        input_data = candidate(q, k, rng)
        fingerprint = json.dumps(input_data, sort_keys=True)
        if fingerprint in seen:
            continue
        seen.add(fingerprint)
        cases.append([input_data, answer(q, input_data)])
    if len(cases) != 50:
        raise AssertionError(f"{key}: only {len(cases)} unique cases in {attempts} attempts")
    fixtures[key] = cases
lines = ["{"]
for q in range(1, 51):
    key = f"EIC-{q:02}"
    lines.append(f'  "{key}": [')
    for index, case in enumerate(fixtures[key]):
        comma = "," if index < 49 else ""
        lines.append("    " + json.dumps(case, ensure_ascii=False, separators=(",", ":")) + comma)
    lines.append("  ]" + ("," if q < 50 else ""))
lines.append("}")
path.write_text("\n".join(lines) + "\n")
print("Generated 50 distinct cases for each of 50 questions (2,500 total)")
