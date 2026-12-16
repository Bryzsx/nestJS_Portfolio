const API = '';
const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const mobileNavQuery = window.matchMedia('(max-width: 768px)');
const finePointerQuery = window.matchMedia('(pointer: fine)');
let revealObserver;
let lastDialogTrigger = null;

async function fetchJSON(url) {
  const res = await fetch(API + url);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || body.error || `Request failed (${res.status})`);
  }
  return res.json();
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  })[char]);
}

function safeUrl(value, allowRelative = true) {
  if (typeof value !== 'string') return '';
  const url = value.trim();
  if (!url) return '';
  if (allowRelative && /^\/(?!\/)/.test(url)) return escapeHTML(url);
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol) ? escapeHTML(url) : '';
  } catch (_) {
    return '';
  }
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toast._hide);
  toast._hide = setTimeout(() => toast.classList.remove('visible'), 3200);
}

async function safeLoad(loader, sectionName) {
  try {
    await loader();
  } catch (error) {
    console.error(`Failed to load ${sectionName}:`, error);
    showToast(`Could not load ${sectionName}. Please refresh.`);
    const sectionId = sectionName === 'profile' ? 'about' : sectionName;
    const section = document.getElementById(sectionId);
    if (!section || section.querySelector('.load-error')) return;
    section.querySelectorAll('.skeleton').forEach((skeleton) => {
      skeleton.style.display = 'none';
    });
    const errorElement = document.createElement('div');
    errorElement.className = 'load-error';
    const message = document.createElement('p');
    message.textContent = `Could not load ${sectionName}.`;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'load-error-btn';
    button.textContent = 'Refresh page';
    button.addEventListener('click', () => window.location.reload());
    message.appendChild(button);
    errorElement.appendChild(message);
    (section.querySelector('.container') || section).appendChild(errorElement);
  }
}

// ===== THEME =====
function initTheme() {
  const toggle = document.getElementById('theme-toggle');
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
    toggle.setAttribute('aria-pressed', String(isDark));
    toggle.setAttribute('aria-label', `Switch to ${isDark ? 'light' : 'dark'} theme`);
    if (themeColor) themeColor.content = isDark ? '#171310' : '#f3f0ea';
  }

  applyTheme(document.documentElement.dataset.theme || 'light');

  toggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('theme', next); } catch (_) {}
  });

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
    try {
      if (!localStorage.getItem('theme')) applyTheme(event.matches ? 'dark' : 'light');
    } catch (_) {
      applyTheme(event.matches ? 'dark' : 'light');
    }
  });
}

// ===== PROFILE & STATS =====
async function loadProfile() {
  const profile = await fetchJSON('/profile');
  const name = profile.name || 'Bryce A. Corvera';
  document.getElementById('hero-profile-name').textContent = name;
  document.getElementById('hero-role').textContent = profile.title || profile.role || 'Full Stack Developer';
  document.getElementById('profile-bio').textContent = profile.bio || 'I build reliable digital products across the full stack.';

  const avatar = document.getElementById('hero-avatar-img');
  const skeleton = document.getElementById('avatar-skeleton');
  const avatarUrl = safeUrl(profile.avatarUrl) || '/images/profile.png';

  function showAvatar() {
    skeleton.style.display = 'none';
    avatar.style.display = 'block';
  }

  function showAvatarFallback() {
    skeleton.style.display = 'none';
    avatar.style.display = 'none';
    const ring = document.getElementById('avatar-ring');
    ring.querySelector('.avatar-fallback')?.remove();
    const fallback = document.createElement('div');
    fallback.className = 'avatar-fallback';
    fallback.textContent = name.split(' ').map((word) => word[0]).join('').slice(0, 3);
    ring.appendChild(fallback);
  }

  avatar.alt = name;
  avatar.onerror = showAvatarFallback;
  if (!avatar.src.endsWith(avatarUrl)) {
    skeleton.style.display = 'block';
    avatar.onload = showAvatar;
    avatar.src = avatarUrl;
    if (avatar.complete && avatar.naturalWidth) showAvatar();
  } else {
    showAvatar();
  }

  if (profile.availableForWork) {
    document.getElementById('availability-badge').classList.add('available');
  }

  const emailCandidate = String(profile.email || '').trim();
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailCandidate)
    ? emailCandidate
    : 'bryce.corvera21@gmail.com';
  document.getElementById('contact-email').textContent = email;
  document.getElementById('contact-phone').textContent = profile.phone || '';
  document.getElementById('contact-mailto').href = `mailto:${email}`;

  const resumeUrl = safeUrl(profile.resumeUrl);
  if (resumeUrl) document.getElementById('resume-link').href = resumeUrl;

  const platforms = Array.isArray(profile.hirePlatforms) ? profile.hirePlatforms : [];
  document.getElementById('hire-platforms').innerHTML = platforms.map((platform) => {
    const platformName = escapeHTML(platform.name);
    const url = safeUrl(platform.url, false);
    return url
      ? `<a href="${url}" class="hire-platform-tag" target="_blank" rel="noopener noreferrer">${platformName}<span aria-hidden="true">↗</span></a>`
      : `<span class="hire-platform-tag">${platformName}</span>`;
  }).join('');

  const personalItems = [
    { label: 'Location', value: profile.location },
    { label: 'Born', value: profile.birthDate },
    { label: 'Current age', value: profile.age },
    { label: 'Citizenship', value: profile.citizenship },
    { label: 'Role', value: profile.role },
    { label: 'Availability', value: profile.availableForWork ? 'Open for hire' : 'Not available' },
  ].filter((item) => item.value);

  const personalInfo = document.getElementById('personal-info');
  personalInfo.innerHTML = personalItems.map((item) => `
    <div class="personal-item">
      <span class="personal-item-label">${escapeHTML(item.label)}</span>
      <span class="personal-item-value">${escapeHTML(item.value)}</span>
    </div>
  `).join('');
  document.getElementById('personal-skeleton').style.display = 'none';
  personalInfo.style.display = 'grid';
  initReveal();
}

async function loadStats() {
  try {
    const [projects, certifications, experience] = await Promise.all([
      fetchJSON('/projects'),
      fetchJSON('/certifications'),
      fetchJSON('/experience'),
    ]);

    let yearsExperience = '0+';
    const earliest = experience.map((item) => item.startDate).filter(Boolean).sort()[0];
    if (earliest) {
      const start = new Date(`${earliest}-01`);
      const years = Math.max(0, (Date.now() - start.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
      yearsExperience = `${Math.floor(years)}+`;
    }

    const stats = [
      { value: yearsExperience, label: 'Years experience' },
      { value: projects.length + ADDITIONAL_PROJECTS.length, label: 'Projects built' },
      { value: certifications.length, label: 'Certifications' },
    ];

    document.getElementById('hero-stats').innerHTML = stats.map((stat) => {
      const match = String(stat.value).match(/^(\d+)(.*)$/);
      const number = match ? match[1] : '0';
      const suffix = match ? match[2] : '';
      return `<div class="hero-stat"><span class="hero-stat-value" data-count="${number}" data-suffix="${suffix}">${reduceMotionQuery.matches ? `${number}${suffix}` : '0'}</span><span class="hero-stat-label">${escapeHTML(stat.label)}</span></div>`;
    }).join('') + '<p class="stats-intro">One developer.<br>Complete product ownership.</p>';
    observeCountUp();
  } catch (error) {
    console.error('Failed to load portfolio stats:', error);
  }
}

function observeCountUp() {
  const values = document.querySelectorAll('.hero-stat-value[data-count]');
  if (reduceMotionQuery.matches) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const element = entry.target;
      animateValue(element, Number(element.dataset.count), element.dataset.suffix || '');
      observer.unobserve(element);
    });
  }, { threshold: 0.5 });
  values.forEach((value) => observer.observe(value));
}

function animateValue(element, target, suffix) {
  const startTime = performance.now();
  const duration = 1100;
  function update(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = `${Math.floor(target * eased)}${suffix}`;
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

// ===== SKILLS =====
async function loadSkills() {
  const skills = await fetchJSON('/skills');
  const grouped = {};
  const softSkills = [];
  const categoryNames = {
    'Web & Backend Development': 'Backend & web',
    'Cybersecurity & Forensics': 'Cybersecurity',
    'Linux Systems': 'Linux systems',
    'Server Management': 'Servers & networking',
    'SEO & Database Management': 'Databases',
    'Cloud & Hosting': 'Cloud & deployment',
    'Workflow Automation': 'Automation',
    Automation: 'Automation',
    Other: 'Emerging tools',
  };

  skills.forEach((skill) => {
    if (skill.category === 'Soft Skills') {
      softSkills.push(skill);
      return;
    }
    const category = categoryNames[skill.category] || skill.category;
    if (!grouped[category]) grouped[category] = [];
    grouped[category].push(skill);
  });

  const entries = Object.entries(grouped);
  const grid = document.getElementById('skills-grid');
  grid.innerHTML = `
    <div class="skill-tabs" role="tablist" aria-label="Skill categories">
      ${entries.map(([category], index) => `
        <button class="skill-tab${index === 0 ? ' active' : ''}" id="skill-tab-${index}" type="button" role="tab" aria-selected="${index === 0}" aria-controls="skill-panel-${index}" tabindex="${index === 0 ? '0' : '-1'}" data-skill-index="${index}">
          <span>${escapeHTML(category)}</span><span class="skill-tab-index">${String(index + 1).padStart(2, '0')}</span>
        </button>
      `).join('')}
    </div>
    <div class="skill-panels">
      ${entries.map(([category, items], index) => `
        <section class="skill-panel${index === 0 ? ' active' : ''}" id="skill-panel-${index}" role="tabpanel" aria-labelledby="skill-tab-${index}" ${index === 0 ? '' : 'hidden'}>
          <div class="skill-panel-header"><h3>${escapeHTML(category)}</h3><span class="skill-count">${items.length} skills</span></div>
          <div class="skill-list">
            ${items.map((skill) => {
              const proficiency = Math.min(100, Math.max(0, Number(skill.proficiency) || 0));
              return `<div class="skill-item">
                <div class="skill-item-header"><span class="skill-item-name">${escapeHTML(skill.name)}</span><span class="skill-item-level">${proficiency}%</span></div>
                <div class="skill-progress" aria-hidden="true"><div class="skill-progress-fill" style="--target-width:${proficiency}%"></div></div>
              </div>`;
            }).join('')}
          </div>
        </section>
      `).join('')}
    </div>
  `;

  const tabs = [...grid.querySelectorAll('.skill-tab')];
  function activateTab(index, moveFocus = false) {
    tabs.forEach((tab, tabIndex) => {
      const active = tabIndex === index;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      const panel = document.getElementById(`skill-panel-${tabIndex}`);
      panel.classList.toggle('active', active);
      panel.hidden = !active;
    });
    if (moveFocus) tabs[index].focus();
    const panel = document.getElementById(`skill-panel-${index}`);
    requestAnimationFrame(() => panel.querySelectorAll('.skill-progress-fill').forEach((bar) => bar.classList.add('animate')));
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(index));
    tab.addEventListener('keydown', (event) => {
      let nextIndex;
      if (['ArrowRight', 'ArrowDown'].includes(event.key)) nextIndex = (index + 1) % tabs.length;
      if (['ArrowLeft', 'ArrowUp'].includes(event.key)) nextIndex = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') nextIndex = 0;
      if (event.key === 'End') nextIndex = tabs.length - 1;
      if (nextIndex === undefined) return;
      event.preventDefault();
      activateTab(nextIndex, true);
    });
  });
  activateTab(0);

  document.getElementById('soft-skills').innerHTML = softSkills.length
    ? `<span class="soft-skills-label">How I work</span>${softSkills.map((skill) => `<span class="soft-skill-tag">${escapeHTML(skill.name)}</span>`).join('')}`
    : '';
}

// ===== EXPERIENCE =====
function formatDate(dateString) {
  if (!dateString) return '';
  const [year, month] = dateString.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[Number(month) - 1] || ''} ${year}`;
}

async function loadExperience() {
  const items = await fetchJSON('/experience');
  const timeline = document.getElementById('experience-timeline');
  if (!items.length) {
    timeline.innerHTML = '<div class="filter-empty">No experience listed yet.</div>';
    return;
  }

  timeline.innerHTML = items.map((experience) => {
    const role = escapeHTML(experience.role);
    const company = escapeHTML(experience.company);
    const images = (Array.isArray(experience.images) ? experience.images : []).map((src) => safeUrl(src)).filter(Boolean);
    const imageMarkup = images.length ? `<div class="timeline-images">${images.map((src, index) => `
      <button class="timeline-image-button" type="button" aria-label="Enlarge ${role} at ${company} photo ${index + 1}">
        <img src="${src}" alt="${role} at ${company}, photo ${index + 1}" class="timeline-img" loading="lazy" decoding="async">
      </button>
    `).join('')}</div>` : '';
    const achievement = experience.achievement
      ? `<div class="timeline-achievement"><strong>Key contribution:</strong> ${escapeHTML(experience.achievement)}</div>`
      : '';
    return `<article class="timeline-item reveal">
      <div class="timeline-date">${escapeHTML(formatDate(experience.startDate))} — ${escapeHTML(experience.endDate ? formatDate(experience.endDate) : 'Present')}</div>
      <div class="timeline-content"><h3>${role}</h3><span class="timeline-company">${company}</span><p>${escapeHTML(experience.description)}</p>${achievement}${imageMarkup}</div>
    </article>`;
  }).join('');
  initReveal();
}

// ===== CERTIFICATIONS =====
async function loadCertifications() {
  const certifications = await fetchJSON('/certifications');
  const list = document.getElementById('certs-list');
  if (!certifications.length) {
    document.getElementById('certifications').hidden = true;
    return;
  }

  list.innerHTML = certifications.map((certification) => {
    const title = escapeHTML(certification.title);
    const imageUrl = safeUrl(certification.imageUrl || (certification.title.includes('Wonder Table') ? '/images/aijmr-wonder-table-cert.png' : ''));
    const image = imageUrl
      ? `<img src="${imageUrl}" alt="${title}" class="cert-img" loading="lazy" decoding="async">`
      : '<div class="cert-img-placeholder" aria-hidden="true">Certificate</div>';
    const credentialUrl = safeUrl(certification.credentialUrl, false);
    const metadata = [
      certification.date,
      certification.hours,
      certification.platform === 'Udemy' ? 'Full-stack development bootcamp' : '',
      certification.platform === 'WorldTech Information Solutions Inc.' ? 'Hands-on cybersecurity training' : '',
      certification.platform?.includes('Advanced International Journal') ? 'Published academic research' : '',
    ].filter(Boolean);
    return `<article class="cert-card reveal">
      <button class="cert-image" type="button" aria-label="Enlarge certificate: ${title}">${image}</button>
      <div class="cert-info">
        <div class="cert-platform">${escapeHTML(certification.platform)}</div>
        <h3 class="cert-title">${title}</h3>
        ${certification.instructor ? `<div class="cert-instructor">With ${escapeHTML(certification.instructor)}</div>` : ''}
        <div class="cert-meta">${metadata.map((item) => `<span class="cert-meta-tag">${escapeHTML(item)}</span>`).join('')}${credentialUrl ? `<a href="${credentialUrl}" target="_blank" rel="noopener noreferrer" class="cert-credential-link">View publication <span aria-hidden="true">↗</span></a>` : ''}</div>
      </div>
    </article>`;
  }).join('');
  initReveal();
}

// ===== PROJECTS =====
const PROJECT_COVER_IMAGES = {
  'North Noir': '/images/north-noir-home.jpg',
  'Kainos Tees': '/images/kainos-tees-home.jpg',
  'NLCF Website': '/images/nlcf-home.jpg',
  'Portfolio Website': '/images/portfolio-home.jpg',
};

const ADDITIONAL_PROJECTS = [
  {
    title: 'Doorify',
    description: 'A rental management platform for Philippine landlords and tenants, bringing rent receipts, utility tracking, maintenance requests, and verified tenant passports into one dashboard.',
    techStack: ['React', 'Vite', 'Vercel'],
    images: ['/images/doorify-home.jpg'],
    liveUrl: 'https://doorify-ecru.vercel.app/',
    repoUrl: '',
  },
];

let allProjects = [];

async function loadProjects() {
  const apiProjects = await fetchJSON('/projects');
  allProjects = [...ADDITIONAL_PROJECTS, ...apiProjects];
  const filters = document.getElementById('project-filters');
  const technologies = [...new Set(allProjects.flatMap((project) => project.techStack || []))].sort((a, b) => a.localeCompare(b));
  filters.innerHTML = `<button class="filter-btn active" type="button" data-filter="all" aria-pressed="true">All work</button>${technologies.map((technology) => `<button class="filter-btn" type="button" data-filter="${escapeHTML(technology)}" aria-pressed="false">${escapeHTML(technology)}</button>`).join('')}`;

  filters.addEventListener('click', (event) => {
    const button = event.target.closest('.filter-btn');
    if (!button) return;
    filters.querySelectorAll('.filter-btn').forEach((filter) => {
      const active = filter === button;
      filter.classList.toggle('active', active);
      filter.setAttribute('aria-pressed', String(active));
    });
    const technology = button.dataset.filter;
    renderProjects(technology === 'all' ? allProjects : allProjects.filter((project) => (project.techStack || []).includes(technology)));
  });

  document.getElementById('projects-list').addEventListener('click', (event) => {
    if (event.target.closest('[data-filter-reset]')) filters.querySelector('[data-filter="all"]')?.click();
  });
  renderProjects(allProjects);
}

function projectMonogram(title) {
  return title.split(/\s+/).filter(Boolean).map((word) => word[0]).join('').slice(0, 2).toUpperCase();
}

function renderProjects(projects) {
  const list = document.getElementById('projects-list');
  if (!projects.length) {
    list.innerHTML = '<div class="filter-empty"><p>No projects match this technology yet.</p><button class="btn btn-secondary filter-empty-btn" type="button" data-filter-reset><span>Show all work</span><span class="btn-icon-wrap" aria-hidden="true">↗</span></button></div>';
    return;
  }

  list.innerHTML = projects.map((project, index) => {
    const title = escapeHTML(project.title);
    const apiImages = Array.isArray(project.images) ? project.images : [];
    const sourceImages = apiImages.length ? apiImages : [PROJECT_COVER_IMAGES[project.title]].filter(Boolean);
    const images = sourceImages.map((src) => safeUrl(src)).filter(Boolean);
    const isPortrait = /wonder|pawfect/i.test(images[0] || '');
    const visual = images.length
      ? `<div class="project-visual${isPortrait ? ' is-portrait' : ''}"><button class="project-main-image" type="button" aria-label="Enlarge ${title} preview"><img src="${images[0]}" alt="${title} interface preview" class="project-img" loading="${index < 2 ? 'eager' : 'lazy'}" decoding="async"></button></div>`
      : `<div class="project-visual"><div class="project-fallback" aria-hidden="true"><span class="fallback-index">CASE STUDY / ${String(index + 1).padStart(2, '0')}</span><span class="fallback-monogram">${escapeHTML(projectMonogram(project.title))}</span><span class="fallback-caption">DESIGN + ENGINEERING</span></div></div>`;
    const thumbnails = images.length > 1 ? `<div class="project-images">${images.slice(1, 5).map((src, imageIndex) => `<button class="project-thumb" type="button" aria-label="Enlarge ${title} image ${imageIndex + 2}"><img src="${src}" alt="${title} preview ${imageIndex + 2}" class="project-img" loading="lazy" decoding="async"></button>`).join('')}</div>` : '';
    const liveUrl = safeUrl(project.liveUrl, false);
    const repoUrl = safeUrl(project.repoUrl, false);
    const liveLabel = /doi\.org/.test(project.liveUrl || '')
      ? 'Read publication'
      : project.title === 'North Noir'
        ? 'View archive'
        : 'View project';
    const liveLink = liveUrl ? `<a href="${liveUrl}" target="_blank" rel="noopener noreferrer" class="project-link-btn"><span>${liveLabel}</span><span aria-hidden="true">↗</span></a>` : '';
    const codeLink = repoUrl
      ? `<a href="${repoUrl}" target="_blank" rel="noopener noreferrer" class="project-link-btn project-link-code"><span>Source code</span><span aria-hidden="true">↗</span></a>`
      : '<span class="project-link-btn project-link-na">Code available on request</span>';
    const layoutClass = index % 4 === 0 || index % 4 === 3 ? 'project-card--wide' : 'project-card--narrow';

    return `<article class="project-card ${layoutClass} reveal" data-reveal-order="${index % 3}">
      <div class="project-card-inner">
        ${visual}
        <div class="project-card-info">
          <span class="project-index">PROJECT / ${String(index + 1).padStart(2, '0')}</span>
          <h3>${title}</h3>
          <p class="project-description">${escapeHTML(project.description)}</p>
          <div class="project-tech">${(project.techStack || []).map((technology) => `<span class="project-tech-tag">${escapeHTML(technology)}</span>`).join('')}</div>
          ${thumbnails}
          <div class="project-links">${liveLink}${codeLink}</div>
        </div>
      </div>
    </article>`;
  }).join('');
  initReveal();
}

// ===== EDUCATION =====
async function loadEducation() {
  const items = await fetchJSON('/education');
  const grid = document.getElementById('education-grid');
  grid.innerHTML = items.length ? items.map((education) => `
    <article class="edu-card">
      <div class="edu-years">${escapeHTML(education.startYear)} — ${escapeHTML(education.endYear)}</div>
      <h4 class="edu-degree">${escapeHTML(education.degree)}</h4>
      <div class="edu-school">${escapeHTML(education.school)}</div>
      <div class="edu-location">${escapeHTML(education.location)}</div>
    </article>
  `).join('') : '<p>No education listed yet.</p>';
}

// ===== REVEALS =====
function initReveal() {
  const elements = document.querySelectorAll('.reveal:not(.visible)');
  if (reduceMotionQuery.matches) {
    elements.forEach((element) => element.classList.add('visible'));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const revealOrder = Number(entry.target.dataset.revealOrder || 0);
        if (revealOrder > 0) {
          entry.target.style.transitionDelay = `${revealOrder * 90}ms`;
          setTimeout(() => { entry.target.style.transitionDelay = ''; }, 1200 + (revealOrder * 90));
        }
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
  }
  elements.forEach((element) => revealObserver.observe(element));
}

// ===== NAVIGATION =====
function initNavigation() {
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('nav-links');
  const navbar = document.getElementById('navbar');
  const scrollTop = document.getElementById('scroll-top');

  function syncMenuAccessibility() {
    navLinks.inert = mobileNavQuery.matches && !navLinks.classList.contains('open');
  }

  function closeMenu(restoreFocus = false) {
    navLinks.classList.remove('open');
    hamburger.classList.remove('active');
    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.setAttribute('aria-label', 'Open navigation');
    document.body.classList.remove('menu-open');
    syncMenuAccessibility();
    if (restoreFocus) hamburger.focus();
  }

  function openMenu() {
    navLinks.classList.add('open');
    hamburger.classList.add('active');
    hamburger.setAttribute('aria-expanded', 'true');
    hamburger.setAttribute('aria-label', 'Close navigation');
    document.body.classList.add('menu-open');
    syncMenuAccessibility();
  }

  hamburger.addEventListener('click', () => navLinks.classList.contains('open') ? closeMenu() : openMenu());
  navLinks.querySelectorAll('.nav-link').forEach((link) => link.addEventListener('click', () => closeMenu()));
  mobileNavQuery.addEventListener('change', () => {
    if (!mobileNavQuery.matches) closeMenu();
    syncMenuAccessibility();
  });
  syncMenuAccessibility();

  const hero = document.getElementById('about');
  new IntersectionObserver(([entry]) => {
    const showScrollTop = !entry.isIntersecting;
    navbar.classList.toggle('scrolled', showScrollTop);
    scrollTop.classList.toggle('visible', showScrollTop);
    scrollTop.inert = !showScrollTop;
    scrollTop.tabIndex = showScrollTop ? 0 : -1;
  }, { threshold: 0.08 }).observe(hero);

  const links = [...navLinks.querySelectorAll('.nav-link[data-section]')];
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((link) => link.classList.toggle('active', link.dataset.section === entry.target.id));
    });
  }, { rootMargin: '-22% 0px -62% 0px', threshold: 0 });
  links.forEach((link) => {
    const section = document.getElementById(link.dataset.section);
    if (section) sectionObserver.observe(section);
  });

  scrollTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduceMotionQuery.matches ? 'auto' : 'smooth' });
    document.querySelector('.nav-logo').focus({ preventScroll: true });
  });
  hamburger._closeMenu = closeMenu;
}

// ===== DIALOGS & LIGHTBOX =====
function updateDialogLock() {
  const anyOpen = document.querySelector('.lightbox.active, .confirm-dialog.active');
  document.body.classList.toggle('dialog-open', Boolean(anyOpen));
}

function openDialog(dialog, trigger) {
  lastDialogTrigger = trigger || document.activeElement;
  dialog.inert = false;
  dialog.setAttribute('aria-hidden', 'false');
  dialog.classList.add('active');
  updateDialogLock();
  requestAnimationFrame(() => dialog.querySelector('button')?.focus());
}

function closeDialog(dialog) {
  if (!dialog?.classList.contains('active')) return;
  dialog.classList.remove('active');
  dialog.setAttribute('aria-hidden', 'true');
  dialog.inert = true;
  updateDialogLock();
  if (lastDialogTrigger?.isConnected) lastDialogTrigger.focus();
}

function initLightbox() {
  const lightbox = document.getElementById('lightbox');
  const lightboxImage = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  document.getElementById('lightbox-close').addEventListener('click', () => closeDialog(lightbox));
  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox) closeDialog(lightbox);
  });
  document.addEventListener('click', (event) => {
    const image = event.target.closest('.timeline-img, .project-img, .cert-img');
    if (!image) return;
    lightboxImage.src = image.currentSrc || image.src;
    lightboxImage.alt = image.alt || 'Portfolio image preview';
    lightboxCaption.textContent = image.alt || '';
    openDialog(lightbox, image.closest('button') || image);
  });
}

function trapFocus(container, event) {
  const focusable = [...container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter((element) => !element.closest('[inert]') && element.getClientRects().length);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function initGlobalKeyboard() {
  document.addEventListener('keydown', (event) => {
    const activeDialog = document.querySelector('.lightbox.active, .confirm-dialog.active');
    if (event.key === 'Escape') {
      if (activeDialog) closeDialog(activeDialog);
      const hamburger = document.getElementById('hamburger');
      if (document.getElementById('nav-links').classList.contains('open')) hamburger._closeMenu?.(true);
    }
    if (event.key === 'Tab') {
      if (activeDialog) trapFocus(activeDialog, event);
      else if (document.getElementById('nav-links').classList.contains('open')) trapFocus(document.querySelector('.nav-pill'), event);
    }
  });
}

// ===== CONTACT FORM =====
function initContactForm() {
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  const confirmation = document.getElementById('confirm-dialog');
  const validators = {
    name: { validate: (value) => value.trim().length >= 2, message: 'Please enter at least 2 characters.' },
    email: { validate: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), message: 'Please enter a valid email address.' },
    subject: { validate: (value) => value.trim().length >= 3, message: 'Please enter at least 3 characters.' },
    message: { validate: (value) => value.trim().length >= 10, message: 'Please add at least 10 characters of detail.' },
  };

  function validateField(input, showEmpty = false) {
    const validator = validators[input.name];
    if (!validator) return true;
    const valid = validator.validate(input.value);
    const showError = !valid && (input.value.length > 0 || showEmpty);
    const error = document.getElementById(`error-${input.name}`);
    input.classList.toggle('input-error', showError);
    input.classList.toggle('input-success', valid && input.value.length > 0);
    input.setAttribute('aria-invalid', String(showError));
    error.textContent = showError ? validator.message : '';
    error.classList.toggle('visible', showError);
    return valid;
  }

  form.querySelectorAll('input, textarea').forEach((input) => {
    input.addEventListener('blur', () => validateField(input, true));
    input.addEventListener('input', () => {
      if (input.classList.contains('input-error') || input.classList.contains('input-success')) validateField(input, true);
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const inputs = [...form.querySelectorAll('input, textarea')];
    const valid = inputs.map((input) => validateField(input, true)).every(Boolean);
    if (!valid) {
      status.textContent = 'Please review the highlighted fields.';
      status.className = 'form-status error';
      form.querySelector('.input-error')?.focus();
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    const buttonLabel = submitButton.querySelector('.btn-label');
    submitButton.disabled = true;
    buttonLabel.textContent = 'Sending…';
    status.textContent = '';
    status.className = 'form-status';

    const data = {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      subject: form.subject.value.trim(),
      message: form.message.value.trim(),
    };

    try {
      const response = await fetch(API + '/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(Array.isArray(error.message) ? error.message.join(', ') : error.message || 'Your message could not be sent. Please try again.');
      }
      form.reset();
      inputs.forEach((input) => {
        input.classList.remove('input-success', 'input-error');
        input.setAttribute('aria-invalid', 'false');
      });
      openDialog(confirmation, submitButton);
    } catch (error) {
      status.textContent = error.message || 'Network error. Please try again.';
      status.className = 'form-status error';
    } finally {
      submitButton.disabled = false;
      buttonLabel.textContent = 'Send message';
    }
  });

  document.getElementById('confirm-close').addEventListener('click', () => closeDialog(confirmation));
  confirmation.addEventListener('click', (event) => {
    if (event.target === confirmation) closeDialog(confirmation);
  });
}

// ===== PORTRAIT TILT =====
function initPortraitTilt() {
  const visual = document.querySelector('.hero-visual');
  const shell = document.querySelector('.portrait-shell');
  if (!visual || !shell) return;
  let frame = 0;

  const reset = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    shell.style.transform = '';
  };

  visual.addEventListener('pointermove', (event) => {
    if (reduceMotionQuery.matches || !finePointerQuery.matches) return;
    const rect = visual.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) - 0.5;
    const y = ((event.clientY - rect.top) / rect.height) - 0.5;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      shell.style.transform = `perspective(900px) rotateX(${(-y * 3).toFixed(2)}deg) rotateY(${(x * 4).toFixed(2)}deg)`;
    });
  });
  visual.addEventListener('pointerleave', reset);
  reduceMotionQuery.addEventListener('change', reset);
}

// ===== AMBIENT MOTION (pause offscreen) =====
function initAmbientMotion() {
  if (reduceMotionQuery.matches || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => entry.target.classList.toggle('is-inview', entry.isIntersecting));
  }, { rootMargin: '80px 0px' });
  document.querySelectorAll('.capability-marquee, .hero-section').forEach((element) => observer.observe(element));
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('current-year').textContent = new Date().getFullYear();
  initTheme();
  initNavigation();
  initPortraitTilt();
  initAmbientMotion();
  initContactForm();
  initLightbox();
  initGlobalKeyboard();
  initReveal();

  safeLoad(loadProfile, 'profile');
  safeLoad(loadSkills, 'skills');
  safeLoad(loadExperience, 'experience');
  safeLoad(loadCertifications, 'certifications');
  safeLoad(loadProjects, 'projects');
  safeLoad(loadEducation, 'education');
  loadStats();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
});
