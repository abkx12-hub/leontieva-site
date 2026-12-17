(() => {
  const email = "pr@leontieva-media.ru";
  const params = new URLSearchParams(window.location.search);
  const campaign = ["source", "utm_source", "utm_medium", "utm_campaign"].map((key) => params.get(key)).filter(Boolean);

  document.querySelectorAll("form[data-lead-form]").forEach((form) => {
    const source = campaign.length ? campaign.join(" · ") : form.dataset.source || "site";
    const sourceField = form.querySelector('input[name="source"]');
    if (sourceField) sourceField.value = source;
    function edit() {
      form.classList.remove('is-reviewing');
      form.querySelector('.draft-preview')?.remove();
    }
    form.addEventListener('input', (event) => {
      event.target.setCustomValidity('');
      edit();
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      for (const field of form.querySelectorAll('[required]')) {
        field.setCustomValidity(field.value.trim() ? '' : 'Заполните это поле.');
      }
      if (!form.reportValidity()) return;
      const read = key => String(data.get(key) || '').trim();
      const name = read('name');
      const topic = read('done') || ({
        'landing-interview': 'ТВ и интервью',
        'landing-strategy': 'Стратегия',
        'landing-support': 'Дополнительные услуги'
      })[form.dataset.source] || '';
      const request = read('task');
      const subject = [topic || 'Обсудить проект', name].join(' — ');
      const body = [
        'Елена, здравствуйте!',
        topic && 'Тема обращения — ' + topic + '.',
        request || (topic ? 'Свяжитесь со мной, пожалуйста.' : 'Хочу обсудить проект. Свяжитесь со мной, пожалуйста.'),
        name,
        'Для связи — ' + read('contact')
      ].filter(Boolean).join('\n\n');
      let preview = form.querySelector('.draft-preview');
      if (!preview) {
        preview = document.createElement('div');
        preview.className = 'draft-preview';
        preview.setAttribute('role', 'region');
        preview.setAttribute('aria-label', 'Предварительный просмотр письма');
        preview.setAttribute('aria-live', 'polite');
        preview.innerHTML = '<h3 tabindex="-1">Черновик письма</h3><pre></pre><a class="button button-email" data-open-draft>Открыть в почте <span aria-hidden="true">↗</span></a><div class="draft-links"><button class="edit-draft" type="button">Изменить</button><button class="copy-draft" type="button">Скопировать текст</button></div><p class="copy-status" role="status"></p>';
        preview.querySelector('.edit-draft').addEventListener('click', () => {
          edit();
          form.querySelector('[name="name"]').focus();
        });
        form.append(preview);
        preview.querySelector('[data-open-draft]').addEventListener('click', () => {
          window.dispatchEvent(new CustomEvent('leontieva:contact-intent', { detail: { type: 'email_draft', source, received: false } }));
        });
        preview.querySelector('.copy-draft').addEventListener('click', async () => {
          const status = preview.querySelector('.copy-status');
          try {
            await navigator.clipboard.writeText(preview.querySelector('pre').textContent);
            status.textContent = 'Текст скопирован. Получатель: ' + email;
          } catch {
            status.textContent = 'Выделите текст письма выше и скопируйте его вручную. Получатель: ' + email;
          }
        });
      }
      preview.querySelector('pre').textContent = `Кому: ${email}\nТема: ${subject}\n\n${body}`;
      preview.querySelector('[data-open-draft]').href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      form.classList.add('is-reviewing');
      preview.querySelector('h3').focus({ preventScroll: true });
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('effects-off') ? 'instant' : 'smooth';
      const panel = form.closest('.request-scroll');
      if (panel) panel.scrollTo({ top: preview.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop - 20, behavior });
      else preview.scrollIntoView({ behavior, block: 'center' });
    });
    form.hidden = false;
  });

  document.querySelectorAll('[data-contact-action="email"]').forEach((link) => link.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("leontieva:contact-intent", { detail: { type: "email_link", received: false, source: campaign.join(" · ") || "site" } }));
  }));
})();
