# Everyday India Coding 50

Fifty original coding challenges built around familiar daily situations. This is a separate set from the site's existing 327-question catalog. The stories give context; the input and return rules are the exact problem specifications. Indices are zero-based unless stated otherwise.

## Arrays and everyday records

### EIC-01 · Two tickets for the exact fare · Easy

Ravi has a list of bus ticket prices and a fixed amount of money. Find two different tickets whose prices add up to that amount. Return their indices in increasing order. There is exactly one valid pair.

- **Input:** `prices: number[]`, `amount: number`. **Return:** `[i, j]` with `i < j`.
- **Example:** `prices=[12, 7, 19, 5], amount=24` → `[2, 3]`.
- **Limits:** 2–100,000 prices; each price and the amount fit in a signed 32-bit integer.
- **Hint:** Remember where each earlier price was seen while scanning once.

### EIC-02 · Canteen sales so far · Easy

A canteen records its sales in order. After every sale, show how much it has earned so far that day.

- **Input:** `sales: number[]`. **Return:** an array of running totals of the same length.
- **Example:** `sales=[20, 35, 10]` → `[20, 55, 65]`.
- **Limits:** 0–100,000 non-negative sales; the final total fits in a signed 32-bit integer.
- **Hint:** Carry one total forward as you visit each sale.

### EIC-03 · Longest run of open stalls · Easy

Along a market lane, `1` means a stall is open and `0` means it is closed. Find the longest uninterrupted run of open stalls.

- **Input:** `stalls: number[]` containing only 0 and 1. **Return:** the run length.
- **Example:** `stalls=[1, 1, 0, 1, 1, 1, 0]` → `3`.
- **Limits:** 0–100,000 stalls.
- **Hint:** Reset the current run whenever you reach a closed stall.

### EIC-04 · Missing roll number · Easy

Meena has roll numbers from 1 through `n`, except one number is missing from the attendance sheet. Find it. The list is in any order and has no duplicates.

- **Input:** `numbers: number[]`, `n: number`; the array has `n-1` entries. **Return:** the missing number.
- **Example:** `numbers=[4, 1, 2, 5], n=5` → `3`.
- **Limits:** 1–100,000 for `n`.
- **Hint:** Compare the expected sum with the sum on the sheet.

### EIC-05 · Move empty boxes aside · Easy

A shop shelf uses `0` for an empty box and a positive number for a filled box. Move all empty boxes to the end while keeping the filled boxes in their original order.

- **Input:** `boxes: number[]`. **Return:** the reordered array.
- **Example:** `boxes=[0, 4, 0, 2, 7]` → `[4, 2, 7, 0, 0]`.
- **Limits:** 0–100,000 boxes; values are 0–1,000,000.
- **Hint:** Write filled boxes from the left, then fill the remaining positions with zero.

## Counting and grouping

### EIC-06 · Most requested snack · Easy

Students vote for a snack using its name. Return the name with the most votes. If several names tie, choose the alphabetically smallest name.

- **Input:** `votes: string[]`. **Return:** a snack name, or `""` when there are no votes.
- **Example:** `votes=["samosa", "idli", "idli", "samosa"]` → `"idli"`.
- **Limits:** 0–100,000 votes; names contain 1–30 lowercase English letters.
- **Hint:** Count names, then compare both count and name when choosing the winner.

### EIC-07 · Count exact change pairs · Medium

A tea stall has a list of coin values. Count every pair of positions `i < j` whose values add up to the requested change. Equal-valued coins at different positions are different coins.

- **Input:** `coins: number[]`, `change: number`. **Return:** the number of pairs.
- **Example:** `coins=[5, 5, 2, 8], change=10` → `2`.
- **Limits:** 0–100,000 coins; the answer fits in a signed 32-bit integer.
- **Hint:** For each coin, count how many matching earlier coins have been seen.

### EIC-08 · First repeated token · Easy

At a counter, token numbers are called in order. Find the first token whose number has already been called earlier. If no token repeats, return `-1`.

- **Input:** `tokens: number[]`. **Return:** the repeated token value, or `-1`.
- **Example:** `tokens=[8, 3, 5, 3, 8]` → `3`.
- **Limits:** 0–100,000 tokens; token numbers are non-negative.
- **Hint:** Keep a set of values already called.

### EIC-09 · Common books on two lists · Easy

Two classmates each write down book IDs they can lend. Return the IDs on both lists, without duplicates, in increasing numerical order.

- **Input:** `a: number[]`, `b: number[]`. **Return:** a sorted array of common IDs.
- **Example:** `a=[4, 2, 2, 9], b=[2, 9, 9, 1]` → `[2, 9]`.
- **Limits:** Each list has 0–100,000 IDs.
- **Hint:** Use sets for membership and uniqueness, then sort the result.

### EIC-10 · Count visitors in each hour · Easy

A clinic records the arrival hour for each visitor, from `0` through `23`. Return a 24-element array in which position `h` is the number of visitors who arrived during hour `h`.

- **Input:** `hours: number[]`. **Return:** a 24-element count array.
- **Example:** `hours=[9, 9, 10, 9]` → an array with `3` at index 9, `1` at index 10, and `0` elsewhere.
- **Limits:** 0–100,000 visitors; every hour is 0–23.
- **Hint:** Use the hour directly as an index into a fixed-size counter array.

## Search and ordering

### EIC-11 · Find a ticket number · Easy

Ticket numbers are already sorted in increasing order. Find the position of a requested number, or `-1` if it is absent. All numbers are distinct.

- **Input:** `tickets: number[]`, `target: number`. **Return:** an index or `-1`.
- **Example:** `tickets=[4, 10, 16, 25], target=16` → `2`.
- **Limits:** 0–100,000 tickets.
- **Hint:** Repeatedly discard the half that cannot contain the target.

### EIC-12 · First affordable item · Easy

Prices on a shelf are sorted in increasing order. Find the index of the first price that is at least the amount Arjun has. If all prices are smaller, return the list length.

- **Input:** `prices: number[]`, `amount: number`. **Return:** an index from 0 through `prices.length`.
- **Example:** `prices=[10, 20, 20, 35], amount=20` → `1`.
- **Limits:** 0–100,000 prices; duplicates are allowed.
- **Hint:** Binary search for the first position satisfying `price >= amount`.

### EIC-13 · Last price within budget · Easy

Prices are sorted in increasing order. Find the index of the last price no greater than a student's budget. Return `-1` if nothing is affordable.

- **Input:** `prices: number[]`, `budget: number`. **Return:** an index or `-1`.
- **Example:** `prices=[10, 20, 20, 35], budget=20` → `2`.
- **Limits:** 0–100,000 prices; duplicates are allowed.
- **Hint:** Find the first price above the budget, then step back once.

### EIC-14 · Minimum van capacity · Medium

Packages must be delivered in their listed order over at most `days` days. A van carries a consecutive group each day and its total load cannot exceed its capacity. Find the smallest capacity that allows all packages to be delivered in time.

- **Input:** `weights: number[]`, `days: number`. **Return:** the minimum capacity.
- **Example:** `weights=[3, 2, 2, 4, 1, 4], days=3` → `6`.
- **Limits:** 1–100,000 positive weights; 1–100,000 days; total weight fits in a signed 32-bit integer.
- **Hint:** Test a capacity by counting needed days, then binary search the answer.

### EIC-15 · Sort students by score · Medium

A teacher has equal-length arrays of student names and test scores. Return the names ordered from highest score to lowest. Break equal-score ties alphabetically by name.

- **Input:** `names: string[]`, `scores: number[]`. **Return:** reordered names.
- **Example:** `names=["Asha", "Ravi", "Meena"], scores=[80, 90, 80]` → `["Ravi", "Asha", "Meena"]`.
- **Limits:** 0–100,000 students; names are non-empty and unique.
- **Hint:** Sort name-score pairs with a two-part comparison.

## Messages and strings

### EIC-16 · Clean a notice title · Easy

A notice board title may have extra spaces before, after, or between words. Return the words separated by exactly one space, with no space at either end.

- **Input:** `title: string`. **Return:** the cleaned title.
- **Example:** `"  Exam   starts tomorrow  "` → `"Exam starts tomorrow"`.
- **Limits:** 0–100,000 characters; only the ordinary space character needs cleaning.
- **Hint:** Split into non-empty words and join them with one space.

### EIC-17 · Reverse the words in a message · Easy

Priya wants the words of a message in reverse order, but the letters inside each word should stay the same. Ignore extra spaces in the input and use one space in the result.

- **Input:** `message: string`. **Return:** the reordered message.
- **Example:** `"  come home  early "` → `"early home come"`.
- **Limits:** 0–100,000 characters; words are separated by ordinary spaces.
- **Hint:** Extract the words first, reverse their order, then join them.

### EIC-18 · Same letters on two cards · Easy

Two cards contain lowercase English letters. Decide whether they contain the same letters with the same frequencies, regardless of order.

- **Input:** `a: string`, `b: string`. **Return:** `true` or `false`.
- **Example:** `a="silent", b="listen"` → `true`.
- **Limits:** Each string has 0–100,000 lowercase letters.
- **Hint:** Compare character counts after checking the lengths.

### EIC-19 · Longest stretch without a repeated letter · Medium

A message is written using lowercase English letters. Find the length of its longest consecutive stretch in which no letter appears twice.

- **Input:** `message: string`. **Return:** the maximum length.
- **Example:** `"abcaef"` → `5` because `"bcaef"` has no repeated letter.
- **Limits:** 0–100,000 lowercase letters.
- **Hint:** Move the left edge of a window past the previous occurrence of a repeated letter.

### EIC-20 · Shortest complete note · Medium

A note must contain each letter of the word `"abc"` at least once. Find the length of the shortest consecutive piece of the note that does so. Return `0` if no such piece exists.

- **Input:** `note: string`. **Return:** the minimum length or `0`.
- **Example:** `"aaabcbc"` → `3` for `"abc"`.
- **Limits:** 0–100,000 lowercase letters.
- **Hint:** Expand a window until it contains a, b, and c; then shrink it while it still qualifies.

## Time and sliding windows

### EIC-21 · Busiest three days · Easy

A stall records daily customer counts. Find the largest total over any three consecutive days. If fewer than three days are recorded, return `0`.

- **Input:** `counts: number[]`. **Return:** the largest three-day total or `0`.
- **Example:** `counts=[4, 7, 2, 9, 1]` → `18` from `[7, 2, 9]`.
- **Limits:** 0–100,000 non-negative counts; totals fit in a signed 32-bit integer.
- **Hint:** Update a three-day sum by adding the new day and removing the oldest one.

### EIC-22 · Longest study streak with breaks · Medium

In a study log, `1` means a study day and `0` means a missed day. If a student may change at most `k` missed days to study days, find the longest possible consecutive study streak.

- **Input:** `days: number[]`, `k: number`. **Return:** the maximum streak length.
- **Example:** `days=[1, 0, 1, 0, 1, 1], k=1` → `4`.
- **Limits:** 0–100,000 days; entries are 0 or 1; 0 ≤ `k` ≤ number of days.
- **Hint:** Keep a window containing at most `k` zeros.

### EIC-23 · Smallest bill window · Medium

Daily sales are positive numbers. Find the length of the shortest consecutive run of days whose total sales reach at least a target. Return `0` if no run reaches it.

- **Input:** `target: number`, `sales: number[]`. **Return:** the minimum run length or `0`.
- **Example:** `target=7, sales=[2, 3, 1, 2, 4, 3]` → `2` from `[4, 3]`.
- **Limits:** 0–100,000 positive sales; target is positive; total fits in a signed 32-bit integer.
- **Hint:** Positive values let you shrink a qualifying window from the left.

### EIC-24 · First crowded day in each week · Medium

For each window of `k` consecutive days, report the first day in that window whose visitor count is at least `limit`. Report `-1` if none qualifies. Return day indices, not visitor counts.

- **Input:** `visitors: number[]`, `k: number`, `limit: number`. **Return:** an array with one index per window.
- **Example:** `visitors=[2, 8, 3, 9], k=2, limit=7` → `[1, 1, 3]`.
- **Limits:** 1 ≤ `k` ≤ number of days ≤ 100,000.
- **Hint:** Keep qualifying indices in a queue and drop those that leave the window.

### EIC-25 · Fewest buses for all students · Medium

Groups of students must board buses in their listed order. Each bus takes one or more consecutive groups and has at most `capacity` seats. Return the minimum number of buses. If any group alone exceeds capacity, return `-1`.

- **Input:** `groups: number[]`, `capacity: number`. **Return:** the minimum bus count, or `-1`.
- **Example:** `groups=[3, 4, 2, 5], capacity=7` → `2`.
- **Limits:** 0–100,000 positive group sizes; capacity is positive; an empty list needs 0 buses.
- **Hint:** Fill the current bus until the next group no longer fits.

## Counters, stacks, and queues

### EIC-26 · Check paired brackets in a form · Easy

A form uses `()`, `[]`, and `{}` to group parts of an expression. Decide whether every opening bracket has a matching closing bracket in the correct order. Other characters do not appear.

- **Input:** `form: string`. **Return:** `true` if the brackets are valid, otherwise `false`.
- **Example:** `"{[()]}"` → `true`; `"([)]"` → `false`.
- **Limits:** 0–100,000 bracket characters.
- **Hint:** The most recently opened bracket must close first.

### EIC-27 · Next busier day · Medium

A shop records customers for each day. For every day, find how many days pass before a day with strictly more customers. Use `0` when no busier day comes later.

- **Input:** `visitors: number[]`. **Return:** an array of waiting times.
- **Example:** `visitors=[10, 12, 9, 15]` → `[1, 2, 1, 0]`.
- **Limits:** 0–100,000 non-negative counts.
- **Hint:** Keep the indices of days still waiting for a larger value on a stack.

### EIC-28 · Process a token queue · Easy

A service desk receives a sequence of operations: a positive number adds that token to the back of a queue, and `-1` calls and removes the front token. For each `-1`, report the called token, or `-1` if the queue is empty.

- **Input:** `operations: number[]`. **Return:** one number for each `-1` operation.
- **Example:** `operations=[5, 8, -1, 3, -1, -1]` → `[5, 8, 3]`.
- **Limits:** 0–100,000 operations; token numbers are positive.
- **Hint:** Use a queue or an array with a moving front index.

### EIC-29 · Undo the last entries · Medium

A clerk enters positive amounts into a daily register. An operation of `-1` cancels the most recent amount still in the register. Return the final total. It is guaranteed that a cancel operation has an amount to remove.

- **Input:** `operations: number[]`. **Return:** the final total.
- **Example:** `operations=[10, 20, -1, 7]` → `17`.
- **Limits:** 0–100,000 operations; the total fits in a signed 32-bit integer.
- **Hint:** Keep entered amounts on a stack so the newest one is easy to remove.

### EIC-30 · Lowest balance after each entry · Medium

A ledger receives operations in order. A positive number adds a balance entry, while `-1` removes the newest entry. After each operation, report the smallest entry still present, or `-1` when there are none. A removal is guaranteed to have an entry to remove.

- **Input:** `operations: number[]`. **Return:** an array with one minimum per operation.
- **Example:** `operations=[8, 3, 5, -1, -1]` → `[8, 3, 3, 3, 8]`.
- **Limits:** 0–100,000 operations; added values are positive.
- **Hint:** Store the smallest value so far alongside each stacked entry.

## Rows, seats, and maps

### EIC-31 · Count available seats by row · Easy

A classroom chart uses `0` for an empty seat and `1` for an occupied seat. Return the number of empty seats in each row.

- **Input:** `seats: number[][]`. **Return:** one count per row.
- **Example:** `seats=[[1,0,0],[0,1,0]]` → `[2, 2]`.
- **Limits:** 0–500 rows, each with 0–500 seats; entries are 0 or 1.
- **Hint:** Count zeros independently in each row.

### EIC-32 · Largest open seating area · Medium

In a seating chart, `1` marks an available seat and `0` marks a blocked seat. Seats belong to the same open area when connected up, down, left, or right. Find the size of the largest open area.

- **Input:** `seats: number[][]`. **Return:** the largest area size, or `0` if there is none.
- **Example:** `seats=[[1,1,0],[0,1,0],[1,0,1]]` → `3`.
- **Limits:** At most 40,000 cells in a rectangular grid; entries are 0 or 1.
- **Hint:** Visit each unvisited open seat and count its whole connected component.

### EIC-33 · Shortest path through a hall · Medium

A hall is a grid with `0` for an open square and `1` for a blocked square. Starting at the top-left square, find the fewest up, down, left, or right moves needed to reach the bottom-right square. Return `-1` if either end is blocked or no route exists.

- **Input:** `hall: number[][]`. **Return:** the minimum move count or `-1`.
- **Example:** `hall=[[0,0,1],[1,0,0],[1,1,0]]` → `4`.
- **Limits:** 1–200 rows and columns; at most 40,000 cells.
- **Hint:** Breadth-first search finds the shortest path in an unweighted grid.

### EIC-34 · Recolour a festival chart · Easy

A chart uses a number for each coloured square. Starting at `(row, col)`, recolour that square and all four-directionally connected squares of its original colour. Return the updated chart.

- **Input:** `chart: number[][]`, `row: number`, `col: number`, `newColour: number`. **Return:** the recoloured grid.
- **Example:** `chart=[[1,1,2],[1,2,2]], row=0, col=0, newColour=3` → `[[3,3,2],[3,2,2]]`.
- **Limits:** At most 40,000 cells; `(row, col)` is valid; colours fit in a signed 32-bit integer.
- **Hint:** Remember the starting colour and stop at squares with a different colour.

### EIC-35 · Rotate a square seating chart · Medium

The teacher wants to rotate an `n × n` seating chart 90 degrees clockwise. Return the rotated chart.

- **Input:** `chart: number[][]` with `n` rows of length `n`. **Return:** the rotated grid.
- **Example:** `chart=[[1,2],[3,4]]` → `[[3,1],[4,2]]`.
- **Limits:** 0 ≤ `n` ≤ 200; seat numbers fit in a signed 32-bit integer.
- **Hint:** A value at `(r, c)` moves to `(c, n-1-r)`.

## Groups and routes

### EIC-36 · Count study circles · Medium

Students form study circles through direct or indirect friendships. A square matrix has `1` at `[i][j]` when students `i` and `j` know each other. Count the groups of connected students. Every student knows themselves, and friendships are mutual.

- **Input:** `knows: number[][]`. **Return:** the number of groups.
- **Example:** `knows=[[1,1,0],[1,1,0],[0,0,1]]` → `2`.
- **Limits:** 1–300 students; the matrix is square and symmetric.
- **Hint:** Start a graph search from each student who has not joined a known group.

### EIC-37 · Fewest stops to the library · Medium

A bus map is an undirected graph. An edge `[a,b]` means a direct bus connects stops `a` and `b`. Find the fewest rides needed from `start` to `end`, or `-1` if there is no route.

- **Input:** `n: number`, `edges: number[][]`, `start: number`, `end: number`. **Return:** a ride count or `-1`.
- **Example:** `n=4, edges=[[0,1],[1,2],[0,3],[3,2]], start=0, end=2` → `2`.
- **Limits:** 1–100,000 stops; 0–200,000 valid edges; stop IDs are 0 through `n-1`.
- **Hint:** Breadth-first search explores all one-ride destinations before two-ride destinations.

### EIC-38 · Students without a partner · Easy

Each pair `[a,b]` means students `a` and `b` agreed to study together. Count students who appear in no pair. Duplicate pairs do not change the answer.

- **Input:** `n: number`, `pairs: number[][]`. **Return:** the number without a partner.
- **Example:** `n=5, pairs=[[0,1],[1,2],[0,1]]` → `2`.
- **Limits:** 0–100,000 students; 0–200,000 valid pairs; IDs are 0 through `n-1`.
- **Hint:** Mark every ID found in a pair, then count unmarked IDs.

### EIC-39 · Order the training sessions · Medium

Some training sessions must happen before others. An edge `[a,b]` means session `a` must finish before session `b`. Return a valid order of all session IDs. When several sessions are ready, always choose the smallest ID. Return an empty array if the requirements contain a cycle.

- **Input:** `n: number`, `requirements: number[][]`. **Return:** a deterministic ordering or `[]`.
- **Example:** `n=4, requirements=[[0,2],[1,2],[2,3]]` → `[0,1,2,3]`.
- **Limits:** 0–100,000 sessions; 0–200,000 valid, distinct requirements.
- **Hint:** Use indegrees and a min-priority queue of ready sessions.

### EIC-40 · Detect a circular bus route · Medium

An undirected bus network has stops numbered from `0` to `n-1`. Decide whether its direct connections contain a cycle of at least three distinct stops. No edge connects a stop to itself, and no pair appears twice.

- **Input:** `n: number`, `edges: number[][]`. **Return:** `true` if a cycle exists, else `false`.
- **Example:** `n=3, edges=[[0,1],[1,2],[2,0]]` → `true`.
- **Limits:** 0–100,000 stops; 0–200,000 valid edges.
- **Hint:** When exploring a neighbour that was already visited, check whether it is the parent stop.

## Planning with earlier answers

### EIC-41 · Ways to reach the classroom · Easy

A staircase has `n` steps. A student may climb one or two steps at a time. Count the different sequences of moves that land exactly on step `n`.

- **Input:** `n: number`. **Return:** the number of ways.
- **Example:** `n=4` → `5`.
- **Limits:** 0 ≤ `n` ≤ 49; there is one way to climb zero steps. The answer fits in a signed 64-bit integer.
- **Hint:** The last move came from either step `n-1` or step `n-2`.

### EIC-42 · Least tiring path across platforms · Easy

Platforms are in a line with given heights. A student starts at index `0` and can jump forward by one or two platforms. Each jump costs the absolute height difference. Find the minimum total cost to reach the last platform.

- **Input:** `heights: number[]`. **Return:** the minimum cost; return `0` for an empty list.
- **Example:** `heights=[10,30,40,20]` → `30`.
- **Limits:** 0–100,000 heights; values and final cost fit in a signed 32-bit integer.
- **Hint:** At each platform, compare arriving from one step back and two steps back.

### EIC-43 · Choose non-adjacent sale days · Medium

A shop owner can run a promotion on selected days, but never on two consecutive days. Each day has a predicted extra sale value. Find the largest total obtainable; choosing no days is allowed.

- **Input:** `values: number[]`. **Return:** the maximum total.
- **Example:** `values=[2,7,9,3,1]` → `12` from days 0, 2, and 4.
- **Limits:** 0–100,000 non-negative values; total fits in a signed 32-bit integer.
- **Hint:** For each day, compare skipping it with taking it after skipping the previous day.

### EIC-44 · Fewest coins for change · Medium

A cashier has unlimited coins of each listed positive denomination. Find the fewest coins needed to make an exact amount. Return `-1` when it is impossible.

- **Input:** `coins: number[]`, `amount: number`. **Return:** the minimum count or `-1`.
- **Example:** `coins=[1,3,4], amount=6` → `2` using two 3-value coins.
- **Limits:** 1–100 denominations; 0 ≤ amount ≤ 10,000.
- **Hint:** For each amount, try one last coin after solving the smaller amount.

### EIC-45 · Cheapest walk across a grid · Medium

Every square of a rectangular grid has a non-negative walking cost. Start at the top-left square and reach the bottom-right square by moving only right or down. Include the costs of both the start and finish squares.

- **Input:** `costs: number[][]`. **Return:** the minimum total cost.
- **Example:** `costs=[[1,3,1],[1,5,1],[4,2,1]]` → `7`.
- **Limits:** 1–200 rows and columns; totals fit in a signed 32-bit integer.
- **Hint:** A square can only be reached from the square above or to its left.

## Schedules and useful checks

### EIC-46 · Merge overlapping clinic slots · Medium

A clinic has appointment blocks `[start,end]` with `start ≤ end`. Merge blocks that overlap or touch and return the disjoint blocks sorted by start time.

- **Input:** `slots: number[][]`. **Return:** merged `[start,end]` pairs.
- **Example:** `slots=[[1,3],[2,6],[8,10],[10,12]]` → `[[1,6],[8,12]]`.
- **Limits:** 0–100,000 blocks; times fit in a signed 32-bit integer.
- **Hint:** Sort by start time, then grow the latest merged block while the next one touches it.

### EIC-47 · Minimum rooms for classes · Medium

Each class occupies a half-open interval `[start,end)`, so a class ending at time `t` frees its room for a class starting at `t`. Find the minimum number of rooms needed for all classes.

- **Input:** `classes: number[][]`. **Return:** the minimum room count.
- **Example:** `classes=[[1,4],[2,5],[4,6]]` → `2`.
- **Limits:** 0–100,000 classes; every start is strictly before its end.
- **Hint:** Sort starts and ends separately, and reuse a room when an end is no later than a start.

### EIC-48 · First unique letter while typing · Medium

A student types lowercase English letters one by one. After each letter, show the first letter in the text so far that has appeared exactly once. Use `#` if there is none. Return all answers joined into one string.

- **Input:** `text: string`. **Return:** a string of equal length.
- **Example:** `"aabc"` → `"a#bb"`.
- **Limits:** 0–100,000 lowercase letters.
- **Hint:** Count letters and keep candidates in their arrival order in a queue.

### EIC-49 · Kth highest score · Medium

A teacher has test scores and wants the `k`th highest score when duplicate scores count as separate positions. For example, the second highest in `[8,8,5]` is `8`.

- **Input:** `scores: number[]`, `k: number`. **Return:** the `k`th highest score.
- **Example:** `scores=[5,1,8,3], k=2` → `5`.
- **Limits:** 1 ≤ `k` ≤ number of scores ≤ 100,000.
- **Hint:** Sort descending or keep a min-heap of the best `k` scores.

### EIC-50 · Prime numbers for a classroom chart · Medium

A maths teacher wants every prime number no greater than `n`, in increasing order. Return the full list. Zero and one are not prime.

- **Input:** `n: number`. **Return:** an array of primes at most `n`.
- **Example:** `n=10` → `[2,3,5,7]`.
- **Limits:** 0 ≤ `n` ≤ 1,000,000.
- **Hint:** Mark multiples starting at `p × p` for each still-unmarked prime `p`.
