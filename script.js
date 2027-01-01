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
