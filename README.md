# InternHub

A single-page internship application portal built with vanilla HTML, CSS, and JavaScript. Candidates fill out a form to apply, and admins review submissions from a dashboard — all running client-side with localStorage.

---

## What it does

There are three views, toggled through the top navigation bar:

**Landing page** — the entry point. Shows a brief pitch, live counters for total / selected / pending applicants, and a small bar chart. Two buttons route to the application form or the admin panel.

**Application form** — collects name, email, phone, college, skills (comma-separated, rendered as tags in real time), an optional cover letter, and a resume upload (drag-and-drop or file picker, PDF/DOC/DOCX up to 5 MB). Basic validation runs on submit; a success overlay confirms once the entry is saved.

**Admin dashboard** — lists every application as a card. Each card shows the applicant's initials, name, email, date, and top skills. Clicking a card opens a detail modal where the admin can mark the applicant as Selected, Rejected, or Pending, or delete the record entirely. The dashboard has:

- A search bar that filters by name, email, skill, or college.
- Status filter chips (All / Pending / Selected / Rejected).
- A sort dropdown (newest, oldest, name A-Z, name Z-A).
- Stat cards at the top with animated counters.

All data lives in `localStorage` under the key `internhub_applications`. No server, no database, no build step.

---

## File structure

```
.
├── index.html    # markup for all three views, modal, toast container, success overlay
├── style.css     # dark theme, glassmorphism, floating orb backgrounds, animations
├── app.js        # SPA routing, form handling, admin CRUD, filtering/sorting
└── README.md
```

---

## Running it

Open `index.html` in any modern browser. That's it.

If you prefer a local server (useful to avoid occasional CORS issues with font loading):

```
# python
python -m http.server 8000

# node
npx serve .
```

Then visit `http://localhost:8000`.

---

## Design notes

- Dark background (`#0a0a1a`) with translucent glass panels and blurred floating orbs for depth.
- Typography is Inter, loaded from Google Fonts.
- Animations: page transitions (`fadeUp`), scroll-triggered reveals (`IntersectionObserver`), counter easing, floating hero card, bar chart grow-in, skill tag pop-in.
- The nav bar is a fixed, centered glass pill.
- Responsive — the form grid collapses to a single column on narrow viewports and the hero switches to stacked layout.

---

## How data flows

1. User submits the form. `app.js` validates required fields, builds a plain object with a generated ID and timestamp, pushes it to the `applications` array, and writes the whole array to localStorage.
2. Admin opens the dashboard. The app reads localStorage, applies the current filter/search/sort, and renders cards into the DOM.
3. Status changes or deletions mutate the in-memory array and immediately persist it back to localStorage.

Resume files are **not** stored — only the file name is saved as a reference. This is a front-end-only prototype; for real use you would swap localStorage for an API and upload resumes to a server or object store.

---

## Limitations

- Data is per-browser and cleared if localStorage is wiped.
- No authentication — the admin view is open to anyone who clicks the tab.
- Resume binary content is discarded after upload; only the filename is retained.
- No pagination — works fine for dozens of entries, may slow down with thousands.

---

## License

Do whatever you want with it.
