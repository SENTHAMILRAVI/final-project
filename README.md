# Senthamil Ravichandran — Resume & Portfolio Website

A static, responsive Resume & Portfolio website built with semantic **HTML5**, **CSS3**, and **Vanilla JavaScript**, featuring:

- **Semantic Section Containers**: `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, and `<footer>`.
- **Full-Page Navigation**: Sticky responsive navbar linking to About, Education, Experience, Projects, Skills, Certifications, Volunteering, Contact, and Admin.
- **Light & Dark Theme Toggle**: Persists preference in `localStorage` and respects system `prefers-color-scheme`.
- **Contact Me Form**: Validates and stores submissions in **Google Sheets (via Google Apps Script)** with automatic **Chrome `localStorage` JSON** fallback.
- **Admin Portal (CSS/JS Show-Hide)**: Authenticates admin (`admin` / `senthamil2026`), hides the login card via `.is-hidden`, and dynamically renders all received user responses with timestamps and JSON export.

## Connecting Google Sheets via Apps Script

1. Open your configured Google Sheet: [Portfolio Responses Sheet](https://docs.google.com/spreadsheets/d/12MTaF0-eqbGzm2Ru8AsOfXhOmqG8L_DhMv_UQSRjX20/edit?usp=drivesdk).
2. Open **Extensions → Apps Script**.
3. Replace the editor contents with [`google-apps-script/Code.gs`](google-apps-script/Code.gs) (already configured with Spreadsheet ID `12MTaF0-eqbGzm2Ru8AsOfXhOmqG8L_DhMv_UQSRjX20`) and save.
4. Click **Deploy → New deployment → Web app**:
   - **Execute as:** Me
   - **Who has access:** Anyone
5. Copy the generated Web App URL and either:
   - Paste it into `DEFAULT_GOOGLE_SCRIPT_URL` in [`script.js`](script.js), and commit/push; **or**
   - Unlock the **Admin Portal** on the live site and save the URL under **Google Sheets Apps Script Endpoint Configuration**.
