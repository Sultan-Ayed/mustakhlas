const CATEGORY_LABELS = {
  cyber: "أمن سيبراني",
  ai: "ذكاء اصطناعي",
  motivation: "تحفيز",
  selfdev: "تطوير ذات",
  startup: "شركات ناشئة"
};

let allBooks = [];
let activeFilter = "all";

const shelf = document.getElementById("shelf");
const filters = document.getElementById("filters");
const overlay = document.getElementById("overlay");
const bookCountEl = document.getElementById("bookCount");

init();

async function init() {
  try {
    const res = await fetch("books.json", { cache: "no-store" });
    allBooks = await res.json();
  } catch (err) {
    shelf.innerHTML = `<p class="empty-state">تعذّر تحميل books.json — تأكد إنك تفتح الصفحة عبر GitHub Pages أو سيرفر محلي، مو مباشرة من الملف.</p>`;
    return;
  }

  allBooks.sort((a, b) => (a.date < b.date ? 1 : -1));
  bookCountEl.textContent = allBooks.length;
  renderShelf();

  filters.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    filters.querySelectorAll(".chip").forEach((c) => c.classList.remove("is-active"));
    btn.classList.add("is-active");
    activeFilter = btn.dataset.filter;
    renderShelf();
  });

  document.getElementById("dossierClose").addEventListener("click", closeDossier);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeDossier();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDossier();
  });
}

function renderShelf() {
  const list = activeFilter === "all"
    ? allBooks
    : allBooks.filter((b) => b.category === activeFilter);

  if (list.length === 0) {
    shelf.innerHTML = `<p class="empty-state">ما فيه كتب في هذا التصنيف بعد.</p>`;
    return;
  }

  shelf.innerHTML = list.map(cardTemplate).join("");

  shelf.querySelectorAll(".card").forEach((el) => {
    el.addEventListener("click", () => openDossier(el.dataset.id));
    el.setAttribute("tabindex", "0");
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter") openDossier(el.dataset.id);
    });
  });
}

function cardTemplate(book) {
  const firstPoint = book.keyPoints && book.keyPoints[0] ? book.keyPoints[0] : "";
  return `
    <article class="card" data-id="${book.id}">
      <span class="card-ribbon ribbon-${book.category}">${CATEGORY_LABELS[book.category] || book.category}</span>
      <div class="card-top">
        <span class="card-cover">${book.cover || "📘"}</span>
        <div>
          <h2>${escapeHtml(book.titleAr || book.title)}</h2>
          <p class="author">${escapeHtml(book.author)}</p>
        </div>
      </div>
      <p class="excerpt">${escapeHtml(truncate(firstPoint, 90))}</p>
      <div class="meta-row">
        <span>${book.date || ""}</span>
        <span class="open-cue">افتح الاستخلاص ←</span>
      </div>
    </article>
  `;
}

function openDossier(id) {
  const book = allBooks.find((b) => b.id === id);
  if (!book) return;

  document.getElementById("dCover").textContent = book.cover || "📘";
  document.getElementById("dEyebrow").textContent = CATEGORY_LABELS[book.category] || book.category;
  document.getElementById("dossier-title").textContent = book.titleAr || book.title;
  document.getElementById("dAuthor").textContent = `${book.author} · ${book.title}`;

  const pointsEl = document.getElementById("dPoints");
  pointsEl.innerHTML = (book.keyPoints || []).map((p) => `<li>${escapeHtml(p)}</li>`).join("");

  const storiesEl = document.getElementById("dStories");
  const storiesSection = document.getElementById("dStoriesSection");
  if (book.stories && book.stories.length > 0) {
    storiesEl.classList.remove("is-empty");
    storiesEl.innerHTML = book.stories.map((s) => `<li>${escapeHtml(s)}</li>`).join("");
    storiesSection.style.display = "";
  } else {
    storiesEl.classList.add("is-empty");
    storiesEl.innerHTML = `<li>ما ذكر الكاتب قصصاً أو أحداثاً محددة في هذا الكتاب.</li>`;
  }

  const snapsEl = document.getElementById("dSnaps");
  snapsEl.innerHTML = (book.snaps || []).map((snap, i) => `
    <div class="snap-card">
      <div class="notch"></div>
      <p>${escapeHtml(snap)}</p>
      <button class="copy-btn" data-snap-index="${i}">نسخ</button>
    </div>
  `).join("");

  snapsEl.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.snapIndex);
      const text = book.snaps[idx];
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = "تم النسخ ✓";
        btn.classList.add("copied");
        setTimeout(() => {
          btn.textContent = "نسخ";
          btn.classList.remove("copied");
        }, 1600);
      } catch (err) {
        btn.textContent = "انسخ يدوياً";
      }
    });
  });

  overlay.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeDossier() {
  overlay.hidden = true;
  document.body.style.overflow = "";
}

function truncate(str, max) {
  if (!str) return "";
  return str.length > max ? str.slice(0, max).trim() + "…" : str;
}

function escapeHtml(str) {
  if (str === undefined || str === null) return "";
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
