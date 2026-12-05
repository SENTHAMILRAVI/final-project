/**
 * Portfolio & Resume Interactive Controller
 * - Light/Dark theme persistence
 * - Contact Me submission to Google Sheets (Apps Script) + localStorage JSON fallback
 * - Admin login show/hide via CSS (.is-hidden) & dynamic User Responses rendering with timestamps
 */

(function () {
  "use strict";

  // =========================================================
  // Configuration
  // =========================================================
  // Paste your deployed Google Apps Script Web App URL here to use Google Sheets
  // for all visitors by default (e.g., "https://script.google.com/macros/s/.../exec").
  const DEFAULT_GOOGLE_SCRIPT_URL = "";

  const STORAGE_KEYS = {
    THEME: "portfolio_theme",
    RESPONSES: "portfolio_contact_responses",
    SCRIPT_URL: "portfolio_apps_script_url",
    ADMIN_AUTH: "portfolio_admin_logged_in"
  };

  const ADMIN_CREDENTIALS = {
    username: "admin",
    password: "senthamil2026"
  };

  // =========================================================
  // DOM References
  // =========================================================
  const rootEl = document.documentElement;
  const themeToggleBtn = document.getElementById("theme-toggle");
  const menuToggleBtn = document.getElementById("menu-toggle");
  const siteNav = document.getElementById("site-nav");
  const navLinks = document.querySelectorAll(".nav-link");

  const dbModeText = document.getElementById("db-mode-text");
  const contactForm = document.getElementById("contact-form");
  const contactSubmitBtn = document.getElementById("contact-submit");
  const contactFeedback = document.getElementById("contact-feedback");

  const adminLoginPanel = document.getElementById("admin-login-panel");
  const adminResponsesPanel = document.getElementById("admin-responses-panel");
  const adminLoginForm = document.getElementById("admin-login-form");
  const adminLoginError = document.getElementById("admin-login-error");

  const responsesSummary = document.getElementById("responses-summary");
  const responsesList = document.getElementById("responses-list");
  const refreshResponsesBtn = document.getElementById("refresh-responses-btn");
  const exportJsonBtn = document.getElementById("export-json-btn");
  const clearLocalBtn = document.getElementById("clear-local-btn");
  const adminLogoutBtn = document.getElementById("admin-logout-btn");

  const appsScriptUrlInput = document.getElementById("apps-script-url-input");
  const saveScriptUrlBtn = document.getElementById("save-script-url-btn");
  const resetScriptUrlBtn = document.getElementById("reset-script-url-btn");

  // =========================================================
  // 1. Theme Toggle (Light / Dark)
  // =========================================================
  function getInitialTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === "light" || saved === "dark") {
      return saved;
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function applyTheme(theme) {
    rootEl.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute("aria-pressed", String(theme === "dark"));
      themeToggleBtn.setAttribute(
        "title",
        theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
      );
    }
  }

  applyTheme(getInitialTheme());

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const current = rootEl.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  // =========================================================
  // 2. Mobile Navigation Drawer
  // =========================================================
  if (menuToggleBtn && siteNav) {
    menuToggleBtn.addEventListener("click", () => {
      const isOpen = siteNav.classList.toggle("is-open");
      menuToggleBtn.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        siteNav.classList.remove("is-open");
        menuToggleBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // =========================================================
  // 3. Storage Helpers (Google Sheets Apps Script + localStorage JSON)
  // =========================================================
  function getAppsScriptUrl() {
    const runtimeUrl = localStorage.getItem(STORAGE_KEYS.SCRIPT_URL);
    return (runtimeUrl || DEFAULT_GOOGLE_SCRIPT_URL || "").trim();
  }

  function updateDatabaseIndicator() {
    const scriptUrl = getAppsScriptUrl();
    if (appsScriptUrlInput) {
      appsScriptUrlInput.value = scriptUrl;
    }
    if (!dbModeText) return;

    if (scriptUrl) {
      dbModeText.textContent = "Database: Google Sheets (Apps Script) + Local JSON Backup";
    } else {
      dbModeText.textContent = "Database: Chrome localStorage (JSON) — Ready for Apps Script URL";
    }
  }

  function readLocalResponses() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.RESPONSES);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.error("Failed to parse localStorage responses JSON:", err);
      return [];
    }
  }

  function writeLocalResponses(responses) {
    localStorage.setItem(STORAGE_KEYS.RESPONSES, JSON.stringify(responses));
  }

  function saveResponseLocally(entry) {
    const existing = readLocalResponses();
    existing.unshift(entry);
    writeLocalResponses(existing);
  }

  async function submitResponse(payload) {
    const scriptUrl = getAppsScriptUrl();
    const record = {
      id: "resp_" + Date.now(),
      name: payload.name,
      email: payload.email,
      subject: payload.subject || "General Inquiry",
      message: payload.message,
      timestamp: new Date().toISOString(),
      source: scriptUrl ? "Google Sheets" : "localStorage"
    };

    if (scriptUrl) {
      // Send as text/plain to avoid CORS preflight failures on Google Apps Script Web Apps
      const response = await fetch(scriptUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(record)
      });

      if (!response.ok) {
        throw new Error("Google Sheets endpoint returned HTTP " + response.status);
      }

      const result = await response.json();
      if (result && result.status === "error") {
        throw new Error(result.message || "Apps Script rejected the submission.");
      }

      // Keep a local JSON cache copy as well
      saveResponseLocally(record);
      return { mode: "sheets", record };
    }

    // Fallback: Chrome localStorage JSON format
    saveResponseLocally(record);
    return { mode: "local", record };
  }

  async function fetchAllResponses() {
    const scriptUrl = getAppsScriptUrl();
    if (scriptUrl) {
      try {
        const res = await fetch(scriptUrl, { method: "GET" });
        if (!res.ok) {
          throw new Error("HTTP " + res.status);
        }
        const data = await res.json();
        const rows = Array.isArray(data) ? data : data.responses || [];
        return {
          source: "Google Sheets (Apps Script)",
          items: rows.map((row, idx) => ({
            id: row.id || "gs_" + idx,
            name: row.name || "Anonymous",
            email: row.email || "",
            subject: row.subject || "General Inquiry",
            message: row.message || "",
            timestamp: row.timestamp || new Date().toISOString(),
            source: "Google Sheets"
          }))
        };
      } catch (err) {
        console.warn("Could not fetch from Google Sheets, falling back to localStorage:", err);
      }
    }

    return {
      source: "Chrome localStorage (JSON)",
      items: readLocalResponses()
    };
  }

  // =========================================================
  // 4. Contact Me Form Handler
  // =========================================================
  function setContactFeedback(message, type) {
    if (!contactFeedback) return;
    contactFeedback.textContent = message;
    contactFeedback.className = "form-feedback";
    if (type === "success") {
      contactFeedback.classList.add("form-feedback--success");
    } else if (type === "error") {
      contactFeedback.classList.add("form-feedback--error");
    }
  }

  if (contactForm) {
    contactForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      setContactFeedback("", "");

      const name = document.getElementById("contact-name").value.trim();
      const email = document.getElementById("contact-email").value.trim();
      const subject = document.getElementById("contact-subject").value.trim();
      const message = document.getElementById("contact-message").value.trim();

      if (!name || !email || !message) {
        setContactFeedback("Please fill in your name, email, and message.", "error");
        return;
      }

      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(email)) {
        setContactFeedback("Please enter a valid email address.", "error");
        return;
      }

      contactSubmitBtn.disabled = true;
      contactSubmitBtn.textContent = "Sending...";

      try {
        const result = await submitResponse({ name, email, subject, message });
        contactForm.reset();

        if (result.mode === "sheets") {
          setContactFeedback("Message sent and saved to Google Sheets!", "success");
        } else {
          setContactFeedback("Message saved to browser localStorage (JSON)!", "success");
        }

        // If admin panel is already unlocked, refresh the list live
        if (!adminResponsesPanel.classList.contains("is-hidden")) {
          await renderResponses();
        }
      } catch (err) {
        console.error(err);
        setContactFeedback("Submission failed: " + err.message, "error");
      } finally {
        contactSubmitBtn.disabled = false;
        contactSubmitBtn.textContent = "Send Message";
      }
    });
  }

  // =========================================================
  // 5. Admin Login (Show/Hide Scenario) & Dynamic Responses
  // =========================================================
  function formatTimestamp(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
      return String(isoString);
    }
    return date.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = String(str);
    return div.innerHTML;
  }

  async function renderResponses() {
    if (!responsesList || !responsesSummary) return;

    responsesSummary.textContent = "Loading responses...";
    const { source, items } = await fetchAllResponses();

    // Sort newest first
    const sorted = [...items].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    responsesSummary.textContent = `${sorted.length} response${sorted.length === 1 ? "" : "s"} loaded from ${source}`;
    responsesList.innerHTML = "";

    if (sorted.length === 0) {
      const emptyEl = document.createElement("div");
      emptyEl.className = "card empty-state";
      emptyEl.innerHTML = "<p>No contact responses yet. Submit the Contact Me form above to see entries appear here with timestamps.</p>";
      responsesList.appendChild(emptyEl);
      return;
    }

    sorted.forEach((item) => {
      const card = document.createElement("article");
      card.className = "card response-card";
      card.innerHTML = `
        <div class="response-header">
          <div>
            <div class="response-sender">${escapeHtml(item.name)}</div>
            <a href="mailto:${escapeHtml(item.email)}" class="response-email">${escapeHtml(item.email)}</a>
          </div>
          <span class="badge">${escapeHtml(item.source || "JSON")}</span>
        </div>
        <div class="response-subject">${escapeHtml(item.subject || "General Inquiry")}</div>
        <p class="response-message">${escapeHtml(item.message)}</p>
        <div class="response-footer">
          <span>TIMESTAMP</span>
          <time datetime="${escapeHtml(item.timestamp)}">${escapeHtml(formatTimestamp(item.timestamp))}</time>
        </div>
      `;
      responsesList.appendChild(card);
    });
  }

  function showAdminResponses() {
    // CSS/JS Show-Hide Scenario: hide login, reveal user responses
    adminLoginPanel.classList.add("is-hidden");
    adminResponsesPanel.classList.remove("is-hidden");
    sessionStorage.setItem(STORAGE_KEYS.ADMIN_AUTH, "true");
    renderResponses();
  }

  function showAdminLogin() {
    adminResponsesPanel.classList.add("is-hidden");
    adminLoginPanel.classList.remove("is-hidden");
    sessionStorage.removeItem(STORAGE_KEYS.ADMIN_AUTH);
  }

  if (adminLoginForm) {
    adminLoginForm.addEventListener("submit", (event) => {
      event.preventDefault();
      adminLoginError.textContent = "";

      const username = document.getElementById("admin-username").value.trim();
      const password = document.getElementById("admin-password").value;

      if (
        username === ADMIN_CREDENTIALS.username &&
        password === ADMIN_CREDENTIALS.password
      ) {
        adminLoginForm.reset();
        showAdminResponses();
      } else {
        adminLoginError.textContent = "Invalid username or password.";
      }
    });
  }

  if (adminLogoutBtn) {
    adminLogoutBtn.addEventListener("click", showAdminLogin);
  }

  if (refreshResponsesBtn) {
    refreshResponsesBtn.addEventListener("click", renderResponses);
  }

  if (exportJsonBtn) {
    exportJsonBtn.addEventListener("click", async () => {
      const { items } = await fetchAllResponses();
      const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "contact-responses.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  }

  if (clearLocalBtn) {
    clearLocalBtn.addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEYS.RESPONSES);
      renderResponses();
    });
  }

  if (saveScriptUrlBtn && appsScriptUrlInput) {
    saveScriptUrlBtn.addEventListener("click", () => {
      const url = appsScriptUrlInput.value.trim();
      if (url) {
        localStorage.setItem(STORAGE_KEYS.SCRIPT_URL, url);
      } else {
        localStorage.removeItem(STORAGE_KEYS.SCRIPT_URL);
      }
      updateDatabaseIndicator();
      renderResponses();
    });
  }

  if (resetScriptUrlBtn) {
    resetScriptUrlBtn.addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEYS.SCRIPT_URL);
      updateDatabaseIndicator();
      renderResponses();
    });
  }

  // =========================================================
  // 6. Initialize on Page Load
  // =========================================================
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  updateDatabaseIndicator();

  if (sessionStorage.getItem(STORAGE_KEYS.ADMIN_AUTH) === "true") {
    showAdminResponses();
  }
})();
