(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mobile menu
  const burger = $('#burger'), links = $('#links');
  const setMenu = open => {
    links.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
  };
  burger.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  $$('a', links).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); burger.focus(); }
  });

  // Name plate on the hero trophy: shows what the visitor types
  const plate = $('#plaatje'), inputs = $$('input', plate), lines = $$('#gravure text');
  const engrave = () => {
    inputs.forEach((input, i) => {
      const t = lines[i];
      t.textContent = input.value;
      t.style.fontSize = '';
      const w = t.getComputedTextLength(), max = 296;
      if (w > max) t.style.fontSize = parseFloat(getComputedStyle(t).fontSize) * max / w + 'px';
    });
  };
  plate.addEventListener('input', () => { $('#gravure').classList.add('klaar'); engrave(); });
  engrave();
  document.fonts?.ready.then(engrave);
  plate.addEventListener('submit', e => {
    e.preventDefault();
    const text = inputs.map(i => i.value.trim()).filter(Boolean);
    const bericht = $('#bericht'), onderwerp = $('#onderwerp');
    if (!onderwerp.value) onderwerp.value = 'Prijs met eigen tekst';
    const block = `Tekst op het plaatje:\n${text.join('\n')}\n`;
    // never overwrite what someone already wrote, only refresh our own block
    const own = plate.dataset.block;
    bericht.value = own && bericht.value.includes(own) ? bericht.value.replace(own, () => block)
      : bericht.value ? `${bericht.value}\n\n${block}` : block;
    plate.dataset.block = block;
    $('#contact').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    $('#naam').focus({ preventScroll: true });
  });

  // FAQ: only one open at a time
  $$('.faq details').forEach(d => d.addEventListener('toggle', () => {
    if (d.open) $$('.faq details').forEach(o => o !== d && (o.open = false));
  }));

  // Contact form → sent straight to the company's inbox through FormSubmit (no mail app needed)
  const MAIL_TO = 'info@sportprijzensalland.nl';
  const form = $('#form'), note = $('#note'), submitBtn = $('button[type=submit]', form);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    let firstBad = null;
    $$('[required]', form).forEach(i => {
      const bad = !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value));
      i.parentElement.classList.toggle('err', bad);
      if (bad && !firstBad) firstBad = i;
    });
    if (firstBad) {
      note.textContent = 'Vul alsjeblieft naam, een geldig e-mailadres en je bericht in.';
      firstBad.focus({ preventScroll: true });
      firstBad.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      return;
    }

    const f = Object.fromEntries(new FormData(form));
    if (f._honey) return; // spam trap: real visitors never fill this in
    submitBtn.disabled = true;
    note.textContent = 'Bericht wordt verstuurd…';
    try {
      const res = await fetch(`https://formsubmit.co/ajax/${MAIL_TO}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          Naam: f.naam, 'E-mail': f.email, Telefoon: f.telefoon || '-', Bericht: f.bericht,
          _subject: f.onderwerp ? `Website: ${f.onderwerp}` : 'Nieuw bericht via de website',
          _replyto: f.email, _template: 'table', _captcha: 'false'
        })
      });
      const data = await res.json();
      if (!res.ok || data.success === 'false') throw new Error(data.message || res.status);
      form.reset();
      note.textContent = 'Bedankt! Je bericht is verstuurd. We nemen zo snel mogelijk contact met je op.';
    } catch (err) {
      console.error('Formulier versturen mislukt:', err);
      note.innerHTML = `Versturen is niet gelukt. Bel <a href="tel:+31612029129">06-12029129</a> of mail naar <a href="mailto:${MAIL_TO}">${MAIL_TO}</a>.`;
    } finally {
      submitBtn.disabled = false;
    }
  });
  $$('.field input, .field textarea').forEach(i => i.addEventListener('input', () => i.parentElement.classList.remove('err')));
})();
