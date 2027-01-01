# CoSTA4D

**Consistent Spatio-Temporal Aggregation for Streaming 4D Human Reconstruction from Uncalibrated Sparse-View Videos**

Zhang Wen<sup>1</sup>, Hanzhang Tu<sup>1</sup>, Zhanfeng Liao<sup>1</sup>, Yunqi Gao<sup>2</sup>, Jiaqi Cao<sup>3</sup>, Chenghong Li<sup>1</sup>, Yebin Liu<sup>1</sup>

<sup>1</sup> [Tsinghua University](https://www.tsinghua.edu.cn/en/) &nbsp; · &nbsp; <sup>2</sup> [Central China Normal University](https://english.ccnu.edu.cn/) &nbsp; · &nbsp; <sup>3</sup> [BOE](https://www.boe.com/)

**Code coming soon.** This repository currently hosts the project page, paper and video results. The reconstruction implementation has not been released.

[**Project page**](https://wenjohn123.github.io/CoSTA4D/) · [**Paper**](docs/CoSTA4D.pdf) · [**Full demo**](https://wenjohn123.github.io/CoSTA4D/media/demo.mp4) · [**Comparisons**](https://wenjohn123.github.io/CoSTA4D/#comparison)

[![CoSTA4D reconstructs a red dress dance from four fixed cameras](docs/figures/teaser.webp)](https://wenjohn123.github.io/CoSTA4D/)

CoSTA4D reconstructs people in motion from four synchronized video streams without supplied camera parameters. Each step uses only past and current observations. A first-frame anchor and recent context help track motion, while repeated observations refine a shared estimate of each fixed camera. Correspondences carry reliable Gaussians into the next frame.

## Explore the results

- [Video gallery](https://wenjohn123.github.io/CoSTA4D/#gallery) — two self-captured dances, 4D-DRESS and DNA-Rendering.
- [Synchronized comparison](https://wenjohn123.github.io/CoSTA4D/#comparison) — compare HiReFF and Forge4D with CoSTA4D at the same instant.
- [Method](https://wenjohn123.github.io/CoSTA4D/#method) — examine the pipeline, camera refinement and Gaussian propagation.
- [Benchmarks](https://wenjohn123.github.io/CoSTA4D/#results) — switch between four datasets and review the hardware used for streaming measurements.

The opening sequence layers five time offsets from the same reconstruction to illustrate movement. The gallery shows the individual video results. All examples are prerecorded.

## Preview the project page locally

The site runs as static files from the `docs/` directory on the `main` branch. No build step is required. For chapter seeking, use a server that supports HTTP byte ranges.

```sh
npx serve docs -l 8000
```

Open [localhost:8000](http://localhost:8000/). The site bundles [Inter](docs/fonts/OFL.txt) under the SIL Open Font License.
