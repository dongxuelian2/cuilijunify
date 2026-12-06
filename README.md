# cuilijunify

Image permutation experiment inspired by [obamify](https://github.com/Spu7Nix/obamify).

Rearrange the pixels of a source image to approximate any user-selected target. Every RGBA pixel at the working resolution is preserved exactly.

## Demo

<p align="center"><img src="assets/cuilijunify-demo.gif" width="444" alt="Progressive rearrangement of a programming-language meme into a portrait"></p>

The HD demonstration uses 33 frames at the source resolution of 444 × 663, with 256-color quantization before permutation and contrast-enhanced target luminance rank matching. Every decoded frame preserves the quantized source RGB histogram. The original target photograph is not bundled.

## Run

Open `index.html` through a static HTTP server:

```sh
python3 -m http.server 8000
```

Visit http://localhost:8000, select two images and choose a solver. Processing is local. Download the output as PNG or restore the source using the stored permutation.

## Solvers

- **Recursive color matching:** balanced partitions along the widest RGB range, followed by rank matching; approximately O(N log² N) time.
- **Exact assignment:** Hungarian algorithm minimizing summed squared RGB error, O(N³) time; capped at 1024 pixels.
- **Progressive view:** a series of swaps transforms the source into the result; each intermediate frame remains a permutation.
- **Inverse:** the inverse permutation restores the source pixel array.

Images are sampled onto a common square grid before solving. Conservation applies to the sampled source, not the original full-resolution file. RGB error ignores alpha, but all four channels move together. The target is selected locally rather than bundled.

## Tests

```sh
node --test test/core.test.mjs
```

MIT license for the source code. Inspired by the original obamify project; this is an independent implementation.
