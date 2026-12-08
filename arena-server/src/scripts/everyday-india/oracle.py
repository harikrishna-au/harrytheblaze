"""Independent reference answers for generated practice cases.

Small generated inputs favour clear, directly checkable algorithms. The generator
compares every fixed editorial example with this oracle before writing cases.
"""
from collections import Counter, deque
import heapq
from bisect import bisect_left, bisect_right


def answer(q, x):
    if q == 1:
        a, target = x["prices"], x["amount"]
        return next([i, j] for i in range(len(a)) for j in range(i + 1, len(a)) if a[i] + a[j] == target)
    if q == 2:
        total, out = 0, []
        for value in x["sales"]:
            total += value
            out.append(total)
        return out
    if q == 3:
        best = run = 0
        for v in x["stalls"]:
            run = run + 1 if v else 0
            best = max(best, run)
        return best
    if q == 4:
        return next(v for v in range(1, x["n"] + 1) if v not in set(x["numbers"]))
    if q == 5:
        a = x["boxes"]
        return [v for v in a if v] + [0] * a.count(0)
    if q == 6:
        counts = Counter(x["votes"])
        return min(counts, key=lambda word: (-counts[word], word)) if counts else ""
    if q == 7:
        a = x["coins"]
        return sum(a[i] + a[j] == x["change"] for i in range(len(a)) for j in range(i + 1, len(a)))
    if q == 8:
        seen = set()
        for token in x["tokens"]:
            if token in seen:
                return token
            seen.add(token)
        return -1
    if q == 9:
        return sorted(set(x["a"]) & set(x["b"]))
    if q == 10:
        counts = [0] * 24
        for hour in x["hours"]:
            counts[hour] += 1
        return counts
    if q == 11:
        return x["tickets"].index(x["target"]) if x["target"] in x["tickets"] else -1
    if q == 12:
        return bisect_left(x["prices"], x["amount"])
    if q == 13:
        return bisect_right(x["prices"], x["budget"]) - 1
    if q == 14:
        a, days = x["weights"], x["days"]
        for capacity in range(max(a), sum(a) + 1):
            used, load = 1, 0
            for weight in a:
                if load + weight > capacity:
                    used, load = used + 1, 0
                load += weight
            if used <= days:
                return capacity
    if q == 15:
        return [name for name, _ in sorted(zip(x["names"], x["scores"]), key=lambda p: (-p[1], p[0]))]
    if q == 16:
        return " ".join(part for part in x["title"].split(" ") if part)
    if q == 17:
        return " ".join(reversed([part for part in x["message"].split(" ") if part]))
    if q == 18:
        return Counter(x["a"]) == Counter(x["b"])
    if q == 19:
        a, best = x["message"], 0
        for i in range(len(a)):
            seen = set()
            for char in a[i:]:
                if char in seen:
                    break
                seen.add(char)
                best = max(best, len(seen))
        return best
    if q == 20:
        a, best = x["note"], float("inf")
        for i in range(len(a)):
            seen = set()
            for j in range(i, len(a)):
                seen.add(a[j])
                if all(c in seen for c in "abc"):
                    best = min(best, j - i + 1)
                    break
        return 0 if best == float("inf") else best
    if q == 21:
        a = x["counts"]
        return max((sum(a[i:i + 3]) for i in range(len(a) - 2)), default=0)
    if q == 22:
        a, k = x["days"], x["k"]
        return max((j - i for i in range(len(a) + 1) for j in range(i, len(a) + 1) if a[i:j].count(0) <= k), default=0)
    if q == 23:
        a, target = x["sales"], x["target"]
        return min((j - i for i in range(len(a)) for j in range(i + 1, len(a) + 1) if sum(a[i:j]) >= target), default=0)
    if q == 24:
        a, k, limit = x["visitors"], x["k"], x["limit"]
        return [next((j for j in range(i, i + k) if a[j] >= limit), -1) for i in range(len(a) - k + 1)]
    if q == 25:
        groups, capacity = x["groups"], x["capacity"]
        if any(v > capacity for v in groups):
            return -1
        buses, load = 0, 0
        for group in groups:
            if not buses or load + group > capacity:
                buses, load = buses + 1, 0
            load += group
        return buses
    if q == 26:
        stack, matching = [], {")": "(", "]": "[", "}": "{"}
        for char in x["form"]:
            if char in "([{":
                stack.append(char)
            elif not stack or stack.pop() != matching[char]:
                return False
        return not stack
    if q == 27:
        a = x["visitors"]
        return [next((j - i for j in range(i + 1, len(a)) if a[j] > v), 0) for i, v in enumerate(a)]
    if q == 28:
        queue, out = deque(), []
        for op in x["operations"]:
            if op == -1:
                out.append(queue.popleft() if queue else -1)
            else:
                queue.append(op)
        return out
    if q == 29:
        stack = []
        for op in x["operations"]:
            stack.pop() if op == -1 else stack.append(op)
        return sum(stack)
    if q == 30:
        stack, out = [], []
        for op in x["operations"]:
            stack.pop() if op == -1 else stack.append(op)
            out.append(min(stack) if stack else -1)
        return out
    if q == 31:
        return [row.count(0) for row in x["seats"]]
    if q == 32:
        grid = x["seats"]
        seen, best = set(), 0
        for row in range(len(grid)):
            for col in range(len(grid[row])):
                if grid[row][col] != 1 or (row, col) in seen:
                    continue
                todo, size = [(row, col)], 0
                seen.add((row, col))
                while todo:
                    r, c = todo.pop()
                    size += 1
                    for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                        if 0 <= nr < len(grid) and 0 <= nc < len(grid[nr]) and grid[nr][nc] == 1 and (nr, nc) not in seen:
                            seen.add((nr, nc))
                            todo.append((nr, nc))
                best = max(best, size)
        return best
    if q == 33:
        grid = x["hall"]
        if not grid or not grid[0] or grid[0][0] or grid[-1][-1]:
            return -1
        todo, seen = deque([(0, 0, 0)]), {(0, 0)}
        while todo:
            r, c, steps = todo.popleft()
            if (r, c) == (len(grid) - 1, len(grid[-1]) - 1):
                return steps
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < len(grid) and 0 <= nc < len(grid[nr]) and not grid[nr][nc] and (nr, nc) not in seen:
                    seen.add((nr, nc))
                    todo.append((nr, nc, steps + 1))
        return -1
    if q == 34:
        grid = [row[:] for row in x["chart"]]
        row, col, colour = x["row"], x["col"], x["newColour"]
        old, todo, seen = grid[row][col], [(row, col)], set()
        while todo:
            r, c = todo.pop()
            if (r, c) in seen or not (0 <= r < len(grid) and 0 <= c < len(grid[r])) or grid[r][c] != old:
                continue
            seen.add((r, c))
            grid[r][c] = colour
            todo.extend(((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)))
        return grid
    if q == 35:
        a = x["chart"]
        return [list(row) for row in zip(*a[::-1])] if a else []
    if q == 36:
        a, seen, groups = x["knows"], set(), 0
        for i in range(len(a)):
            if i in seen:
                continue
            groups += 1
            todo = [i]
            seen.add(i)
            while todo:
                v = todo.pop()
                for j in range(len(a)):
                    if a[v][j] and j not in seen:
                        seen.add(j)
                        todo.append(j)
        return groups
    if q == 37:
        graph = [[] for _ in range(x["n"])]
        for a, b in x["edges"]:
            graph[a].append(b)
            graph[b].append(a)
        todo, seen = deque([(x["start"], 0)]), {x["start"]}
        while todo:
            v, distance = todo.popleft()
            if v == x["end"]:
                return distance
            for nxt in graph[v]:
                if nxt not in seen:
                    seen.add(nxt)
                    todo.append((nxt, distance + 1))
        return -1
    if q == 38:
        used = {v for pair in x["pairs"] for v in pair}
        return x["n"] - len(used)
    if q == 39:
        n, edges = x["n"], x["requirements"]
        graph, degree = [[] for _ in range(n)], [0] * n
        for a, b in edges:
            graph[a].append(b)
            degree[b] += 1
        ready, order = [i for i, d in enumerate(degree) if d == 0], []
        heapq.heapify(ready)
        while ready:
            v = heapq.heappop(ready)
            order.append(v)
            for nxt in graph[v]:
                degree[nxt] -= 1
                if degree[nxt] == 0:
                    heapq.heappush(ready, nxt)
        return order if len(order) == n else []
    if q == 40:
        parent = list(range(x["n"]))
        def find(v):
            while parent[v] != v:
                v = parent[v]
            return v
        for a, b in x["edges"]:
            ra, rb = find(a), find(b)
            if ra == rb:
                return True
            parent[ra] = rb
        return False
    if q == 41:
        a, b = 1, 1
        for _ in range(x["n"]):
            a, b = b, a + b
        return a
    if q == 42:
        heights = x["heights"]
        if not heights:
            return 0
        dp = [0] * len(heights)
        for i in range(1, len(heights)):
            dp[i] = dp[i - 1] + abs(heights[i] - heights[i - 1])
            if i > 1:
                dp[i] = min(dp[i], dp[i - 2] + abs(heights[i] - heights[i - 2]))
        return dp[-1]
    if q == 43:
        skip = take = 0
        for value in x["values"]:
            skip, take = max(skip, take), skip + value
        return max(skip, take)
    if q == 44:
        amount, coins = x["amount"], x["coins"]
        dp = [amount + 1] * (amount + 1)
        dp[0] = 0
        for value in range(1, amount + 1):
            dp[value] = min((dp[value - coin] + 1 for coin in coins if coin <= value), default=amount + 1)
        return -1 if dp[amount] > amount else dp[amount]
    if q == 45:
        grid = x["costs"]
        dp = [[0] * len(grid[0]) for _ in grid]
        for r in range(len(grid)):
            for c in range(len(grid[0])):
                dp[r][c] = grid[r][c] + (min(dp[r - 1][c] if r else float("inf"), dp[r][c - 1] if c else float("inf")) if r or c else 0)
        return dp[-1][-1]
    if q == 46:
        out = []
        for start, end in sorted(x["slots"]):
            if out and start <= out[-1][1]:
                out[-1][1] = max(out[-1][1], end)
            else:
                out.append([start, end])
        return out
    if q == 47:
        events = []
        for start, end in x["classes"]:
            events.extend(((start, 1), (end, -1)))
        active = best = 0
        for _, delta in sorted(events):
            active += delta
            best = max(best, active)
        return best
    if q == 48:
        counts, queue, out = Counter(), deque(), []
        for char in x["text"]:
            counts[char] += 1
            queue.append(char)
            while queue and counts[queue[0]] != 1:
                queue.popleft()
            out.append(queue[0] if queue else "#")
        return "".join(out)
    if q == 49:
        return sorted(x["scores"], reverse=True)[x["k"] - 1]
    if q == 50:
        n = x["n"]
        if n < 2:
            return []
        prime = [True] * (n + 1)
        prime[0] = prime[1] = False
        for p in range(2, int(n ** 0.5) + 1):
            if prime[p]:
                for j in range(p * p, n + 1, p):
                    prime[j] = False
        return [i for i, yes in enumerate(prime) if yes]
    raise ValueError(f"Unknown problem {q}")
