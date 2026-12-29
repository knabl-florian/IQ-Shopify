/* Keep the native theme form, Shopify wallet and XBoost checkboxes as the only purchase path. */
(() => {
  if (window.iqPurchaseReady) return;
  window.iqPurchaseReady = true;
  const selector = 'product-info[data-iq-compact]';
  const en = /^en\b/i.test(document.documentElement.lang);
  const put = (el, value) => { if (el && el.textContent !== value) el.textContent = value; };
  const integer = (el) => !el ? 1 : /^[1-9]\d*$/.test(el.value) ? Number(el.value) : NaN;
  const cents = (element) => {
    const value = element?.textContent.replace(/[\s\u00a0]/g, '').match(/\d+(?:[.,]\d+)*/g);
    if (!value || value.length !== 1 || element.textContent.includes('%')) return NaN;
    const amount = value[0];
    if (/^\d+$/.test(amount)) return Number(amount) * 100;
    if (!/^\d{1,3}(?:[.,]\d{3})*[.,]\d{2}$|^\d+[.,]\d{2}$/.test(amount)) return NaN;
    return Number(amount.replace(/[.,]/g, ''));
  };
  function setup(root) {
    if (root.iqReady) return;
    root.iqReady = true;
    const find = s => root.querySelector(s);
    const info = find('.product__info-wrapper');
    if (!info) return;
    const form = () => document.getElementById('product-form-' + root.dataset.section);
    const buy = () => form()?.querySelector('.product-form__submit[name=add]');
    const group = () => info.querySelector('variant-selects [data-iq-size][data-iq-multiple]');
    const rail = find('.iq-rail'), total = find('.iq-total'), offer = find('#xb-product-addon-root');
    const prev = rail?.querySelector('[data-iq-prev]'), next = rail?.querySelector('[data-iq-next]');
    const price = new Intl.NumberFormat(en ? 'en-IE' : 'de-DE', {style:'currency', currency:root.dataset.iqCurrency || 'EUR'});
    const money = n => price.format(n/100);
    let pending = root.hasAttribute('data-iq-choose') && !!group() && !!buy();
    const needsChoice = pending;
    const events = new AbortController();
    let bar, pick, note;
    function syncChoice() {
      if (!needsChoice) return;
      const target = document.querySelector('sticky-atc-bar[data-product-id="' + CSS.escape(root.dataset.productId) + '"]');
      if (target && target !== bar) {
        pick?.remove();
        bar?.removeAttribute('data-iq-await-size');
        bar = target;
        pick = document.createElement('button');
        pick.type = 'button';
        pick.dataset.iqBarPick = '';
        pick.textContent = root.dataset.iqPick;
        pick.addEventListener('click', guard, {signal:events.signal});
        bar.append(pick);
        bar.addEventListener('submit', e => { if (e.currentTarget === bar) guard(e); }, {capture:true,signal:events.signal});
      }
      bar?.toggleAttribute('data-iq-await-size', pending);
      const wallet = form()?.querySelector('.shopify-payment-button');
      if (pending && wallet && !note?.isConnected) {
        note = document.createElement('p');
        note.dataset.iqSizeMessage = '';
        note.role = 'status';
        note.textContent = en ? 'Select a size to use express checkout.' : 'Wähle Deine Größe, um die Expresszahlung zu nutzen.';
        wallet.before(note);
      } else if (!pending) note?.remove();
    }
    document.addEventListener('shopify:section:load', syncChoice, {signal:events.signal});
    const setButton = total?.querySelector('[data-iq-buy]');
    const prices = total?.querySelector('[data-iq-prices]');
    let row, frame = 0;
    const schedule = () => { if (!frame) frame = requestAnimationFrame(refresh); };
    function header() {
      const score = find('.iq-rating [data-average-rating]'), count = Number(score?.dataset.numberOfReviews);
      const stars = score?.querySelector('.jdgm-prev-badge__stars'), label = score?.querySelector('.jdgm-prev-badge__text');
      const avg = Number(score?.dataset.averageRating);
      if (stars && label && count && avg && root.hasAttribute('data-iq-star')) {
        score.dataset.scoreIq = '';
        label.dataset.iqCount = '(' + count + ')';
        stars.dataset.iqNumber = String(avg).replace('.', en ? '.' : ',');
      }
      const single = find('variant-selects [data-iq-only-color]');
      const slot = find('.iq-color');
      if (!slot || slot.hasAttribute('data-iq-static')) return;
      const dot = single?.querySelector('.swatch-color');
      const color = single?.querySelector('[data-selected-swatch-value]')?.textContent.trim();
      const bg = dot?.style.getPropertyValue('--swatch-background');
      if (color && bg && (slot.textContent !== color || slot.dataset.bg !== bg)) {
        const mark = document.createElement('i');
        mark.style.setProperty('--swatch-background', bg);
        slot.dataset.bg = bg;
        slot.replaceChildren(mark, document.createTextNode(color));
      }
      slot.hidden = !color || !bg;
      if (single) single.toggleAttribute('data-iq-echo',!slot.hidden);
      const tail = find('.iq-tail');
      if (tail) tail.classList.toggle('visually-hidden', !slot.hidden && tail.textContent.trim().toLowerCase() === color.toLowerCase());
    }
    function arrows() {
      if (!rail || !row) return;
      const end = row.scrollWidth - row.clientWidth;
      rail.hidden = !row.children.length || end < 2;
      prev.hidden = next.hidden = end < 2;
      if (prev.disabled !== (row.scrollLeft < 2)) prev.disabled = row.scrollLeft < 2;
      if (next.disabled !== (row.scrollLeft >= end - 2)) next.disabled = row.scrollLeft >= end - 2;
    }
    function scroll(direction) {
      const cards = row?.children;
      if (!cards?.length) return;
      const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : row.clientWidth;
      row.scrollBy({left:direction * (step || row.clientWidth),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
    prev?.addEventListener('click', () => scroll(-1));
    next?.addEventListener('click', () => scroll(1));
    const resize = window.ResizeObserver ? new ResizeObserver(arrows) : null;
    function summary(button) {
      if (!rail) return;
      const list = offer?.querySelector('.xb_checkbox_upsell_products');
      const cards = Array.from(list?.querySelectorAll('.xb_checkbox_upsell_products_item') || []);
      const selected = cards.filter(c => c.querySelector('input[type=checkbox]:checked'));
      const count = selected.length;
      if (row !== list) {
        row?.removeEventListener('scroll', arrows);
        resize?.disconnect();
        row = list;
        if (row) {
          row.addEventListener('scroll', arrows, {passive:true});
          resize?.observe(row);
        }
      }
      const sub = offer?.querySelector('.xb_checkbox_upsell_subtitle');
      const rate = sub?.textContent.trim().match(/^(?:Spare|Save)\s*(\d+(?:[.,]\d+)?)\s*%\s*(?:im Set|as a bundle|on the set|in a set|on your set|when bundled)?[.!]?$/i);
      if (rate && root.dataset.iqOff) put(sub,rate[1]+(en?'% ':' % ')+root.dataset.iqOff);
      if (!list) rail.hidden = true;
      arrows();
      if (!setButton) return;
      let variant;
      try { variant = JSON.parse(find('variant-selects [data-selected-variant]')?.textContent || 'null'); } catch {}
      const qty = integer(form()?.querySelector('input[name=quantity]'));
      const base = variant ? variant.price : Number(root.dataset.iqPrice);
      const synced = !find('variant-selects') || (variant?.available && String(variant.id) === form()?.querySelector('input[name=id]')?.value);
      let saving = 0, sum = base * qty, items = qty;
      for (const card of selected) {
        const n = integer(card.querySelector('input[type=text],input[type=number]'));
        const current = cents(card.querySelector('.xb_checkbox_upsell_products_item_price'));
        const was = cents(card.querySelector('.xb_checkbox_upsell_products_item_compare_price'));
        sum += current * n;
        saving += (was - current) * n;
        items += n;
        if (!(was >= current && current > 0)) saving = NaN;
      }
      total.hidden = !count || !synced || button.disabled;
      setButton.disabled = total.hidden || button.getAttribute('aria-disabled') === 'true' || !Number.isSafeInteger(items);
      put(setButton,pending ? root.dataset.iqPick : root.dataset.iqAdd);
      put(total.querySelector('[data-iq-discount]'), count ? offer?.querySelector('.xb_checkbox_upsell_discount_message')?.textContent.trim() || '' : '');
      if (!prices) return;
      const show = !total.hidden && Number.isSafeInteger(sum) && Number.isSafeInteger(saving) && saving > 0 && base > 0 &&
        price.resolvedOptions().maximumFractionDigits === 2 && !find('.quantity__rules-cart:not(:empty)') &&
        !form()?.querySelector('input[name=selling_plan]:not([value=""])');
      if (show) {
        put(total.querySelector('[data-iq-items]'),items + (en?' items':' Artikel'));
        put(total.querySelector('[data-iq-total]'),money(sum));
        put(total.querySelector('[data-iq-saved]'),money(saving));
        put(total.querySelector('[data-iq-before]'),money(sum+saving));
      }
      prices.hidden = !show;
    }
    function refresh() {
      frame = 0;
      if (!root.isConnected) return;
      header();
      const button = buy();
      if (!button) return;
      syncChoice();
      summary(button);
      const text = button.querySelector(':scope > span');
      const wallet = form()?.querySelector('.shopify-payment-button');
      if (wallet && (pending || wallet.hasAttribute('data-iq-locked'))) {
        wallet.inert = pending;
        wallet.toggleAttribute('data-iq-locked', pending);
      }
      if (!text) return;
      if (button.disabled || button.getAttribute('aria-disabled') === 'true') {
        if (text.textContent.trim() !== root.dataset.iqPick && text.textContent.trim() !== root.dataset.iqAdd) delete text.dataset.iqOriginal;
        return;
      }
      if (pending) {
        if (!text.dataset.iqOriginal) text.dataset.iqOriginal = text.textContent;
        put(text, root.dataset.iqPick);
      } else {
        const label = text.dataset.iqOriginal || text.textContent;
        put(text, label.trim() === 'In den Warenkorb legen' ? 'In den Warenkorb' : label);
        delete text.dataset.iqOriginal;
      }
    }
    function decide(value) {
      pending = value;
      root.removeAttribute('data-iq-attempt');
      group()?.removeAttribute('data-iq-warning');
      syncChoice();
      root.toggleAttribute('data-iq-pending',value);
      const radio = group()?.querySelector('input:checked');
      if (radio) {
        if (value) radio.setAttribute('aria-checked','false');
        else radio.removeAttribute('aria-checked');
      }
    }
    function guard(e) {
      if (!pending || !group()) return false;
      e.preventDefault();
      e.stopImmediatePropagation();
      root.setAttribute('data-iq-attempt','');
      group().setAttribute('data-iq-warning','');
      if (note) put(note, en ? 'Please select your size first.' : 'Bitte wähle zuerst Deine Größe.');
      group().scrollIntoView({block:'center',behavior:'instant'});
      const focus = group().querySelector('input:checked') || group().querySelector('input:not(:disabled)');
      focus?.focus({preventScroll:true});
      return true;
    }
    function productOnly(event) {
      const data = event.formData;
      const keys = Array.from(data.keys());
      for (const key of keys) {
        const addon = key.match(/^(items\[\d+\])\[?properties\]?\[__xboost\]$/);
        if (!addon || !/"offer_type"\s*:\s*"product_addon"/.test(data.get(key))) continue;
        for (const name of keys) if (name.startsWith(addon[1])) data.delete(name);
      }
    }
    // The sticky form is separate from the set form, even on direct variant links.
    document.addEventListener('formdata', e => {
      if (!e.target.matches?.('form.sticky-atc-bar__form')) return;
      const sticky = e.target.closest('sticky-atc-bar');
      if (sticky && sticky.dataset.productId === root.dataset.productId) productOnly(e);
    }, {signal:events.signal});
    root.addEventListener('submit', e => {
      const current = form();
      if (e.target !== current || guard(e) || !setButton) return;
      current.removeEventListener('formdata',productOnly);
      if (e.submitter === setButton) {
        summary(buy());
        if (total.hidden || setButton.disabled) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
        return;
      }
      current.addEventListener('formdata',productOnly);
      setTimeout(() => current.removeEventListener('formdata',productOnly),0);
    },true);
    root.addEventListener('click',e=>{
      if (e.target.closest('[data-iq-size] input[type=radio]')) decide(false);
      if (e.target.closest('button[name=add]') && e.target.closest('button[name=add]')===buy() && guard(e)) return;
      if (e.target.closest('variant-selects,quantity-input,#xb-product-addon-root')) schedule();
    },true);
    root.addEventListener('change',e=>{
      if (e.target.matches('[data-iq-size] input[type=radio]')) decide(false);
      schedule();
    });
    root.addEventListener('input',schedule);
    const observer = new MutationObserver(records=>{
      if (records.some(r=>!r.target.parentElement?.closest('.iq-total,.iq-rail'))) schedule();
    });
    observer.observe(info,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','aria-disabled','checked','data-average-rating','data-number-of-reviews']});
    root.iqStop = () => {
      events.abort();
      bar?.removeAttribute('data-iq-await-size');
      pick?.remove();
      note?.remove();
      observer.disconnect();resize?.disconnect();cancelAnimationFrame(frame);};
    decide(pending);
    refresh();
    if (needsChoice) root.setAttribute('data-iq-size-ready', '');
  }
  const init = scope => scope.querySelectorAll(selector).forEach(setup);
  init(document);
  document.addEventListener('shopify:section:load',e=>init(e.target));
  document.addEventListener('shopify:section:unload',e=>e.target.querySelectorAll(selector).forEach(root=>root.iqStop?.()));
})();
