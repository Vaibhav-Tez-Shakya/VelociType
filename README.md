<div align="center">
  <img src="static/logo.svg" alt="VelociType Logo" width="84" height="84" />
  <h1>VelociType</h1>
  <p><strong>Type at apex speed.</strong> A 3D mechanical keyboard typing speed &amp; accuracy arena powered by FastAPI.</p>
  <p><a href="https://velocitype-jvak.onrender.com/"><strong>Live Website: velocitype-jvak.onrender.com</strong></a></p>

  <p>
    <img src="https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
    <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
    <img src="https://img.shields.io/badge/Rate_Limited-slowapi-38bdf8?style=for-the-badge" alt="Rate Limited" />
  </p>
</div>

---

## Features

- **Widescreen 3-Column Dashboard**
  - **Left Rail (Apex Profile & Themes):** Tracks your Speed Rank tier, mode Personal Best, all-time best WPM, completed tests, and lets you switch themes with one click.
  - **Center Stage (Typing Arena):** Glassmorphic typing card with a top progress bar, active-word highlight, live WPM/ACC chips, and a **reactive on-screen QWERTY keyboard** (toggleable via **Keys**).
  - **Right Rail (Live Telemetry):** Real-time WPM pace sparkline, **Problem Keys** tracker highlighting your most mistyped characters, and live character/word counts.
- **Smooth Caret & Custom Styles** — Fluid gliding cursor with switchable **Line `|`**, **Block `█`**, and **Underline `_`** styles.
- **Flexible Test Modes**
  - **Time:** `15s` · `30s` · `60s`
  - **Words:** `10` · `25` · `50`
  - **Quote:** Curated programming & motivational quotes
  - **Modifiers:** `@ punct` (punctuation & capitalization) and `# nums` (numbers)
  - **Confidence Mode:** Toggleable No-Backspace mode for forward-only accuracy training.
- **5 Built-in Color Themes** — `Midnight`, `Serika Dark`, `Nord Frost`, `Matcha`, and `Paper Light`.
- **Rate-Limited & Session-Isolated API** — Protected by `slowapi` rate limits (`60/min` words, `30/min` results) and `HttpOnly` session cookies (`velocitype_sid`) so each user only sees their own server-side results.

---

## Speed Ranks

| Speed (WPM) | Rank |
| :--- | :--- |
| `< 35` | **Hatchling** |
| `35 – 54` | **Swift Runner** |
| `55 – 79` | **Velocity Sprinter** |
| `80 – 109` | **Apex Raptor** |
| `110+` | **Supersonic Bolt** |

---

## Quick Start

### 1. Clone the repository
```bash
git clone https://github.com/Vaibhav-Tez-Shakya/VelociType.git
cd VelociType
```

### 2. Create a virtual environment & install dependencies

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

**macOS / Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 3. Run the server
```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Open **http://127.0.0.1:8000** in your browser and start typing!

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Tab` + `Enter` | Restart current test |
| `Esc` | Reset test |
| `Ctrl` + `Backspace` | Delete current word *(when Confidence Mode is OFF)* |

---

## Project Structure

```text
VelociType/
├── app/
│   ├── __init__.py
│   ├── main.py          # FastAPI app, slowapi rate limiting, session-isolated results
│   └── words.py         # Word lists, quotes, punctuation & number generators
├── static/
│   ├── index.html       # 3-column dashboard & results layout
│   ├── styles.css       # Themes, arena styling, live keyboard & responsive grid
│   ├── app.js           # Typing engine, live sparkline, WPM chart & telemetry
│   └── logo.svg         # Custom Bolt + Velociraptor emblem
├── .gitignore
├── requirements.txt
└── README.md
```
