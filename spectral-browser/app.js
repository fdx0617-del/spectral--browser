let spectra = [];
let selectedIds = [];
// 传感器波段数据
let sensorBands = {
  landsat8: [],
  sentinel2: []
};

// 存储传感器真实光谱响应函数（SRF）
let sensorSRF = {
    landsat8: null,
    sentinel2: null
};

// 当前选择的传感器
let currentSensor = "none";
let currentBandId = null;

// 获取传感器选择框
const sensorSelect = document.getElementById("sensorSelect");
// ================= 科学解释模块 =================

// 1. 声明一个全局变量用于存储数据
let explanationsData = {};

// 2. 加载 data/band_explanation.json 文件
fetch("./data/band_explanation.json")
    .then(res => {
        if (!res.ok) throw new Error("未找到 band_explanation.json");
        return res.json();
    })
    .then(data => {
        explanationsData = data; if(currentBandId) updateBandExplanation(currentSensor,currentBandId);
        console.log("科学解释数据加载成功");
    })
    .catch(err => {
        console.warn("加载科学解释失败（请检查文件路径）:", err);
    });

// 3. 定义更新底部卡片的函数
function updateBandExplanation(sensor, bandId) {
    const container = document.getElementById("explanation");
    if (!container) return;

    // 根据传感器（landsat8/sentinel2）和波段（B1-B9等）读取对应的解释
    const explanation = explanationsData?.[sensor]?.[bandId];

    if (explanation) {
        // 如果有数据，渲染科学解释
        container.innerHTML = `<p style="line-height: 1.6; color: #333;">${explanation}</p>`;
    } else {
        // 如果没数据（验收标准4），显示降级提示
        container.innerHTML = `<p style="color: #888;">暂无 ${bandId} 波段的科学解释，请补充 band_explanation.json 文件。</p>`;
    }
}

async function loadSensor(key){
  const get=async path=>{
    const response=await fetch(path);
    if(!response.ok) throw Error(path);
    return response.json();
  };
  try {
    const [meta,table]=await Promise.all([get('sensor/'+key+'.json'),get('sensor/srf/'+key+'_srf.json')]);
    if(table.wavelength_unit!=='nm'||meta.unit!=='nm') throw Error('波长单位错误');
    sensorBands[key]=meta.bands;
    sensorSRF[key]=table.bands;
  } catch(err){
    console.error(err);
    sensorBands[key]=null;
  }
  if(currentSensor===key){renderBands();updateChart();}
}
Object.keys(channels).forEach(loadSensor);

sensorSelect.addEventListener("change", () => {
  currentSensor = sensorSelect.value;
  currentBandId = null;    // 切换传感器时清空高亮
  renderBands();           // ← 新增
  updateChart();
});

function renderBands() {
    const box = document.getElementById("bandList");
    if (!box) return;

    const bands = sensorBands[currentSensor] || [];
    box.textContent = sensorBands[currentSensor]===null ? "传感器数据读取失败，无法模拟" : "";

    bands.forEach(b => {
        const btn = document.createElement("button");
        btn.className = "band-btn" + (b.id === currentBandId ? " active" : "");
        btn.innerHTML = `<b>${b.id}</b> ${b.name_cn}<br>
                         <small>${b.min}–${b.max} nm</small>`;
        btn.addEventListener("click", () => {
            currentBandId = b.id;
            updateChart();
        });
        box.appendChild(btn);
    });
}

// 获取网页控件
const searchInput = document.getElementById("searchInput");
const categorySelect = document.getElementById("categorySelect");
const spectrumList = document.getElementById("spectrumList");
const selectedChips = document.getElementById("selectedChips");
const clearBtn = document.getElementById("clearSpectraBtn");

// 加载真实USGS光谱数据
const dataFiles = [
    "./data/vegetation_batch.json",
    "./data/water.json",
    "./data/soil.json",
    "./data/mineral.json",
    "./data/manmade.json"
];

Promise.all(dataFiles.map(f =>
    fetch(f).then(r => {
        if (!r.ok) throw new Error("HTTP " + r.status + " on " + f);
        return r.json();
    })
))
.then(results => {
    spectra = results.flat();
    console.log("成功加载光谱数量:", spectra.length);

    const byCat = spectra.reduce((acc, s) => {
        acc[s.category] = (acc[s.category] || 0) + 1;
        return acc;
    }, {});
    console.log("按类别统计:", byCat);

    renderOptions();
    renderSelectedChips();
    updateChart();
})
.catch(err => console.error("读取光谱失败:", err));

// 更新选择列表
function renderOptions() {
  const keyword = searchInput.value.trim().toLowerCase().replaceAll("_"," ");
  const category = categorySelect.value;

  const filtered = spectra.filter(s => {
    const nameMatch =
      (s.name_cn || "").toLowerCase().includes(keyword) ||
      s.id.toLowerCase().includes(keyword) || s.name.replaceAll("_"," ").toLowerCase().includes(keyword);
    const catMatch = category === "all" || s.category === category;
    return nameMatch && catMatch;
  });

  spectrumList.innerHTML = "";

  if (filtered.length === 0) {
    spectrumList.innerHTML = "<div style='color:#888;font-size:13px;padding:6px;'>没有匹配的样本</div>";
    return;
  }

  filtered.forEach(s => {
    const item = document.createElement("label");
    item.className = "spectrum-item";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.value = s.id;
    cb.checked = selectedIds.includes(s.id);
    cb.addEventListener("change", () => toggleSpectrum(s));

    const text = document.createElement("span");
    text.textContent = s.name_cn
      ? s.name_cn + "（" + s.name + "）"
      : s.name;

    text.textContent = s.id + " · " + text.textContent.replaceAll("_"," ");
    item.appendChild(cb);
    item.appendChild(text);
    spectrumList.appendChild(item);
  });
}

function toggleSpectrum(s) {
  const i = selectedIds.indexOf(s.id);
  if (i === -1) selectedIds.push(s.id);
  else selectedIds.splice(i, 1);

  renderSelectedChips();

  updateChart();
}

function renderSelectedChips() {
  selectedChips.innerHTML = "";

  if (selectedIds.length === 0) {
    selectedChips.textContent = "（尚未选择）";
    return;
  }

  selectedIds.forEach(id => {
    const s = spectra.find(x => x.id === id);
    if (!s) return;

    const chip = document.createElement("span");
    chip.className = "chip";

    const label = document.createElement("span");
    label.textContent = s.name_cn || s.name;

    const x = document.createElement("span");
    x.className = "chip-x";
    x.textContent = "×";
    x.onclick = () => {
      const i = selectedIds.indexOf(id);
      if (i !== -1) selectedIds.splice(i, 1);
      renderOptions();
      renderSelectedChips();
      updateChart();
    };

    chip.appendChild(label);
    chip.appendChild(x);
    selectedChips.appendChild(chip);
  });
}

function showSampleInfo(s) {
    const box = document.getElementById("sampleInfo");
    if (!box) return;

    const rows = [
        { label: "名称", value: (s.name_cn ? s.name_cn + " / " : "") + (s.name || "-") },
        { label: "类别", value: s.category || "-" },
        { label: "来源", value: s.source || "-" },
        { label: "Sample ID", value: s.sample_id || "-" },
        { label: "缺测点数", value: s.reflectance.filter(v=>!Number.isFinite(v)).length },
        { label: "仪器系列", value: s.measurement || "-" }
    ];

    box.innerHTML = rows.map(r => `
        <div class="info-row">
            <span class="label">${r.label}：</span>
            <span class="value">${r.value}</span>
        </div>
    `).join("");
}
// 搜索
searchInput.addEventListener("input", renderOptions);

// 类别筛选
categorySelect.addEventListener("change", renderOptions);

// 清空
clearBtn.addEventListener("click", () => {
  selectedIds = [];
  renderOptions();
  renderSelectedChips();
  document.getElementById("bandResult").textContent =
    "请点击图中的传感器波段查看反射率";
  const info = document.getElementById("sampleInfo");
  if (info) info.innerHTML = "";
  updateChart();
});

// 绘制多条光谱
function updateChart() 
{
  const selected = spectra.filter(s =>
    selectedIds.includes(s.id)
  );

  const active=spectra.find(s=>s.id===selectedIds.at(-1));
  if(active) showSampleInfo(active);
  else document.getElementById("sampleInfo").textContent="尚未选择";
  if(currentBandId) queryBandByWavelength(null,currentBandId);
  else {
    document.getElementById("bandResult").textContent="请选择传感器并点击波段";
    document.getElementById("explanation").textContent="点击波段后显示解释";
  }
  const traces = selected.map(s => ({
    x: s.wavelength,
    y: s.reflectance,
    type: "scatter",
    mode: "lines",
    name: s.name_cn || s.name,
    connectgaps: false
  }));

  // 获取当前传感器的波段
const bands = sensorBands[currentSensor] || [];

// 创建波段半透明背景区域
const shapes = bands.map(band => {
    const isActive = band.id === currentBandId;
    return {
        type: "rect",
        xref: "x",
        yref: "paper",
        x0: band.min,
        x1: band.max,
        y0: 0,
        y1: 1,
        fillcolor: isActive
            ? "rgba(255, 120, 0, 0.35)"
            : "rgba(255, 165, 0, 0.10)",
        line: { width: 0 },
        layer: "below"
    };
});

  Plotly.react("chart", traces, {
   title: "地物光谱曲线",
   shapes: shapes,
    xaxis: {
      title: "波长（nm）"
    },
    yaxis: {
      title: "反射率",
      rangemode: "tozero"
    },
    hovermode: "x unified",
    showlegend: true
  }, {
    responsive: true
}).then(gd => {
    gd.removeAllListeners("plotly_click");
    gd.on("plotly_click", handleBandClick);

    // 获取绘图区的背景层
    const plotArea = gd.querySelector(".nsewdrag");

    if (plotArea) {
        plotArea.onclick = function(event) {
            // 获取当前横坐标轴
            const xaxis = gd._fullLayout.xaxis;

            // 鼠标相对于绘图区的水平位置
            const rect = plotArea.getBoundingClientRect();
            const pixelX = event.clientX - rect.left;

            // 将像素位置转换为波长
            const wavelength = xaxis.p2d(pixelX);

            // 查询对应波段的反射率
            const bands = sensorBands[currentSensor] || [];
            const band = bands.find(b =>
                wavelength >= b.min && wavelength <= b.max
            );

            if (band) {
                queryBandByWavelength(wavelength);
            }
        };
    }
});
}

function handleBandClick(event) {
    const wavelength = event.points[0].x;
    queryBandByWavelength(wavelength);
}

// 点击光谱图或波段按钮，查询对应波段反射率
function queryBandByWavelength(wavelength, forcedBandId = null) {
    const bands = sensorBands[currentSensor] || [];
    
    // 修复1：优先根据 bandId 精确查找，或者强制转成数字比较
    let band;
    if (forcedBandId) {
        band = bands.find(b => b.id === forcedBandId);
    } else {
        const overlapping=bands.filter(b=>wavelength>=b.min&&wavelength<=b.max);
        if(overlapping.length>1){
            currentBandId=null;
            renderBands();
            document.getElementById("bandResult").textContent="波段范围重叠，请点击具体波段按钮";
            document.getElementById("explanation").textContent="请选择波段";
            return;
        }
        band = bands.find(b => 
            Number(wavelength) >= Number(b.min) && 
            Number(wavelength) <= Number(b.max)
        );
    }

    if (!band) {
        currentBandId=null;
        renderBands();
        document.getElementById("explanation").textContent="请选择波段";
        document.getElementById("bandResult").innerHTML =
            "<p>当前点击位置不在传感器波段范围内</p>";
        return;
    }



    const selected = spectra.filter(s =>
        selectedIds.includes(s.id)
    );

    if (!forcedBandId) {
        currentBandId=band.id;
        updateChart();
        return;
    }
    currentBandId=band.id;
    renderBands();
    const table=sensorSRF[currentSensor];
    const grid=table?.[band.id]?.wavelength;
    const [green,red,nir]=channels[currentSensor];
    const fmt=n=>Number.isFinite(n)?n.toFixed(5):"不可用";
    const rows=selected.map(s=>{
      const result=measure(s,table?.[band.id]);
      const ix=indices(s,currentSensor,table);
      return [s.id,result?fmt(result.value):"响应缺失或格式错误",
        result? (result.coverage===1?"完整":"缺测 "+(result.coverage*100).toFixed(4)+"% 已覆盖"):"—",
        fmt(nominalMean(s,band)),fmt(result?.uniform),fmt(ix.NDWI),fmt(ix.NDVI)]
        .map(v=>'<td>'+v+'</td>').join('');
    });
    document.getElementById('bandResult').innerHTML=
      '<b>'+sensorSelect.selectedOptions[0].textContent+' '+band.id+'</b>　响应表范围 '+(grid?grid[0]+'–'+grid.at(-1)+' nm':'未知')+
      (rows.length?'<table class="reflectance-table"><tr><th>样本</th><th>响应加权</th><th>响应覆盖</th><th>标称均值</th><th>全表等权</th><th>NDWI</th><th>NDVI</th></tr>'+
       rows.map(r=>'<tr>'+r+'</tr>').join('')+'</table>':'<p>请先勾选样本</p>')+
      '<p>标称均值只取按钮范围。全表等权包含响应表内的带外波长。有效响应处缺测时不报加权值。指数独立使用本机绿光 '+green+'、红光 '+red+'、近红外 '+nir+'，所需波段缺测或分母为零时不可用。</p>';
    updateBandExplanation(currentSensor,band.id);
}

// 模态框控制
const openAboutBtn = document.getElementById("openAboutBtn");
const closeAboutBtn = document.getElementById("closeAboutBtn");
const aboutModal = document.getElementById("aboutModal");

if (openAboutBtn && aboutModal) {
    openAboutBtn.addEventListener("click", () => {
        aboutModal.classList.add("active");
    });
}
if (closeAboutBtn && aboutModal) {
    closeAboutBtn.addEventListener("click", () => {
        aboutModal.classList.remove("active");
    });
}
// 点击遮罩层也可以关闭
if (aboutModal) {
    aboutModal.addEventListener("click", (e) => {
        if (e.target === aboutModal) {
            aboutModal.classList.remove("active");
        }
    });
}