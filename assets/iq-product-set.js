/* Keep XBoost's controls, prices, links and variant logic intact. */
(() => {
  const selector = '.xb_checkbox_upsell_products_item';
  const english = /^en\b/i.test(document.documentElement.lang);
  const text = (de, en) => english ? en : de;

  function compact(title) {
    const base = title.replace(/^IQ\s+/i, '');
    if (/^(Book|Buch)\b/i.test(base)) return base;
    return base.split(/\s+[–—]\s+/)[0]
      .replace(/\s+- Training Ball on String$/i, '')
      .replace(/\s+für Hundesport & Training$/i, '')
      .replace(/\s+with Magnetic Closure$/i, '')
      .replace(/^(MagDock Clip) (für die Futtertasche MagDock|for the MagDock Treat Pouch)$/i, '$1');
  }

  function update(item) {
    const link = item.querySelector('.xb_checkbox_upsell_products_item_title');
    const name = link?.textContent.trim();
    const check = item.querySelector('input[type=checkbox]');
    const toggle = item.querySelector('input[type=checkbox] + button');
    if (!name || !check || !toggle) return;
    const short = compact(name);
    if (short && short !== name) {
      link.dataset.iqShort = short;
      link.setAttribute('aria-label', name);
    } else if (link.hasAttribute('data-iq-short')) {
      delete link.dataset.iqShort;
      link.setAttribute('aria-label', name);
    }
    toggle.type = 'button';
    toggle.setAttribute('aria-label', name);
    toggle.setAttribute('aria-pressed', String(check.checked));
    const select = item.querySelector('select');
    if (select) {
      select.setAttribute('aria-label', text('Variante für ', 'Variant for ') + name);
      if (select.selectedOptions[0]) select.parentElement.dataset.iqChoice = select.selectedOptions[0].text;
    }
    const qty = item.querySelector('input[type=text]');
    if (!qty) return;
    qty.setAttribute('aria-label', text('Menge für ', 'Quantity of ') + name);
    qty.parentElement.querySelectorAll('button').forEach((button, index) => {
      button.type = 'button';
      button.setAttribute('aria-label', (index ? text('Mehr ', 'More ') : text('Weniger ', 'Fewer ')) + name);
    });
  }

  function setup(container) {
    const root = container.querySelector('#xb-product-addon-root');
    if (!root || root.dataset.iqReady) return;
    root.dataset.iqReady = 'true';
    const seen = new WeakSet();
    const visible = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
      for (const {target,intersectionRect,boundingClientRect} of entries) {
        target.classList.toggle('iq-set-peek', intersectionRect.width < boundingClientRect.width * .65);
      }
    }, { root, threshold: [0, .65, .99] });
    const refresh = () => {
      const row = root.querySelector('.xb_checkbox_upsell_products');
      if (!row) return;
      const title = root.querySelector('.xb_checkbox_upsell_title');
      if (title && container.dataset.iqSet && title.textContent !== container.dataset.iqSet) {
        title.textContent = container.dataset.iqSet;
      }
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', title?.textContent || text('Zubehör', 'Accessories'));
      row.querySelectorAll(selector).forEach(item => {
        update(item);
        if (visible && !seen.has(item)) {
          seen.add(item);
          visible.observe(item);
        }
      });
    };
    new MutationObserver(refresh).observe(root, {subtree: true, childList: true, characterData: true});
    root.addEventListener('change', refresh);
    root.addEventListener('click', () => requestAnimationFrame(refresh));
    root.addEventListener('focusin', (evt) => {
      const card = evt.target.closest(selector);
      if (card && evt.target.matches(':focus-visible')) {
        card.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'instant'});
      }
    });
    refresh();
  }

  const init = (scope) => scope.querySelectorAll('[data-iq-set]').forEach(setup);
  init(document);
  document.addEventListener('shopify:section:load', event => init(event.target));
})();
