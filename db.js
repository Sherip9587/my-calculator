(function () {
  "use strict";

  var SUPABASE_URL = "https://xrcsgiujmiuahdskprwq.supabase.co";
  var SUPABASE_KEY = "sb_publishable_vG3GKMvlpp1TGxDupG7-Pw_5g5gw0NM";

  function formatPhone(digits) {
    var d = String(digits == null ? "" : digits).replace(/\D/g, "");
    if (d.length === 11 && d.charAt(0) === "7") {
      return "+7 (" + d.slice(1, 4) + ") " + d.slice(4, 7) + "-" + d.slice(7, 9) + "-" + d.slice(9, 11);
    }
    if (d.length === 10) {
      return "+7 (" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6, 8) + "-" + d.slice(8, 10);
    }
    return d ? "+" + d : "";
  }

  function syncHeaderPhone() {
    if (typeof WHATSAPP_PHONE === "undefined") return;
    var link = document.querySelector(".phone-link");
    if (link) {
      link.textContent = formatPhone(WHATSAPP_PHONE) + " (Шерип)";
      link.href = "tel:+" + WHATSAPP_PHONE;
    }
  }

  // Клиент Supabase (публикуемый ключ — безопасно в браузере)
  var client = null;
  try {
    if (typeof supabase !== "undefined") {
      client = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    }
  } catch (e) {}

  window.DB = client;
  window.formatPhone = formatPhone;
  window.syncHeaderPhone = syncHeaderPhone;

  // Применяет массив [id, category, title, price, unit, desc, img] на страницу
  function applyRawServices(raw) {
    try { if (typeof rawServices !== "undefined") rawServices = raw; } catch (e) {}
    if (typeof services === "undefined") return;
    services.length = 0;
    raw.forEach(function (r) {
      services.push({ id: r[0], category: r[1], title: r[2], price: r[3], unit: r[4], desc: r[5] || "", img: r[6] || "", count: 0, inQuiz: !!r[7] });
    });
    if (typeof renderList === "function") renderList();
  }
  window.applyRawServices = applyRawServices;

  function rowToRaw(r) {
    return [r.id, r.category, r.title, Number(r.price) || 0, r.unit || "", r.description || "", r.img || "", r.in_quiz ? 1 : 0];
  }

  async function loadRemote() {
    if (!client) return;
    try {
      var res = await client.from("services").select("*").order("sort_order", { ascending: true }).order("id", { ascending: true });
      if (res.error) throw res.error;
      var rows = res.data || [];
      if (rows.length) applyRawServices(rows.map(rowToRaw));

      var setRes = await client.from("settings").select("key,value");
      if (!setRes.error && setRes.data) {
        var p = setRes.data.find(function (s) { return s.key === "phone"; });
        if (p && p.value) {
          try { if (typeof WHATSAPP_PHONE !== "undefined") WHATSAPP_PHONE = p.value; } catch (e) {}
          syncHeaderPhone();
        }
      }
    } catch (e) {
      console.warn("Supabase недоступен, используются локальные данные:", e);
    }
  }

  syncHeaderPhone();
  loadRemote();
})();
