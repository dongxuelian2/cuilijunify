# cuilijunify

Image permutation experiment inspired by [obamify](https://github.com/Spu7Nix/obamify).

Rearrange the pixels of a source image to approximate any user-selected target. Every RGBA pixel at the working resolution is preserved exactly.

## Demo

<table>
<tr>
<td width="50%" align="center"><img src="assets/cuilijunify-demo.gif" width="444" alt="Programming meme permutation"></td>
<td width="50%" align="center"><img src="assets/cuilijunify-demo-2.gif" width="444" alt="Second image permutation"></td>
</tr>
<tr><td align="center">Demo A</td><td align="center">Demo B</td></tr>
</table>

Both GIFs use continuous curved particle paths, staggered departures and spatial matching of equal-colored pixels. Demo A retains 444 × 663; Demo B retains 783 × 1200. The first and final frames are pixel-identical to the previous examples. Overlap and gaps during transit are visualization effects, so intermediate raster histograms need not match the source. The original target photograph is not bundled.

## Run

Open `index.html` through a static HTTP server:

```sh
python3 -m http.server 8000
```

Visit http://localhost:8000, select two images and choose a solver. Processing is local. Download the output as PNG or restore the source using the stored permutation.

## Solvers

- **Recursive color matching:** balanced partitions along the widest RGB range, followed by rank matching; approximately O(N log² N) time.
- **Exact assignment:** Hungarian algorithm minimizing summed squared RGB error, O(N³) time; capped at 1024 pixels.
- **Directed pixel transport:** each source pixel follows its assigned destination along a continuous, deterministic curved path, with staggered departures. The preview permits overlaps and gaps while particles move; the initial and final raster and the exported result are exact.
- **Inverse:** the inverse permutation restores the source pixel array.

Images are sampled onto a common square grid before solving. Conservation applies to the sampled source, not the original full-resolution file. RGB error ignores alpha, but all four channels move together. The target is selected locally rather than bundled.

## Regenerate demo GIFs

```sh
python3 -m pip install numpy Pillow
python3 scripts/render_transport_demos.py assets/cuilijunify-demo.gif assets/cuilijunify-demo-2.gif
```

## Tests

```sh
node --test test/*.test.mjs
```

MIT license for the source code. Inspired by the original obamify project; this is an independent implementation.
