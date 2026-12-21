/* Screens for the paid-access check (sign in, buy, thank you, gift code, redeem, access ended).
   Only used when sales are on (see sales.js). Everything is plain text and buttons; no readiness answers, photos or
   logs are read or sent from here. */
import { getLang, t } from "./i18n.js";
import * as A from "./access.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const lang = () => (getLang() === "es" ? "es" : "en");
const inLang = (html) => (lang() === "es" ? `<span lang="es">${html}</span>` : html);
const E = (key, vars) => inLang(esc(t(key, vars)));
const TERMS_URL = "/purchase-terms/#app-5k-half";
const HEALTH_URL = "/health-safety/";
const ext = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${esc(text)}</a>`;
const $ = (sel, root = document) => root.querySelector(sel);
const fd = (iso) => A.fullDate(iso, lang());
const today = () => A.denverToday(new Date());

/** Runs the gate. Resolves when the app may open. env: { main, hideNav, setView, exportData, deleteData } */
export function runGate(env) {
  return new Promise((resolve) => {
    const { main } = env;
    const show = (render, bind) => {
      // The view is a function, so the language button can redraw whatever screen is showing.
      const draw = () => { main.innerHTML = render(); bind?.(); };
      env.setView(draw);
      env.hideNav();
      draw();
    };
    const open = () => { env.setView(null); resolve(); };
    const back = () => start(null);
    const rc = { name: "", email: "", from: "" }; // gift form values survive a language redraw
    const NAME_BAD = /https?|www\.|@|\//i; // a name is never a link or an address (the server refuses these too)
    const EMAIL_OK = /^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]+$/;

    /* ---- sign in ---- */
    function signIn({ notice = "", err = "", intent = null, sent = false } = {}) {
      let isSent = sent;
      let msg = err;
      const render = () => `
        <h1 class="page-title">${E(intent && intent.route === "buy" ? "acc_signin_buy_title" : "acc_signin_title")}</h1>
        <form class="card" id="acc-signin" novalidate>
          <p>${E(intent && intent.route === "paid" ? "acc_signin_paid" : intent && intent.route === "buy" ? "acc_signin_buy_lead" : "acc_signin_lead")}</p>
          ${notice ? `<p role="alert">${E(notice)}</p>` : ""}
          <label class="field"><span>${E("acc_email")}</span><input type="email" id="acc-email" name="email" autocomplete="email" inputmode="email" required></label>
          <button type="submit" class="btn btn-primary btn-block" id="acc-send">${E("acc_send_link")}</button>
          <p id="acc-msg" class="muted" role="status" aria-live="polite">${msg ? E(msg) : isSent ? E("acc_link_sent") : ""}</p>
        </form>`;
      const bind = () => {
        $("#acc-signin")?.addEventListener("submit", async (e) => {
          e.preventDefault();
          const email = $("#acc-email").value.trim();
          const out = $("#acc-msg");
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg = "acc_link_failed"; out.textContent = t(msg); return; }
          $("#acc-send").disabled = true;
          if (intent) A.saveIntent(intent);
          try {
            await A.sendMagicLink(email, location.origin + location.pathname);
            isSent = true; msg = "";
            out.textContent = t("acc_link_sent");
          } catch (x) {
            msg = x.code === "network" ? "acc_net" : "acc_link_failed";
            out.textContent = t(msg);
          }
          $("#acc-send").disabled = false;
        });
      };
      show(render, bind);
    }

    /* ---- loading / network error ---- */
    const checking = () => show(() => `<h1 class="page-title">${E("acc_checking")}</h1><p class="muted" role="status">${E("acc_checking")}</p>`);
    function netError(retry) {
      show(() => `<h1 class="page-title">${E("acc_net_title")}</h1><div class="card"><p>${E("acc_net")}</p><button type="button" class="btn btn-primary btn-block" id="acc-retry">${E("acc_retry")}</button><p><button type="button" class="link-button" id="acc-so">${E("acc_signout")}</button></p></div>`, () => {
        $("#acc-retry")?.addEventListener("click", retry);
        $("#acc-so")?.addEventListener("click", () => { A.signOut(); signIn(); });
      });
    }

    /* ---- buy (G1, G2, G6) ---- */
    function buy({ notice = "" } = {}) {
      const d = today();
      const render = () => `
        <h1 class="page-title">${E("acc_buy_title")}</h1>
        <div class="card" id="acc-buy">
          <p><strong>${E("acc_includes")}</strong></p>
          <p id="acc-summary">${E("acc_summary", { end: fd(A.accessEnd(d)) })}</p>
          <p id="acc-prereq">${E("acc_prereq")}</p>
          <p id="acc-refund" class="muted small">${E("acc_refund")}</p>
          <p class="muted small">${ext(TERMS_URL, t("acc_terms_link"))}</p>
          ${notice && notice !== "acc_rcpt_err" && notice !== "acc_rcpt_name_err" ? `<p role="alert" id="acc-err">${E(notice)}</p>` : ""}
          <button type="button" class="btn btn-primary btn-block" id="acc-buy-btn">${E("acc_buy_btn")}</button>
        </div>
        <div class="card" id="acc-gift">
          <h2>${E("acc_gift_heading")}</h2>
          <p id="acc-gift-summary">${E("acc_summary_gift", { redeemBy: fd(A.redeemBy(d)) })}</p>
          <p id="acc-gift-prereq">${E("acc_prereq")}</p>
          <label class="field"><span>${E("acc_rcpt_name")}</span><input id="acc-rc-name" value="${esc(rc.name)}" maxlength="80" autocomplete="off"></label>
          <label class="field"><span>${E("acc_rcpt_email")}</span><input id="acc-rc-email" type="email" value="${esc(rc.email)}" maxlength="254" autocomplete="off" inputmode="email" autocapitalize="none" spellcheck="false"></label>
          <label class="field"><span>${E("acc_rcpt_from")}</span><input id="acc-rc-from" value="${esc(rc.from)}" maxlength="80" autocomplete="off"></label>
          <p class="muted small" id="acc-rc-note">${E("acc_rcpt_note")}</p>
          <p role="alert" id="acc-rc-err" class="small">${notice === "acc_rcpt_err" || notice === "acc_rcpt_name_err" ? E(notice) : ""}</p>
          <button type="button" class="btn btn-secondary btn-block" id="acc-gift-btn">${E("acc_gift_btn")}</button>
        </div>
        <p><button type="button" class="btn btn-secondary btn-block" id="acc-have-code">${E("acc_have_code")}</button></p>
        <p><button type="button" class="link-button" id="acc-so">${E("acc_signout")}</button></p>`;
      const go = async (kind) => {
        if (kind === "gift") {
          rc.name = ($("#acc-rc-name")?.value || "").trim(); rc.email = ($("#acc-rc-email")?.value || "").trim(); rc.from = ($("#acc-rc-from")?.value || "").trim();
          if (NAME_BAD.test(rc.name) || NAME_BAD.test(rc.from)) return buy({ notice: "acc_rcpt_name_err" });
          if (!rc.name || !EMAIL_OK.test(rc.email)) return buy({ notice: "acc_rcpt_err" });
        }
        $("#acc-buy-btn").disabled = true; $("#acc-gift-btn").disabled = true;
        try {
          const url = await A.startCheckout(kind, lang(), kind === "gift" ? rc : undefined);
          location.assign(url);
        } catch (x) {
          if (x.code === "signin") return signIn();
          buy({ notice: x.code === "closed" ? "acc_not_open" : x.code === "network" ? "acc_net" : "acc_checkout_err" });
        }
      };
      show(render, () => {
        for (const [id, k] of [["#acc-rc-name", "name"], ["#acc-rc-email", "email"], ["#acc-rc-from", "from"]]) $(id)?.addEventListener("input", (e) => { rc[k] = e.target.value; });
        $("#acc-buy-btn")?.addEventListener("click", () => go("purchase"));
        $("#acc-gift-btn")?.addEventListener("click", () => go("gift"));
        $("#acc-have-code")?.addEventListener("click", () => redeem());
        $("#acc-so")?.addEventListener("click", () => { A.signOut(); signIn(); });
      });
    }

    /* ---- thank you (waits for the payment to be confirmed) ---- */
    async function paid() {
      let slow = false;
      let endDate = "";
      const render = () => `
        <h1 class="page-title">${E("acc_paid_title")}</h1>
        <div class="card" id="acc-paid">
          ${endDate ? `<p id="acc-paid-ok">${E("acc_paid_ok", { end: fd(endDate) })}</p><button type="button" class="btn btn-primary btn-block" id="acc-go">${E("acc_continue")}</button>`
            : slow ? `<p id="acc-paid-slow">${E("acc_paid_slow")}</p><button type="button" class="btn btn-primary btn-block" id="acc-retry">${E("acc_retry")}</button>`
            : `<p id="acc-paid-wait" role="status">${E("acc_paid_wait")}</p>`}
        </div>`;
      const bind = () => {
        $("#acc-go")?.addEventListener("click", open);
        $("#acc-retry")?.addEventListener("click", () => { slow = false; paid(); });
      };
      slow = false; endDate = "";
      show(render, bind);
      for (let i = 0; i < 8; i++) {
        try {
          const s = await A.fetchStatus();
          if (s.state === "active") { endDate = s.access_end; show(render, bind); return; }
        } catch (x) {
          if (x.code === "signin") return signIn();
        }
        await new Promise((r) => setTimeout(r, window.__HM_FAST_POLL ? 20 : 2500));
      }
      slow = true; show(render, bind);
    }

    /* ---- gift code (buyer) ---- */
    async function giftStatus(sessionId) {
      let g = null; let msg = "";
      const render = () => `
        <h1 class="page-title">${E("acc_gift_title")}</h1>
        <div class="card" id="acc-gift-status">
          ${g ? `<p class="gift-code" id="acc-code" style="font-size:1.6rem;font-weight:900;letter-spacing:.06em">${esc(g.code)}</p>
            <button type="button" class="btn btn-secondary" id="acc-copy">${E("acc_copy")}</button>
            <p id="acc-gift-lead">${g.recipient_email && g.recipient_name ? E("acc_gift_sent", { name: g.recipient_name, email: g.recipient_email }) : E("acc_gift_lead")}</p>
            <p id="acc-redeemby">${E("acc_gift_redeemby", { date: fd(g.redeem_by) })}</p>
            <p class="muted">${E("acc_gift_nofees")}</p>
            <p class="muted small" id="acc-refund">${E("acc_refund")}</p>
            <p class="muted small">${ext(TERMS_URL, t("acc_terms_link"))}</p>
            ${g.redeemed ? `<p>${E("acc_gift_used")}</p>` : ""}${g.refunded ? `<p>${E("acc_gift_refunded")}</p>` : ""}`
            : `<p role="status" id="acc-gift-msg">${msg ? E(msg) : E("acc_checking")}</p>${msg === "acc_gift_pending" ? `<button type="button" class="btn btn-primary btn-block" id="acc-retry">${E("acc_retry")}</button>` : ""}`}
        </div>
        <p><button type="button" class="btn btn-secondary btn-block" id="acc-cont">${E("acc_continue")}</button></p>`;
      const bind = () => {
        $("#acc-retry")?.addEventListener("click", () => giftStatus(sessionId));
        $("#acc-cont")?.addEventListener("click", back);
        $("#acc-copy")?.addEventListener("click", async () => {
          // The whole gift message: code, where to redeem, the redeem-by date, no fees, when access starts.
          const msg = t("acc_gift_msg", { code: g.code, date: fd(g.redeem_by) });
          try { await navigator.clipboard.writeText(msg); $("#acc-copy").textContent = t("acc_copied"); } catch { /* the code is on screen */ }
        });
      };
      show(render, bind);
      try {
        g = await A.fetchGiftCode(sessionId);
      } catch (x) {
        if (x.code === "signin") return signIn({ intent: { route: "gift-status", session_id: sessionId } });
        msg = x.code === "pending" ? "acc_gift_pending" : x.code === "notyours" ? "acc_gift_notyours" : x.code === "network" ? "acc_net" : "acc_checkout_err";
      }
      show(render, bind);
    }

    /* ---- redeem a gift code (recipient; they confirm 18+ and accept the terms themselves) ---- */
    function redeem({ code = "", info = null, err = "" } = {}) {
      const render = () => `
        <h1 class="page-title">${E("acc_redeem_title")}</h1>
        <form class="card" id="acc-redeem-form" novalidate>
          <label class="field"><span>${E("acc_redeem_code")}</span><input id="acc-code-in" name="code" value="${esc(code)}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="HM-XXXX-XXXX"></label>
          ${info ? `<p id="acc-redeem-info">${E("acc_redeem_info", { date: fd(info.redeem_by) })}</p>
            <label class="field-check" style="display:block;margin:.6rem 0"><input type="checkbox" id="acc-adult"> ${E("acc_adult")}</label>
            <label class="field-check" style="display:block;margin:.6rem 0"><input type="checkbox" id="acc-accept"> ${inLang(esc(t("acc_accept")).replace("{terms}", ext(TERMS_URL, t("acc_terms_link"))).replace("{health}", ext(HEALTH_URL, t("acc_health_link"))))}</label>
            <p class="muted small" id="acc-refund">${E("acc_refund")}</p>
            <button type="submit" class="btn btn-primary btn-block" id="acc-redeem-go" disabled>${E("acc_redeem_btn")}</button>`
            : `<button type="submit" class="btn btn-primary btn-block" id="acc-check">${E("acc_check_code")}</button>`}
          <p id="acc-err" role="alert">${err ? E(err) : ""}</p>
        </form>
        <p><button type="button" class="btn btn-secondary btn-block" id="acc-back">${E("acc_back")}</button></p>`;
      const bind = () => {
        $("#acc-back")?.addEventListener("click", back);
        const sync = () => { const b = $("#acc-redeem-go"); if (b) b.disabled = !($("#acc-adult")?.checked && $("#acc-accept")?.checked); };
        $("#acc-adult")?.addEventListener("change", sync);
        $("#acc-accept")?.addEventListener("change", sync);
        $("#acc-redeem-form")?.addEventListener("submit", async (e) => {
          e.preventDefault();
          const c = $("#acc-code-in").value;
          const fail = (x) => redeem({ code: c, info: x.code === "network" ? info : null, err: ({ notfound: "acc_err_notfound", badcode: "acc_err_notfound", used: "acc_err_used", expired: "acc_err_expired", refunded: "acc_err_refunded", network: "acc_net" })[x.code] || "acc_err_generic" });
          try {
            if (!info) {
              const gift = await A.lookupGift(c);
              if (gift.redeemed) return redeem({ code: c, err: "acc_err_used" });
              if (gift.refunded) return redeem({ code: c, err: "acc_err_refunded" });
              return redeem({ code: c, info: gift });
            }
            if (!$("#acc-adult").checked || !$("#acc-accept").checked) return;
            $("#acc-redeem-go").disabled = true;
            const r = await A.redeemGift(c);
            done(r.access_end);
          } catch (x) {
            if (x.code === "signin") return signIn({ intent: { route: "redeem", session_id: "" } });
            fail(x);
          }
        });
      };
      show(render, bind);
    }
    function done(endDate) {
      show(() => `<h1 class="page-title">${E("acc_paid_title")}</h1><div class="card"><p id="acc-redeem-ok">${E("acc_redeem_ok", { end: fd(endDate) })}</p><button type="button" class="btn btn-primary btn-block" id="acc-go">${E("acc_continue")}</button></div>`, () => $("#acc-go")?.addEventListener("click", open));
    }

    /* ---- access ended (G5) ---- */
    function expired(endDate) {
      show(() => `
        <h1 class="page-title">${E("acc_expired_title")}</h1>
        <div class="card" id="acc-expired">
          ${endDate ? `<p>${E("acc_expired_on", { end: fd(endDate) })}</p>` : ""}
          <p id="acc-expiry-note">${E("acc_expiry_note")}</p>
          <button type="button" class="btn btn-primary btn-block" id="acc-buy-again">${E("acc_buy_again")}</button>
          <p><button type="button" class="btn btn-secondary btn-block" id="acc-redeem-gift">${E("acc_redeem_gift")}</button></p>
          <button type="button" class="btn btn-secondary btn-block" id="acc-export">${E("acc_export")}</button>
          <p><button type="button" class="btn btn-secondary btn-block" id="acc-delete">${E("acc_delete")}</button></p>
          <p><button type="button" class="link-button" id="acc-so">${E("acc_signout")}</button></p>
        </div>`, () => {
        $("#acc-buy-again")?.addEventListener("click", () => buy());
        $("#acc-redeem-gift")?.addEventListener("click", () => redeem());
        $("#acc-export")?.addEventListener("click", () => env.exportData());
        $("#acc-delete")?.addEventListener("click", () => env.deleteData());
        $("#acc-so")?.addEventListener("click", () => { A.signOut(); signIn(); });
      });
    }

    /* ---- the check itself ---- */
    async function start(intent) {
      if (!A.hasSession()) return signIn({ intent });
      if (intent?.route === "gift-status") return giftStatus(intent.session_id);
      if (intent?.route === "redeem") return redeem();
      if (intent?.route === "paid") return paid();
      checking();
      let s;
      try {
        s = await A.fetchStatus();
      } catch (x) {
        if (x.code === "signin") return signIn({ intent });
        // Offline: a stored active period that still covers today opens the app.
        if (x.code === "network" && A.cachedActive(today())) return open();
        return netError(() => start(intent));
      }
      if (s.state === "active") return open();
      if (s.state === "expired") return expired(s.access_end);
      return buy();
    }
    env.start = start;
    // Where the page was opened to: a sign-in link, or a return from checkout.
    const redirect = A.consumeAuthRedirect(location.hash);
    let intent = A.parseIntentHash(location.hash);
    if (redirect) history.replaceState(null, "", location.pathname + location.search);
    if (redirect?.signedIn) intent = A.takeIntent() || intent;
    else if (redirect?.error) { signIn({ err: redirect.error === "expired" ? "acc_link_expired" : "acc_link_bad", intent }); return; }
    else if (intent && !A.hasSession()) A.saveIntent(intent);
    if (location.hash.startsWith("#/paid") || location.hash.startsWith("#/gift-status") || location.hash.startsWith("#/buy") || location.hash.startsWith("#/redeem")) {
      history.replaceState(null, "", location.pathname + location.search);
    }
    start(intent);
  });
}
