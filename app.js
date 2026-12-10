(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const STORAGE_KEY = "thuy_canh_3_tang_progress_v1";

  const state = {
    data: null,
    currentIdx: 0,
    unit: "cm",
    showDims: true,
    activeHighlight: null,
    completedSteps: {},
    checklistState: {},
  };

  const els = {
    projectTitle: document.getElementById("project-title"),
    progressText: document.getElementById("progress-text"),
    stepPills: document.getElementById("step-pills"),
    stepBadge: document.getElementById("step-badge"),
    stepMeta: document.getElementById("step-meta"),
    stepImage: document.getElementById("step-image"),
    dimOverlay: document.getElementById("dim-overlay"),
    dimLegend: document.getElementById("dim-legend"),
    stepTitle: document.getElementById("step-title"),
    stepSubtitle: document.getElementById("step-subtitle"),
    instructionsList: document.getElementById("instructions-list"),
    stepBomBody: document.getElementById("step-bom-body"),
    tipsList: document.getElementById("tips-list"),
    checklistItems: document.getElementById("checklist-items"),
    btnMarkStep: document.getElementById("btn-mark-step"),
    btnPrev: document.getElementById("btn-prev"),
    btnNext: document.getElementById("btn-next"),
    btnToggleDims: document.getElementById("btn-toggle-dims"),
    btnExportPng: document.getElementById("btn-export-png"),
    btnOpenBom: document.getElementById("btn-open-bom"),
    btnZoom: document.getElementById("btn-zoom"),
    unitCm: document.getElementById("unit-cm"),
    unitMm: document.getElementById("unit-mm"),
    bomModal: document.getElementById("bom-modal"),
    zoomModal: document.getElementById("zoom-modal"),
    zoomImage: document.getElementById("zoom-image"),
    zoomOverlay: document.getElementById("zoom-overlay"),
    zoomModalTitle: document.getElementById("zoom-modal-title"),
    summarySpecs: document.getElementById("summary-specs"),
    fullBomBody: document.getElementById("full-bom-body"),
  };

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      state.completedSteps = saved.completedSteps || {};
      state.checklistState = saved.checklistState || {};
    } catch {
      state.completedSteps = {};
      state.checklistState = {};
    }
  }

  function saveProgress() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        completedSteps: state.completedSteps,
        checklistState: state.checklistState,
      })
    );
  }

  function formatValue(valCm) {
    if (state.unit === "mm") {
      return `${Math.round(valCm * 10)} mm`;
    }
    return `${Number(valCm).toFixed(1)} cm`;
  }

  function formatSizeString(sizeCmText) {
    if (!sizeCmText) return "";
    if (state.unit === "cm") {
      return sizeCmText.includes("cm") ? sizeCmText : `${sizeCmText} cm`;
    }
    const converted = sizeCmText.replace(/\d+(\.\d+)?/g, (num) => {
      return String(Math.round(parseFloat(num) * 10));
    });
    return converted.replace(/\s*cm\b/g, "") + " mm";
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    return node;
  }

  function drawDimensionOverlay(svgRoot, step) {
    svgRoot.innerHTML = "";
    svgRoot.classList.toggle("hidden", !state.showDims);
    svgRoot.classList.toggle("has-highlight", Boolean(state.activeHighlight));

    const defs = svgEl("defs");
    (step.dimensions || []).forEach((dim) => {
      const markerId = `arrow-${svgRoot.id}-${dim.id}`;
      const marker = svgEl("marker", {
        id: markerId,
        viewBox: "0 0 10 10",
        refX: 8,
        refY: 5,
        markerWidth: 7,
        markerHeight: 7,
        orient: "auto-start-reverse",
      });
      marker.appendChild(
        svgEl("path", {
          d: "M 0 1.5 L 9 5 L 0 8.5 z",
          fill: dim.color || "#fbbf24",
        })
      );
      defs.appendChild(marker);
    });
    svgRoot.appendChild(defs);

    (step.dimensions || []).forEach((dim) => {
      const color = dim.color || "#fbbf24";
      const isHighlighted =
        state.activeHighlight &&
        (state.activeHighlight === dim.id || state.activeHighlight === dim.partRef);

      const g = svgEl("g", {
        class: `dim-group${isHighlighted ? " highlighted" : ""}`,
        "data-dim-id": dim.id,
        "data-part-ref": dim.partRef || "",
      });

      g.addEventListener("mouseenter", () => setHighlight(dim.id));
      g.addEventListener("mouseleave", () => setHighlight(null));
      g.addEventListener("click", () => {
        setHighlight(state.activeHighlight === dim.id ? null : dim.id);
      });

      const [x1, y1] = dim.p1;
      const [ox, oy] = dim.offset || [0, 0];

      if (dim.type === "linear" && Array.isArray(dim.p2)) {
        const [x2, y2] = dim.p2;
        const dx1 = clamp(x1 + ox, 32, 1248);
        const dy1 = clamp(y1 + oy, 28, 932);
        const dx2 = clamp(x2 + ox, 32, 1248);
        const dy2 = clamp(y2 + oy, 28, 932);

        // Anchor dots on actual 3D points
        g.appendChild(svgEl("circle", { cx: x1, cy: y1, r: 4, fill: color, stroke: "#0b0f14", "stroke-width": 1.5 }));
        g.appendChild(svgEl("circle", { cx: x2, cy: y2, r: 4, fill: color, stroke: "#0b0f14", "stroke-width": 1.5 }));

        // Extension lines
        g.appendChild(
          svgEl("line", {
            x1,
            y1,
            x2: dx1,
            y2: dy1,
            stroke: color,
            "stroke-width": 1.4,
            "stroke-dasharray": "4 4",
            opacity: 0.85,
          })
        );
        g.appendChild(
          svgEl("line", {
            x1: x2,
            y1: y2,
            x2: dx2,
            y2: dy2,
            stroke: color,
            "stroke-width": 1.4,
            "stroke-dasharray": "4 4",
            opacity: 0.85,
          })
        );

        // Main dimension line with double arrowheads
        const markerUrl = `url(#arrow-${svgRoot.id}-${dim.id})`;
        g.appendChild(
          svgEl("line", {
            x1: dx1,
            y1: dy1,
            x2: dx2,
            y2: dy2,
            stroke: "#090d12",
            "stroke-width": 5,
            opacity: 0.55,
          })
        );
        g.appendChild(
          svgEl("line", {
            x1: dx1,
            y1: dy1,
            x2: dx2,
            y2: dy2,
            stroke: color,
            "stroke-width": 2.4,
            "marker-start": markerUrl,
            "marker-end": markerUrl,
          })
        );

        const mx = clamp((dx1 + dx2) / 2, 115, 1165);
        const my = clamp((dy1 + dy2) / 2, 30, 930);
        const textValue = `${dim.label}: ${formatValue(dim.valueCm)}`;
        drawLabelPill(g, mx, my, textValue, color);
      } else {
        // Callout line + pill
        const elbowX = clamp(x1 + ox, 120, 1160);
        const elbowY = clamp(y1 + oy, 32, 928);
        const tailDir = ox >= 0 ? 28 : -28;
        const endX = clamp(elbowX + tailDir, 120, 1160);

        g.appendChild(
          svgEl("circle", {
            cx: x1,
            cy: y1,
            r: 5.5,
            fill: color,
            stroke: "#090d12",
            "stroke-width": 2,
          })
        );
        g.appendChild(
          svgEl("polyline", {
            points: `${x1},${y1} ${elbowX},${elbowY} ${endX},${elbowY}`,
            fill: "none",
            stroke: "#090d12",
            "stroke-width": 4.5,
            opacity: 0.55,
          })
        );
        g.appendChild(
          svgEl("polyline", {
            points: `${x1},${y1} ${elbowX},${elbowY} ${endX},${elbowY}`,
            fill: "none",
            stroke: color,
            "stroke-width": 2.2,
          })
        );

        const textValue = dim.customText
          ? state.unit === "mm"
            ? formatSizeString(dim.customText)
            : dim.customText
          : `${dim.label}: ${formatValue(dim.valueCm)}`;
        const pillX = ox >= 0 ? clamp(endX + 75, 115, 1155) : clamp(endX - 75, 125, 1165);
        drawLabelPill(g, pillX, elbowY, textValue, color);
      }

      svgRoot.appendChild(g);
    });
  }

  function drawLabelPill(group, cx, cy, text, color) {
    const estWidth = Math.max(96, text.length * 8.1 + 22);
    const height = 28;
    const x = clamp(cx - estWidth / 2, 8, 1272 - estWidth);
    const y = clamp(cy - height / 2, 8, 952 - height);

    group.appendChild(
      svgEl("rect", {
        class: "dim-pill-bg",
        x,
        y,
        width: estWidth,
        height,
        rx: 7,
        fill: "rgba(9, 13, 19, 0.88)",
        stroke: color,
        "stroke-width": 1.6,
      })
    );

    const txt = svgEl("text", {
      x: x + estWidth / 2,
      y: y + height / 2 + 4.5,
      fill: "#f8fafc",
      "font-family": "JetBrains Mono, Be Vietnam Pro, sans-serif",
      "font-size": 13.5,
      "font-weight": 700,
      "text-anchor": "middle",
    });
    txt.textContent = text;
    group.appendChild(txt);
  }

  function setHighlight(targetId) {
    state.activeHighlight = targetId;
    const step = state.data.steps[state.currentIdx];
    drawDimensionOverlay(els.dimOverlay, step);
    if (!els.zoomModal.hidden) {
      drawDimensionOverlay(els.zoomOverlay, step);
    }

    document.querySelectorAll(".legend-chip").forEach((chip) => {
      chip.classList.toggle(
        "active",
        Boolean(targetId) && (chip.dataset.dimId === targetId || chip.dataset.partRef === targetId)
      );
    });

    document.querySelectorAll("#step-bom-body tr[data-part-id]").forEach((row) => {
      const partId = row.dataset.partId;
      const matchedDim = (step.dimensions || []).find((d) => d.id === targetId);
      const isMatch =
        Boolean(targetId) && (partId === targetId || (matchedDim && matchedDim.partRef === partId));
      row.classList.toggle("highlighted", isMatch);
    });
  }

  function updateProgressUI() {
    const assemblySteps = state.data.steps.filter((s) => s.stepNumber > 0);
    const doneCount = assemblySteps.filter((s) => state.completedSteps[s.id]).length;
    els.progressText.textContent = `${doneCount}/${assemblySteps.length} bước hoàn thành`;
  }

  function renderPills() {
    els.stepPills.innerHTML = "";
    state.data.steps.forEach((step, idx) => {
      const isDone = Boolean(state.completedSteps[step.id]);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `step-pill${idx === state.currentIdx ? " active" : ""}${isDone ? " done" : ""}`;
      btn.innerHTML = `<span class="pill-check">${isDone ? "✓" : step.stepNumber}</span><span>${step.shortTitle}</span>`;
      btn.addEventListener("click", () => {
        state.currentIdx = idx;
        state.activeHighlight = null;
        renderCurrentStep();
      });
      els.stepPills.appendChild(btn);
    });
  }

  function renderCurrentStep() {
    const step = state.data.steps[state.currentIdx];
    renderPills();
    updateProgressUI();

    els.stepBadge.textContent = step.stepNumber === 0 ? "TỔNG QUAN" : `BƯỚC ${step.stepNumber}/6`;
    els.stepMeta.textContent = `${step.duration} • ${step.difficulty}`;
    els.stepImage.src = step.image;
    els.stepImage.alt = step.title;

    drawDimensionOverlay(els.dimOverlay, step);

    // Legend chips
    els.dimLegend.innerHTML = "";
    (step.dimensions || []).forEach((dim) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "legend-chip";
      chip.dataset.dimId = dim.id;
      chip.dataset.partRef = dim.partRef || "";
      chip.innerHTML = `
        <span class="legend-swatch" style="background:${dim.color}"></span>
        <span>${dim.label}:</span>
        <span class="legend-val">${formatValue(dim.valueCm)}</span>
      `;
      chip.addEventListener("mouseenter", () => setHighlight(dim.id));
      chip.addEventListener("mouseleave", () => setHighlight(null));
      chip.addEventListener("click", () => setHighlight(state.activeHighlight === dim.id ? null : dim.id));
      els.dimLegend.appendChild(chip);
    });

    // Guide text
    els.stepTitle.textContent = step.title;
    els.stepSubtitle.textContent = step.subtitle;

    els.instructionsList.innerHTML = "";
    step.instructions.forEach((txt) => {
      const li = document.createElement("li");
      li.textContent = txt;
      els.instructionsList.appendChild(li);
    });

    // BOM rows
    document.querySelectorAll(".unit-label").forEach((el) => {
      el.textContent = state.unit;
    });

    els.stepBomBody.innerHTML = "";
    step.bom.forEach((item) => {
      const tr = document.createElement("tr");
      tr.dataset.partId = item.partId;
      tr.innerHTML = `
        <td>${item.name}</td>
        <td>${item.qty}</td>
        <td class="size-cell">${formatSizeString(item.sizeCm)}</td>
      `;
      tr.addEventListener("mouseenter", () => setHighlight(item.partId));
      tr.addEventListener("mouseleave", () => setHighlight(null));
      els.stepBomBody.appendChild(tr);
    });

    // Tips
    els.tipsList.innerHTML = "";
    step.tips.forEach((tip) => {
      const li = document.createElement("li");
      li.textContent = tip;
      els.tipsList.appendChild(li);
    });

    // Checklist
    els.checklistItems.innerHTML = "";
    const stepChecks = state.checklistState[step.id] || [];
    step.checklist.forEach((label, idx) => {
      const li = document.createElement("li");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = Boolean(stepChecks[idx]);
      cb.addEventListener("change", () => {
        if (!state.checklistState[step.id]) state.checklistState[step.id] = [];
        state.checklistState[step.id][idx] = cb.checked;
        if (
          step.checklist.every((_, i) => Boolean(state.checklistState[step.id][i])) &&
          step.stepNumber > 0
        ) {
          state.completedSteps[step.id] = true;
        }
        saveProgress();
        renderPills();
        updateMarkButton(step);
        updateProgressUI();
      });
      const lbl = document.createElement("label");
      const span = document.createElement("span");
      span.textContent = label;
      lbl.appendChild(cb);
      lbl.appendChild(span);
      li.appendChild(lbl);
      els.checklistItems.appendChild(li);
    });

    updateMarkButton(step);

    els.btnPrev.disabled = state.currentIdx === 0;
    els.btnNext.disabled = state.currentIdx === state.data.steps.length - 1;
  }

  function updateMarkButton(step) {
    const done = Boolean(state.completedSteps[step.id]);
    els.btnMarkStep.classList.toggle("completed", done);
    els.btnMarkStep.textContent = done ? "✓ Đã hoàn thành bước này" : "Đánh dấu xong bước này";
  }

  function renderFullBomModal() {
    const specs = state.data.summarySpecs || {};
    const cards = [
      ["Kích thước khung tủ (có mica)", formatSizeString(specs.cabinetSizeCm)],
      ["Tổng không gian (kèm trạm tưới)", formatSizeString(specs.totalFootprintCm)],
      ["Số tầng & rọ trồng", `${specs.tiers || 3} tầng • ${specs.netCups || 18} rọ`],
      ["Khoảng cách giữa các tầng", formatValue(specs.tierPitchCm || 25.4)],
    ];
    els.summarySpecs.innerHTML = cards
      .map(
        ([label, val]) => `
        <div class="spec-card">
          <div class="spec-label">${label}</div>
          <div class="spec-val">${val}</div>
        </div>`
      )
      .join("");

    els.fullBomBody.innerHTML = "";
    state.data.steps
      .filter((s) => s.stepNumber > 0)
      .forEach((step) => {
        step.bom.forEach((item) => {
          const tr = document.createElement("tr");
          tr.innerHTML = `
            <td><code>Bước ${step.stepNumber}</code></td>
            <td>${item.name}</td>
            <td>${item.qty}</td>
            <td class="size-cell">${formatSizeString(item.sizeCm)}</td>
          `;
          els.fullBomBody.appendChild(tr);
        });
      });
  }

  function exportAnnotatedPng() {
    const step = state.data.steps[state.currentIdx];
    const canvas = document.createElement("canvas");
    canvas.width = step.imageWidth || 1280;
    canvas.height = step.imageHeight || 960;
    const ctx = canvas.getContext("2d");

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      if (state.showDims) {
        const clone = els.dimOverlay.cloneNode(true);
        clone.setAttribute("xmlns", SVG_NS);
        clone.setAttribute("width", canvas.width);
        clone.setAttribute("height", canvas.height);
        const xml = new XMLSerializer().serializeToString(clone);
        const svgBlob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(svgBlob);
        const svgImg = new Image();
        svgImg.onload = () => {
          ctx.drawImage(svgImg, 0, 0, canvas.width, canvas.height);
          URL.revokeObjectURL(url);
          triggerDownload(canvas, `${step.id}-co-so-do.png`);
        };
        svgImg.src = url;
      } else {
        triggerDownload(canvas, `${step.id}.png`);
      }
    };
    img.src = step.image;
  }

  function triggerDownload(canvas, filename) {
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function bindEvents() {
    els.btnPrev.addEventListener("click", () => {
      if (state.currentIdx > 0) {
        state.currentIdx -= 1;
        state.activeHighlight = null;
        renderCurrentStep();
      }
    });

    els.btnNext.addEventListener("click", () => {
      if (state.currentIdx < state.data.steps.length - 1) {
        state.currentIdx += 1;
        state.activeHighlight = null;
        renderCurrentStep();
      }
    });

    els.btnToggleDims.addEventListener("click", () => {
      state.showDims = !state.showDims;
      els.btnToggleDims.classList.toggle("active", state.showDims);
      els.btnToggleDims.setAttribute("aria-pressed", String(state.showDims));
      els.btnToggleDims.textContent = state.showDims ? "Số đo trên hình: BẬT" : "Số đo trên hình: TẮT";
      const step = state.data.steps[state.currentIdx];
      drawDimensionOverlay(els.dimOverlay, step);
    });

    [els.unitCm, els.unitMm].forEach((btn) => {
      btn.addEventListener("click", () => {
        state.unit = btn.dataset.unit;
        els.unitCm.classList.toggle("active", state.unit === "cm");
        els.unitMm.classList.toggle("active", state.unit === "mm");
        renderCurrentStep();
        if (!els.bomModal.hidden) renderFullBomModal();
        if (!els.zoomModal.hidden) {
          drawDimensionOverlay(els.zoomOverlay, state.data.steps[state.currentIdx]);
        }
      });
    });

    els.btnMarkStep.addEventListener("click", () => {
      const step = state.data.steps[state.currentIdx];
      state.completedSteps[step.id] = !state.completedSteps[step.id];
      saveProgress();
      renderPills();
      updateMarkButton(step);
      updateProgressUI();
    });

    els.btnExportPng.addEventListener("click", exportAnnotatedPng);

    els.btnOpenBom.addEventListener("click", () => {
      renderFullBomModal();
      els.bomModal.hidden = false;
    });

    els.btnZoom.addEventListener("click", () => {
      const step = state.data.steps[state.currentIdx];
      els.zoomModalTitle.textContent = step.title;
      els.zoomImage.src = step.image;
      drawDimensionOverlay(els.zoomOverlay, step);
      els.zoomModal.hidden = false;
    });

    document.querySelectorAll("[data-close-modal]").forEach((el) => {
      el.addEventListener("click", () => {
        const modal = document.getElementById(el.dataset.closeModal);
        if (modal) modal.hidden = true;
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        els.bomModal.hidden = true;
        els.zoomModal.hidden = true;
        return;
      }
      if (!els.bomModal.hidden || !els.zoomModal.hidden) return;
      if (e.key === "ArrowLeft" && state.currentIdx > 0) {
        state.currentIdx -= 1;
        state.activeHighlight = null;
        renderCurrentStep();
      } else if (e.key === "ArrowRight" && state.currentIdx < state.data.steps.length - 1) {
        state.currentIdx += 1;
        state.activeHighlight = null;
        renderCurrentStep();
      }
    });
  }

  async function init() {
    loadProgress();
    bindEvents();
    try {
      const resp = await fetch("./data/steps.json");
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      state.data = await resp.json();
      els.projectTitle.textContent = state.data.projectTitle || els.projectTitle.textContent;
      renderCurrentStep();
    } catch (err) {
      els.stepTitle.textContent = "Không tải được dữ liệu lắp ráp";
      els.stepSubtitle.textContent =
        "Hãy mở trang qua HTTP server (hoặc GitHub Pages) để trình duyệt đọc được file data/steps.json. Chi tiết: " +
        err.message;
    }
  }

  init();
})();
