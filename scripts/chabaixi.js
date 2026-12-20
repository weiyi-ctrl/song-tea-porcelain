/* ==========================================================================
   宋器茶录 · 茶百戏（水丹青）盏面作画与雅集纪念卡导出
   - 建窑黑釉兔毫盏 + 细腻乳白雪沫底画布
   - 速度感应茶汤晕染笔触（浓茶褐 / 淡茶青 / 清水留白）
   - 内置三款宋画意象一键起稿（寒梅 / 竹影 / 远山），支持叠加手绘
   - 一键合成 900×1260 高清宣纸朱砂印章雅集纪念卡 PNG 下载
   ========================================================================== */

export class ChabaixiStudio {
  constructor(canvas, { onStrokeCountChange } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.onStrokeCountChange = onStrokeCountChange;

    this.size = 420;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.size * this.dpr;
    this.canvas.height = this.size * this.dpr;
    this.ctx.scale(this.dpr, this.dpr);

    this.cx = this.size / 2;
    this.cy = this.size / 2;
    this.bowlR = 178;
    this.foamR = 154;

    // 独立离屏茶沫绘画层（方便撤销、清空与导出纪念卡）
    this.artCanvas = document.createElement("canvas");
    this.artCanvas.width = this.size * this.dpr;
    this.artCanvas.height = this.size * this.dpr;
    this.artCtx = this.artCanvas.getContext("2d");
    this.artCtx.scale(this.dpr, this.dpr);

    // 预渲染静态建盏 + 细腻雪沫底图，保证 60fps 顺滑绘画
    this.baseCanvas = this._createBowlBase();

    this.pigment = "deep"; // deep | jade | water
    this.brushSize = "fine"; // fine | medium | wash
    this.isDrawing = false;
    this.lastPt = null;
    this.history = [];
    this.maxHistory = 18;

    this._bindEvents();
    this.render();
  }

  _createBowlBase() {
    const off = document.createElement("canvas");
    off.width = this.size * this.dpr;
    off.height = this.size * this.dpr;
    const ctx = off.getContext("2d");
    ctx.scale(this.dpr, this.dpr);

    const { cx, cy, bowlR, foamR } = this;

    // 1. 柔和暖墨接触阴影
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx + 5, cy + 12, bowlR + 6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(45, 39, 32, 0.14)";
    ctx.filter = "blur(14px)";
    ctx.fill();
    ctx.restore();

    // 2. 建窑黑釉酱口外沿
    const rimGrad = ctx.createRadialGradient(
      cx - 52,
      cy - 52,
      foamR * 0.85,
      cx,
      cy,
      bowlR
    );
    rimGrad.addColorStop(0, "#4e392c");
    rimGrad.addColorStop(0.62, "#1c1715");
    rimGrad.addColorStop(0.88, "#3c2a20");
    rimGrad.addColorStop(1, "#141110");

    ctx.beginPath();
    ctx.arc(cx, cy, bowlR, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();

    // 兔毫微光细丝
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, bowlR - 1.5, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = "rgba(166, 126, 86, 0.2)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (foamR - 2), cy + Math.sin(a) * (foamR - 2));
      ctx.lineTo(cx + Math.cos(a) * bowlR, cy + Math.sin(a) * bowlR);
      ctx.stroke();
    }
    ctx.restore();

    // 3. 盏内厚润雪沫底色（七汤咬盏状态）
    const foamGrad = ctx.createRadialGradient(cx - 24, cy - 24, 10, cx, cy, foamR);
    foamGrad.addColorStop(0, "#faf7f0");
    foamGrad.addColorStop(0.75, "#f2ede0");
    foamGrad.addColorStop(0.95, "#e6dfd0");
    foamGrad.addColorStop(1, "#cfc6b4");

    ctx.beginPath();
    ctx.arc(cx, cy, foamR, 0, Math.PI * 2);
    ctx.fillStyle = foamGrad;
    ctx.fill();

    // 极细微雪沫气泡肌理
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, foamR - 1, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 650; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * (foamR - 2);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      const rad = 0.6 + Math.random() * 1.9;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fillStyle =
        Math.random() > 0.5
          ? `rgba(255, 254, 250, ${0.25 + Math.random() * 0.3})`
          : `rgba(196, 187, 168, ${0.08 + Math.random() * 0.12})`;
      ctx.fill();
    }
    ctx.restore();

    return off;
  }

  setPigment(type) {
    this.pigment = type;
  }

  setBrushSize(size) {
    this.brushSize = size;
  }

  _getBrushConfig() {
    const colors = {
      deep: { stroke: "rgba(74, 56, 38, 0.72)", glow: "rgba(92, 70, 48, 0.35)" },
      jade: { stroke: "rgba(88, 107, 82, 0.66)", glow: "rgba(104, 124, 96, 0.32)" },
      water: { stroke: "rgba(247, 244, 236, 0.88)", glow: "rgba(252, 250, 245, 0.5)" },
    };
    const widths = {
      fine: { min: 1.6, max: 4.0, blur: 1.6 },
      medium: { min: 4.0, max: 8.5, blur: 3.2 },
      wash: { min: 9.5, max: 18.0, blur: 8.0 },
    };
    return {
      ...(colors[this.pigment] || colors.deep),
      ...(widths[this.brushSize] || widths.fine),
    };
  }

  _pushHistory() {
    const snap = this.artCtx.getImageData(0, 0, this.artCanvas.width, this.artCanvas.height);
    this.history.push(snap);
    if (this.history.length > this.maxHistory) this.history.shift();
    this.onStrokeCountChange?.(this.history.length);
  }

  undo() {
    if (!this.history.length) return;
    const prev = this.history.pop();
    this.artCtx.putImageData(prev, 0, 0);
    this.onStrokeCountChange?.(this.history.length);
    this.render();
  }

  clear() {
    this._pushHistory();
    this.artCtx.clearRect(0, 0, this.size, this.size);
    this.render();
  }

  _getLocalPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * this.size,
      y: ((e.clientY - rect.top) / rect.height) * this.size,
    };
  }

  _inFoam(pt) {
    return Math.hypot(pt.x - this.cx, pt.y - this.cy) <= this.foamR - 4;
  }

  _drawTeaSegment(p0, p1) {
    const ctx = this.artCtx;
    const cfg = this._getBrushConfig();
    const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const speedFactor = Math.max(0, Math.min(1, 1 - dist / 26));
    const width = cfg.min + (cfg.max - cfg.min) * speedFactor;

    ctx.save();
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.foamR - 3, 0, Math.PI * 2);
    ctx.clip();

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = cfg.stroke;
    ctx.shadowColor = cfg.glow;
    ctx.shadowBlur = cfg.blur;
    ctx.lineWidth = width;

    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();

    // 轻微水丹青边缘渗化感
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = width * 1.45;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();

    ctx.restore();
  }

  _bindEvents() {
    this.canvas.addEventListener("pointerdown", (e) => {
      const pt = this._getLocalPos(e);
      if (!this._inFoam(pt)) return;
      e.preventDefault();
      this._pushHistory();
      this.isDrawing = true;
      this.lastPt = pt;
      this.canvas.setPointerCapture(e.pointerId);
      this._drawTeaSegment(pt, { x: pt.x + 0.5, y: pt.y + 0.5 });
      this.render();
    });

    this.canvas.addEventListener("pointermove", (e) => {
      if (!this.isDrawing || !this.lastPt) return;
      const pt = this._getLocalPos(e);
      if (this._inFoam(pt)) {
        this._drawTeaSegment(this.lastPt, pt);
        this.lastPt = pt;
        this.render();
      }
    });

    const stop = () => {
      this.isDrawing = false;
      this.lastPt = null;
    };
    this.canvas.addEventListener("pointerup", stop);
    this.canvas.addEventListener("pointercancel", stop);
    this.canvas.addEventListener("lostpointercapture", stop);
  }

  // 内置三款宋代经典水丹青起稿（一键演示，亦可在此基础上继续添笔）
  applyTemplate(name) {
    this._pushHistory();
    const ctx = this.artCtx;
    ctx.clearRect(0, 0, this.size, this.size);

    ctx.save();
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.foamR - 4, 0, Math.PI * 2);
    ctx.clip();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (name === "plum") {
      // 寒梅一枝
      ctx.strokeStyle = "rgba(74, 55, 38, 0.8)";
      ctx.shadowColor = "rgba(92, 70, 48, 0.3)";
      ctx.shadowBlur = 2.5;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(96, 290);
      ctx.bezierCurveTo(155, 250, 215, 225, 305, 138);
      ctx.stroke();

      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(190, 232);
      ctx.quadraticCurveTo(175, 175, 145, 145);
      ctx.moveTo(240, 198);
      ctx.quadraticCurveTo(275, 192, 315, 205);
      ctx.stroke();

      // 点缀梅花五瓣
      const blossoms = [
        [218, 192, 7.5],
        [268, 162, 6.5],
        [162, 162, 6],
        [296, 146, 5.5],
        [285, 198, 5],
        [145, 144, 4.5],
      ];
      for (const [bx, by, br] of blossoms) {
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(bx + Math.cos(a) * br * 0.72, by + Math.sin(a) * br * 0.72, br * 0.56, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(148, 78, 62, 0.58)";
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(74, 55, 38, 0.75)";
        ctx.fill();
      }
    } else if (name === "bamboo") {
      // 竹影清风
      ctx.strokeStyle = "rgba(84, 104, 78, 0.78)";
      ctx.shadowColor = "rgba(96, 118, 88, 0.28)";
      ctx.shadowBlur = 2.5;

      // 主竿两枝
      const drawStalk = (x0, y0, x1, y1, w) => {
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo((x0 + x1) / 2 - 10, (y0 + y1) / 2, x1, y1);
        ctx.stroke();
      };
      drawStalk(165, 330, 198, 92, 4.2);
      drawStalk(218, 338, 255, 128, 3.2);

      // 竹叶（撇捺意象）
      const leaves = [
        [184, 165, -42, -16],
        [184, 165, -48, 6],
        [184, 165, -26, 26],
        [192, 128, 42, -18],
        [192, 128, 48, 4],
        [244, 188, 44, -12],
        [244, 188, 38, 18],
        [236, 232, -38, 12],
      ];
      for (const [lx, ly, dx, dy] of leaves) {
        ctx.fillStyle = "rgba(78, 98, 72, 0.68)";
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx + dx * 0.5 - dy * 0.16, ly + dy * 0.5 + dx * 0.16, lx + dx, ly + dy);
        ctx.quadraticCurveTo(lx + dx * 0.5 + dy * 0.14, ly + dy * 0.5 - dx * 0.14, lx, ly);
        ctx.fill();
      }
    } else if (name === "mountain") {
      // 远山孤舟
      ctx.shadowColor = "rgba(86, 98, 84, 0.35)";
      ctx.shadowBlur = 9;

      // 淡远山
      ctx.fillStyle = "rgba(104, 118, 102, 0.32)";
      ctx.beginPath();
      ctx.moveTo(65, 228);
      ctx.quadraticCurveTo(135, 148, 205, 198);
      ctx.quadraticCurveTo(268, 132, 345, 224);
      ctx.lineTo(345, 245);
      ctx.lineTo(65, 245);
      ctx.closePath();
      ctx.fill();

      // 近岭
      ctx.fillStyle = "rgba(74, 62, 48, 0.52)";
      ctx.beginPath();
      ctx.moveTo(70, 242);
      ctx.quadraticCurveTo(152, 182, 238, 236);
      ctx.lineTo(70, 246);
      ctx.closePath();
      ctx.fill();

      // 孤舟一叶
      ctx.shadowBlur = 1.5;
      ctx.strokeStyle = "rgba(62, 46, 32, 0.85)";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(222, 276);
      ctx.quadraticCurveTo(256, 286, 288, 274);
      ctx.stroke();

      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(246, 278);
      ctx.quadraticCurveTo(254, 265, 264, 278);
      ctx.stroke();

      // 水波两缕
      ctx.strokeStyle = "rgba(104, 114, 102, 0.42)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(118, 284);
      ctx.lineTo(186, 284);
      ctx.moveTo(210, 296);
      ctx.lineTo(298, 296);
      ctx.stroke();
    }

    ctx.restore();
    this.render();
  }

  render() {
    this.ctx.clearRect(0, 0, this.size, this.size);
    this.ctx.drawImage(this.baseCanvas, 0, 0, this.size, this.size);
    this.ctx.drawImage(this.artCanvas, 0, 0, this.size, this.size);
  }

  // 一键导出 900×1260 高清宋风宣纸雅集纪念卡 PNG
  exportPostcard(inscription = "雪沫乳花浮午盏") {
    const W = 900;
    const H = 1260;
    const card = document.createElement("canvas");
    card.width = W;
    card.height = H;
    const ctx = card.getContext("2d");

    // 1. 古绢暖宣白底色
    ctx.fillStyle = "#f3efe6";
    ctx.fillRect(0, 0, W, H);

    // 细腻宣纸微粒
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle =
        Math.random() > 0.5 ? "rgba(38, 34, 30, 0.025)" : "rgba(255, 253, 248, 0.05)";
      ctx.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5);
    }

    // 2. 古籍细墨外框
    ctx.strokeStyle = "rgba(38, 34, 30, 0.18)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(42, 42, W - 84, H - 84);
    ctx.strokeStyle = "rgba(38, 34, 30, 0.08)";
    ctx.lineWidth = 1;
    ctx.strokeRect(52, 52, W - 104, H - 104);

    // 3. 顶部典籍标题与日期
    const now = new Date();
    const dateStr = `${now.getFullYear()} · ${String(now.getMonth() + 1).padStart(2, "0")} · ${String(
      now.getDate()
    ).padStart(2, "0")}`;

    ctx.fillStyle = "#496e64";
    ctx.font = '400 22px "LXGW WenKai", "STKaiti", "KaiTi", serif';
    ctx.textAlign = "center";
    ctx.fillText("宋 器 茶 录  ·  茶 百 戏 雅 集", W / 2, 126);

    ctx.fillStyle = "#7c7469";
    ctx.font = '400 18px "LXGW WenKai", "STKaiti", "KaiTi", serif';
    ctx.fillText(dateStr, W / 2, 162);

    // 4. 中央呈现用户亲手绘制的茶百戏建盏
    const bowlDrawSize = 620;
    const bx = (W - bowlDrawSize) / 2;
    const by = 210;
    ctx.drawImage(this.canvas, bx, by, bowlDrawSize, bowlDrawSize);

    // 5. 雅集题字
    const cleanText = (inscription || "雪沫乳花浮午盏").trim().slice(0, 18);
    ctx.fillStyle = "#26221e";
    ctx.font = '400 42px "LXGW WenKai", "STKaiti", "KaiTi", serif';
    ctx.textAlign = "center";
    ctx.fillText(cleanText, W / 2, 932);

    // 细分隔线
    ctx.strokeStyle = "rgba(38, 34, 30, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 120, 976);
    ctx.lineTo(W / 2 + 120, 976);
    ctx.stroke();

    // 出处小字
    ctx.fillStyle = "#585148";
    ctx.font = '400 20px "LXGW WenKai", "STKaiti", "KaiTi", serif';
    ctx.fillText("水丹青成于建盏雪沫之上 · 依宋代点茶遗韵", W / 2, 1024);

    // 6. 朱砂阳文落款印章
    const sealSize = 66;
    const sx = (W - sealSize) / 2;
    const sy = 1072;
    ctx.strokeStyle = "#a83e2f";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(sx, sy, sealSize, sealSize);

    ctx.fillStyle = "#a83e2f";
    ctx.font = '600 23px "LXGW WenKai", "STKaiti", "KaiTi", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("宋", sx + sealSize * 0.28, sy + sealSize * 0.3);
    ctx.fillText("器", sx + sealSize * 0.72, sy + sealSize * 0.3);
    ctx.fillText("茶", sx + sealSize * 0.28, sy + sealSize * 0.72);
    ctx.fillText("录", sx + sealSize * 0.72, sy + sealSize * 0.72);

    const dataUrl = card.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `宋器茶录-茶百戏-${Date.now().toString().slice(-4)}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    link.remove();

    return dataUrl;
  }
}
