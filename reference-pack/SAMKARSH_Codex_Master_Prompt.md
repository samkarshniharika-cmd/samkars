# SAMKARSH — Codex master development prompt
## Role and objective

Act as a senior full-stack developer, UI/UX implementation engineer, database architect, security engineer and QA engineer.

PROJECT: SAMKARSH
TAGLINE: A Pull Towards Excellence

Build the complete production-ready website and fully working Admin Dashboard using the approved SAMKARSH demo as the exact visual baseline. Do not redesign the website. The owner has approved the demo's existing visual design, content, original logo, original photos, navigation, layout, typography and colour palette.

Live reference:
https://samkarsh-training-demo.broadchick2048.chatgpt.site

Admin reference:
https://samkarsh-training-demo.broadchick2048.chatgpt.site/#admin/overview

## 1. Mandatory reference inputs and priority

Extract SAMKARSH_Reference_Pack.zip in the project workspace. It contains:
- approved-demo/index.html
- approved-demo/style.css
- approved-demo/app.js
- approved-demo/assets/logo.webp
- approved-demo/assets/original/ (five actual photographs)
- references/SAMKARSH_Live_Reference.jpg (actual published homepage screenshot)
- references/SAMKARSH_Admin_Reference.jpg (admin dashboard screenshot captured from the approved demo source)
- SAMKARSH_Codex_Master_Prompt.md

Read all source files and inspect both screenshots before changing code. Treat the supplied HTML, CSS, JavaScript, assets and default content as the authoritative source of truth. The live URL may require access, so proceed with the supplied actual source without trying to bypass sign-in. Run the original reference locally on a static server and capture baseline screenshots of every public page and admin view at desktop and mobile sizes before implementation.

Do not replace the source with an invented template. Reuse its DOM structure, classes, spacing, CSS rules, breakpoints, text, icon treatments, images and interactions. Add the backend behind the existing UI and alter only what is essential to production functionality, security or accessibility. Never change an approved visual design unnecessarily.

## 2. Non-negotiable design preservation

- Original logo: use assets/logo.webp unchanged, including its original lettering, colours and aspect ratio.
- Primary deep green: #1D382A; golden yellow: #F4B420; white: #FFFFFF; light background: #F5F6F4. Preserve the full existing CSS palette and its exact defaults rather than approximating colours.
- Preserve the existing Inter/system sans-serif font stack, sizes, weights, line heights, icon styles, borders, button styles, corner radii, shadows, spacing, hover states, and section ordering.
- Keep the white compact header, logo and all 8 links aligned as a single balanced centered desktop group. Keep the current final CSS rules: logo width 205px, header height 84px, brand-to-nav gap 44px, links gap 24px at normal desktop; use the existing 991–1120px rule with 16px link gap, 180px logo and 78px height. At 990px and below retain the existing hamburger breakpoint and mobile layout. Preserve the source's other overrides. Do not use space-between to spread desktop links excessively, add an unapproved contact strip or rearrange navigation.
- Keep the source's exact navigation order and routes:
  Home (#home)
  About Us (#about)
  Our Programs (#programs)
  For Companies (#companies)
  Join as Coach (#coach)
  Gallery (#gallery)
  Blogs (#blogs)
  Contact Us (#contact)
- Preserve the approved homepage hero: left-aligned small eyebrow "TRAINING · COACHING · DEVELOPMENT"; heading "Workplace-Ready Teams and Professionals"; gold underline; description "Practical training for students, sales teams and managers in Delhi NCR and online."; yellow "Book a Consultation" and outlined "View Programs" buttons; right-side original workshop photo with its existing crop and rounded corners.
- Preserve the original expertise strip, homepage content, Who We Help cards, How It Works steps, Coach Nihharika section, client grid, testimonials behavior, FAQs, enquiry/contact section, footer and floating WhatsApp button. Read the existing render functions to ensure any conditional sections remain conditional in the same way.
- Use the original five photos, not AI-generated replacements, generic stock imagery, recolouring, or altered faces. Previews/screenshots are reference images only; never render the entire website as one screenshot.
- Preserve all original supplied page titles, copy, default programs, 12 clients, FAQs, founder details, privacy page, existing blog entries and contact links from the source. Do not fabricate extra testimonials, claims, pricing, events, clients, awards or contact information. Flag existing sample articles and any unverified policy statements for owner review before launch.
- Keep Gallery image lightbox, Blog detail dialog, program enquiry routing, FAQs, form UI, navigation, button appearances, footer and mobile menu as in the reference.
- Public pages should work with deep links and refresh. Existing hash routes must remain compatible; SEO-friendly canonical URLs may be added if they render the same approved UI and do not break existing links.
- Do not introduce a new theme, glassmorphism, unnecessary gradients, dark mode, hero redesign, new sections, popups, or decorative layout changes.

## 3. Responsive UI requirements

Preserve the source's responsive CSS and carefully test at 320, 360, 390, 430, 768, 990, 1024, 1120, 1200, 1440 and 1920 CSS pixels. Confirm no horizontal overflow, clipped headings, crowded header, overlap or inaccessible content. On phones: original logo left, touch-friendly hamburger right, stacked hero, correctly proportioned original photos, readable text, usable forms, responsive grids, and properly sized buttons. Admin sidebar must become an accessible responsive drawer, with a working close button, visible dashboard controls and horizontally usable tables. Keep existing visual styling at every breakpoint. Support keyboard navigation, focus visibility, labelled inputs and reduced-motion preferences.

## 4. Full Admin Dashboard (preserve visual layout)

Keep the reference's dark forest green left sidebar, original logo, white top bar, light dashboard background, existing cards, gold controls, icons, spacing and responsive drawer. Preserve existing sidebar structure and pages:
- Dashboard
- Pages & SEO
- Programs
- Coach Profile
- Home Content
- Clients
- FAQs
- Testimonials
- Gallery
- Blogs
- Enquiries
- Coach Applications
- Appearance
- Settings
- Backup & Activity

Every existing admin control must work with a persistent server database. Implement:
- Secure admin login, sign out, safe password reset, session expiration and role-based server authorization. Super Admin has full access; optional staff roles receive explicitly assigned permissions. Do not expose public admin data or trust a frontend role flag.
- Real dashboard statistics derived from stored data; distinguish any page views from unique visitors. No hardcoded visitor counts or fake reports.
- Edit every page's title, subtitle, copy, menu label and SEO title/description; support publishing/unpublishing and content updates without changing approved default navigation and layouts.
- Program, client, FAQ, testimonial, blog and gallery CRUD (create/read/update/delete), ordering and publication controls.
- Coach profile and homepage editors for visible sections, copy, images and related items.
- Appearance controls for original logo/favicon, hero image, founder/company photos and theme colours. Preserve the approved defaults and reset-to-original option.
- Secure media uploads and image previews; retain original originals and generate optimized variants separately if needed.
- Site settings for verified email, phone, location, WhatsApp, social links and optional Gallery/Blogs visibility; protect secrets and private configuration.
- Public enquiry and coach application inboxes, search/filter, details, status, delete with confirmation, and sanitized CSV export.
- Backup/export/restore, administrative audit log, and safe recovery procedures. Restrict restore operations to Super Admin.
- Admin updates must be reflected on the public site immediately or after normal cache revalidation; verify them from a second browser session.

## 5. Production backend and database

The supplied reference is a static interactive demo: all current persistence, demo visits and demo admin access use browser localStorage. This is NOT production authentication or a persistent backend. Replace demo state with server/API operations and a database while keeping the approved frontend unchanged.

Choose the backend compatible with the actual hosting environment. Prefer a minimal-change implementation using a PHP 8.2+ and MySQL/MariaDB backend if the selected Hostinger plan supports standard PHP/MySQL shared hosting. If the owner has a Node.js-compatible hosting plan or VPS, an equivalent Node.js API with PostgreSQL or MySQL is acceptable. Verify hosting support before selecting and document the choice; do not require a proprietary platform to run the site. If a repository already exists, respect its existing stack and merge carefully rather than resetting it.

Implement data schema, migrations, and idempotent initial seed from the reference defaults: brand/site settings, pages, homepage content, founder/profile, programs, client organizations, FAQs, testimonials, galleries/media, blogs, enquiries, coach applications, admin users/roles, sessions, activity logs, and privacy-aware analytics. Do not migrate sample enquiries, temporary browser edits or fake traffic into production. New client submissions persist across browsers, reloads and server restarts.

Provide a secure API for public published content and validated form submission. Provide separate protected admin APIs for editable resources and private records. Use transactions where appropriate, parameterized queries, output escaping, proper HTTP errors, server validation and clear user-facing loading/success/failure feedback without changing the design. Only return success when the server actually saves data.

Use secure HTTP-only SameSite cookies and CSRF protection as appropriate, strong password hashing, rate limits, least-privilege authorization on every protected endpoint, upload validation (type/size/content), randomized safe filenames and safe storage, anti-spam protections, strict CORS, secure response headers, and HTTPS in production. Do not hardcode credentials or API secrets. Supply .env.example or equivalent with placeholders and create the initial admin securely through deployment instructions. Do not ship an open demo admin or a default password. Do not leak private form details into public endpoints or public logs.

Enable genuine email notifications for new enquiries/applications using securely configured SMTP, and existing real WhatsApp deep link behavior. If SMTP credentials or another external service are not available, keep database submission functional, document configuration and show accurate status; do not claim email was delivered.

Remove/replace demo-only notices (browser-local storage warning, "Demo admin", fake analytics wording) only when the actual server-backed feature works. Preserve layout and visual styling; these necessary functional label changes are permitted. Do not modify website copy beyond this and any owner-approved correction.

## 6. SEO, accessibility and performance

Preserve metadata, titles and existing content, with editable page metadata, canonical URLs, social preview metadata, XML sitemap and robots configuration that prevents admin indexing. Ensure semantic landmarks, alt text, keyboard access, accessible names, contrast and reduced motion. Optimize assets and cache static files, retain photo appearance, lazy-load below-the-fold images, and avoid layout shift. Never sacrifice design fidelity for unnecessary framework changes.

## 7. GitHub and Hostinger deployment

Deliver a clean independently runnable project. Keep the approved-demo folder as read-only visual reference and place the production application in documented project paths. Include README with step-by-step:
1. How to run locally, configure DB and seed content.
2. How to create the initial admin securely and configure SMTP.
3. How to connect a GitHub repository and deploy on the owner's compatible Hostinger plan.
4. How to implement automatic deployment after a push to the approved main branch using supported Git deployment or a CI/CD workflow; use secret variables, not credentials in source. Document manual fallback if the plan does not support auto-deploy.
5. How to configure domain, HTTPS, database permissions and backups.
6. How to roll back application releases and database migrations.
7. How to change content through Admin Dashboard without editing source.

Do not create external accounts, publish a live site or overwrite existing production data without explicit approval. Do not include the original ChatGPT Sites hosting identity, source repository token or platform secrets in the portable project.

## 8. Acceptance criteria and QA

Implement the actual application files, not just an explanation or a mockup. Run tests and fix failing tests. Compare the developed site's screenshots with the original local baseline at identical viewport sizes, plus the supplied homepage and admin reference screenshots. Inspect all public and admin screens. Fix unintended visual differences before declaring success.

Functional tests must cover:
- All eight navigation links, privacy page, responsive menu, gallery viewer, blog modal, FAQ expansion, calls to action, contact links and forms.
- Public enquiry submission and coach application stored in DB, visible only to an authorized admin and surviving restart.
- Admin create/edit/delete, reorder/publish, uploads, saved brand settings, preview/live content, inbox filtering, status changes, export and backup/restore.
- Login, logout, invalid credentials, direct URL access restrictions, expired sessions, role permission boundaries, input validation and unsafe upload rejection.
- Cross-browser desktop/mobile layouts, no console errors, no broken images or links, no horizontal overflow.
- Build/installation/migration instructions tested against chosen technology; note credentials and deployment steps still required.

Final deliverables: complete frontend, backend, database schema/migrations/seed, safe configuration examples, deployment instructions, test results, and final screenshot comparisons. Report actual completed functionality and anything untested or requiring credentials. Do not claim production readiness, perfect visual match, email delivery, or hosting success without verification.

IMPORTANT: The approved demo must remain visually the same. Do not redesign it. Full working server-side functionality and security are the objective, not a design refresh.
