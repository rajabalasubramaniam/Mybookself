// Looks for a cover on Open Library by ISBN. Resolves with a URL, or null if none exists.
export function tryOpenLibraryCover(isbn) {
  return new Promise((resolve) => {
    const clean = (isbn || "").replace(/[^0-9Xx]/g, "");
    if (!clean) return resolve(null);
    const url = `https://covers.openlibrary.org/b/isbn/${clean}-L.jpg?default=false`;
    const img = new Image();
    const timer = setTimeout(() => resolve(null), 8000);
    img.onload = () => { clearTimeout(timer); resolve(img.naturalWidth > 5 ? url : null); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = url;
  });
}
