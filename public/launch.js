const Launch = (() => {
  const defaults = {
    enabled: true, start: '', end: '', title: 'HAPPY NEW YEAR 2027',
    message: 'May this year bring you happiness, success, growth and endless opportunities.'
  };
  const sessionKey = 'samkarsh-launch-2027';
  const timestamp = value => Date.parse(value + ':00+05:30');
  const settings = value => ({ ...defaults, ...value });

  function admin(value) {
    const v = settings(value);
    return panel('Grand Website Launch', `
      <form id="launch-settings">
        <label><input name="enabled" type="checkbox" ${v.enabled ? 'checked' : ''}> Show launch once per browser session</label>
        <p class="smallnote">Schedule in India Standard Time (IST). Leave a date blank for no limit.</p>
        <div class="form-grid">
          <label class="field">Starts<input name="start" type="datetime-local" value="${E(v.start)}"></label>
          <label class="field">Ends<input name="end" type="datetime-local" value="${E(v.end)}"></label>
          <label class="field full">Greeting title<input name="title" required maxlength="60" value="${E(v.title)}"></label>
          <label class="field full">Greeting message<textarea name="message" required maxlength="260" rows="4">${E(v.message)}</textarea></label>
        </div>
        <p role="status"></p>
        <div class="actions"><button class="btn">Save changes</button>
          <button type="button" class="btn outline" name="preview">Preview launch</button></div>
      </form>`);
  }

  function bind(form) {
    const status = form.querySelector('[role=status]');
    function read() {
      const data = Object.fromEntries(new FormData(form));
      data.enabled = form.elements.enabled.checked;
      data.title = data.title.trim();
      data.message = data.message.trim();
      status.textContent = '';
      if (!form.reportValidity()) return;
      if (!data.title || !data.message) {
        status.textContent = 'Please enter both greeting fields.';
        return;
      }
      return data;
    }
    form.elements.preview.onclick = () => {
      const data = read();
      if (data) show(data, true);
    };
    form.onsubmit = async event => {
      event.preventDefault();
      const data = read();
      if (!data) return;
      if (data.start && data.end && timestamp(data.start) >= timestamp(data.end)) {
        status.textContent = 'Choose an end time after the start.';
        return;
      }
      const save = form.querySelector('button');
      save.disabled = true;
      const ok = await persist('Launch settings saved.', 'Updated website launch', {...state, launch:data});
      if (ok) state.launch = data;
      status.textContent = ok ? 'Saved. Preview works even when the launch is disabled.' : 'Could not save. Please try again.';
      save.disabled = false;
    };
  }

  function start(value) {
    const config = settings(value);
    if (!['', '#home'].includes(location.hash) || !config.enabled) return;
    if (config.start && !(Date.now() >= timestamp(config.start))) return;
    if (config.end && !(Date.now() < timestamp(config.end))) return;
    try { if (sessionStorage.getItem(sessionKey)) return; } catch {}
    show(config, false);
    try { sessionStorage.setItem(sessionKey,'1'); } catch {}
  }

  function show(config, preview) {
    const stage = document.createElement('dialog');
    stage.className = 'launch-stage';
    stage.setAttribute('aria-label', 'SAMKARSH Grand Website Launch');
    const bulbs = Array.from({length: 41}, (_,i) =>
      `<i style="left:${i*2.5}%;top:${Math.sin(i*Math.PI/20)**2*65}%"></i>`).join('');
    stage.innerHTML = `
      <div class="ls-scene">
        <canvas aria-hidden="true"></canvas>
        <div class="ls-card" hidden>
          <div class="ls-star" aria-hidden="true">✦</div>
          <h1></h1>
          <p></p>
          <div class="ls-signature">SAMKARSH<em>A Pull Towards Excellence</em></div>
          <button class="ls-action" data-explore>${preview?'Back to Dashboard':'Explore Website'} <span>→</span></button>
        </div>
        <div class="ls-drape ls-left"></div><div class="ls-drape ls-right"></div>
        <div class="ls-beams"></div>
        <div class="ls-lights" aria-hidden="true">${bulbs}</div>
        <div class="ls-welcome">
          <div class="ls-seal"><img src="/assets/logo.webp" alt="SAMKARSH"></div>
          <div class="ls-rule">✦</div>
          <h2>Grand Website Launch</h2>
          <button class="ls-action" data-enter autofocus>Enter Website <span>→</span></button>
        </div>
        <div class="ls-count" role="timer" aria-live="polite"></div>
      </div>
      <button class="ls-skip">Skip Intro <span aria-hidden="true">›</span></button>`;
    const get = q => stage.querySelector(q);
    const title = get('h1');
    const parts = config.title.match(/^(.*?)\s+(\d{4})$/);
    title.textContent = parts ? parts[1] : config.title;
    if (parts) {
      const year = document.createElement('strong');
      year.textContent = parts[2];
      title.append(year);
    }
    get('.ls-card p').textContent = config.message;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let timer, stop;
    function close() {
      clearTimeout(timer);
      stop?.();
      window.removeEventListener('hashchange', close);
      reduced.removeEventListener('change', stopMotion);
      stage.close();
      stage.remove();
    }
    function stopMotion() { if (reduced.matches) stop?.(); }
    function reveal() {
      get('.ls-count').remove();
      get('.ls-card').hidden = false;
      stage.classList.add('ls-open');
      get('[data-explore]').focus({preventScroll:true});
      if (!reduced.matches) stop = celebrate(get('canvas'));
    }
    get('[data-enter]').onclick = () => {
      const deadline = performance.now() + 5000;
      stage.classList.add('ls-running');
      get('[data-enter]').disabled = true;
      const count = get('.ls-count');
      function tick() {
        const remaining = deadline - performance.now();
        if (remaining <= 0) return reveal();
        const n = Math.ceil(remaining / 1000);
        if (count.textContent !== String(n)) {
          count.textContent = n;
          if (!reduced.matches) count.animate([{opacity:0,transform:'scale(.83)'},{opacity:1,offset:.2},{opacity:1,offset:.8},{opacity:0,transform:'scale(1.08)'}],950);
        }
        timer = setTimeout(tick, Math.ceil(remaining - (n-1)*1000));
      }
      tick();
    };
    get('.ls-skip').onclick = get('[data-explore]').onclick = close;
    stage.oncancel = e => { e.preventDefault(); close(); };
    window.addEventListener('hashchange', close);
    reduced.addEventListener('change', stopMotion);
    document.body.append(stage);
    stage.showModal();
  }

  return {admin,bind,start};
})();
