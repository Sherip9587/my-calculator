(function () {
  "use strict";

  const STORAGE_KEY = "doorCalcServices";
  const PHONE_KEY = "doorCalcPhone";

  function currentPhone() {
    return typeof WHATSAPP_PHONE !== "undefined" ? WHATSAPP_PHONE : (typeof DEFAULT_PHONE !== "undefined" ? DEFAULT_PHONE : "79205319836");
  }

  const isAdmin = new URLSearchParams(location.search).has("admin");
  if (!isAdmin) return;

  const DB = window.DB || null;

  const CATEGORIES = [
    { key: "interior", title: "1. Межкомнатные двери" },
    { key: "entrance", title: "2. Входные двери" }
  ];

  let model = [];

  function loadModel() {
    const src = (typeof services !== "undefined" && services.length) ? services : [];
    model = src.map(function (i) {
      return { id: i.id, category: i.category, title: i.title, price: i.price, unit: i.unit, desc: i.desc || "", img: i.img || "", inQuiz: !!i.inQuiz };
    });
  }

  function nextId() {
    let max = 0;
    model.forEach(function (i) { if (typeof i.id === "number" && i.id > max) max = i.id; });
    return max + 1;
  }

  // ---------- разметка ----------
  const overlay = document.createElement("div");
  overlay.id = "adminOverlay";
  overlay.innerHTML =
    '<div class="admin-login" id="adminLogin">' +
      '<h2>Вход в админ-панель</h2>' +
      '<p>Email и пароль от учётной записи Supabase</p>' +
      '<input type="email" id="adminEmail" placeholder="Email" autocomplete="username">' +
      '<input type="password" id="adminPassInput" placeholder="Пароль" autocomplete="current-password">' +
      '<button type="button" id="adminLoginBtn">Войти</button>' +
      '<div class="admin-err" id="adminErr"></div>' +
      '<div class="admin-err" id="adminConnStatus"></div>' +
    '</div>' +
    '<div class="admin-panel" id="adminPanel" style="display:none">' +
      '<div class="admin-topbar">' +
        '<div>' +
          '<div class="admin-title">Админ-панель</div>' +
          '<div class="admin-sub">Нажмите «Сохранить» — изменения сразу сохранятся в Supabase и станут видны всем посетителям сайта.</div>' +
        '</div>' +
        '<button type="button" class="admin-btn admin-btn-ghost" id="adminLogout">Выйти</button>' +
      '</div>' +
      '<div class="admin-phone-row">' +
        '<label class="admin-field">' +
          '<span>Телефон для WhatsApp (11 цифр, без «+»)</span>' +
          '<input id="adminPhone" inputmode="numeric" value="' + currentPhone() + '">' +
        '</label>' +
      '</div>' +
      '<div class="admin-err" id="adminStorageStatus" style="padding:8px 16px;"></div>' +
      '<div class="admin-dirty" id="adminDirtyBanner" style="display:none">⚠ Есть несохранённые изменения — нажмите «Сохранить» вверху</div>' +
      '<div class="admin-toolbar">' +
        '<button type="button" class="admin-btn admin-btn-primary" id="adminSave">Сохранить</button>' +
        '<button type="button" class="admin-btn" id="adminReload">Отменить правки</button>' +
        '<button type="button" class="admin-btn" id="adminDefaults">Стандартный список</button>' +
        '<button type="button" class="admin-btn" id="adminExportData">Экспорт data.js</button>' +
        '<button type="button" class="admin-btn" id="adminExportJson">Экспорт JSON</button>' +
        '<button type="button" class="admin-btn" id="adminImport">Импорт JSON</button>' +
        '<button type="button" class="admin-btn admin-btn-ghost" id="adminChangePass">Сменить пароль</button>' +
        '<input type="file" id="adminImportFile" accept=".json,application/json" style="display:none">' +
      '</div>' +
      '<div class="admin-list" id="adminList"></div>' +
      '<button type="button" class="admin-add" id="adminAdd">+ Добавить услугу</button>' +
    '</div>';
  document.body.appendChild(overlay);

  const connEl = document.getElementById("adminConnStatus");
  if (connEl) {
    if (DB) { connEl.textContent = "✔ База подключена"; connEl.style.color = "#16a34a"; }
    else { connEl.textContent = "✖ Нет соединения с базой — проверьте db.js и интернет"; connEl.style.color = "#dc2626"; }
  }

  const adminList = document.getElementById("adminList");
  adminList.addEventListener("input", markDirty);
  adminList.addEventListener("change", markDirty);

  function makeField(labelText, tag, value, extra) {
    const label = document.createElement("label");
    label.className = "admin-field";
    const span = document.createElement("span");
    span.textContent = labelText;
    const input = document.createElement(tag);
    input.value = value;
    if (extra) {
      Object.keys(extra).forEach(function (k) { input.setAttribute(k, extra[k]); });
    }
    label.appendChild(span);
    label.appendChild(input);
    return { label: label, input: input };
  }

  function makeCategorySelect(value) {
    const label = document.createElement("label");
    label.className = "admin-field";
    const span = document.createElement("span");
    span.textContent = "Категория";
    const sel = document.createElement("select");
    CATEGORIES.forEach(function (c) {
      const opt = document.createElement("option");
      opt.value = c.key;
      opt.textContent = c.title;
      sel.appendChild(opt);
    });
    sel.value = value;
    label.appendChild(span);
    label.appendChild(sel);
    return { label: label, input: sel };
  }

  function makePhotoField(item) {
    const wrap = document.createElement("div");
    wrap.className = "admin-field";
    const span = document.createElement("span");
    span.textContent = "Фото (нажмите кнопку, чтобы загрузить с устройства)";
    const input = document.createElement("input");
    input.value = item.img || "";
    const upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "admin-btn";
    upBtn.style.marginTop = "6px";
    upBtn.textContent = "📷 Загрузить фото";
    const preview = document.createElement("div");
    preview.className = "admin-photo-preview";

    function refreshPreview() {
      preview.innerHTML = "";
      (item.img || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (src) {
        const im = document.createElement("img");
        im.src = src;
        im.title = src;
        im.onclick = function () { window.open(src, "_blank"); };
        preview.appendChild(im);
      });
    }
    refreshPreview();

    input.addEventListener("input", function () { item.img = this.value; refreshPreview(); });
    upBtn.onclick = function () { uploadPhoto(input, item, refreshPreview); };

    wrap.appendChild(span);
    wrap.appendChild(input);
    wrap.appendChild(upBtn);
    wrap.appendChild(preview);
    return { label: wrap, input: input };
  }

  function uploadPhoto(inputEl, item, afterUpload) {
    if (!DB) { alert("Supabase не подключён."); return; }
    const fi = document.createElement("input");
    fi.type = "file";
    fi.accept = "image/*";
    fi.style.display = "none";
    document.body.appendChild(fi);
    fi.onchange = async function () {
      try {
        const file = fi.files && fi.files[0];
        if (!file) return;
        let ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
        if (!ext) ext = "jpg";
        const name = "img-" + Date.now() + "-" + Math.floor(Math.random() * 10000) + "." + ext;
        const res = await DB.storage.from("images").upload(name, file, { contentType: file.type || "image/jpeg", upsert: true });
        if (res.error) {
          alert("Не удалось загрузить фото: " + res.error.message + "\n\nПроверьте, что вы выполнили SQL-скрипт supabase-storage-setup.sql.");
          return;
        }
        const pub = DB.storage.from("images").getPublicUrl(name);
        const url = pub.data ? pub.data.publicUrl : "";
        if (!url) { alert("Не удалось получить ссылку на фото."); return; }
        const cur = inputEl.value.trim();
        inputEl.value = cur ? cur + ", " + url : url;
        item.img = inputEl.value;
        if (afterUpload) afterUpload();
        markDirty();
        alert("Фото загружено ✓\n\nТеперь нажмите «Сохранить» вверху, чтобы фото появилось на сайте.");
      } catch (e) {
        console.error("Ошибка загрузки фото:", e);
        alert("Ошибка загрузки фото: " + (e && e.message ? e.message : "неизвестная ошибка"));
      } finally {
        if (fi.parentNode) fi.parentNode.removeChild(fi);
      }
    };
    fi.click();
  }

  function renderAdminList() {
    adminList.innerHTML = "";
    model.forEach(function (it, idx) {
      const card = document.createElement("div");
      card.className = "admin-item";

      const head = document.createElement("div");
      head.className = "admin-item-head";
      const idTag = document.createElement("span");
      idTag.className = "admin-item-id";
      idTag.textContent = "Услуга #" + it.id;
      const del = document.createElement("button");
      del.type = "button";
      del.className = "admin-del";
      del.textContent = "Удалить";
      head.appendChild(idTag);
      head.appendChild(del);

      const fTitle = makeField("Название", "input", it.title);
      const fCat = makeCategorySelect(it.category);
      const fPrice = makeField("Цена (число)", "input", it.price, { type: "number", inputmode: "decimal" });
      const fUnit = makeField("Единица (например: ₽ / шт)", "input", it.unit);
      const fDesc = makeField("Описание (открывается по «?»)", "textarea", it.desc);
      const fImg = makePhotoField(it);

      const quizWrap = document.createElement("label");
      quizWrap.className = "admin-field";
      quizWrap.style.cssText = "flex-direction:row;align-items:center;gap:10px;";
      const quizChk = document.createElement("input");
      quizChk.type = "checkbox";
      quizChk.checked = !!it.inQuiz;
      quizChk.style.cssText = "width:18px;height:18px;margin:0;padding:0;flex-shrink:0;";
      const quizSpan = document.createElement("span");
      quizSpan.textContent = "Показывать в помощнике расчёта";
      quizSpan.style.fontSize = "14px";
      quizWrap.appendChild(quizChk);
      quizWrap.appendChild(quizSpan);
      quizChk.addEventListener("change", function () { it.inQuiz = this.checked; markDirty(); });

      fTitle.input.addEventListener("input", function () { it.title = this.value; });
      fCat.input.addEventListener("change", function () { it.category = this.value; });
      fPrice.input.addEventListener("input", function () { it.price = parseFloat(this.value) || 0; });
      fUnit.input.addEventListener("input", function () { it.unit = this.value; });
      fDesc.input.addEventListener("input", function () { it.desc = this.value; });

      del.addEventListener("click", function () {
        if (confirm("Удалить услугу «" + it.title + "»?")) {
          model.splice(idx, 1);
          renderAdminList();
          markDirty();
        }
      });

      card.appendChild(head);
      card.appendChild(fTitle.label);
      card.appendChild(fCat.label);
      card.appendChild(fPrice.label);
      card.appendChild(fUnit.label);
      card.appendChild(fDesc.label);
      card.appendChild(fImg.label);
      card.appendChild(quizWrap);
      adminList.appendChild(card);
    });
  }

  function toRaw() {
    return model.map(function (i) {
      return [i.id, i.category, i.title, i.price, i.unit, i.desc, i.img || "", i.inQuiz ? 1 : 0];
    });
  }

  function applyServices(raw) {
    if (typeof window.applyRawServices === "function") window.applyRawServices(raw);
  }

  function syncHeaderPhone() {
    if (typeof window.syncHeaderPhone === "function") window.syncHeaderPhone();
  }

  function showPanel() {
    document.getElementById("adminLogin").style.display = "none";
    document.getElementById("adminPanel").style.display = "block";
    loadModel();
    renderAdminList();
    document.getElementById("adminPhone").value = currentPhone();
    checkStorage();
  }

  function checkStorage() {
    const el = document.getElementById("adminStorageStatus");
    if (!DB) { if (el) { el.textContent = "✖ Supabase не подключён"; el.style.color = "#dc2626"; } return; }
    if (!el) return;
    el.textContent = "Проверяю хранилище фото…";
    el.style.color = "#6b7280";
    DB.storage.from("images").list("", { limit: 1 }).then(function (res) {
      if (res.error) {
        el.textContent = "⚠ Хранилище фото не создано — выполните SQL-скрипт supabase-storage-setup.sql";
        el.style.color = "#b45309";
      } else {
        el.textContent = "✔ Хранилище фото готово";
        el.style.color = "#16a34a";
      }
    }).catch(function () {
      el.textContent = "⚠ Не удалось проверить хранилище фото";
      el.style.color = "#b45309";
    });
  }

  function markDirty() {
    const b = document.getElementById("adminDirtyBanner");
    if (b) b.style.display = "block";
  }

  function markClean() {
    const b = document.getElementById("adminDirtyBanner");
    if (b) b.style.display = "none";
  }

  function showLogin() {
    document.getElementById("adminPanel").style.display = "none";
    document.getElementById("adminLogin").style.display = "block";
  }

  async function tryLogin() {
    const err = document.getElementById("adminErr");
    const btn = document.getElementById("adminLoginBtn");
    if (!DB) { err.textContent = "Supabase не подключён. Проверьте файл db.js."; return; }
    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassInput").value;
    if (!email || !password) { err.textContent = "Введите email и пароль"; return; }
    err.textContent = "";
    btn.disabled = true;
    btn.textContent = "Входим…";
    try {
      const res = await DB.auth.signInWithPassword({ email: email, password: password });
      if (res.error) {
        err.textContent = (res.error.message === "Invalid login credentials") ? "Неверный email или пароль" : res.error.message;
      } else {
        showPanel();
      }
    } catch (e) {
      console.error("Ошибка входа:", e);
      err.textContent = "Ошибка соединения: " + (e && e.message ? e.message : "неизвестная ошибка");
    } finally {
      btn.disabled = false;
      btn.textContent = "Войти";
    }
  }

  async function save() {
    if (!DB) { alert("Supabase не подключён — проверьте файл db.js."); return; }
    const { data: sessionData } = await DB.auth.getSession();
    if (!sessionData || !sessionData.session) { alert("Сессия истекла. Войдите заново."); showLogin(); return; }

    const phone = document.getElementById("adminPhone").value.replace(/\D/g, "");
    if (phone.length !== 11) { alert("Телефон должен содержать ровно 11 цифр, например 79205319836."); return; }
    const raw = toRaw();
    if (!raw.length) { alert("Список услуг пуст. Добавьте хотя бы одну услугу."); return; }

    const rows = raw.map(function (r, idx) {
      return { id: r[0], category: r[1], title: r[2], price: r[3], unit: r[4], description: r[5], img: r[6], in_quiz: !!r[7], sort_order: idx + 1 };
    });

    const upRes = await DB.from("services").upsert(rows, { onConflict: "id" });
    if (upRes.error) { alert("Ошибка сохранения услуг: " + upRes.error.message); return; }

    const ids = raw.map(function (r) { return r[0]; });
    const delRes = await DB.from("services").delete().not("id", "in", "(" + ids.join(",") + ")");
    if (delRes.error) { alert("Ошибка удаления услуг: " + delRes.error.message); return; }

    const setRes = await DB.from("settings").upsert({ key: "phone", value: phone }, { onConflict: "key" });
    if (setRes.error) { alert("Ошибка сохранения телефона: " + setRes.error.message); return; }

    // локальный кэш + мгновенное применение
    try {
      localStorage.setItem(PHONE_KEY, phone);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(raw));
      if (typeof WHATSAPP_PHONE !== "undefined") WHATSAPP_PHONE = phone;
    } catch (e) {}

    applyServices(raw);
    syncHeaderPhone();
    markClean();
    alert("Сохранено! Изменения уже видны всем посетителям сайта.");
  }

  function download(filename, text, mime) {
    const blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 150);
  }

  function buildDataJs() {
    const raw = toRaw();
    const phone = currentPhone();
    const lines = raw.map(function (r) {
      return "  [" + r[0] + ", " + JSON.stringify(r[1]) + ", " + JSON.stringify(r[2]) + ", " + r[3] + ", " + JSON.stringify(r[4]) + ", " + JSON.stringify(r[5] || "") + ", " + JSON.stringify(r[6] || "") + ", " + (r[7] ? 1 : 0) + "],";
    }).join("\n");
    return "const DEFAULT_PHONE = " + JSON.stringify(phone) + ";\n" +
      "let WHATSAPP_PHONE = DEFAULT_PHONE;\n\n" +
      "const DEFAULT_RAW_SERVICES = [\n" + lines + "\n];\n\n" +
      "let rawServices = DEFAULT_RAW_SERVICES;\n\n" +
      "try {\n  const savedPhone = localStorage.getItem(\"doorCalcPhone\");\n  if (savedPhone) WHATSAPP_PHONE = savedPhone;\n} catch (e) {}\n\n" +
      "try {\n  const saved = localStorage.getItem(\"doorCalcServices\");\n  if (saved) {\n    const parsed = JSON.parse(saved);\n    if (Array.isArray(parsed) && parsed.length) rawServices = parsed;\n  }\n} catch (e) {}\n";
  }

  function exportJson() {
    download("услуги-резерв.json", JSON.stringify({ phone: currentPhone(), services: toRaw() }, null, 2), "application/json");
  }

  function importJson(file) {
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const data = JSON.parse(reader.result);
        const arr = Array.isArray(data) ? data : (data && Array.isArray(data.services) ? data.services : null);
        if (!arr) throw new Error("format");
        const items = arr.map(function (r) {
          if (Array.isArray(r)) return { id: r[0], category: r[1], title: r[2], price: r[3], unit: r[4], desc: r[5] || "", img: r[6] || "", inQuiz: !!r[7] };
          return { id: r.id, category: r.category, title: r.title, price: r.price, unit: r.unit, desc: r.desc || "", img: r.img || "", inQuiz: !!r.inQuiz };
        });
        if (data && !Array.isArray(data) && data.phone) {
          document.getElementById("adminPhone").value = data.phone;
        }
        model = items;
        renderAdminList();
        markDirty();
        alert("Импортировано услуг: " + items.length + ".\nНе забудьте нажать «Сохранить».");
      } catch (e) {
        alert("Не удалось прочитать файл. Нужен JSON-файл со списком услуг (резервная копия).");
      }
    };
    reader.readAsText(file);
  }

  function loadDefaults() {
    if (typeof DEFAULT_RAW_SERVICES === "undefined" || !DEFAULT_RAW_SERVICES.length) { alert("Стандартный список недоступен."); return; }
    model = DEFAULT_RAW_SERVICES.map(function (r) {
      return { id: r[0], category: r[1], title: r[2], price: r[3], unit: r[4], desc: r[5] || "", img: r[6] || "", inQuiz: !!r[7] };
    });
    renderAdminList();
    markDirty();
    alert("Загружен стандартный список. Нажмите «Сохранить», чтобы применить его на сайте.");
  }

  async function changePass() {
    if (!DB) { alert("Supabase не подключён."); return; }
    const nu = prompt("Новый пароль (минимум 6 символов):");
    if (nu == null || !nu) return;
    const { error } = await DB.auth.updateUser({ password: nu });
    if (error) {
      alert("Не удалось сменить пароль: " + error.message + "\n\nЕсли не получается — смените пароль в Supabase: Authentication → Users → ваш пользователь → изменить пароль.");
    } else {
      alert("Пароль изменён.");
    }
  }

  async function logout() {
    try { if (DB) await DB.auth.signOut(); } catch (e) {}
    overlay.remove();
  }

  // ---------- события ----------
  document.getElementById("adminLoginBtn").onclick = tryLogin;
  document.getElementById("adminPassInput").addEventListener("keydown", function (e) { if (e.key === "Enter") tryLogin(); });
  document.getElementById("adminEmail").addEventListener("keydown", function (e) { if (e.key === "Enter") tryLogin(); });
  document.getElementById("adminSave").onclick = save;
  document.getElementById("adminReload").onclick = function () { loadModel(); renderAdminList(); document.getElementById("adminPhone").value = currentPhone(); };
  document.getElementById("adminDefaults").onclick = loadDefaults;
  document.getElementById("adminExportData").onclick = function () { download("data.js", buildDataJs()); };
  document.getElementById("adminExportJson").onclick = exportJson;
  document.getElementById("adminImport").onclick = function () { document.getElementById("adminImportFile").click(); };
  document.getElementById("adminImportFile").onchange = function (e) { if (e.target.files[0]) importJson(e.target.files[0]); e.target.value = ""; };
  document.getElementById("adminChangePass").onclick = changePass;
  document.getElementById("adminLogout").onclick = logout;
  document.getElementById("adminAdd").onclick = function () {
    model.push({ id: nextId(), category: "interior", title: "Новая услуга", price: 0, unit: "₽", desc: "", img: "", inQuiz: false });
    renderAdminList();
    markDirty();
  };

  // Если уже авторизованы — сразу показываем панель
  if (DB) {
    DB.auth.getSession().then(function (res) {
      if (res.data && res.data.session) showPanel();
    });
  }
})();
