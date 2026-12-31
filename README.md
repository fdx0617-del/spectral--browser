<h1 align="center">地物波谱库浏览器</h1>

<p align="center">对比地物光谱，模拟卫星波段反射率，探索同一样本在不同传感器下的表现。</p>

<p align="center">
  <strong>805 条光谱</strong>　·　5 类地物　·　3 套传感器　·　25 个波段
</p>

<p align="center">
  <a href="https://github.com/fdx0617-del/spectral--browser/raw/refs/heads/main/spectral-browser.zip"><strong>下载项目 ZIP</strong></a>　｜　
  <a href="#快速开始">快速开始</a>　｜　
  <a href="spectral-browser/">浏览源码</a>　｜　
  <a href="spectral-browser/comparison.csv">测试数据</a>　｜　
  <a href="docs/地物波谱库浏览器-修改与优化说明.txt">修改说明</a>
</p>

![浏览器运行截图，选中新鲜橡叶 veg104 和 Landsat-8 OLI 近红外 B5 波段](docs/preview.png)

<p align="center"><em>新鲜橡叶的反射率在红光到近红外之间迅速上升。深橙色区域标出 Landsat-8 OLI 的 B5 波段。</em></p>

## 快速开始

1. **下载并解压** [项目压缩包](https://github.com/fdx0617-del/spectral--browser/raw/refs/heads/main/spectral-browser.zip)，打开包含 `index.html` 的文件夹。
2. **启动本地服务**。在该文件夹打开终端，按系统选择一条命令。

   | 系统 | 命令（需安装 Python 3） |
   | :--- | :--- |
   | Windows | `py -m http.server 8000 --bind 127.0.0.1` |
   | macOS / Linux | `python3 -m http.server 8000 --bind 127.0.0.1` |

3. **打开 [本地浏览器页面](http://127.0.0.1:8000)**，搜索 `veg104`，勾选样本，再选择传感器和波段。演示结束后在终端按 `Ctrl+C` 停止服务。

> [!TIP]
> 使用 VS Code 时，也可以安装 Live Server，右键 `index.html` 选择 **Open with Live Server**。直接双击 HTML 可能导致浏览器拦截本地数据读取。

## 同一片橡叶，三个近红外波段

保持样本 `veg104` 不变，依次切换下表中的传感器。即使都叫近红外，各传感器对不同波长的响应权重也有差异，因此模拟结果会随之改变。

| 传感器 | 近红外波段 | 模拟反射率 | 植被指数 NDVI | 水体指数 NDWI |
| :--- | :---: | ---: | ---: | ---: |
| Landsat-8 OLI | **B5** | 0.85781 | 0.78427 | −0.68745 |
| Sentinel-2A MSI | **B8** | 0.84670 | 0.78823 | −0.67070 |
| 高分一号 WFV1 | **B4** | 0.84151 | 0.75700 | −0.68461 |

**还可以试试**

- **对比曲线**　保留已选样本，搜索并勾选另一条记录。将鼠标移到曲线上，比较同一波长处的反射率。
- **查看缺测**　选择 `veg003` 和高分一号 WFV1，查看响应覆盖情况。有效响应区有缺测时，程序会暂停输出该波段的加权值。

## 数据与计算方法

<details>
<summary><strong>样本来自哪里？</strong>　查看分类与缺测情况</summary>

项目收录 [USGS 光谱库第 7 版](https://doi.org/10.3133/ds1035) 的部分 ASD 仪器记录。波长范围为 350 至 2500 nm，采样间隔为 1 nm。采样间隔与仪器光谱分辨率含义不同。

| 项目分类 | 样本数 | 含缺测点的样本数 |
| :--- | ---: | ---: |
| 人造材料 | 263 | 20 |
| 植被 | 218 | 208 |
| 矿物 | 200 | 4 |
| 土壤 | 103 | 11 |
| 水体及冰雪混合样本 | 21 | 9 |
| **合计** | **805** | **252** |

水体类包含 16 条融雪、4 条水与蒙脱石混合样本和 1 条藻类相关记录，不能代表纯水。跨库比较前，应根据原始文件名核对测量环境、材料组成、含水量、粒径和观测角度，并统一单位与光谱分辨率。

</details>

<details>
<summary><strong>如何计算波段反射率和指数？</strong>　查看公式与波段组合</summary>

图中色带表示标称范围。[计算模块](spectral-browser/science.js) 使用传感器光谱响应函数 $S(λ)$ 对样本反射率 $ρ(λ)$ 加权，在对齐的 1 nm 网格上进行梯形积分。

$$
\\rho_{band}=\\frac{\\int \\rho(\\lambda)S(\\lambda)\\,d\\lambda}{\\int S(\\lambda)\\,d\\lambda}
$$

| 传感器 | 绿光 G | 红光 R | 近红外 NIR |
| :--- | :---: | :---: | :---: |
| Landsat-8 OLI | B3 | B4 | B5 |
| Sentinel-2A MSI | B3 | B4 | B8 |
| 高分一号 WFV1 | B2 | B3 | B4 |

- **NDVI** = (NIR − R) / (NIR + R)
- **[NDWI](https://doi.org/10.1080/01431169608948714)** = (G − NIR) / (G + NIR)

每个指数只使用同一传感器的波段。所需波段缺测或分母为零时，页面显示“不可用”。覆盖率仅描述有效样点所占的响应权重。

</details>

<details>
<summary><strong>如何复现测试？</strong>　查看两种对照方法与响应表来源</summary>

在包含 `index.html` 的目录中使用 Node.js 运行 `node test.js`，即可执行边界测试并重新生成 [comparison.csv](spectral-browser/comparison.csv)。

25 个波段各有两组对照，共 50 组结果。每组统计有效配对数、平均绝对差和最大绝对差。

| 对照方法 | 计算范围 | OLI B7 与响应加权值的平均绝对差 |
| :--- | :--- | ---: |
| 标称均值 `nominal` | 标称范围内样点的算术平均 | 0.00078 |
| 全表等权 `full_grid` | 整张响应表范围内的等权梯形平均 | 0.00896 |

B7 两组对照各有 802 条有效记录。差值反映算法差异，不能用来判断相对卫星实测值的精度。

Landsat-8 沿用原项目标注为 RTTOV 的响应表。[Sentinel-2A](https://github.com/acolite/acolite/blob/main/data/RSR/S2A_MSI.txt) 和 [高分一号 WFV1](https://github.com/acolite/acolite/blob/main/data/RSR/GF1_WFV1.txt) 使用 ACOLITE 整理的响应表，可运行 `python import_srf.py` 从[本地原表](spectral-browser/sensor/raw/)重新转换。

</details>

> [!NOTE]
> 本项目用于遥感教学。模拟只考虑光谱响应，未纳入太阳辐照度、大气传输或像元混合效应。高分一号 WFV1 响应表尚未与官方定标表逐点核验。
