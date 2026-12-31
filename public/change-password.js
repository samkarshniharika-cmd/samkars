(() => {
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-change-password]')) return;
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-labelledby', 'password-heading');
    dialog.innerHTML = `<form class="dialog-form">
      <h2 id="password-heading">Change Password</h2>
      <p>Use 14 to 200 characters. Saving signs you out on all devices.</p>
      <label class="field">Current password
        <input name="currentPassword" type="password" autocomplete="current-password" required maxlength="200">
      </label>
      <label class="field">New password
        <input name="newPassword" type="password" autocomplete="new-password" required minlength="14" maxlength="200">
      </label>
      <label class="field">Confirm new password
        <input name="confirmPassword" type="password" autocomplete="new-password" required maxlength="200">
      </label>
      <p role="alert"></p>
      <div class="dialog-actions actions">
        <button class="btn outline secondary" type="button">Cancel</button>
        <button class="btn" type="submit">Save password</button>
      </div>
    </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const message = form.querySelector('[role=alert]');
    const save = form.querySelector('[type=submit]');
    const cancel = form.querySelector('[type=button]');
    cancel.onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    dialog.oncancel = e => { if (save.disabled) e.preventDefault(); };
    form.onsubmit = async e => {
      e.preventDefault();
      if (save.disabled) return;
      const { currentPassword, newPassword, confirmPassword } = Object.fromEntries(new FormData(form));
      if (newPassword !== confirmPassword) {
        message.textContent = 'New passwords do not match.';
        return;
      }
      save.disabled = cancel.disabled = true;
      message.textContent = 'Saving…';
      try {
        const csrf = await fetch('/api/csrf', { cache: 'no-store' });
        const { token } = await csrf.json();
        const response = await fetch('/api/auth/change-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': token },
          body: JSON.stringify({ currentPassword, newPassword })
        });
        if (response.status === 204) {
          form.reset();
          form.innerHTML = '<h2 id="password-heading">Password changed</h2><p>Sign in with your new password.</p><button type="button" class="btn">Sign in</button>';
          form.querySelector('button').onclick = () => location.reload();
          dialog.oncancel = () => location.reload();
          return;
        }
        const data = await response.json().catch(() => ({}));
        message.textContent = response.status === 429 ? 'Too many attempts. Try again in 15 minutes.' : data.error || 'Please sign in again.';
      } catch {
        message.textContent = 'Could not confirm the change. Check your connection and sign in again.';
      } finally {
        save.disabled = cancel.disabled = false;
      }
    };
    dialog.showModal();
  });
})();
