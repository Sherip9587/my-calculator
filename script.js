const services = rawServices.map(s => ({ id: s[0], category: s[1], title: s[2], price: s[3], unit: s[4], desc: s[5], img: s[6] || "", count: 0, inQuiz: !!s[7] }));
const categories = [
  { key: "interior", title: "1. Межкомнатные двери", collapsible: false, defaultCollapsed: false },
  { key: "entrance", title: "2. Входные двери", collapsible: true, defaultCollapsed: true }
];
const calcListEl = document.getElementById("calcList"), totalSumEl = document.getElementById("totalSum"), stickySumEl = document.getElementById("stickySum");
const imgModal = document.getElementById("imgModal"), imgModalPic = document.getElementById("imgModalPic");
if (imgModal) { imgModal.style.zIndex = "99999"; imgModal.onclick = () => imgModal.classList.remove("open"); }

function openFullImage(src) { if (imgModal && imgModalPic) { imgModal.style.zIndex = "99999"; imgModalPic.src = src; imgModal.classList.add("open"); } }

let holdTimeout = null, holdInterval = null;
const fmt = n => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const stopHold = () => { clearTimeout(holdTimeout); clearInterval(holdInterval); holdTimeout = holdInterval = null; };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

function serviceImg(id, idx) {
  const s = services.find(x => x.id === id);
  if (!s) return "";
  const parts = (s.img || "").split(",").map(p => p.trim()).filter(Boolean);
  if (!parts.length) return "";
  return parts[Math.min(idx || 0, parts.length - 1)];
}

function bindHold(btn, idx, delta) {
  const start = e => { if (e.type === "mousedown" && e.button !== 0) return; if (e.cancelable) e.preventDefault(); stopHold(); changeCount(idx, delta); holdTimeout = setTimeout(() => { holdInterval = setInterval(() => changeCount(idx, delta), 80); }, 450); };
  btn.addEventListener("touchstart", start, { passive: false }); btn.addEventListener("mousedown", start);
  ["touchend", "touchcancel", "mouseup", "mouseleave"].forEach(ev => btn.addEventListener(ev, stopHold));
  btn.addEventListener("contextmenu", e => e.preventDefault());
}

function renderList() {
  calcListEl.innerHTML = "";
  categories.forEach(cat => {
    const sec = el("section", "service-block" + (cat.collapsible ? " collapsible" + (cat.defaultCollapsed ? " collapsed" : "") : ""));
    const header = el("div", "block-header"), tWrap = el("div", "block-title-wrap");
    if (cat.collapsible) { tWrap.appendChild(el("span", "block-arrow", "▾")); header.onclick = () => sec.classList.toggle("collapsed"); }
    tWrap.appendChild(el("h2", "block-title", cat.title));
    const badge = el("span", "block-badge", "0 ₽"); badge.id = "badge-" + cat.key;
    header.append(tWrap, badge); sec.appendChild(header);
    const list = el("div", "calc-list");
    services.forEach((item, idx) => {
      if (item.category !== cat.key) return;
      const card = el("div", "calc-item"), row = el("div", "item-main-row"), info = el("div", "item-info"), titleWrap = el("div", "item-title-wrap");
      titleWrap.appendChild(el("span", "item-title", item.title));
      let helpBtn, descBox;
      if (item.desc || item.img) { helpBtn = el("button", "btn-help", "?"); helpBtn.type = "button"; titleWrap.appendChild(helpBtn); }
      info.append(titleWrap, el("div", "item-price", item.unit.startsWith("от ") ? item.unit : fmt(item.price) + " " + item.unit));
      const counter = el("div", "counter"), mBtn = el("button", "btn-step btn-minus", "−"), cVal = el("span", "count-value", item.count), pBtn = el("button", "btn-step btn-plus", "+");
      mBtn.type = "button"; pBtn.type = "button"; cVal.id = "count-" + idx; counter.append(mBtn, cVal, pBtn);
      row.append(info, counter); card.appendChild(row);
      if (item.desc || item.img) {
        descBox = el("div", "item-desc");
        if (item.desc) descBox.appendChild(el("div", "item-desc-text", item.desc));
        if (item.img) {
          const photosWrap = el("div", "item-photos-wrap");
          item.img.split(",").map(s => s.trim()).filter(Boolean).forEach(src => {
            const pic = el("img", "item-photo"); pic.src = src; pic.alt = item.title; pic.loading = "lazy";
            pic.onclick = e => { e.stopPropagation(); openFullImage(pic.src); };
            photosWrap.appendChild(pic);
          });
          descBox.appendChild(photosWrap);
        }
        card.appendChild(descBox);
        helpBtn.onclick = () => helpBtn.classList.toggle("active", descBox.classList.toggle("open"));
      }
      bindHold(mBtn, idx, -1); bindHold(pBtn, idx, 1); list.appendChild(card);
    });
    sec.appendChild(list); calcListEl.appendChild(sec);
  });
  updateTotal();
}

function changeCount(idx, delta) {
  const next = services[idx].count + delta;
  if (next < 0) return stopHold();
  services[idx].count = next;
  const cEl = document.getElementById("count-" + idx);
  if (cEl) cEl.textContent = next;
  updateTotal();
}

function setServiceCountById(id, count) {
  const idx = services.findIndex(s => s.id === id);
  if (idx !== -1) { services[idx].count = Math.max(0, count); const cEl = document.getElementById("count-" + idx); if (cEl) cEl.textContent = services[idx].count; }
}

const getTotal = () => services.reduce((s, i) => s + i.price * i.count, 0);
function updateTotal() {
  const totalStr = fmt(getTotal()) + " ₽";
  totalSumEl.textContent = totalStr; if (stickySumEl) stickySumEl.textContent = totalStr;
  categories.forEach(cat => { const sum = services.filter(i => i.category === cat.key).reduce((s, i) => s + i.price * i.count, 0); const b = document.getElementById("badge-" + cat.key); if (b) b.textContent = fmt(sum) + " ₽"; });
}

const quizState = { step: 0, counts: {}, choices: { singleHinge: "butterfly", doubleHinge: "butterfly", doborTrim: "nalichnik" } };

function svcPrice(id) { const s = services.find(x => x.id === id); return s ? s.price : 0; }
function svcInQuiz(id) { const s = services.find(x => x.id === id); return s ? !!s.inQuiz : false; }
function imgFirst(img) { return (img || "").split(",").map(p => p.trim()).filter(Boolean)[0] || ""; }

function buildQuizSteps() {
  const steps = [];
  if (svcInQuiz(1) || svcInQuiz(3)) steps.push({ key: "single", type: "hinge", countKey: "single", choiceKey: "singleHinge", title: "Сколько у вас одностворчатых дверей?", desc: "Укажите количество и выберите тип петель.", bigImg: serviceImg(1, 1), butterflyId: 1, mortiseId: 3 });
  if (svcInQuiz(2) || svcInQuiz(4)) steps.push({ key: "double", type: "hinge", countKey: "double", choiceKey: "doubleHinge", title: "Сколько у вас двустворчатых дверей?", desc: "Дверь из двух полотен. Укажите количество и выберите тип петель.", bigImg: serviceImg(2, 1), butterflyId: 2, mortiseId: 4 });
  if (svcInQuiz(15)) steps.push({ key: "kapitel", type: "counter", countKey: "kapitel", id: 15, title: "Есть ли капители на дверях?", desc: "Декоративная корона сверху над дверью. Укажите количество или оставьте 0." });
  if (svcInQuiz(8)) steps.push({ key: "dobor", type: "trim", countKey: "dobor", choiceKey: "doborTrim", id: 8, title: "Есть ли у вас доборы?", desc: "Закрывает откос, если стена толще дверной коробки. Укажите количество и выберите, что ставится со стороны доборов." });
  if (svcInQuiz(17)) steps.push({ key: "porog", type: "counter", countKey: "porog", id: 17, title: "Есть ли скрытый порог (автопорог)?", desc: "Выдвижной уплотнитель внизу двери от шума и сквозняков. Укажите количество или оставьте 0." });
  if (svcInQuiz(26)) steps.push({ key: "podrezka", type: "counter", countKey: "podrezka", id: 26, title: "Нужна ли подрезка двери?", desc: "Подрезка — когда дверь не входит в проём по высоте или ширине и её нужно аккуратно подпилить. Укажите количество или оставьте 0." });
  const special = [1, 2, 3, 4, 8, 15, 17, 26];
  services.forEach(function (s) { if (s.inQuiz && special.indexOf(s.id) === -1) steps.push({ key: "svc" + s.id, type: "counter", countKey: "svc" + s.id, id: s.id, title: s.title, desc: s.desc || "" }); });
  return steps;
}

const quizOverlay = document.getElementById("quizOverlay"), quizProgress = document.getElementById("quizProgress"), quizTitle = document.getElementById("quizTitle"), quizDesc = document.getElementById("quizDesc"), quizImg = document.getElementById("quizImg"), quizCounterWrap = document.getElementById("quizCounterWrap"), quizCountVal = document.getElementById("quizCountVal"), quizHingesWrap = document.getElementById("quizHingesWrap"), quizBackBtn = document.getElementById("quizBackBtn"), quizNextBtn = document.getElementById("quizNextBtn");

if (quizImg) { quizImg.style.cursor = "zoom-in"; quizImg.onclick = () => openFullImage(quizImg.src); }

let quizPriceBadge = document.getElementById("quizPriceBadge");
if (!quizPriceBadge) { quizPriceBadge = el("div", "quiz-price-badge"); quizPriceBadge.id = "quizPriceBadge"; quizTitle.insertAdjacentElement("afterend", quizPriceBadge); }

function updateQuizLiveTotal() {
  const steps = buildQuizSteps();
  let sum = 0;
  steps.forEach(function (s) {
    const count = quizState.counts[s.countKey] || 0;
    if (s.type === "hinge") {
      const id = quizState.choices[s.choiceKey] === "mortise" ? s.mortiseId : s.butterflyId;
      sum += svcPrice(id) * count;
    } else if (s.type === "trim") {
      sum += svcPrice(s.id) * count;
      if (quizState.choices[s.choiceKey] === "kapitel") sum += svcPrice(15) * count;
    } else {
      sum += svcPrice(s.id) * count;
    }
  });
  const elTotal = document.getElementById("quizLiveTotal");
  if (elTotal) elTotal.textContent = "Итого: " + fmt(sum) + " ₽";
}

function fillChoiceButton(btn, imgSrc, titleText, subText, isActive) {
  btn.innerHTML = "";
  const row = el("div", "hinge-btn-row");
  row.style.cssText = "display:flex;align-items:center;gap:12px;";
  const pic = el("img", "hinge-zoom-img");
  pic.src = imgSrc;
  pic.style.cssText = "width:62px;height:62px;object-fit:contain;background:#fff;border-radius:8px;flex-shrink:0;border:1px solid #d1d5db;cursor:zoom-in;";
  pic.onclick = e => { e.preventDefault(); e.stopPropagation(); openFullImage(pic.src); };
  const textBox = el("div");
  textBox.style.cssText = "display:flex;flex-direction:column;gap:2px;";
  textBox.append(el("strong", "", titleText), el("span", "", subText));
row.append(pic, textBox);
btn.appendChild(row);
btn.classList.toggle("active", isActive);
}
function renderQuizStep() {
  const steps = buildQuizSteps();
  if (!steps.length) {
    quizProgress.textContent = "Помощник расчёта";
    quizTitle.textContent = "В помощнике пока нет услуг";
    quizDesc.textContent = "Мастер добавит услуги позже.";
    document.getElementById("quizImgBox").style.display = "none";
    quizImg.removeAttribute("src");
    quizCounterWrap.style.display = "none";
    quizHingesWrap.style.display = "none";
    quizBackBtn.style.visibility = "hidden";
    quizNextBtn.textContent = "Закрыть";
    quizPriceBadge.textContent = "";
    updateQuizLiveTotal();
    return;
  }
  const s = steps[quizState.step];
  quizProgress.textContent = "Шаг " + (quizState.step + 1) + " из " + steps.length;
  quizTitle.textContent = s.title;
  quizDesc.textContent = s.desc;
  const quizImgBox = document.getElementById("quizImgBox");
  let bigImg = "";
  if (s.type === "hinge") bigImg = s.bigImg;
  else if (s.type === "trim") bigImg = serviceImg(s.id, 0);
  else bigImg = imgFirst((services.find(x => x.id === s.id) || {}).img);
  if (bigImg) { quizImgBox.style.display = "flex"; quizImg.src = bigImg; }
  else { quizImgBox.style.display = "none"; quizImg.removeAttribute("src"); }
  quizBackBtn.style.visibility = quizState.step === 0 ? "hidden" : "visible";
  quizNextBtn.textContent = quizState.step === steps.length - 1 ? "Показать расчёт ✓" : "Далее →";
  quizCounterWrap.style.display = "flex";
  quizCountVal.textContent = quizState.counts[s.countKey] || 0;
  const btns = document.querySelectorAll(".quiz-choice-btn");
  if (s.type === "hinge") {
    quizHingesWrap.style.display = "flex";
    const cur = quizState.choices[s.choiceKey];
    quizPriceBadge.textContent = "Цена: " + fmt(svcPrice(cur === "mortise" ? s.mortiseId : s.butterflyId)) + " ₽";
    if (btns[0]) { btns[0].dataset.choiceVal = "butterfly"; fillChoiceButton(btns[0], serviceImg(s.butterflyId, 0), "Петли «бабочка» — " + fmt(svcPrice(s.butterflyId)) + " ₽", "Накладные петли без врезки (дешевле)", cur === "butterfly"); }
    if (btns[1]) { btns[1].dataset.choiceVal = "mortise"; fillChoiceButton(btns[1], serviceImg(s.mortiseId, 1) || serviceImg(18, 0), "Врезные петли — " + fmt(svcPrice(s.mortiseId)) + " ₽", "Врезаются в полотно и коробку вровень", cur === "mortise"); }
  } else if (s.type === "trim") {
    quizHingesWrap.style.display = "flex";
    const cur = quizState.choices[s.choiceKey];
    quizPriceBadge.textContent = "Цена добора: " + fmt(svcPrice(s.id)) + " ₽";
    if (btns[0]) { btns[0].dataset.choiceVal = "nalichnik"; fillChoiceButton(btns[0], "nalichnik.jpg", "Наличники на доборы", "Входят в стоимость монтажа", cur === "nalichnik"); }
    if (btns[1]) { btns[1].dataset.choiceVal = "kapitel"; fillChoiceButton(btns[1], serviceImg(15, 0) || "kapitel.jpg", "Капители на доборы — +" + fmt(svcPrice(15)) + " ₽ / компл.", "Если со стороны доборов тоже ставится капитель", cur === "kapitel"); }
  } else {
    quizHingesWrap.style.display = "none";
    const u = services.find(x => x.id === s.id);
    quizPriceBadge.textContent = "Цена: " + (u ? (u.unit && u.unit.startsWith("от ") ? u.unit : fmt(u.price) + " " + u.unit) : "");
  }
  updateQuizLiveTotal();
}
function applyQuizToCalculator() {
  services.forEach(i => i.count = 0);
  buildQuizSteps().forEach(function (s) {
    const count = quizState.counts[s.countKey] || 0;
    if (s.type === "hinge") {
      const id = quizState.choices[s.choiceKey] === "mortise" ? s.mortiseId : s.butterflyId;
      const idx = services.findIndex(x => x.id === id);
      if (idx !== -1) services[idx].count = count;
    } else if (s.type === "trim") {
      const idx = services.findIndex(x => x.id === s.id);
      if (idx !== -1) services[idx].count = count;
      if (quizState.choices[s.choiceKey] === "kapitel") {
        const ki = services.findIndex(x => x.id === 15);
        if (ki !== -1) services[ki].count += count;
      }
    } else {
      const idx = services.findIndex(x => x.id === s.id);
      if (idx !== -1) services[idx].count = count;
    }
  });
  renderList();
  quizOverlay.classList.add("hidden");
}
document.getElementById("quizMinus").onclick = () => {
  const s = buildQuizSteps()[quizState.step];
  if (!s) return;
  const cur = quizState.counts[s.countKey] || 0;
  if (cur > 0) { quizState.counts[s.countKey] = cur - 1; quizCountVal.textContent = cur - 1; updateQuizLiveTotal(); }
};
document.getElementById("quizPlus").onclick = () => {
  const s = buildQuizSteps()[quizState.step];
  if (!s) return;
  const cur = quizState.counts[s.countKey] || 0;
  quizState.counts[s.countKey] = cur + 1; quizCountVal.textContent = cur + 1; updateQuizLiveTotal();
};
document.querySelectorAll(".quiz-choice-btn").forEach(btn => { btn.onclick = () => { const s = buildQuizSteps()[quizState.step]; if (s && s.choiceKey && btn.dataset.choiceVal) { quizState.choices[s.choiceKey] = btn.dataset.choiceVal; renderQuizStep(); } }; });
quizNextBtn.onclick = () => {
  const steps = buildQuizSteps();
  if (!steps.length) { quizOverlay.classList.add("hidden"); return; }
  if (quizState.step < steps.length - 1) { quizState.step++; renderQuizStep(); }
  else { applyQuizToCalculator(); }
};
quizBackBtn.onclick = () => { if (quizState.step > 0) { quizState.step--; renderQuizStep(); } };
document.getElementById("quizSkipBtn").onclick = () => { quizOverlay.classList.add("hidden"); };
document.getElementById("openQuizBtn").onclick = () => { quizState.step = 0; renderQuizStep(); quizOverlay.classList.remove("hidden"); };
function buildMessage() {
const sel = services.filter(i => i.count > 0);
if (!sel.length) { alert("Выберите хотя бы одну услугу для расчёта."); return null; }
let msg = "Здравствуйте! Расчёт стоимости установки дверей:\n\n";
sel.forEach(i => { msg += "• " + i.title + ": " + i.count + " × " + fmt(i.price) + " ₽ = " + fmt(i.price * i.count) + " ₽\n"; });
return msg + "\nИтого: " + fmt(getTotal()) + " ₽";
}
function sendWhatsApp() {
const msg = buildMessage(); if (!msg) return;
const encoded = encodeURIComponent(msg);
window.location.href = "whatsapp://send?phone=" + WHATSAPP_PHONE + "&text=" + encoded;
setTimeout(() => { if (!document.hidden) window.location.href = "https://" + ["api", "whatsapp", "com"].join(".") + "/send?phone=" + WHATSAPP_PHONE + "&text=" + encoded; }, 1500);
}
function copyCalculation() {
const msg = buildMessage(); if (!msg) return;
const ta = document.createElement("textarea");
ta.value = msg; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.left = "-9999px";
document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, 99999);
try {
document.execCommand("copy");
const b1 = document.getElementById("copyCalcBtn"), b2 = document.getElementById("stickyCopyBtn");
b1.textContent = "Расчёт скопирован! Вставьте в чат"; b1.classList.add("copied");
b2.textContent = "Готово ✓"; b2.classList.add("copied");
setTimeout(() => { b1.textContent = "Скопировать расчёт (для Instagram / чата)"; b1.classList.remove("copied"); b2.textContent = "Копировать"; b2.classList.remove("copied"); }, 2500);
} catch (e) { alert("Не удалось скопировать."); }
document.body.removeChild(ta);
}
document.getElementById("sendWhatsappBtn").onclick = sendWhatsApp;
document.getElementById("stickyWaBtn").onclick = sendWhatsApp;
document.getElementById("copyCalcBtn").onclick = copyCalculation;
document.getElementById("stickyCopyBtn").onclick = copyCalculation;
document.getElementById("resetBtn").onclick = () => { stopHold(); services.forEach((i, idx) => { i.count = 0; const c = document.getElementById("count-" + idx); if (c) c.textContent = "0"; }); updateTotal(); };
renderList();
renderQuizStep();








