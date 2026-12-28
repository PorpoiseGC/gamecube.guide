// Runs before the page is drawn, so a chosen theme never flashes. With nothing chosen, the page follows the system.
try { const t = localStorage.getItem('theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch { /* storage is blocked: follow the system */ }
document.documentElement.classList.add('js');
