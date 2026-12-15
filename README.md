# TourBench

[![Tests](https://github.com/MustafaSoyy/tourbench/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/MustafaSoyy/tourbench/actions/workflows/test.yml)

**[Open the route laboratory ↗](https://mustafasoyy.github.io/tourbench/)** · [Solver](engine.mjs) · [Regression tests](engine.test.mjs)

How far does a fast route fall short of the optimum? Move stops on a map, replay every 2-opt reversal and measure three approaches on identical coordinates.

[![TourBench in Chrome](https://github.com/MustafaSoyy/MustafaSoyy/raw/refs/heads/main/tourbench.png)](https://mustafasoyy.github.io/tourbench/)

## A reproducible experiment

Open **Harbor**, select **Nearest neighbor**, then press **Replay**. The dashed line keeps the initial tour visible. Finally select **Held–Karp**. The depot counts as one stop.

| Algorithm | Closed distance | Decision |
| --- | ---: | --- |
| Nearest neighbor | 316.34 | Visit the closest unvisited point |
| 2-opt | 243.18 | Reverse sections that shorten the tour |
| Held–Karp | 235.74 | Minimize over all subsets and endpoints |

On this input, local improvements save about 23% over greedy routing. The remaining gap is a concrete counterexample to the claim that a 2-opt local minimum must be globally optimal.

## Bring your own data

Use **Edit coordinates** to paste one x,y pair per line. The origin is at the top left. The first row is the depot. A 30 by 40 rectangle should give a minimum length of 140.

```text
10,10
40,10
40,50
10,50
```

Click empty space to add a stop, drag a stop to reposition it, or Shift-click it to remove it. The text editor also works without a pointer. Undo retains up to 40 maps. CSV exports the displayed route with a final return to D. SVG exports a standalone map.

## Algorithm notes

For a visited subset S and endpoint j, the dynamic program stores the minimum cost of reaching j from D after visiting exactly S. It tries each predecessor in S excluding j and stores the winning predecessor for reconstruction. The final edge returns to D.

| Method | Work | Scope |
| --- | --- | --- |
| Greedy | O(n²) | 3–60 stops |
| 2-opt | O(n²) edge comparisons per sweep, plus route copies for accepted changes | 3–60 stops |
| Exact | O(n² 2ⁿ) time and O(n 2ⁿ) memory | 3–14 stops |

The 14-stop limit keeps the browser responsive. All measurements are Euclidean grid units. The model omits roads, traffic and vehicle constraints. The tests compare exact solutions against permutation search and verify strict improvement at each reversal.

## Run locally

Use Python 3 for a local static server and Node.js 22+ for tests. Run these commands from the repository root. No package installation is required.

```sh
node --test
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost](http://127.0.0.1:8000/). Use HTTP so the browser can load the JavaScript modules. The UI, computation engine and tests are separate files.
