const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.main-nav');

menuButton.addEventListener('click', () => {
  const isOpen = navigation.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
  menuButton.textContent = isOpen ? '×' : '☰';
});

navigation.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    navigation.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation');
    menuButton.textContent = '☰';
  });
});

document.querySelector('#year').textContent = new Date().getFullYear();

const contactForm = document.querySelector('.contact-form');
contactForm.action = '';
contactForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = contactForm.querySelector('button[type="submit"]');
  const notice = contactForm.querySelector('.form-notice') || document.createElement('p');
  notice.className = 'form-notice';
  notice.setAttribute('role', 'status');
  if (!notice.isConnected) contactForm.append(notice);
  button.disabled = true;
  notice.textContent = 'Sending your enquiry…';
  const data = new FormData(contactForm);
  try {
    const interest = String(data.get('interest') || '');
    const kind = ['corporate','consultation','coach','support'].includes(interest) ? interest : 'contact';
    const response = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, name: data.get('name'), email: data.get('email'), subject: interest, message: data.get('message') }) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Unable to send enquiry');
    contactForm.reset();
    notice.textContent = 'Your enquiry was received. Thank you.';
  } catch (error) {
    notice.textContent = error instanceof Error ? error.message : 'Unable to send enquiry';
  } finally { button.disabled = false; }
});

function safeText(value) { return String(value ?? ''); }
async function hydratePublishedContent() {
  try {
    const settingsResponse = await fetch('/api/site-settings');
    if (settingsResponse.ok) {
      const settings = await settingsResponse.json();
      const bar = settings['contact-bar'];
      if (bar && typeof bar === 'object') {
        const spans = document.querySelectorAll('.strip-inner > span');
        const links = document.querySelectorAll('.strip-inner > div a');
        if (bar.location && spans[0]) spans[0].textContent = `⌖  ${safeText(bar.location)}`;
        if (bar.email && links[0]) { links[0].textContent = `✉  ${safeText(bar.email)}`; links[0].href = `mailto:${safeText(bar.email)}`; }
        if (bar.phone && links[1]) { links[1].textContent = `☎  ${safeText(bar.phone)}`; links[1].href = `tel:${safeText(bar.phone).replace(/[^+\d]/g,'')}`; }
        const contactEmail = document.querySelector('.contact-detail a[href^="mailto:"]');
        const contactPhone = document.querySelector('.contact-detail a[href^="tel:"]');
        const contactLocation = document.querySelector('.contact-detail:last-child p');
        if (bar.email && contactEmail) { contactEmail.textContent = safeText(bar.email); contactEmail.href = `mailto:${safeText(bar.email)}`; }
        if (bar.phone && contactPhone) { contactPhone.textContent = safeText(bar.phone); contactPhone.href = `tel:${safeText(bar.phone).replace(/[^+\d]/g,'')}`; }
        if (bar.location && contactLocation) contactLocation.textContent = safeText(bar.location);
        document.querySelectorAll('.footer-contact a[href^="mailto:"]').forEach((a)=>{if(bar.email){a.textContent=safeText(bar.email);a.href=`mailto:${safeText(bar.email)}`}});
        document.querySelectorAll('.footer-contact a[href^="tel:"]').forEach((a)=>{if(bar.phone){a.textContent=safeText(bar.phone);a.href=`tel:${safeText(bar.phone).replace(/[^+\d]/g,'')}`}});
      }
    }
    const [homeResponse, aboutResponse, programsResponse] = await Promise.all(['homepage','about','programs'].map((module) => fetch(`/api/content/${module}`)));
    if (homeResponse.ok) {
      const home = (await homeResponse.json())[0]?.data;
      if (home) {
        if (home.title) document.querySelector('.hero h1').textContent = safeText(home.title);
        if (home.subtitle) document.querySelector('.hero-content>p').textContent = safeText(home.subtitle);
        if (home.image) document.querySelector('.hero-image').style.backgroundImage = `linear-gradient(90deg,#10251cef 0%,#142a22da 39%,#15271e58 73%,#17282030 100%),url("${safeText(home.image).replace(/["\\]/g,'')}")`;
      }
    }
    if (aboutResponse.ok) {
      const about = (await aboutResponse.json())[0]?.data;
      if (about) { if (about.heading) document.querySelector('#about h2').textContent = safeText(about.heading); if (about.body) document.querySelector('#about .lead').textContent = safeText(about.body); }
    }
    if (programsResponse.ok) {
      const programs = await programsResponse.json();
      if (programs.length) {
        const grid = document.querySelector('.program-grid'); grid.replaceChildren();
        programs.forEach((item,index) => { const card=document.createElement('article');card.className='program-card';const n=document.createElement('span');n.className='number';n.textContent=String(index+1).padStart(2,'0');const h=document.createElement('h3');h.textContent=safeText(item.title);const p=document.createElement('p');p.textContent=safeText(item.data?.description);const link=document.createElement('a');link.href=item.slug?`/programs/${encodeURIComponent(item.slug)}`:'#contact';link.textContent='Learn more ↗';card.append(n,h,p,link);grid.append(card); });
      }
    }
    const [galleryResponse, blogResponse, coachResponse, corporateResponse, navigationResponse, footerResponse, socialResponse, testimonialResponse, clientResponse, themeResponse, seoResponse] = await Promise.all(['gallery','blogs','coaches','corporate','navigation','footer','social','testimonials','clients','theme','seo'].map((module)=>fetch(`/api/content/${module}`)));
    if (galleryResponse.ok) { const entries=await galleryResponse.json(); if(entries.length){const grid=document.querySelector('.gallery-grid');grid.replaceChildren();entries.forEach((entry)=>{const image=document.createElement('img');image.src=publicAsset(entry.data?.image);image.alt=safeText(entry.data?.alt||entry.title);image.loading='lazy';grid.append(image)})} }
    if (blogResponse.ok) { const entries=await blogResponse.json(); if(entries.length){const inner=document.querySelector('.journal-inner');inner.querySelector('.coming')?.remove();const grid=document.createElement('div');grid.className='program-grid';entries.slice(0,3).forEach((entry)=>{const card=document.createElement('article');card.className='program-card';const h=document.createElement('h3');h.textContent=safeText(entry.title);const p=document.createElement('p');p.textContent=safeText(entry.data?.excerpt||'');const link=document.createElement('a');link.href=`/blogs/${encodeURIComponent(entry.slug||'')}`;link.textContent='Read article ↗';card.append(h,p,link);grid.append(card)});inner.append(grid)} }
    if (coachResponse.ok) { const entry=(await coachResponse.json())[0]?.data;if(entry){if(entry.heading)document.querySelector('.coach-grid h2').textContent=safeText(entry.heading);if(entry.body)document.querySelector('.coach-grid>div>p').textContent=safeText(entry.body);if(entry.image)document.querySelector('.coach-grid>img').src=publicAsset(entry.image)} }
    if (corporateResponse.ok) { const entry=(await corporateResponse.json())[0]?.data;if(entry){if(entry.heading)document.querySelector('.corporate-copy h2').textContent=safeText(entry.heading);if(entry.body)document.querySelector('.corporate-copy>p').textContent=safeText(entry.body)} }
    if (navigationResponse.ok) { const links=(await navigationResponse.json())[0]?.data?.links;if(Array.isArray(links)){const nav=document.querySelector('.main-nav');nav.replaceChildren();links.filter((x)=>x&&typeof x.label==='string'&&typeof x.href==='string'&&(x.href.startsWith('/')||x.href.startsWith('#'))).forEach((x)=>{const a=document.createElement('a');a.href=x.href;a.textContent=x.label;nav.append(a)})} }
    if (footerResponse.ok) { const entry=(await footerResponse.json())[0]?.data;if(entry?.description)document.querySelector('.footer-top>div:first-child p').textContent=safeText(entry.description); }
    if (socialResponse.ok) { const entries=await socialResponse.json();const host=document.querySelector('.footer-contact');entries.forEach((entry)=>{const url=publicAsset(entry.data?.url);if(url){const a=document.createElement('a');a.href=url;a.textContent=safeText(entry.data?.label||entry.title);a.rel='noopener noreferrer';a.target='_blank';host.append(a)}}) }
    if (testimonialResponse.ok) { const entries=await testimonialResponse.json();if(entries.length)managedSection('testimonials','Testimonials',entries,(entry)=>{const quote=document.createElement('blockquote');const p=document.createElement('p');p.textContent=safeText(entry.data?.quote||'');const footer=document.createElement('footer');footer.textContent=safeText(entry.data?.author||entry.title);quote.append(p,footer);return quote}) }
    if (clientResponse.ok) { const entries=await clientResponse.json();if(entries.length)managedSection('clients','Clients',entries,(entry)=>{const p=document.createElement('p');p.textContent=safeText(entry.data?.name||entry.title);return p}) }
    if (themeResponse.ok) { const entry=(await themeResponse.json())[0]?.data;if(entry){const tokens={primary:'--green',accent:'--gold',background:'--paper'};Object.entries(tokens).forEach(([key,token])=>{if(typeof entry[key]==='string'&&/^#[0-9a-f]{6}$/i.test(entry[key]))document.documentElement.style.setProperty(token,entry[key])})} }
    if (seoResponse.ok) { const entries=await seoResponse.json();const page=entries.find((entry)=>entry.slug===location.pathname)||entries.find((entry)=>entry.slug==='/');if(page?.data){if(page.data.title)document.title=safeText(page.data.title);if(page.data.description){const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=safeText(page.data.description)}if(page.data.canonical&&page.data.canonical.startsWith('https://')){let link=document.querySelector('link[rel="canonical"]');if(!link){link=document.createElement('link');link.rel='canonical';document.head.append(link)}link.href=page.data.canonical}} }
  } catch { /* Public site remains available if the API is offline. */ }
}
function publicAsset(value){const url=safeText(value);return url.startsWith('/')&&!url.startsWith('//')||url.startsWith('https://')?url:''}
function managedSection(id,title,entries,build){const section=document.createElement('section');section.className='section';section.id=id;const wrap=document.createElement('div');wrap.className='container';const heading=document.createElement('h2');heading.textContent=title;const grid=document.createElement('div');grid.className='program-grid';entries.forEach((entry)=>grid.append(build(entry)));wrap.append(heading,grid);section.append(wrap);document.querySelector('main').insertBefore(section,document.querySelector('#journal'))}
if (location.protocol !== 'file:') hydratePublishedContent();

const sectionLinks = [...navigation.querySelectorAll('a[href^="#"]')];
const sections = sectionLinks.map((link) => document.querySelector(link.getAttribute('href'))).filter(Boolean);
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    sectionLinks.forEach((link) => {
      if (link.getAttribute('href') === `#${entry.target.id}`) link.classList.add('active');
      else link.classList.remove('active');
    });
  });
}, { rootMargin: '-25% 0px -65% 0px' });
sections.forEach((section) => observer.observe(section));
