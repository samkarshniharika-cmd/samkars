import { createAuthClient } from '@neon/auth';

const form = document.querySelector('form');
const title = document.querySelector('h1');
const status = document.querySelector('[role=status]');
const toggle = document.querySelector('#switch');
const logout = document.querySelector('#logout');
const fields = form.elements;
let client;
let signup = true;

function render(user, message = '') {
  form.hidden = toggle.hidden = Boolean(user);
  logout.hidden = !user;
  title.textContent = user ? 'My account' : signup ? 'Create account' : 'Sign in';
  status.textContent = user ? 'Signed in as ' + user.email : message;
  fields.namedItem('name').disabled = !signup;
  fields.namedItem('name').parentElement.hidden = !signup;
  fields.password.autocomplete = signup ? 'new-password' : 'current-password';
  form.querySelector('button').textContent = title.textContent;
  toggle.textContent = signup ? 'Already registered? Sign in' : 'Create a new account';
}

async function refresh(message) {
  const { data, error } = await client.getSession({ query: { disableCookieCache: true } });
  if (error) throw new Error();
  render(data?.user, message);
}

async function run(action) {
  const buttons = document.querySelectorAll('button');
  buttons.forEach(b => b.disabled = true);
  status.textContent = 'Please wait…';
  try {
    await action();
  } catch {
    status.textContent = 'Unable to reach the account service. Please reload and try again.';
  } finally {
    buttons.forEach(b => b.disabled = false);
  }
}

toggle.onclick = () => { signup = !signup; render(); };
logout.onclick = () => run(async () => {
  const { error } = await client.signOut();
  if (error) throw new Error();
  signup = false;
  render();
});
form.onsubmit = event => {
  event.preventDefault();
  run(async () => {
    const { name, email, password } = Object.fromEntries(new FormData(form));
    const result = signup
      ? await client.signUp.email({ name: name.trim(), email, password })
      : await client.signIn.email({ email, password });
    if (result.error) {
      status.textContent = result.error.message || 'Check your details and try again.';
      return;
    }
    form.reset();
    signup = false;
    await refresh('Check your email for verification instructions, then sign in.');
  });
};
run(async () => {
  const { url } = await (await fetch('/account-config')).json();
  if (!url) throw new Error();
  client = createAuthClient(url);
  await refresh();
});
