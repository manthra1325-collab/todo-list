# Interactive To-Do List with LocalStorage

A clean, responsive, accessible To-Do List web app built with semantic HTML5, CSS3, and vanilla JavaScript — no frameworks or external libraries required.

## Project Files

- `index.html` — Semantic page structure with a labelled task form, filter buttons, task counter, list container, empty state, and `app.js` linked with `defer`.
- `style.css` — Responsive stylesheet designed for `360px`, `768px`, and `1280px` screens with readable contrast, clear keyboard focus outlines, `44px+` tap targets, and wrapping for long task text.
- `app.js` — Application logic managing the `tasks` array, `save()`/`load()` persistence via `localStorage`, safe DOM rendering with `textContent`, form submission, and delegated click handling.
- `README.md` — Project overview and usage instructions.

## Features

- Add tasks with either the **Add** button or the **Enter** key (trimmed; empty input rejected with an inline message).
- Toggle tasks between complete (with line-through) and active using one accessible control per task.
- Delete individual tasks or remove all done tasks with **Clear completed**.
- Live **"tasks left"** counter that always reflects incomplete tasks across every filter.
- Filter views: **All**, **Active**, and **Done**, with contextual empty-list messages.
- Safe handling of HTML-like text (always rendered with `textContent`, never `innerHTML`).
- Resilient `localStorage` persistence that handles corrupted JSON, non-array values, invalid entries, or unavailable storage without crashing.

## How Data Persistence Works

All tasks live in a single array named `tasks`, where each object has `{ id, text, done }`.

- **`save()`** converts `tasks` to a JSON string using `JSON.stringify()` and stores it under a dedicated `localStorage` key inside a `try/catch` block.
- **`load()`** runs once on page startup, reads that key inside a `try/catch` block, parses it with `JSON.parse()`, verifies the value is an array, keeps only valid task objects, and safely falls back to `[]` if anything is missing, corrupted, or blocked.

## Viewing Locally

Open `index.html` directly in your browser, or run a local server:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.
