const moduleLabels = {
  overview:'Dashboard overview',homepage:'Homepage management',navigation:'Header and navigation', 'contact-settings':'Top contact bar',footer:'Footer content',about:'About us',programs:'Programs',corporate:'Corporate training',coaches:'Coach profiles','coach-applications':'Coach applications',gallery:'Gallery',blogs:'Blogs',clients:'Clients',testimonials:'Testimonials',faqs:'FAQs',leads:'Contact enquiries',consultations:'Consultation requests','corporate-enquiries':'Corporate enquiries',support:'Help and support tickets',privacy:'Privacy policy',terms:'Terms and conditions',cookies:'Cookie policy',seo:'SEO management',media:'Media library',social:'Social media settings',theme:'Website theme',users:'Users and roles',security:'Security settings',audit:'Activity logs',backup:'Backup and restore'
};
let csrf = '';
let activeModule = 'overview';
let items = [];
const $ = (selector) => document.querySelector(selector);
const html = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
async function refreshCsrf() { const response = await fetch('/api/csrf', { credentials:'same-origin' }); const data = await response.json(); csrf = data.token; }
async function api(url, options = {}) {
  if (options.method && options.method !== 'GET' && !csrf) await refreshCsrf();
  const headers = { ...(options.body ? {'Content-Type':'application/json'} : {}), ...(options.method && options.method !== 'GET' ? {'x-csrf-token':csrf} : {}), ...(options.headers || {}) };
  const response = await fetch(url, { credentials:'same-origin', ...options, headers });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}
function button(label, action, cls='') { return `<button class="${cls}" data-action="${action}">${html(label)}</button>`; }
function nav() {
  $('#moduleNav').innerHTML = Object.entries(moduleLabels).map(([key,label]) => `<button class="${activeModule===key?'active':''}" data-module="${key}">${html(label)}</button>`).join('');
  $('#moduleNav').querySelectorAll('[data-module]').forEach((b) => b.addEventListener('click', () => selectModule(b.dataset.module)));
}
async function boot() {
  try {
    const user = await api('/api/auth/me');
    $('#loginView').hidden = true; $('#appView').hidden = false; $('#userName').textContent = `${user.name} · ${user.role}`;
    await refreshCsrf(); nav(); await render();
  } catch { $('#loginView').hidden = false; $('#appView').hidden = true; }
}
function selectModule(module) { activeModule = module; nav(); render().catch(showError); }
function showError(error) { $('#panel').innerHTML = `<p class="notice" role="alert">${html(error.message || error)}</p>`; }
async function render() {
  $('#pageTitle').textContent = moduleLabels[activeModule] || activeModule;
  $('#toolbar').innerHTML = ''; $('#panel').innerHTML = '<p>Loading…</p>';
  if (activeModule === 'overview') return renderOverview();
  if (['leads','support','coach-applications','consultations','corporate-enquiries'].includes(activeModule)) return renderLeads(({support:'support','coach-applications':'coach',consultations:'consultation','corporate-enquiries':'corporate'})[activeModule] || '');
  if (activeModule === 'users') return renderUsers();
  if (activeModule === 'audit') return renderAudit();
  if (activeModule === 'media') return renderMedia();
  if (activeModule === 'security') return renderSecurity();
  if (activeModule === 'backup') return renderBackup();
  if (activeModule === 'contact-settings') return renderContactSettings();
  return renderContent();
}
async function renderOverview() {
  const summary = await api('/api/admin/overview');
  $('#panel').innerHTML = `<div class="stats"><div class="stat-card"><span>All enquiries</span><strong>${summary.total}</strong></div><div class="stat-card"><span>New enquiries</span><strong>${summary.fresh}</strong></div><div class="stat-card"><span>Content sections</span><strong>${Object.keys(moduleLabels).length-9}</strong></div></div><div class="table-wrap"><table><thead><tr><th>ENQUIRIES BY TYPE</th><th>COUNT</th></tr></thead><tbody>${summary.byKind.map((row) => `<tr><td>${html(row.kind)}</td><td>${row._count._all}</td></tr>`).join('') || '<tr><td colspan="2">No enquiries received</td></tr>'}</tbody></table></div>`;
}
async function renderContent() {
  const search = $('#searchBox')?.value || '';
  items = await api(`/api/admin/content/${encodeURIComponent(activeModule)}?q=${encodeURIComponent(search)}`);
  $('#toolbar').innerHTML = `<input id="searchBox" placeholder="Search titles" value="${html(search)}"><button id="addItem">Add item</button>`;
  $('#addItem').onclick = () => openEditor(); $('#searchBox').oninput = debounce(() => renderContent().catch(showError), 250);
  $('#panel').innerHTML = `<div class="table-wrap"><table><thead><tr><th>TITLE</th><th>SLUG</th><th>STATUS</th><th>UPDATED</th><th>ACTIONS</th></tr></thead><tbody>${items.map((item) => `<tr><td>${html(item.title)}</td><td>${html(item.slug||'')}</td><td><span class="badge">${item.published?'Published':'Draft'}</span></td><td>${new Date(item.updatedAt).toLocaleString()}</td><td>${button('Edit',`edit:${item.id}`)}${button('Delete',`delete:${item.id}`,'secondary')}</td></tr>`).join('') || '<tr><td colspan="5">No entries yet. Add one to start managing this section.</td></tr>'}</tbody></table></div>`;
  $('#panel').querySelectorAll('[data-action]').forEach((el) => el.onclick = () => contentAction(el.dataset.action));
}
function openEditor(item) {
  const form = $('#editForm'); form.reset(); form.id.value = item?.id || ''; form.title.value = item?.title || ''; form.slug.value = item?.slug || ''; form.data.value = JSON.stringify(item?.data || (['privacy','terms','cookies'].includes(activeModule)?{ownerReviewed:false}:{}), null, 2); form.published.checked = !!item?.published; form.sortOrder.value = item?.sortOrder || 0; $('#legalNotice').hidden = !['privacy','terms','cookies'].includes(activeModule);
  $('#dialogTitle').textContent = item ? 'Edit content' : 'Add content'; $('#editorError').textContent = ''; $('#editor').showModal();
}
async function contentAction(action) {
  const [verb,id] = action.split(':'); const item = items.find((x) => x.id === id);
  if (verb === 'edit') return openEditor(item);
  if (verb === 'delete' && confirm(`Delete “${item?.title}”? This cannot be undone.`)) { await api(`/api/admin/content/${activeModule}/${id}`, { method:'DELETE' }); await renderContent(); }
}
$('#editForm').addEventListener('submit', async (event) => {
  event.preventDefault(); const form = event.currentTarget; let data;
  try { data = JSON.parse(form.data.value || '{}'); if (!data || Array.isArray(data) || typeof data !== 'object') throw new Error(); } catch { $('#editorError').textContent = 'Content data must be a JSON object.'; return; }
  const payload = { title:form.title.value, slug:form.slug.value || null, data, published:form.published.checked, sortOrder:Number(form.sortOrder.value||0) };
  try { await api(form.id.value ? `/api/admin/content/${activeModule}/${form.id.value}` : `/api/admin/content/${activeModule}`, { method:form.id.value?'PUT':'POST', body:JSON.stringify(payload) }); $('#editor').close(); await renderContent(); } catch (error) { $('#editorError').textContent = error.message; }
});
$('#cancelEdit').onclick = () => $('#editor').close();
async function renderLeads(kind) {
  const q = $('#searchBox')?.value || '', status = $('#statusFilter')?.value || '', leadKind = kind || ($('#kindFilter')?.value || '');
  const leads = await api(`/api/admin/leads?q=${encodeURIComponent(q)}&status=${encodeURIComponent(status)}&kind=${encodeURIComponent(leadKind)}`);
  $('#toolbar').innerHTML = '<button id="csvButton">Export CSV</button>';
  $('#csvButton').onclick = async () => { const response = await fetch('/api/admin/leads.csv',{credentials:'same-origin',headers:{'x-csrf-token':csrf}}); if (!response.ok) return showError(new Error('CSV export failed')); const blob = await response.blob(); const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='samkarsh-leads.csv';a.click();URL.revokeObjectURL(a.href); };
  $('#panel').innerHTML = `<div class="filters"><input id="searchBox" placeholder="Search name, email or message" value="${html(q)}"><select id="statusFilter"><option value="">All statuses</option>${['NEW','IN_PROGRESS','CONTACTED','RESOLVED','CLOSED'].map((s)=>`<option ${s===status?'selected':''}>${s}</option>`).join('')}</select>${kind?'':`<select id="kindFilter"><option value="">All types</option>${['contact','consultation','corporate','coach','support'].map((k)=>`<option ${k===leadKind?'selected':''}>${k}</option>`).join('')}</select>`}</div><div class="table-wrap"><table><thead><tr><th>RECEIVED</th><th>CONTACT</th><th>TYPE / SUBJECT</th><th>MESSAGE</th><th>STATUS</th><th>FOLLOW-UP NOTES</th></tr></thead><tbody>${leads.map((l)=>`<tr><td>${new Date(l.createdAt).toLocaleString()}</td><td>${html(l.name)}<br><a href="mailto:${html(l.email)}">${html(l.email)}</a>${l.phone?`<br>${html(l.phone)}`:''}</td><td>${html(l.kind)}<br>${html(l.subject||'')}</td><td>${html(l.message)}</td><td><select data-status="${l.id}">${['NEW','IN_PROGRESS','CONTACTED','RESOLVED','CLOSED'].map((s)=>`<option ${s===l.status?'selected':''}>${s}</option>`).join('')}</select></td><td><textarea data-notes="${l.id}" rows="3">${html(l.notes)}</textarea><button data-save-lead="${l.id}">Save notes</button></td></tr>`).join('')||'<tr><td colspan="6">No matching enquiries.</td></tr>'}</tbody></table></div>`;
  $('#searchBox').oninput = debounce(() => renderLeads(kind).catch(showError),300); $('#statusFilter').onchange = () => renderLeads(kind).catch(showError); $('#kindFilter')?.addEventListener('change',()=>renderLeads('').catch(showError));
  $('#panel').querySelectorAll('[data-status]').forEach((select)=>select.onchange=async()=>{try{await api(`/api/admin/leads/${select.dataset.status}`,{method:'PATCH',body:JSON.stringify({status:select.value})})}catch(e){showError(e)}});
  $('#panel').querySelectorAll('[data-save-lead]').forEach((button)=>button.onclick=async()=>{const id=button.dataset.saveLead;try{await api(`/api/admin/leads/${id}`,{method:'PATCH',body:JSON.stringify({notes:$(`[data-notes="${id}"]`).value})});button.textContent='Saved';setTimeout(()=>button.textContent='Save notes',1200)}catch(e){showError(e)}});
}
async function renderUsers() {
  const users=await api('/api/admin/users'); $('#toolbar').innerHTML='<button id="newUser">Add user</button>'; $('#panel').innerHTML=`<div class="table-wrap"><table><thead><tr><th>NAME</th><th>EMAIL</th><th>ROLE</th><th>ACTIVE</th><th>CREATED</th></tr></thead><tbody>${users.map(u=>`<tr><td>${html(u.name)}</td><td>${html(u.email)}</td><td>${u.role}</td><td>${u.active?'Yes':'No'}</td><td>${new Date(u.createdAt).toLocaleDateString()}</td></tr>`).join('')}</tbody></table></div><div class="settings-box"><h2>Create administrator or editor</h2><form id="userForm"><label>Name<input name="name" required minlength="2"></label><label>Email<input name="email" type="email" required></label><label>Temporary password (12+ characters)<input name="password" type="password" minlength="12" required></label><label>Role<select name="role"><option>ADMIN</option><option>EDITOR</option></select></label><button>Create user</button><p class="error" id="userError"></p></form></div>`;
  $('#userForm').onsubmit=async(e)=>{e.preventDefault();const f=e.currentTarget;try{await api('/api/admin/users',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(f)))});await renderUsers()}catch(err){$('#userError').textContent=err.message}};
}
async function renderAudit(){const logs=await api('/api/admin/audit');$('#panel').innerHTML=`<div class="table-wrap"><table><thead><tr><th>TIME</th><th>USER</th><th>ACTION</th><th>ENTITY</th><th>IP</th></tr></thead><tbody>${logs.map(l=>`<tr><td>${new Date(l.createdAt).toLocaleString()}</td><td>${html(l.user?.email||'System')}</td><td>${html(l.action)}</td><td>${html(l.entity)} ${html(l.entityId||'')}</td><td>${html(l.ip||'')}</td></tr>`).join('')||'<tr><td colspan="5">No activity logged yet.</td></tr>'}</tbody></table></div>`}
async function renderMedia(){ $('#toolbar').innerHTML=''; $('#panel').innerHTML='<div class="settings-box"><h2>Upload media</h2><form id="mediaForm"><label>Image or video<input name="file" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm" required></label><button>Upload</button></form><p id="mediaResult" role="status"></p></div>'; $('#mediaForm').onsubmit=async(e)=>{e.preventDefault();const form=e.currentTarget;const response=await fetch('/api/admin/media',{method:'POST',credentials:'same-origin',headers:{'x-csrf-token':csrf},body:new FormData(form)});const data=await response.json();$('#mediaResult').textContent=response.ok?`Uploaded: ${data.url}`:(data.error||'Upload failed');}; }
async function renderSecurity(){ $('#toolbar').innerHTML=''; $('#panel').innerHTML='<div class="settings-box"><h2>Security status</h2><p>Admin authentication uses Argon2id password hashes and expiring, database-backed sessions in HttpOnly, SameSite cookies. Mutations require an origin check and CSRF token. Login and public forms have request limits. Audit events are stored in PostgreSQL.</p><p>Two-factor authentication and self-service password reset are not configured in this build. Configure HTTPS at the production reverse proxy. Use a shared rate-limit store before running multiple app instances.</p><p>Account creation is limited to Super Admin. Password changes and account deactivation require a planned account management workflow.</p></div>'; }
async function renderBackup(){ $('#toolbar').innerHTML='';$('#panel').innerHTML='<div class="settings-box"><h2>Database backup and restore</h2><p>Use PostgreSQL’s native <code>pg_dump</code> and <code>pg_restore</code> tools in the deployment environment. Keep encrypted backups outside the web server and test restores regularly.</p><p>This dashboard does not run database shell commands or offer a web restore function. Those operations require deployment-level access.</p></div>'; }
async function renderContactSettings(){const settings=await api('/api/site-settings');const value=settings['contact-bar']||{};$('#toolbar').innerHTML='';$('#panel').innerHTML=`<div class="settings-box"><h2>Contact bar details</h2><form id="contactSettings"><label>Location<input name="location" value="${html(value.location||'Ghaziabad, Delhi NCR, India')}" required></label><label>Email<input name="email" type="email" value="${html(value.email||'samkarshho@gmail.com')}" required></label><label>Phone<input name="phone" value="${html(value.phone||'+91 97736 11376')}" required></label><button>Save contact details</button><p id="settingsMessage" role="status"></p></form></div>`;$('#contactSettings').onsubmit=async(e)=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));try{await api('/api/admin/settings/contact-bar',{method:'PATCH',body:JSON.stringify({value:data})});$('#settingsMessage').textContent='Contact details saved.'}catch(error){$('#settingsMessage').textContent=error.message}};}
function debounce(fn,ms){let timer;return()=>{clearTimeout(timer);timer=setTimeout(fn,ms)}}
$('#loginForm').addEventListener('submit',async(e)=>{e.preventDefault();$('#loginError').textContent='';const button=$('#loginForm button');button.disabled=true;try{await api('/api/auth/login',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});await refreshCsrf();await boot()}catch(err){$('#loginError').textContent=err.message}finally{button.disabled=false}});
$('#logoutButton').onclick=async()=>{try{await api('/api/auth/logout',{method:'POST'})}finally{location.reload()}};
$('#sidebarToggle').onclick=()=>$('.sidebar').classList.toggle('open');
boot();
