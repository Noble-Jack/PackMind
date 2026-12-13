# PackMind · 公开装箱基准

打开 PackMind.html，进入「多轮实验 → 公开数据基准 → 运行公开基准」。点击任意单元格查看对应解，拖动旋转，左右切换箱号。红色商品的底面未获完整支撑。JSON 含每题输入、原始输入 SHA-256、每种策略的坐标、耗时和校验结果。

数据源为 Eneko Osaba、Esther Villar、Sebastian V. Romero，Benchmark dataset and instance generator for Real-World 3dBPP，Mendeley Data 第 3 版，2024-04-29。[DOI 10.17632/y258s6d939.3](https://doi.org/10.17632/y258s6d939.3)。数据集采用 GPLv3，随附 GPL-3.0.txt。input-only.zip 仅重新打包原数据集 Input 目录中 12 个编号文件，文件内容未变，未使用作者求解结果。cases.js 是这些文件经 instances.py 解析产生的 JSON 格式副本，沿用原数据许可。原始数据见 https://data.mendeley.com/datasets/y258s6d939/3 。

## 复现

在源码目录运行 python instances.py 重建输入。node benchmark_test.js --export 执行 48 次求解，检查解、故意构造的错误与结果导出。python build.py 同步离线 HTML 和 ZIP。python benchmark_ui_test.py 使用 Python Playwright、Pillow 和 Chrome 做浏览器测试。

每个实例包含 10 类商品，每类按文件内数量展开。12 组共 578 件，采用输入文件而非摘要中的数量。按源文件整数单位运算，不替换为原型五类 SKU，不舍入到 5 cm 网格，不套用运费和网络激励。计算时间包含本地求解及验证，不应跨设备直接比较。

## 比较口径

所有策略以剩余长方体切割法生成候选位置，优先安排重件与同箱组。InputFit 保持原方向及组内输入顺序。VolumeFit 按体积降序、优先最低顶面。SpaceFit 按体积降序、优先填充较低空隙。SupportFit 要求箱底或单件底托完整承托，并尝试最多 10 种布局。后三者允许六种正交方向。该组算法为公开实例专用，不等同于竞技场的神经网络、进化搜索或经典算法原版。

通过表示完整清单、方向、边界、碰撞、箱数上限、单箱重量、指定互斥与同箱以及相对高低约束通过本项目的核验。同箱按相关 SKU 的所有副本置于同一箱处理，上下关系按同箱高位商品底面不低于低位商品顶面处理。重心为目标量，另列每箱水平重心到目标的欧氏距离，不自行设置达标阈值。完整支撑按底面覆盖面积另行审查，无完整解时不计算支撑通过。未验证堆压、装入路径等实际作业约束。结果不是官方排名、最优性证明或仓库节约率。

本次 12 组中每组至少有一种策略通过上述题目约束，其中 7 组也满足附加完整支撑要求。其余 5 组是本次求解未找到同时满足两项的方案，不能据此证明无解。
