# 地物波谱库浏览器 · 课程修订版

[下载项目压缩包](spectral-browser.zip) · [查看源码](spectral-browser/) · [修改说明](docs/地物波谱库浏览器-修改与优化说明.txt) · [数据讲解 PPT](docs/spectral.pptx) · [测试结果](spectral-browser/comparison.csv)

解压后在 index.html 所在目录运行 `python -m http.server 8000`，用浏览器打开 http://localhost:8000 。Windows 也可用 `py -m http.server 8000`。请勿直接双击 HTML，浏览器会限制本地 JSON 读取。Plotly 2.35.2 已随包提供。项目是静态 HTML、CSS 与 JavaScript，无需 Java 环境。

## 答辩演示

搜索 veg104（新鲜橡叶），依次选择 Landsat-8 OLI B5、Sentinel-2A MSI B8、高分一号 WFV1 B4。模拟近红外反射率应分别为 0.85781、0.84670、0.84151。再选 veg003 查看高分缺测提示。样本名称只在列表中整理分隔符，保留原文件名与 ID。

## 数据与适用范围

- 基线提交 9a0b5f3a5e3a687f1796e56462aadf66535934c8。data 目录的五个样本文件保持原样。805 条 ASD 记录中，252 条至少有一个 null。采样间隔 1 nm 不代表仪器分辨率。原始场景应通过 original_file 回查 [USGS v7](https://doi.org/10.3133/ds1035)。不能凭连续性认定实验室或卫星来源。
- water 类含 16 条融雪、4 条水与蒙脱石混合样本和 1 条藻类相关记录。分类仅供检索。跨库比较先匹配材料、混合比例、粒径与含水量，再核对光照与观测几何、参考板、仪器和校准。统一单位与有效分辨率后再比较共同有效区间。本项目没有第二个独立光谱库，尚不能验证跨库差异的原因。
- Landsat-8 响应沿用原包标注的 RTTOV 表。新增 [S2A_MSI](https://github.com/acolite/acolite/blob/main/data/RSR/S2A_MSI.txt) 与 [GF1_WFV1](https://github.com/acolite/acolite/blob/main/data/RSR/GF1_WFV1.txt) 来自 ACOLITE，原表在 sensor/raw，运行 python import_srf.py 可重新转换。前者表头指向 ESA 2018 数据，后者注明 Rugang Tang Excel、2019 年整理，未与官方定标表逐点核验。仅供教学，不能外推至其他星或相机。色带表示标称范围，不定义响应函数。
- 使用相同 1 nm 网格的复合梯形积分 ∫ρS dλ / ∫S dλ。仅模拟传感器响应，未加入太阳辐照度、大气或空间混合。拒绝不匹配的网格。覆盖率是有效采样点梯形权重占比。任一非零响应点缺失就不输出加权值，这是项目保守策略，无官方阈值含义。尤其高分表在整个 400–1040 nm 内有微弱响应，可能使更多记录不可用。
- 绿光、红光、近红外分别采用 OLI B3/B4/B5，MSI B3/B4/B8，WFV1 B2/B3/B4。NDWI 使用 [McFeeters 水体定义](https://doi.org/10.1080/01431169608948714)，即 (绿−近红外)/(绿+近红外)。NDVI 为 (近红外−红)/(近红外+红)。只使用本传感器的加权结果，缺测或分母为零不输出。

## 测试与复现

运行 `node test.js` 进行边界测试和 805 条样本批量计算，重建 comparison.csv。各传感器每个波段各有两行，nominal 是标称区间闭区间内样本算术平均，full_grid 是整张响应表波长范围的等权梯形平均（包括带外波长，高分各波段为同一范围）。两者分别与响应加权值配对，逐对取绝对差。后三列为有效配对数、平均绝对差和最大绝对差，均不代表相对卫星实测的误差。
