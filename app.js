// ai coding: 接入静态书单配置并保留明暗模式、印章和内容解锁 2026/12/23: 09:14
(() => {
  const {read_booklist: booklist, stamp} = JSON.parse(document.querySelector('#booklist-config').textContent);
  Object.assign(window, {
    BOOKLIST_COLUMNS: booklist.columns,
    BOOKLIST_WIDTHS: booklist.widths,
    BOOKLIST_ALIGNS: booklist.aligns,
    BOOKLIST_FILTER_MIN: booklist.filter_min_count,
    BOOKLIST_CATEGORY_CODES: booklist.category_codes,
    BOOKLIST_UNLOCK_PWD: booklist.unlock_password,
    STAMP_SRC: stamp
  });

  const themeKey = 'KEEP-THEME-STATUS';
  const colorScheme = matchMedia('(prefers-color-scheme: dark)');
  const themeButton = document.querySelector('.tool-dark-light-toggle');
  const moon = '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M13.6 10.2A6.1 6.1 0 1 1 5.8 2.4a5 5 0 0 0 7.8 7.8z"/></svg>';
  const sun = '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="3.1"/><path d="M8 1.4v1.7M8 12.9v1.7M1.4 8h1.7M12.9 8h1.7M3.3 3.3l1.2 1.2M11.5 11.5l1.2 1.2M3.3 12.7l1.2-1.2M11.5 4.5l1.2-1.2"/></svg>';
  let storedTheme;
  try {
    storedTheme = JSON.parse(localStorage.getItem(themeKey));
  } catch {
    storedTheme = null;
  }

  function applyTheme(dark) {
    document.body.classList.toggle('dark-mode', dark);
    document.body.classList.toggle('light-mode', !dark);
    themeButton.innerHTML = dark ? sun : moon;
    themeButton.setAttribute('aria-pressed', String(dark));
    localStorage.setItem(themeKey, JSON.stringify({...storedTheme, isDark: dark}));
  }
  applyTheme(storedTheme?.isDark ?? colorScheme.matches);
  themeButton.hidden = false;
  themeButton.addEventListener('click', () => applyTheme(!document.body.classList.contains('dark-mode')));
  colorScheme.addEventListener('change', event => applyTheme(event.matches));

  if (stamp) {
    function appendStamp(parent, className) {
      const image = document.createElement('img');
      image.alt = '';
      image.src = stamp;
      image.className = className;
      parent?.append(image);
    }
    appendStamp(document.querySelector('.article-content blockquote'), 'booklist-stamp');
    appendStamp(document.querySelector('.footer'), '');
  }

  const unlockKey = 'bm_unlocked';
  const eyeButton = document.querySelector('.eye-toggle-fixed');
  const eyeSvg = '<path d="M1.5 8s2.3-4.4 6.5-4.4S14.5 8 14.5 8 12.2 12.4 8 12.4 1.5 8 1.5 8z"/>';
  let urlUnlocked = new URLSearchParams(location.search).has('star');

  function isUnlocked() {
    return localStorage.getItem(unlockKey) === '1' || urlUnlocked;
  }

  function updateHiddenContent() {
    const unlocked = isUnlocked();
    document.querySelectorAll('.hide_star').forEach(span => {
      span.dataset.originalText ??= span.textContent.trim();
      const text = span.dataset.originalText;
      span.textContent = unlocked ? text : '*'.repeat(text.length);
    });
    document.body.classList.toggle('show_star_img', unlocked);
    const state = unlocked ? '<circle cx="8" cy="8" r="2"/>' : '<path d="M3 13.5L13 2.5"/>';
    eyeButton.innerHTML = '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true">' + eyeSvg + state + '</svg>';
    eyeButton.setAttribute('aria-pressed', String(unlocked));
  }

  function showUnlockDialog() {
    const dialog = document.createElement('dialog');
    dialog.id = 'unlock-modal';
    dialog.setAttribute('aria-label', '查看隐藏内容');
    dialog.innerHTML = `
      <form>
        <label for="unlock-password">密码</label>
        <input type="password" id="unlock-password" inputmode="numeric" autocomplete="off" autofocus>
        <output class="unlock-error" aria-live="polite"></output>
        <div class="unlock-actions">
          <button type="button" class="unlock-cancel">取消</button>
          <button type="submit" class="unlock-ok">确定</button>
        </div>
      </form>`;
    const input = dialog.querySelector('input');
    const error = dialog.querySelector('output');
    dialog.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      if (input.value === booklist.unlock_password) {
        localStorage.setItem(unlockKey, '1');
        updateHiddenContent();
        dialog.close();
      } else {
        error.textContent = '密码错误';
        input.value = '';
        input.focus();
      }
    });
    dialog.querySelector('.unlock-cancel').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => dialog.remove(), {once: true});
    document.body.append(dialog);
    dialog.showModal();
  }

  updateHiddenContent();
  document.addEventListener('booklist:render', updateHiddenContent);
  eyeButton.hidden = false;
  eyeButton.addEventListener('click', () => {
    if (!isUnlocked()) {
      showUnlockDialog();
      return;
    }
    localStorage.removeItem(unlockKey);
    if (urlUnlocked) {
      const url = new URL(location.href);
      url.searchParams.delete('star');
      urlUnlocked = false;
      if (url.protocol !== 'file:') history.replaceState(null, '', url);
    }
    updateHiddenContent();
  });
})();
