// jerry-ui.js — Jerry 風格元件庫的共用互動（固定檔，整檔複製到專案，不在專案內修改）
// 版本：2.4.0　索引：templates/index.md
// 全部是漸進增強：沒有 JS 時頁面仍可閱讀與操作。
(() => {
  // D1 對話框：<head> 已用內嵌腳本加上 has-dialog；這裡補一次，避免漏貼。
  const hasDialog = typeof HTMLDialogElement === "function";
  if (hasDialog) document.documentElement.classList.add("has-dialog");

  // 開啟鈕是指向對話框 id 的連結（href="#id"）：不支援 <dialog> 時對話框排在頁內，點了直接跳過去。
  if (hasDialog) {
    document.querySelectorAll("[data-dialog-open]").forEach((opener) => {
      const id = (opener.getAttribute("href") || "").slice(1) || opener.dataset.dialogOpen;
      const dialog = document.getElementById(id);
      if (!dialog) return;
      opener.addEventListener("click", (event) => {
        event.preventDefault();
        dialog.showModal();
        dialog.scrollTop = 0;
      });
    });
    document.querySelectorAll("dialog.sheet").forEach((dialog) => {
      dialog.querySelectorAll("[data-dialog-close]").forEach((button) => button.addEventListener("click", () => dialog.close()));
      // 點遮罩關閉。
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
      });
    });
  }

  // A4 分頁切換：[data-tabs] 內的 .chip[data-tab] 對應 [data-tab-panel]。
  // data-tabs="hover" 時滑鼠移入也切換；觸控只認點按，避免點一下先跳一次。
  document.querySelectorAll("[data-tabs]").forEach((box) => {
    const tabs = box.querySelectorAll("[data-tab]");
    const panels = box.querySelectorAll("[data-tab-panel]");
    const show = (id) => {
      tabs.forEach((tab) => tab.setAttribute("aria-pressed", String(tab.dataset.tab === id)));
      panels.forEach((panel) => { panel.hidden = panel.dataset.tabPanel !== id; });
    };
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => show(tab.dataset.tab));
      if (box.dataset.tabs === "hover") {
        tab.addEventListener("pointerenter", (event) => {
          if (event.pointerType === "mouse") show(tab.dataset.tab);
        });
      }
    });
  });

  // F12 數字增減器：button[data-step] 依 input 的 step／min／max 增減，並觸發 input 事件讓工具邏輯接手。
  document.querySelectorAll(".stepper").forEach((stepper) => {
    const input = stepper.querySelector("input");
    if (!input) return;
    const sync = () => {
      const value = Number(input.value);
      stepper.querySelectorAll("[data-step]").forEach((button) => {
        const dir = Number(button.dataset.step);
        button.disabled = (dir < 0 && input.min !== "" && value <= Number(input.min)) || (dir > 0 && input.max !== "" && value >= Number(input.max));
      });
    };
    stepper.querySelectorAll("[data-step]").forEach((button) => {
      button.addEventListener("click", () => {
        const step = Number(input.step) || 1;
        let next = Number(input.value || 0) + Number(button.dataset.step) * step;
        if (input.min !== "") next = Math.max(next, Number(input.min));
        if (input.max !== "") next = Math.min(next, Number(input.max));
        input.value = String(next);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        sync();
      });
    });
    input.addEventListener("input", sync);
    sync();
  });

  // F5 滑桿：拖動時同步 label 內的 <output>。
  document.querySelectorAll(".range input[type=range]").forEach((input) => {
    const output = input.closest(".range").querySelector("output");
    if (output) input.addEventListener("input", () => { output.value = input.value; });
  });

  // F6 結果區標題列：button[data-copy="結果區 id"] 複製結果文字，按鈕短暫顯示結果後還原。
  document.querySelectorAll("[data-copy]").forEach((button) => {
    const label = button.textContent;
    button.addEventListener("click", async () => {
      const target = document.getElementById(button.dataset.copy);
      const text = target ? target.textContent.trim() : "";
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = "已複製";
      } catch {
        button.textContent = "無法複製";
      }
      setTimeout(() => { button.textContent = label; }, 1500);
    });
  });

  // F6 結果區分享鈕：button[data-share="結果區 id"] 開啟系統分享面板；不支援分享或分享失敗時改為複製。
  // 使用者關掉分享面板（AbortError）不算失敗，不再複製。
  document.querySelectorAll("[data-share]").forEach((button) => {
    const label = button.textContent;
    const flash = (text) => {
      button.textContent = text;
      setTimeout(() => { button.textContent = label; }, 1500);
    };
    button.addEventListener("click", async () => {
      const target = document.getElementById(button.dataset.share);
      const text = target ? target.textContent.trim() : "";
      if (!text) return;
      if (navigator.share) {
        try {
          await navigator.share({ text });
          return;
        } catch (error) {
          if (error.name === "AbortError") return;
        }
      }
      try {
        await navigator.clipboard.writeText(text);
        flash("已複製");
      } catch {
        flash("無法分享");
      }
    });
  });

  // F14 參數轉盤、F15 分段滾輪：同一個刻度帶 controller，只差方向（x／y）與是否循環。
  // pos 是「指針下是第幾檔」，拖動中帶小數；刻度帶位移 --offset = -pos × --pitch，所以刻度跟著手指走。
  // 只能拖：點一下位置不變，吸附回原檔。拖動中發 input、吸附後發 change（detail：value、text、index）。
  const dials = new WeakMap();
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  // 每檔間距可寫分數（1/3），避免 0.333… 累加出 2.9999。
  const parseNum = (text) => {
    const m = String(text).trim().match(/^(-?[\d.]+)\s*\/\s*([\d.]+)$/);
    return m ? Number(m[1]) / Number(m[2]) : Number(text);
  };
  const setupDial = (el) => {
    const loop = el.classList.contains("wheel");
    const axis = loop ? "clientY" : "clientX";
    const big = loop ? 1 : 5;
    const pitch = parseFloat(getComputedStyle(el).getPropertyValue("--pitch")) || 8;
    const readout = el.closest(".dial")?.querySelector(".dial-readout output");
    const d = el.dataset;
    const options = d.options ? d.options.split("|").map((t) => t.trim()) : null;
    const min = options ? 0 : parseNum(d.min ?? 0);
    const step = options ? 1 : parseNum(d.step ?? 1) || 1;
    const count = options ? options.length : Math.max(1, Math.round((parseNum(d.max ?? 100) - min) / step) + 1);
    const decimals = Number(d.decimals) || 0;
    const valueAt = (i) => (options ? options[i] : Number((min + i * step).toFixed(10)));
    const textAt = (i) => {
      if (options) return options[i];
      const v = valueAt(i), t = v.toFixed(decimals);
      return d.signed === "true" && Number(t) > 0 ? `+${t}` : t;
    };
    const indexOf = (value) => (options ? options.indexOf(String(value)) : Math.round((parseNum(value) - min) / step));
    const wrap = (i) => (loop ? ((i % count) + count) % count : Math.max(0, Math.min(count - 1, i)));
    const off = () => el.classList.contains("is-off") || el.getAttribute("aria-disabled") === "true";

    let index = -1, settled, pos, drag = null, anim = 0;
    const render = () => el.style.setProperty("--offset", `${-(loop ? pos - Math.floor(pos) : pos) * pitch}px`);
    const detail = () => ({ value: valueAt(index), text: textAt(index), index });
    const show = (i, fire) => {
      const k = wrap(Math.round(i));
      if (k === index) return;
      index = k;
      el.setAttribute("aria-valuenow", String(options ? k : valueAt(k)));
      el.setAttribute("aria-valuetext", textAt(k));
      d.value = String(valueAt(k));
      if (readout) readout.textContent = textAt(k);
      if (fire) el.dispatchEvent(new CustomEvent("input", { bubbles: true, detail: detail() }));
    };
    const finish = () => {
      drag = null;
      el.classList.remove("is-active");
      if (index === settled) return;
      settled = index;
      el.dispatchEvent(new CustomEvent("change", { bubbles: true, detail: detail() }));
    };
    const jump = (i, fire) => {
      cancelAnimationFrame(anim);
      pos = wrap(i);
      render();
      show(pos, fire);
      if (fire) finish();
      else settled = index;
    };
    // 放手：依甩動速度推算落點（慣性），再以減速曲線吸附到整檔；轉盤超出端點時回彈到端點。
    const settle = (velocity) => {
      // reduced-motion：不做慣性，直接吸附到放手處最近的一檔。
      let target = Math.round(pos + (reduceMotion.matches ? 0 : velocity * 325));
      if (!loop) target = wrap(target);
      if (reduceMotion.matches || target === pos) {
        pos = target;
        render();
        show(pos, true);
        return finish();
      }
      const from = pos, start = performance.now();
      const duration = Math.min(700, 220 + Math.abs(target - from) * 40);
      const frame = (now) => {
        const t = Math.min(1, (now - start) / duration);
        pos = from + (target - from) * (1 - (1 - t) ** 3);
        render();
        show(pos, true);
        if (t < 1) anim = requestAnimationFrame(frame);
        else finish();
      };
      anim = requestAnimationFrame(frame);
    };

    el.addEventListener("pointerdown", (event) => {
      if (off() || (event.pointerType === "mouse" && event.button !== 0)) return;
      cancelAnimationFrame(anim);
      el.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, from: event[axis], pos, samples: [{ t: event.timeStamp, pos }] };
      el.classList.add("is-active");
    });
    el.addEventListener("pointermove", (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      let next = drag.pos - (event[axis] - drag.from) / pitch;
      if (!loop) {
        // 超出端點：reduced-motion 時直接停住，否則加阻尼讓放手後回彈。
        const edge = wrap(next);
        if (next !== edge) next = reduceMotion.matches ? edge : edge + (next - edge) * 0.35;
      }
      pos = next;
      render();
      show(pos, true);
      drag.samples.push({ t: event.timeStamp, pos });
      drag.samples = drag.samples.filter((s) => event.timeStamp - s.t <= 100);
    });
    const release = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const [first] = drag.samples, last = drag.samples[drag.samples.length - 1];
      const dt = last.t - first.t;
      drag = null;
      settle(event.type === "pointerup" && dt > 0 ? (last.pos - first.pos) / dt : 0);
    };
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
    el.addEventListener("keydown", (event) => {
      if (off() || drag) return;
      const steps = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: big, PageDown: -big };
      let next;
      if (event.key in steps) next = index + steps[event.key];
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = count - 1;
      else return;
      event.preventDefault();
      jump(next, true);
    });

    el.setAttribute("aria-valuemin", String(options ? 0 : valueAt(0)));
    el.setAttribute("aria-valuemax", String(options ? count - 1 : valueAt(count - 1)));
    if (el.classList.contains("is-off")) el.setAttribute("aria-disabled", "true");
    if (!loop) el.style.setProperty("--count", String(count));
    jump(Math.max(0, indexOf(d.value)) || 0, false);
    dials.set(el, {
      set(value) {
        const i = indexOf(value);
        if (!Number.isNaN(i) && i >= (options ? 0 : -Infinity)) jump(i, false);
      },
    });
  };
  document.querySelectorAll(".dial-tape, .wheel").forEach(setupDial);

  // F6 結果區與 F10 狀態訊息：統一狀態 class，錯誤不靜默。state：""｜"success"｜"warn"｜"error"。
  window.JerryUI = {
    setResult(output, text, state = "") {
      output.classList.remove("is-success", "is-warn", "is-error");
      if (state) output.classList.add(`is-${state}`);
      output.textContent = text;
    },
    // F7 量表：percent 為 0–100，寫入 --value。
    setMeter(meter, percent) {
      const value = Math.max(0, Math.min(100, Number(percent) || 0));
      meter.querySelector("span").style.setProperty("--value", `${value}%`);
      meter.setAttribute("aria-label", meter.getAttribute("aria-label")?.replace(/\d+%/, `${value}%`) || `${value}%`);
    },
    // state：""｜"ok"｜"error"。
    setStatus(element, text, state = "") {
      element.classList.remove("is-ok", "is-error");
      if (state) element.classList.add(`is-${state}`);
      element.textContent = text;
    },
    // F14 參數轉盤、F15 分段滾輪：el 可給元件根或 [role=slider]；數值範圍給數字，選項清單給選項文字。
    // 只更新畫面與 aria，不發 input／change，避免頁面在事件處理裡呼叫時繞圈。
    setDial(el, value) {
      const slider = el.matches(".dial-tape, .wheel") ? el : el.querySelector(".dial-tape, .wheel");
      dials.get(slider)?.set(value);
    },
  };
})();
