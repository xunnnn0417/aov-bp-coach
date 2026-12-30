/* 在自己電腦上開時：檔案改好就自動重新整理（進度存在瀏覽器裡，不會不見）。網路版不用。 */
(function () {
  if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  let first = null, prev = null;
  setInterval(async () => {
    let v; try { const r = await fetch('version', { cache: 'no-store' }); if (!r.ok) return; v = await r.text(); } catch (e) { return; }
    if (first === null) first = v;
    /* 連續兩次一樣才算存完，避免讀到存到一半的檔 */
    if (v !== first && v === prev && !window.BP_BUSY && !document.hidden) { try { sessionStorage.setItem('scroll' + location.pathname, scrollY); } catch (e) {} location.reload(); }
    prev = v;
  }, 2500);
  const y = sessionStorage.getItem('scroll' + location.pathname);
  if (y !== null) { sessionStorage.removeItem('scroll' + location.pathname); addEventListener('load', () => scrollTo(0, +y)); }
})();
