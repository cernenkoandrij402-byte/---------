/* ==========================================================================
   MacСтарт — ванільний JS
   Модулі: тема, меню, копіювання, чек-лист, фільтри, пошук, анімації.
   ========================================================================== */

(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------ */
  /* Рік у футері                                                        */
  /* ------------------------------------------------------------------ */

  var year = String(new Date().getFullYear());
  $$('[data-year]').forEach(function (el) { el.textContent = year; });

  /* ------------------------------------------------------------------ */
  /* Тема                                                                */
  /* ------------------------------------------------------------------ */

  var root = document.documentElement;
  var themeToggle = $('[data-theme-toggle]');
  var themeMeta = $('meta[name="theme-color"]');

  function syncThemeUi() {
    var isDark = root.dataset.theme === 'dark';
    if (themeToggle) themeToggle.setAttribute('aria-pressed', String(isDark));
    if (themeMeta) themeMeta.setAttribute('content', isDark ? '#07070b' : '#fafafc');
  }

  function setTheme(theme) {
    root.dataset.theme = theme;
    try { localStorage.setItem('macstart-theme', theme); } catch (e) {}
    syncThemeUi();
  }

  syncThemeUi();

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
    });
  }

  /* ------------------------------------------------------------------ */
  /* Тінь під шапкою при скролі                                          */
  /* ------------------------------------------------------------------ */

  var header = $('[data-header]');

  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 6);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ------------------------------------------------------------------ */
  /* Мобільне меню                                                       */
  /* ------------------------------------------------------------------ */

  var nav = $('#primary-nav');
  var navToggle = $('[data-nav-toggle]');

  function closeNav() {
    if (!nav || !nav.classList.contains('is-open')) return;
    nav.classList.remove('is-open');
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Відкрити меню');
    }
  }

  if (nav && navToggle) {
    navToggle.addEventListener('click', function (event) {
      event.stopPropagation();
      var isOpen = nav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
      navToggle.setAttribute('aria-label', isOpen ? 'Закрити меню' : 'Відкрити меню');
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeNav();
    });

    document.addEventListener('click', function (event) {
      if (nav.classList.contains('is-open') && !event.target.closest('.header-inner')) {
        closeNav();
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeNav();
    });
  }

  /* ------------------------------------------------------------------ */
  /* Тост                                                                */
  /* ------------------------------------------------------------------ */

  var toastEl = $('[data-toast]');
  var toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2200);
  }

  /* ------------------------------------------------------------------ */
  /* Копіювання команд                                                   */
  /* ------------------------------------------------------------------ */

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(area);
  }

  $$('[data-copy]').forEach(function (button) {
    button.addEventListener('click', function () {
      var block = button.closest('.code-block');
      var source = block ? block.querySelector('code') || block.querySelector('pre') : null;
      var text = source ? source.textContent.trim() : '';

      if (!text) return;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(function () { fallbackCopy(text); });
      } else {
        fallbackCopy(text);
      }

      button.textContent = 'Скопійовано';
      button.classList.add('is-copied');
      showToast('Команду скопійовано в буфер');

      window.setTimeout(function () {
        button.textContent = 'Копіювати';
        button.classList.remove('is-copied');
      }, 1800);
    });
  });

  /* ------------------------------------------------------------------ */
  /* Чек-лист збережений у localStorage                                  */
  /* ------------------------------------------------------------------ */

  var checklist = $('[data-checklist]');

  if (checklist) {
    (function () {
      var STORAGE_KEY = 'macstart-checklist';
      var boxes = $$('input[type="checkbox"][data-check]', checklist);
      var ring = $('[data-progress-ring]');
      var valueEl = $('[data-progress-value]');
      var textEl = $('[data-progress-text]');
      var bar = $('[data-progress-bar]');
      var stateEl = $('[data-progress-state]');
      var resetBtn = $('[data-checklist-reset]');

      function read() {
        try {
          var parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
          return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (e) {
          return {};
        }
      }

      function write(data) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {}
      }

      function statusFor(pct) {
        if (pct === 0) return 'Початок шляху';
        if (pct < 50) return 'Розігріваємось';
        if (pct < 100) return 'Майже все';
        return 'Готово! Ви вдома';
      }

      function update() {
        var total = boxes.length;
        var done = boxes.filter(function (box) { return box.checked; }).length;
        var pct = total ? Math.round((done / total) * 100) : 0;

        if (ring) ring.style.setProperty('--progress', pct + '%');
        if (valueEl) valueEl.textContent = pct + '%';
        if (textEl) textEl.textContent = 'Позначено ' + done + ' з ' + total + ' пунктів';

        if (bar) {
          var fill = bar.querySelector('span');
          if (fill) fill.style.width = pct + '%';
          bar.setAttribute('aria-valuenow', String(done));
          bar.setAttribute('aria-valuemax', String(total));
        }

        if (stateEl) stateEl.textContent = statusFor(pct);
      }

      var saved = read();

      boxes.forEach(function (box) {
        box.checked = Boolean(saved[box.dataset.check]);

        box.addEventListener('change', function () {
          var data = read();
          data[box.dataset.check] = box.checked;
          write(data);
          update();
          if (data[box.dataset.check]) showToast('Пункт виконано');
        });
      });

      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          boxes.forEach(function (box) { box.checked = false; });
          write({});
          update();
          showToast('Прогрес чек-листа скинуто');
        });
      }

      update();
    })();
  }

  /* ------------------------------------------------------------------ */
  /* Фільтри на сторінці клавіш                                          */
  /* ------------------------------------------------------------------ */

  var shortcutBody = $('[data-shortcut-body]');

  if (shortcutBody) {
    (function () {
      var rows = $$('tr[data-cat]', shortcutBody).map(function (row) {
        return {
          el: row,
          cat: row.getAttribute('data-cat'),
          text: row.textContent.toLowerCase()
        };
      });

      var chips = $$('[data-filter]');
      var searchInput = $('[data-shortcut-search]');
      var countEl = $('[data-result-count]');
      var emptyEl = $('[data-empty-state]');
      var activeCat = 'all';

      function apply() {
        var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
        var shown = 0;

        rows.forEach(function (row) {
          var matchesCat = activeCat === 'all' || row.cat === activeCat;
          var matchesText = !query || row.text.indexOf(query) !== -1;
          var visible = matchesCat && matchesText;
          row.el.hidden = !visible;
          if (visible) shown += 1;
        });

        if (countEl) {
          countEl.textContent = 'Показано ' + shown + ' з ' + rows.length + ' комбінацій';
        }
        if (emptyEl) emptyEl.hidden = shown !== 0;
      }

      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          chips.forEach(function (item) { item.classList.remove('is-active'); });
          chip.classList.add('is-active');
          activeCat = chip.getAttribute('data-filter') || 'all';
          apply();
        });
      });

      if (searchInput) searchInput.addEventListener('input', apply);

      apply();
    })();
  }

  /* ------------------------------------------------------------------ */
  /* Пошук (⌘K / Ctrl+K)                                                 */
  /* ------------------------------------------------------------------ */

  var modal = $('[data-search-modal]');

  if (modal) {
    (function () {
      var input = $('[data-search-input]', modal);
      var list = $('[data-search-results]', modal);
      var panel = $('.search-panel', modal);
      var openers = $$('[data-search-open]');
      var closers = $$('[data-search-close]', modal);
      var data = Array.isArray(window.MAC_SEARCH) ? window.MAC_SEARCH : [];
      var activeIndex = 0;
      var lastFocused = null;

      function search(query) {
        var q = query.trim().toLowerCase();
        if (!q) return data.slice(0, 8);

        var tokens = q.split(/\s+/).filter(Boolean);

        return data
          .map(function (item) {
            var title = (item.title || '').toLowerCase();
            var haystack = (title + ' ' + (item.desc || '') + ' ' + (item.tags || '')).toLowerCase();
            var score = 0;

            for (var i = 0; i < tokens.length; i += 1) {
              if (haystack.indexOf(tokens[i]) === -1) return null;
              score += title.indexOf(tokens[i]) !== -1 ? 3 : 1;
              if (title.indexOf(tokens[i]) === 0) score += 2;
            }

            return { item: item, score: score };
          })
          .filter(Boolean)
          .sort(function (a, b) { return b.score - a.score; })
          .slice(0, 8)
          .map(function (entry) { return entry.item; });
      }

      function setActive(index) {
        var items = $$('li', list);
        if (!items.length) return;

        activeIndex = ((index % items.length) + items.length) % items.length;

        items.forEach(function (li, i) {
          var current = i === activeIndex;
          li.classList.toggle('is-active', current);
          var link = li.querySelector('a');
          if (link) link.setAttribute('aria-selected', String(current));
        });

        var currentItem = items[activeIndex];
        if (currentItem && currentItem.scrollIntoView) {
          currentItem.scrollIntoView({ block: 'nearest' });
        }
      }

      function render(query) {
        var results = search(query);
        list.innerHTML = '';

        if (!results.length) {
          var empty = document.createElement('li');
          empty.className = 'search-empty';
          empty.textContent = 'Нічого не знайдено. Спробуйте «Finder», «клавіші» або «.exe».';
          list.appendChild(empty);
          return;
        }

        results.forEach(function (item) {
          var li = document.createElement('li');

          var link = document.createElement('a');
          link.href = item.url;

          var icon = document.createElement('span');
          icon.className = 'res-icon';
          icon.setAttribute('aria-hidden', 'true');
          icon.textContent = item.icon || '•';

          var body = document.createElement('span');
          body.className = 'res-body';

          var title = document.createElement('span');
          title.className = 'res-title';
          title.textContent = item.title;

          var desc = document.createElement('span');
          desc.className = 'res-desc';
          desc.textContent = item.desc || '';

          body.appendChild(title);
          body.appendChild(desc);
          link.appendChild(icon);
          link.appendChild(body);
          li.appendChild(link);
          list.appendChild(li);
        });

        activeIndex = 0;
        setActive(0);
      }

      function openModal() {
        lastFocused = document.activeElement;
        modal.hidden = false;
        document.body.classList.add('no-scroll');
        if (input) {
          input.value = '';
          render('');
        }
        window.requestAnimationFrame(function () {
          if (input) input.focus();
        });
      }

      function closeModal() {
        if (modal.hidden) return;
        modal.hidden = true;
        document.body.classList.remove('no-scroll');
        if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
      }

      openers.forEach(function (button) {
        button.addEventListener('click', openModal);
      });

      closers.forEach(function (el) {
        el.addEventListener('click', closeModal);
      });

      if (input) {
        input.addEventListener('input', function () {
          render(input.value);
        });

        input.addEventListener('keydown', function (event) {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActive(activeIndex + 1);
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive(activeIndex - 1);
          } else if (event.key === 'Enter') {
            var current = $('li.is-active a', list);
            if (current) {
              event.preventDefault();
              closeModal();
              window.location.href = current.getAttribute('href');
            }
          }
        });
      }

      list.addEventListener('click', function (event) {
        if (event.target.closest('a')) closeModal();
      });

      document.addEventListener('keydown', function (event) {
        var isShortcut = (event.metaKey || event.ctrlKey) && String(event.key).toLowerCase() === 'k';

        if (isShortcut) {
          event.preventDefault();
          if (modal.hidden) openModal();
          else closeModal();
          return;
        }

        if (event.key === 'Escape' && !modal.hidden) {
          closeModal();
          return;
        }

        if (event.key === 'Tab' && !modal.hidden && panel) {
          var focusable = $$('a[href], button:not([disabled]), input:not([disabled])', panel);
          if (!focusable.length) return;

          var first = focusable[0];
          var last = focusable[focusable.length - 1];
          var active = document.activeElement;

          if (event.shiftKey && active === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && active === last) {
            event.preventDefault();
            first.focus();
          }
        }
      });
    })();
  }

  /* ------------------------------------------------------------------ */
  /* Поява блоків при скролі                                             */
  /* ------------------------------------------------------------------ */

  var revealItems = $$('.reveal');

  if (revealItems.length) {
    var revealAll = function () {
      revealItems.forEach(function (el) { el.classList.add('is-visible'); });
    };

    if ('IntersectionObserver' in window) {
      var observerFired = false;

      var observer = new IntersectionObserver(function (entries) {
        observerFired = true;
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -40px 0px', threshold: 0.08 });

      revealItems.forEach(function (el) { observer.observe(el); });

      // Запобіжник: якщо observer чомусь не спрацював (наприклад,
      // сторінка в неактивній вкладці), показуємо контент примусово.
      window.setTimeout(function () {
        if (!observerFired) {
          observer.disconnect();
          revealAll();
        }
      }, 1200);
    } else {
      revealAll();
    }
  }
})();
