# 📚 Interactive Playwright Mastery Tracker

### 🌐 [Open the live tracker →](https://ghanendra-sdet.github.io/playwright-mastery-tracker/)

Welcome to your **Playwright Mastery Tracker**! This is a modern, premium, interactive dashboard designed to help you follow your study roadmap systematically, record notes, set start dates, and track your progress through all **94 topics** across **10 modules** — plus a second tracked view for a companion Udemy course.

> [!NOTE]
> This repo was originally named "60 Days," but the live plan had grown to a 90-day structure
> since it was first created — the tracker itself (`data.js`) is the source of truth for the
> real content. Renamed to `playwright-mastery-tracker` to drop the mismatched day count
> entirely rather than chase a number that keeps changing.

## ✨ Features

- **📊 Dual-Metric Progress Tracking**: Live radial indicator reflecting total checked submodules and individual module percentage counts.
- **🌗 Native Light/Dark Mode**: Follows your system theme until you pick one with the toggle; your choice is remembered.
- **🔍 Full-Text Filter-Search**: Search topics and keywords on both tabs; type `12` or `day 12` to jump to exactly that day. The All / Remaining / Completed filters work on both tabs too.
- **📝 Personal Learning Notes**: Record custom start dates and notes per day, plus notes and code snippets per Udemy topic.
- **💾 LocalStorage Auto-Save**: Progress, notes and code snippets save as you type and survive refreshes and tab closes.
- **🔁 Export / Import Progress**: Progress lives in one browser only. Use **Export Progress** to download a backup file and **Import Progress** to load it in another browser or laptop.
- **📱 Responsive Layout**: Fully optimized layout for mobile devices, laptops, and wide screens.
- **💡 Built-in Cheat Sheet Drawer**: Access locator code blocks, interaction APIs, and routing/intercept setups with a single click.

---

## 🚀 Running Locally

Due to CORS security guidelines, modern browsers prevent direct fetching of page scripts from `file://` protocols. To access the dashboard, run a simple local web server in this directory.

Live version: **[ghanendra-sdet.github.io/playwright-mastery-tracker](https://ghanendra-sdet.github.io/playwright-mastery-tracker/)**. To run it on your own machine:

### Method 1: Python (Recommended - No installation required on macOS)
Open your terminal in this workspace folder and run:
```bash
python3 -m http.server 8000
```
Then open your browser and navigate to:
👉 **[http://localhost:8000](http://localhost:8000)**

### Method 2: Node.js (npx serve)
If you have Node.js installed, execute:
```bash
npx serve
```
Then open the displayed local URL (usually `http://localhost:3000`).

---

## 🗂️ Project Structure

```text
playwright-mastery-tracker/
│
├── 📄 index.html      # Single-page app shell, including all styles (in its <style> block)
├── ⚙️  data.js        # Master plan: 94 days across 10 modules
├── ⚙️  udemy_data.js  # Udemy course: 101 topics across 7 modules
├── ⚙️  app.js         # App logic: rendering, search & filters, metrics, saving, export/import
└── 📋 README.md       # Project guide and instructions
```

Happy testing! 🚀
