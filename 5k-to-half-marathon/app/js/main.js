/* Entry point for the 5K to Half Marathon app.
   Sales off  -> a "not on sale yet" screen. No network calls, and the app and its plan never load.
   Sales on   -> sign-in and paid-access check (access-ui.js), then the Health and safety acknowledgement, then the plan file
                 is fetched from the hm-plan function (active access only) and the app opens.
   Only the email address and the access dates ever go to the server. Run history, strength logs and settings stay on the device. */
import { runGate } from "./access-ui.js";
import * as A from "./access.js";
import { getLang, setLang, t, STR } from "./i18n.js";
import { exportState, resetState } from "./storage.js";

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const main = () => $("#hm-gate") || $("#app");
function mountGate() {
  $("#app").innerHTML = `<div class="app-screen"><header class="app-header"><p class="app-eyebrow">A Challenge to Move</p><p class="app-title">5K to Half Marathon</p></header><div id="hm-gate"></div></div>`;
}
let gateView = null;

function langButton() {
  const b = $("#lang-toggle");
  if (b) b.textContent = getLang() === "es" ? "English" : "Espa\u00f1ol";
  document.documentElement.lang = getLang() === "es" ? "es" : "en";
}

const wrap = (html) => html;

function closedScreen() {
  const draw = () => {
    main().innerHTML = wrap(`<div class="card" id="hm-closed"><h2>${esc(t("hm_closed_title"))}</h2><p>${esc(t("hm_closed_body"))}</p>
      <a class="btn btn-primary btn-block" href="/5k-to-half-marathon/">${esc(t("hm_closed_link"))}</a></div>`);
  };
  gateView = draw;
  draw();
}

function loadHealthAck() {
  if (window.ACTM_HEALTH_ACK || document.querySelector("script[data-ack-loader]")) return;
  const sc = document.createElement("script");
  sc.src = "../../js/health-ack.js";
  sc.setAttribute("data-app", "5k-to-half-marathon");
  sc.setAttribute("data-ack-loader", "1");
  document.body.appendChild(sc);
}

function exportForGate() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([exportState()], { type: "application/json" }));
  a.download = "half-marathon-backup.json";
  a.click();
}

function deleteForGate() {
  if (!confirm(t("acc_delete_confirm"))) return;
  resetState();
  location.hash = "";
  location.reload();
}

/** Fetches the plan (and keeps a copy on this device while access is active). Resolves the plan file. */
async function getPlan() {
  for (;;) {
    try {
      const r = await A.fetchPlan();
      A.writePlanCache(r.plan, r.sha256);
      try { sessionStorage.removeItem("hm-plan-reloaded"); } catch { /* ignore */ }
      return r.plan;
    } catch (x) {
      if (x.code === "noaccess" || x.code === "signin") {
        // Access ended or the session is gone: drop the stored copy and run the gate again (once; then show an error).
        A.clearCache();
        let again = false;
        try { again = !sessionStorage.getItem("hm-plan-reloaded"); sessionStorage.setItem("hm-plan-reloaded", "1"); } catch { /* ignore */ }
        if (again) {
          location.reload();
          return new Promise(() => {});
        }
      }
      const cached = A.readPlanCache();
      if (x.code === "network" && cached) return cached.plan;
      await new Promise((resolve) => {
        const msg = x.code === "network" ? "hm_plan_net" : "hm_plan_err";
        const draw = () => {
          main().innerHTML = wrap(`<div class="card"><h1 class="page-title">${esc(t("acc_net_title"))}</h1><p id="hm-plan-err">${esc(t(msg))}</p><button type="button" class="btn btn-primary btn-block" id="hm-plan-retry">${esc(t("acc_retry"))}</button></div>`);
          $("#hm-plan-retry")?.addEventListener("click", () => { gateView = null; resolve(); });
        };
        gateView = draw;
        draw();
      });
    }
  }
}

async function openApp() {
  const plan = await getPlan();
  gateView = null;
  globalThis.__ACTM_HM_PLAN__ = plan;
  const app = await import("./app.js");
  app.init();
}

function boot() {
  $("#lang-toggle")?.addEventListener("click", () => {
    setLang(getLang() === "es" ? "en" : "es");
    langButton();
    if (gateView) gateView();
  });
  langButton();
  mountGate();
  if (!A.salesOn()) {
    closedScreen();
    return;
  }
  runGate({
    main: main(),
    hideNav() {},
    setView: (fn) => { gateView = fn; },
    exportData: exportForGate,
    deleteData: deleteForGate,
  }).then(() => {
    gateView = null;
    loadHealthAck();
    openApp();
  });
}

boot();
void STR;
