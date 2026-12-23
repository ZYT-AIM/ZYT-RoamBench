# RoamBench

[Project website](https://zyt-aim.github.io/ZYT-RoamBench) · [Task demos](https://zyt-aim.github.io/ZYT-RoamBench/#tasks) · [Results](https://zyt-aim.github.io/ZYT-RoamBench/#experiments)

RoamBench evaluates how well vision-language models can carry out everyday requests as they move through large environments. Can a model find a store that meets a shopper’s needs, return to a place using its own notes, or draw a floor plan after exploring a building?

The **12 tasks** cover route execution, explicit-goal navigation, grounded search, and area survey. The website lets you explore **90 scenes** reconstructed from real venues using 3D Gaussian Splatting and compare **7 models** across **1,755 runs**.

## Citation

[RoamBench: What’s Next for VLMs in General Mobility Beyond Arrival?](https://arxiv.org/abs/2612.36406)

Jinghang Li<sup>*</sup>, Yang Liu<sup>*</sup>, Ziqi Gao<sup>*</sup>, Zihan Huang<sup>*</sup>, Dunbo Ning<sup>*</sup>, Jintao Zhao, Xiangjun Deng, Gang Wang, Chuangrong Chen, Weijie Fu, Peiliang Li, Xiaozhi Chen

<sup>*</sup> These authors contributed equally.

```bibtex
@misc{roambench,
  title = {{RoamBench}: What's Next for {VLMs} in General Mobility Beyond Arrival?},
  author = {Jinghang Li and Yang Liu and Ziqi Gao and Zihan Huang and
    Dunbo Ning and Jintao Zhao and Xiangjun Deng and Gang Wang and
    Chuangrong Chen and Weijie Fu and Peiliang Li and Xiaozhi Chen},
  year = {2026},
  eprint = {2612.36406},
  archivePrefix = {arXiv},
  primaryClass = {cs.RO},
  url = {https://arxiv.org/abs/2612.36406}
}
```

## Local preview

Run `python3 -m http.server 8000` from the repository root and open <http://localhost:8000/>.
