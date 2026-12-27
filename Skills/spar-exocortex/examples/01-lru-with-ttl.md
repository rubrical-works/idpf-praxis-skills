# Worked Example: LRU Cache with TTL (algorithmic)

This example walks through a complete `/spar-exocortex` invocation on a representative algorithmic problem. Demonstrates: baseline drafting, attacker producing a complexity-blow-up input, challenger choosing a different invariant, execution-backed validation, judge decision with operational-graft applied.

---

## Problem

> "Implement an LRU cache with per-key TTL (time-to-live). `get(key)` returns the value if present and not expired, else null. The capacity limit counts live entries: when a new key arrives at a full cache, drop an expired entry if one is held, and evict the least recently used entry only if every entry is still live."

**Target language:** JavaScript.
**Domain detection:** algorithmic (no architectural / system-design signals).

**Harness shape:** `solve({ capacity, ops })` replays the operations and returns the result of each `get`. Each operation is `[op, key, atMs, value, ttlMs]`; passing the time in keeps runs deterministic.

---

## Step 1 — Baseline

```json
{
  "algorithmSketch": "A Map in recency order. TTL is checked lazily: get checks the entry it reads, and a set on a full cache looks through the entries for an expired one before evicting the least recently used.",
  "targetComplexity": "O(1) get, O(n) insert when full",
  "invariantChoice": "Recency order only; expiry is found lazily, by looking",
  "targetLanguage": "js",
  "implementation": "<the function below, as a string>"
}
```

```js
function solve({ capacity, ops }) {
  const cache = new Map(); // insertion order = recency, oldest first
  const out = [];
  for (const [op, key, at, value, ttlMs] of ops) {
    const entry = cache.get(key);
    if (op === 'get') {
      cache.delete(key);
      if (entry && at < entry.expiry) { cache.set(key, entry); out.push(entry.value); } else out.push(null);
      continue;
    }
    if (!cache.delete(key) && cache.size >= capacity) {
      let victim = cache.keys().next().value;
      for (const [k, e] of cache) if (at >= e.expiry) { victim = k; break; }
      cache.delete(victim);
    }
    cache.set(key, { value, expiry: at + ttlMs });
  }
  return out;
}
```

---

## Step 2 — Attacker

```json
{
  "inputType": "complexity-blow-up",
  "failingInput": "capacity 10000; 20000 sets of distinct keys k0..k19999, each with a very long ttlMs; then get k0 and get k19999",
  "expectedVsActual": {
    "expected": "Insert cost independent of cache size",
    "actual": "Each of the last 10000 inserts looks at all 10000 entries for an expired one, finds none, and only then evicts the least recently used."
  },
  "argumentWhyBreaks": "The baseline keeps no record of which entry expires next, so on a full cache of live entries every insert scans the whole cache: O(n) per insert, about 10^8 entry checks for this input."
}
```

---

## Step 3 — Challenger

```json
{
  "targetComplexity": "O(log n) insert, amortized",
  "invariantChoice": "Eager expiry index: a min-heap of (expiry, key) kept beside the recency Map, so the next entry to expire is always at the top",
  "targetLanguage": "js",
  "implementation": "<the function below, as a string>",
  "argumentWhyResists": "On a full cache the challenger looks only at the top of the heap. If that has not expired, nothing has, and it evicts the least recently used entry without visiting the others.",
  "addressesAttack": true
}
```

```js
function solve({ capacity, ops }) {
  const cache = new Map(); // insertion order = recency, oldest first
  const heap = []; // [expiry, key], soonest first; stale records are skipped
  const swap = (i, j) => { [heap[i], heap[j]] = [heap[j], heap[i]]; };
  const push = (rec) => {
    heap.push(rec);
    for (let i = heap.length - 1; i > 0;) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      swap(i, p); i = p;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) {
        let m = i;
        for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c;
        if (m === i) break;
        swap(i, m); i = m;
      }
    }
    return top;
  };
  const dropOneExpired = (at) => {
    while (heap.length && heap[0][0] <= at) {
      const [expiry, key] = pop();
      if (cache.get(key)?.expiry === expiry) return cache.delete(key);
    }
    return false;
  };
  const out = [];
  for (const [op, key, at, value, ttlMs] of ops) {
    const entry = cache.get(key);
    if (op === 'get') {
      cache.delete(key);
      if (entry && at < entry.expiry) { cache.set(key, entry); out.push(entry.value); } else out.push(null);
      continue;
    }
    if (!cache.delete(key) && cache.size >= capacity && !dropOneExpired(at)) {
      cache.delete(cache.keys().next().value);
    }
    cache.set(key, { value, expiry: at + ttlMs });
    push([at + ttlMs, key]);
  }
  return out;
}
```

---

## Step 4 — Execution

The harness runs both implementations against:
- **standard**: a get/set sequence and an LRU eviction
- **attacker**: the 20000 inserts
- **edge**: get after TTL expiry, an expired entry held while a live one is older, capacity 1

Results (Node 26; your timings will differ):

| Candidate | Case | Outcome | wallClockMs |
|---|---|---|---|
| baseline | standard:get-set | pass | 1 |
| baseline | standard:lru-eviction | pass | 1 |
| baseline | attacker | pass | 1118 |
| baseline | edge:expired-get | pass | 1 |
| baseline | edge:expired-before-live | pass | 1 |
| baseline | edge:capacity-1 | pass | 1 |
| challenger | standard:get-set | pass | 1 |
| challenger | standard:lru-eviction | pass | 1 |
| challenger | attacker | pass | 48 |
| challenger | edge:expired-get | pass | 1 |
| challenger | edge:expired-before-live | pass | 1 |
| challenger | edge:capacity-1 | pass | 1 |

Both are correct on every case. The baseline's `attacker` case takes about 23× longer, the complexity blow-up the attacker predicted.

---

## Step 5 — Judge

```json
{
  "decision": "endorse-challenger",
  "decisiveResult": "challenger wallClockMs on 'attacker' (48ms) against baseline's (1118ms). Both pass every case; the gap comes from scanning on each insert and widens with capacity.",
  "operationalGraft": {
    "applicable": true,
    "wins": ["simplicity", "transparency"],
    "grafts": [
      "The baseline is short enough to trust by reading: keep it in the test suite as an oracle and compare the challenger's outputs against it on random operation sequences.",
      "The baseline's memory is bounded by capacity, while the challenger's heap keeps records for overwritten and evicted keys until they expire: rebuild the heap from the Map when it passes twice the capacity."
    ]
  }
}
```

---

## Decision

**Challenger wins.** The decisive evidence is the wall-clock measurement on the attacker's input. The operational graft matters here: as written, the challenger trades the baseline's bounded memory for speed.

---

## What this example demonstrates

- **Concrete attacker input** (a specific sequence with named counts) is what makes the test executable. A verbal "this might be slow with many keys" would have been rejected.
- **Anti-overlap via invariantChoice** (lazy discovery of expiry against an eager expiry index) is the load-bearing diversity, not paradigm labels.
- **Execution-backed decision** — the judge has wallClockMs in hand and points at a specific result.
- **Operational-graft hybridization** catches the "winner-on-architecture but loser-on-{simplicity,transparency}" case.
