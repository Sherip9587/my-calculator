const services = rawServices.map(s => ({ id: s[0], category: s[1], title: s[2], price: s[3], unit: s[4], desc: s[5], img: s[6] || "", count: 0 }));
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

const quizState = { step: 0, single: 0, singleHinge: "butterfly", double: 0, doubleHinge: "butterfly", doorKapitel: 0, dobor: 0, doborTrim: "nalichnik", porog: 0, podrezka: 0 };

const quizSteps = [
  { key: "single", choiceType: "hinge", choiceKey: "singleHinge", title: "Сколько у вас одностворчатых дверей?", desc: "Укажите количество дверей и выберите тип петель (нажмите на фото петли, чтобы увеличить).", img: "odno.jpg", prices: { butterfly: 4000, mortise: 5500 } },
  { key: "double", choiceType: "hinge", choiceKey: "doubleHinge", title: "Сколько у вас двустворчатых дверей?", desc: "Дверь из двух полотен. Укажите количество и выберите тип петель (нажмите на фото, чтобы увеличить).", img: "dvuh.jpg", prices: { butterfly: 5500, mortise: 7500 } },
  { key: "doorKapitel", title: "Есть ли капители на дверях?", priceText: "Цена: от 2 500 ₽ / компл.", desc: "Декоративная корона сверху над дверью. Укажите количество или оставьте 0.", img: "kapitel.jpg" },
  { key: "dobor", choiceType: "doborTrim", choiceKey: "doborTrim", title: "Есть ли у вас доборы?", priceText: "Цена добора: 3 500 ₽ / компл.", desc: "Закрывает откос, если стена толще дверной коробки. Укажите количество и выберите, что ставится со стороны доборов.", img: "dobor.jpg" },
  { key: "porog", title: "Есть ли скрытый порог (автопорог)?", priceText: "Цена: от 3 000 ₽ / шт", desc: "Выдвижной уплотнитель внизу двери от шума и сквозняков. Укажите количество или оставьте 0.", img: "porog.png" },
  { key: "podrezka", title: "Нужна ли подрезка двери?", priceText: "Цена: 2 000 ₽ / полотно", desc: "Подрезка — когда дверь не входит в проём по высоте или ширине и её нужно аккуратно подпилить. Укажите количество или оставьте 0.", img: "" }
];

const quizOverlay = document.getElementById("quizOverlay"), quizProgress = document.getElementById("quizProgress"), quizTitle = document.getElementById("quizTitle"), quizDesc = document.getElementById("quizDesc"), quizImg = document.getElementById("quizImg"), quizCounterWrap = document.getElementById("quizCounterWrap"), quizCountVal = document.getElementById("quizCountVal"), quizHingesWrap = document.getElementById("quizHingesWrap"), quizBackBtn = document.getElementById("quizBackBtn"), quizNextBtn = document.getElementById("quizNextBtn");

if (quizImg) { quizImg.style.cursor = "zoom-in"; quizImg.onclick = () => openFullImage(quizImg.src); }

let quizPriceBadge = document.getElementById("quizPriceBadge");
if (!quizPriceBadge) { quizPriceBadge = el("div", "quiz-price-badge"); quizPriceBadge.id = "quizPriceBadge"; quizTitle.insertAdjacentElement("afterend", quizPriceBadge); }

function getCalcTotals() {
  const doborKapitel = quizState.doborTrim === "kapitel" ? quizState.dobor : 0;
  const totalKapitel = quizState.doorKapitel + doborKapitel;
  return { totalKapitel };
}

function updateQuizLiveTotal() {
  const { totalKapitel } = getCalcTotals();
  const sPrice = quizState.singleHinge === "butterfly" ? 4000 : 5500;
  const dPrice = quizState.doubleHinge === "butterfly" ? 5500 : 7500;
  const sum = (quizState.single * sPrice) + (quizState.double * dPrice) + (quizState.dobor * 3500) + (totalKapitel * 2500) + (quizState.porog * 3000) + (quizState.podrezka * 2000);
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
getCalcTotals();
const s = quizSteps[quizState.step];
quizProgress.textContent = "Шаг " + (quizState.step + 1) + " из " + quizSteps.length;
quizTitle.textContent = s.title;
quizDesc.textContent = s.desc;
const quizImgBox = document.getElementById("quizImgBox");
if (s.img) { quizImgBox.style.display = "flex"; quizImg.src = s.img; }
else { quizImgBox.style.display = "none"; quizImg.removeAttribute("src"); }
quizBackBtn.style.visibility = quizState.step === 0 ? "hidden" : "visible";
quizNextBtn.textContent = quizState.step === quizSteps.length - 1 ? "Показать расчёт ✓" : "Далее →";
quizCounterWrap.style.display = "flex";
quizCountVal.textContent = quizState[s.key];
if (s.choiceType === "hinge") {
const curVal = quizState[s.choiceKey];
quizPriceBadge.textContent = "Установка 1 двери: " + fmt(s.prices[curVal]) + " ₽";
quizHingesWrap.style.display = "flex";
const btns = document.querySelectorAll(".quiz-choice-btn");
if (btns[0]) { btns[0].dataset.choiceVal = "butterfly"; fillChoiceButton(btns[0], "Babochka.jpg", "Установка двери с петлями «бабочка» — " + fmt(s.prices.butterfly) + " ₽", "Цена за монтаж всей двери (накладные петли без врезки)", curVal === "butterfly"); }
if (btns[1]) { btns[1].dataset.choiceVal = "mortise"; fillChoiceButton(btns[1], "vreznaya.webp", "Установка двери с врезными петлями — " + fmt(s.prices.mortise) + " ₽", "Цена за монтаж всей двери (с врезкой петель в полотно)", curVal === "mortise"); }
} else if (s.choiceType === "doborTrim" && quizState.dobor > 0) {
quizPriceBadge.textContent = s.priceText;
quizHingesWrap.style.display = "flex";
const curVal = quizState.doborTrim;
const btns = document.querySelectorAll(".quiz-choice-btn");
if (btns[0]) { btns[0].dataset.choiceVal = "nalichnik"; fillChoiceButton(btns[0], "nalichnik.jpg", "Наличники на доборы", "Входят в стоимость монтажа", curVal === "nalichnik"); }
if (btns[1]) { btns[1].dataset.choiceVal = "kapitel"; fillChoiceButton(btns[1], "kapitel.jpg", "Капители на доборы — +2 500 ₽ / компл.", "Если со стороны доборов тоже ставится капитель", curVal === "kapitel"); }
} else {
quizPriceBadge.textContent = s.priceText;
quizHingesWrap.style.display = "none";
}
updateQuizLiveTotal();
}
function applyQuizToCalculator() {
const { totalKapitel } = getCalcTotals();
services.forEach(i => i.count = 0);
setServiceCountById(quizState.singleHinge === "butterfly" ? 1 : 3, quizState.single);
setServiceCountById(quizState.doubleHinge === "butterfly" ? 2 : 4, quizState.double);
setServiceCountById(8, quizState.dobor);
setServiceCountById(15, totalKapitel);
setServiceCountById(17, quizState.porog);
setServiceCountById(26, quizState.podrezka);
renderList();
quizOverlay.classList.add("hidden");
}
document.getElementById("quizMinus").onclick = () => { const key = quizSteps[quizState.step].key; if (quizState[key] > 0) { quizState[key]--; if (key === "dobor") renderQuizStep(); else { quizCountVal.textContent = quizState[key]; updateQuizLiveTotal(); } } };
document.getElementById("quizPlus").onclick = () => { const key = quizSteps[quizState.step].key; quizState[key]++; if (key === "dobor") renderQuizStep(); else { quizCountVal.textContent = quizState[key]; updateQuizLiveTotal(); } };
document.querySelectorAll(".quiz-choice-btn").forEach(btn => { btn.onclick = () => { const s = quizSteps[quizState.step]; if (s.choiceKey && btn.dataset.choiceVal) { quizState[s.choiceKey] = btn.dataset.choiceVal; renderQuizStep(); } }; });
quizNextBtn.onclick = () => { if (quizState.step < quizSteps.length - 1) { quizState.step++; renderQuizStep(); } else { applyQuizToCalculator(); } };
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








