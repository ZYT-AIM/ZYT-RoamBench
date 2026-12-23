<h1 align="center">RoamBench: What’s Next for VLMs<br>in General Mobility Beyond Arrival?</h1>

<p align="center">
  <strong>ZYT AI Team</strong><br>
  Jinghang Li<sup>&#42;</sup>, Yang Liu<sup>&#42;</sup>, Ziqi Gao<sup>&#42;</sup>, Zihan Huang<sup>&#42;</sup>, Dunbo Ning<sup>&#42;</sup>,<br>
  Jintao Zhao, Xiangjun Deng, Gang Wang, Chuangrong Chen, Weijie Fu, Peiliang Li, Xiaozhi Chen<br>
  <sub><sup>&#42;</sup> These authors contributed equally.</sub>
</p>

<p align="center">
  <a href="https://zyt-aim.github.io/ZYT-RoamBench"><strong>Project website</strong></a> &emsp;
  <a href="https://arxiv.org/abs/2612.36406"><strong>Technical report</strong></a> &emsp;
  <a href="https://zyt-aim.github.io/ZYT-RoamBench/#tasks">Task demos</a> &emsp;
  <a href="#results">Results</a> &emsp;
  <a href="#citation">Citation</a>
</p>

**If a model can find a store two floors up, can it also give someone a walkable route there?** RoamBench tests how general vision-language models (VLMs) follow directions, choose destinations, remember places, and map unfamiliar environments in closed loop.

![Three models reach a clinic two floors above the start. Their floor plans miss parts of the walkable area. The chart compares seven models across tasks.](media/teaser.png)

*In the mall on the left, three models reach the clinic. The floor plans below show what the same models mapped in separate runs on one floor. Each column on the right uses the metric for that task.*

## Scenes and tasks

We reconstructed **90 real-world scenes** across eight venue categories using 3D Gaussian Splatting. The scenes include 22 multi-floor environments, 953,250 m² of walkable space, and 2,720 annotated stores. [Explore the scene gallery](https://zyt-aim.github.io/ZYT-RoamBench/#scenes).

![A three-level shopping mall and its navigation mesh, alongside first-person views of a residential area, market, commercial district, and park.](media/report/scenes.png)

The **12 tasks** fall into four categories according to what the user specifies. In the same mall, a user might give turn-by-turn directions, name a store, ask for somewhere to eat, or request a floor plan. Each request leaves different decisions to the model.

![Four requests in the same mall, showing what the user supplies, which decisions the model makes, and how each output is scored.](media/report/requests.png)

| Request category | What the model decides | Tasks |
| --- | --- | --- |
| Route execution | Which landmarks match the directions and where to turn | Instruction following |
| Explicit-goal navigation | How to reach a given destination | Single goal, image goal, ordered goals, round trip, shortest route |
| Grounded search | Which place fits a description or meets a need, and how to get there | Description-guided search, requirement-guided search |
| Area survey | Where to explore, what to record, and how to use those records | Free exploration, fixed-route memory, memory-guided revisit, floor plan |

## Closed-loop evaluation

At each step, the model receives front, left, and right views, recent visual history, its own notes, and feedback on the last movement. It returns a sequence of actions and can update its notes. If an obstacle blocks a move, the simulator stops the sequence and shows the model where it actually ended up.

![The shared harness sends observations and memory to the model, executes its actions in the reconstructed scene, and evaluates the trajectory and submitted outputs offline.](media/report/harness.png)

We score submitted routes and maps separately from the paths models walk while exploring. **A model can walk around a fountain and still draw a route straight through it.** In panel (a), Gemini 4 Argon did exactly that. In (b), GPT-6 Astra tested a shortcut before including it in its route. Panel (c) shows GPT-6.1 Sol revising the last segment in a different episode.

![The red segment crosses the fountain. The green detour avoids it. A third example shows a corrected final approach to the target.](media/report/routes.png)

## Results

The study covers **1,755 runs with eight models in 26 scenes**. We compared seven of those models under a shared evaluation protocol. GPT-6 Astra and Gemini 4 Argon each reached the named store in **19 of 21** episodes. In 20 separate shortest-route episodes, Astra submitted **15** valid routes and Argon submitted **3**.

| Model | Named goal | Search by description | Valid route | Revisit | Floor-plan IoU |
| --- | ---: | ---: | ---: | ---: | ---: |
| Qwen3.8 Flash | 14.29 | 10.00 | 0.00 | 0.00 | 8.35 |
| DeepSeek V4.1 Flash | 9.52 | 30.00 | 0.00 | 33.33 | 7.26 |
| Claude Sonnet 5.5 | 33.33 | 30.00 | 0.00 | 20.00 | 11.43 |
| Claude Opus 5.5 | 76.19 | 60.00 | 25.00 | 33.33 | 24.17 |
| GPT-6.1 Sol | 71.43 | 75.00 | 70.00 | 33.33 | 33.44 |
| GPT-6 Astra | **90.48** | 85.00 | **75.00** | **46.67** | **44.09** |
| Gemini 4 Argon | **90.48** | **95.00** | 15.00 | 40.00 | 22.30 |

*All values are percentages. The first four columns report task success. Floor-plan IoU measures the overlap between predicted and actual walkable space. Compare models within each column because the tasks use different episode sets. Bold indicates the best score, including ties.*

Even the strongest model on memory-guided revisits completed only **7 of 15** requests using its own records. Across ten scenes, the best mean floor-plan IoU was **44.09%**. [Compare models by task](https://zyt-aim.github.io/ZYT-RoamBench/#experiments).

## Citation

If you use RoamBench in your research, please cite the [technical report](https://arxiv.org/abs/2612.36406).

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

<details>
<summary>Preview the project website locally</summary>

Run `python3 -m http.server 8000` from the repository root and open <http://localhost:8000/>.

</details>
