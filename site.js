'use strict';
const byId = id => document.getElementById(id);
const overviewModal = byId('overview-modal');
const loops = [...document.querySelectorAll('.loop')];
const visible = new Set();
const pausedByUser = new Set();
const bookmarks = new WeakMap();
const releaseTimers = new WeakMap();
function releaseOffscreen(video) {
  if (video.id === 'hero-video' || visible.has(video) || !video.hasAttribute('src')) return;
  clearTimeout(releaseTimers.get(video));
  releaseTimers.set(video, setTimeout(() => {
    if (visible.has(video) || !video.paused || !video.hasAttribute('src')) return;
    if (video.networkState === video.NETWORK_LOADING) { releaseOffscreen(video); return; }
    // Keep a partly read file attached; dropping it mid-read would cancel the request.
    const b = video.buffered;
    if (!b.length || b.end(b.length - 1) < video.duration - 0.1) return;
    bookmarks.set(video, video.currentTime);
    video.removeAttribute('src');
    video.load();
  }, 280));
}
function syncVideo(video) {
  const behindFilm = video.id === 'hero-video' && overviewModal.open;
  if (behindFilm || !visible.has(video) || document.hidden || pausedByUser.has(video)) {
    video.pause();
    releaseOffscreen(video);
    return;
  }
  clearTimeout(releaseTimers.get(video));
  if (!video.getAttribute('src')) {
    video.src = video.dataset.src;
    if (bookmarks.get(video) > 0) video.currentTime = bookmarks.get(video);
  }
  video.play().catch(error => {
    // A scroll, clip switch or browser gesture requirement can interrupt a pending play.
    if (error.name === 'NotAllowedError') video.controls = true;
    else if (error.name !== 'AbortError') console.error(error);
  });
}
const observer = new IntersectionObserver(entries => {
  for (const e of entries) {
    if (e.intersectionRatio > 0) visible.add(e.target);
    else visible.delete(e.target);
    syncVideo(e.target);
  }
}, {threshold:[0, 0.000001]});
for (const v of loops) observer.observe(v);

const raceReplay = byId('race-replay');
const raceSpeed = byId('race-speed');
function playReplay(video) {
  video.play().catch(error => {
    if (!['NotAllowedError', 'AbortError'].includes(error.name)) console.error(error);
  });
}
function setupReplay(video, speed) {
  let inView = false;
  function syncPlayback() {
    if (inView && !document.hidden) playReplay(video);
    else video.pause();
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= 0.5;
    syncPlayback();
  }, {threshold: 0.5}).observe(video);
  document.addEventListener('visibilitychange', syncPlayback);
  speed.addEventListener('change', () => { video.playbackRate = Number(speed.value); });
  video.addEventListener('ratechange', () => {
    const value = String(video.playbackRate);
    if (!Array.from(speed.options).some(option => option.value === value)) {
      speed.add(new Option(value + '×', value));
    }
    speed.value = value;
  });
}
setupReplay(raceReplay, raceSpeed);
document.addEventListener('visibilitychange', () => loops.forEach(syncVideo));

const header = document.querySelector('header');
const chapters = [...document.querySelectorAll('nav a')];
function updateScroll() {
  const distance = document.documentElement.scrollHeight - innerHeight;
  header.style.setProperty('--read', distance ? Math.min(1, Math.max(0, scrollY / distance)) : 1);
  byId('top').style.setProperty('--travel', Math.min(1, Math.max(0, scrollY / (innerHeight * .25))));
  header.classList.toggle('solid', scrollY > header.offsetHeight || byId('nav').classList.contains('open'));
  const atBottom = distance > 0 && scrollY >= distance - 2;
  const active = atBottom ? chapters.at(-1) : chapters.filter(a =>
    document.querySelector(a.hash).getBoundingClientRect().top <= innerHeight * .35).at(-1);
  byId('chapter-name').textContent = (active || chapters[0]).textContent.trim();
  for (const a of chapters) {
    if (a === active) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  }
}
let scheduled = false;
function scheduleScroll() {
  if (!scheduled) requestAnimationFrame(() => {scheduled=false; updateScroll()});
  scheduled=true;
}
addEventListener('scroll',scheduleScroll,{passive:true});
addEventListener('resize',scheduleScroll);
updateScroll();
function menu(open) {
  byId('nav').classList.toggle('open',open);
  byId('menu').setAttribute('aria-expanded',String(open));
  updateScroll();
}
byId('menu').onclick = () => menu(!byId('nav').classList.contains('open'));
for (const a of chapters) a.addEventListener('click', () => menu(false));
addEventListener('keydown',e=>{if(e.key==='Escape' && byId('nav').classList.contains('open')) {menu(false);byId('menu').focus()}});
const pause=document.querySelector('[data-toggle]');
pause.onclick=()=>{
  const v=byId(pause.dataset.toggle);
  if(pausedByUser.has(v)) pausedByUser.delete(v); else pausedByUser.add(v);
  syncVideo(v);
  const stopped=pausedByUser.has(v);
  pause.textContent=stopped?'Play ▸':'Pause Ⅱ';
  pause.setAttribute('aria-label',stopped?'Play opening video':'Pause opening video');
};

// Download the full film only after the viewer opens it.
const overviewButton = byId('watch-overview');
// Match the film link to the longest visible line, including after a font swap.
const subheading = document.querySelector('.hero-sub');
const filmLine = document.createRange();
filmLine.selectNodeContents(subheading);
function alignFilmLink() {
  const width = Math.max(...Array.from(filmLine.getClientRects(), line => line.width));
  if (width > 0) overviewButton.style.width = width + 'px';
}
new ResizeObserver(alignFilmLink).observe(subheading);
document.fonts.ready.then(alignFilmLink);

const overviewPlayer = overviewModal.querySelector('video');
const filmLanguages = [...overviewModal.querySelectorAll('.film-languages button')];
const filmPreference = 'roambench.filmLanguage';
let preferredLanguage = navigator.language.split('-')[0];
try {
  preferredLanguage = localStorage.getItem(filmPreference) || preferredLanguage;
} catch {} // Private browsing may disable storage.
let activeLanguage = filmLanguages.find(button => button.lang === preferredLanguage) || filmLanguages[0];
function markLanguage() {
  for (const button of filmLanguages) {
    button.setAttribute('aria-pressed', String(button === activeLanguage));
  }
  if (activeLanguage) {
    overviewPlayer.lang = activeLanguage.lang;
    overviewPlayer.setAttribute('aria-label', 'RoamBench · ' + activeLanguage.textContent);
  }
}
markLanguage();

// The V22 cuts use the narrator's native pace. Translate only the seek target.
const filmCues = {
  en: [0, 8.5, 17.5, 20.5, 134.75, 142.75, 151.25, 172.75],
  zh: [0, 8.5, 18.625, 22.75, 137, 147, 156, 177.5]
};
function translatedTime(time, from, to) {
  const a = filmCues[from], b = filmCues[to];
  if (!a || !b || time <= 0) return time;
  const i = a.findIndex(end => end >= time);
  if (i < 0) return b[b.length - 1];
  const progress = (time - a[i - 1]) / (a[i] - a[i - 1]);
  return b[i - 1] + progress * (b[i] - b[i - 1]);
}
let filmPosition = 0;
overviewPlayer.addEventListener('loadedmetadata', () => {
  if (filmPosition) overviewPlayer.currentTime = Math.min(filmPosition, overviewPlayer.duration);
  filmPosition = 0;
});
for (const button of filmLanguages) {
  button.addEventListener('click', () => {
    if (button === activeLanguage) return;
    const resume = !overviewPlayer.paused && !overviewPlayer.ended;
    if (overviewPlayer.readyState >= HTMLMediaElement.HAVE_METADATA) {
      filmPosition = overviewPlayer.ended ? 0 : overviewPlayer.currentTime;
      overviewPlayer.defaultPlaybackRate = overviewPlayer.playbackRate;
    }
    filmPosition = translatedTime(filmPosition, activeLanguage.lang, button.lang);
    activeLanguage = button;
    markLanguage();
    try { localStorage.setItem(filmPreference, button.lang); } catch {}
    overviewPlayer.preload = 'metadata';
    overviewPlayer.src = button.dataset.source;
    if (resume) playReplay(overviewPlayer);
  });
}
const preview = overviewButton.querySelector('video');
const canPreview = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
let previewTimer;
function stopPreview() {
  clearTimeout(previewTimer);
  if (!preview.hasAttribute('src')) return;
  preview.pause();
  preview.removeAttribute('src');
  preview.load();
}
overviewButton.addEventListener('pointerenter', () => {
  if (!canPreview.matches) return;
  previewTimer = setTimeout(() => {
    if (overviewModal.open || document.hidden || !overviewButton.matches(':hover')) return;
    preview.src = preview.dataset.clip;
    preview.play().catch(stopPreview);
  }, 210);
});
overviewButton.addEventListener('pointerleave', stopPreview);
canPreview.addEventListener('change', stopPreview);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopPreview(); });
overviewButton.addEventListener('click', () => {
  stopPreview();
  overviewModal.showModal();
  syncVideo(byId('hero-video'));
  if (!overviewPlayer.hasAttribute('src')) {
    overviewPlayer.src = activeLanguage?.dataset.source || overviewPlayer.dataset.source;
  }
  playReplay(overviewPlayer);
});
overviewModal.querySelector('.overview-top > button').addEventListener('click', () => overviewModal.close());
overviewModal.addEventListener('click', e => { if (e.target === overviewModal) overviewModal.close(); });
overviewModal.addEventListener('close', () => {
  overviewPlayer.pause();
  overviewButton.focus({preventScroll: true});
  syncVideo(byId('hero-video'));
});

// Arrow keys move between tasks in a row and between models in a column.
const profile = document.querySelector('.profiles');
const scoreRows = Array.from(profile.tBodies[0].rows, row => Array.from(row.querySelectorAll('button')));
const taskHeaders = profile.tHead.rows[1].cells;
let selected = profile.querySelector('[aria-pressed="true"]');

function selectScore(button) {
  if (!button || selected === button) return;
  selected.setAttribute('aria-pressed', 'false');
  selected.tabIndex = -1;
  selected = button;
  button.setAttribute('aria-pressed', 'true');
  button.tabIndex = 0;

  const cell = button.parentElement;
  byId('score-model').textContent = cell.parentElement.cells[0].textContent;
  byId('score-task').textContent = taskHeaders[cell.cellIndex - 1].textContent;
  byId('score-metric').textContent = button.dataset.metric;
  byId('score-value').textContent = button.dataset.value + '%';
}

for (const eventName of ['pointerover', 'focusin', 'click']) {
  profile.addEventListener(eventName, event => selectScore(event.target.closest('button')));
}
profile.addEventListener('keydown', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const cell = button.parentElement;
  const row = cell.parentElement.sectionRowIndex;
  const col = cell.cellIndex - 1;
  const direction = {
    ArrowUp: [row - 1, col],
    ArrowDown: [row + 1, col],
    ArrowLeft: [row, col - 1],
    ArrowRight: [row, col + 1]
  }[event.key];
  if (!direction) return;
  event.preventDefault();
  scoreRows[direction[0]]?.[direction[1]]?.focus();
});

byId('copy').addEventListener('click', async () => {
  const citation = byId('bibtex');
  const status = byId('copy-status');
  try {
    await navigator.clipboard.writeText(citation.textContent);
    status.textContent = 'Citation copied.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(citation);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = 'Citation selected. Use your copy shortcut.';
  }
});

// Task gallery: scroll by a page of cards, open a card's clip in a dialog.
const track = document.querySelector('.tgallery');
const step = () => track.clientWidth * 0.8;
function pageTasks(direction) {
  selectTask(null);
  track.scrollBy({left: direction * step(), behavior: reducedMotion.matches ? 'instant' : 'smooth'});
}
document.querySelector('.tprev').onclick = () => pageTasks(-1);
document.querySelector('.tnext').onclick = () => pageTasks(1);
const modal = byId('task-modal'), modalVideo = byId('tm-video');
const autoButton = document.querySelector('.tauto');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let autoScroll = !reducedMotion.matches;
let galleryInView = false;
let galleryTimer;
let direction = 1;
let selectedTask = null;

function advanceTask() {
  if (modal.open || track.classList.contains('has-selection') || track.querySelector(':focus-visible')) return;
  const limit = track.scrollWidth - track.clientWidth;
  if (limit <= 1) return;
  if (track.scrollLeft >= limit - 2) direction = -1;
  if (track.scrollLeft <= 2) direction = 1;
  const cards = track.querySelector('.ttrack').children;
  const distance = cards[1].offsetLeft - cards[0].offsetLeft;
  track.scrollBy({left: direction * distance, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
}
function scheduleGallery() {
  clearInterval(galleryTimer);
  const running = autoScroll && !selectedTask;
  if (running && galleryInView && !document.hidden) galleryTimer = setInterval(advanceTask, 3000);
  autoButton.textContent = running ? 'Ⅱ' : '▸';
  autoButton.setAttribute('aria-label', (running ? 'Pause' : 'Resume') + ' automatic task scrolling');
}
autoButton.onclick = () => {
  autoScroll = selectedTask ? true : !autoScroll;
  selectTask(null);
};
new IntersectionObserver(([entry]) => {
  galleryInView = entry.isIntersecting;
  scheduleGallery();
}).observe(track);
for (const event of ['pointerdown', 'wheel', 'keydown']) {
  track.addEventListener(event, scheduleGallery, {passive: true});
}
document.addEventListener('visibilitychange', scheduleGallery);
reducedMotion.addEventListener('change', () => { autoScroll = !reducedMotion.matches; scheduleGallery(); });
// Keep the chapter rail in sync with the full replay.
const cine = byId('longrun-film');
const film = byId('longrun-video');
const filmHead = byId('longrun-head');
const filmChapters = [...cine.querySelectorAll('.cine-chapters button')];
const filmSegments = [...cine.querySelectorAll('.cine-track i')];
setupReplay(film, byId('longrun-speed'));
function showFilmTime(t) {
  const length = film.duration || 156.583;
  filmHead.style.left = (100 * Math.min(1, t / length)) + '%';
  const k = filmChapters.findLastIndex(b => t >= Number(b.dataset.t));
  filmChapters.forEach((b, i) => b.toggleAttribute('aria-current', i === k));
  filmSegments.forEach((s, i) => s.classList.toggle('on', i === k));
}
for (const button of filmChapters) {
  button.addEventListener('click', () => {
    film.currentTime = Number(button.dataset.t);
    playReplay(film);
  });
}
film.addEventListener('timeupdate', () => showFilmTime(film.currentTime));
film.addEventListener('seeked', () => showFilmTime(film.currentTime));
for (const card of document.querySelectorAll('[data-task-video], [data-demo-video]')) {
  card.addEventListener('click', () => {
    byId('tm-title').textContent = card.dataset.taskTitle;
    byId('tm-family').textContent = card.dataset.taskFamily;
    const isDemo = card.hasAttribute('data-demo-video');
    byId('tm-line').textContent = card.dataset.taskLine;
    modalVideo.loop = !isDemo;
    modalVideo.src = card.dataset.demoVideo || card.dataset.taskVideo;
    modal.showModal();
    modalVideo.play().catch(() => {});
  });
}
const closeModal = () => modal.close();
modal.querySelector('.tm-close').onclick = closeModal;
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
modal.addEventListener('close', () => {
  if (modal.open) return;
  modalVideo.pause();
  modalVideo.removeAttribute('src');
  modalVideo.load();
});

// Arrival stage: the section stays pinned for one extra screen of scrolling, and that scroll moves
// the slides sideways in step (linear), so reading down the page also reveals the second slide.
const stage = byId('arrival-evidence');
const slides = document.querySelector('.slides');
const slideEls = [...slides.children];
const dots = [...document.querySelectorAll('.dots button')];
const pin = stage.querySelector('.pin');
const stackedEvidence = matchMedia('(max-width: 830px), (max-height: 520px)');
// Keep the replay fully framed through the final third of the sticky section.
const slideTravel = () => Math.max(1, (stage.offsetHeight - pin.offsetHeight) * 2 / 3);
const stageTop = () => stage.getBoundingClientRect().top + scrollY - header.offsetHeight;
let shownSlide = 0;
let lastSlideScrollY = scrollY;
let approachingReplay = false;
function slideByScroll() {
  if (stackedEvidence.matches) {
    slides.style.removeProperty('transform');
    raceSpeed.parentElement.hidden = false;
    return;
  }
  if (scrollY !== lastSlideScrollY) approachingReplay = scrollY > lastSlideScrollY;
  lastSlideScrollY = scrollY;
  const p = Math.min(1, Math.max(0, (scrollY - stageTop()) / slideTravel()));
  const x = p * (slideEls.length - 1);
  slides.style.transform = `translateX(${-x * 100}vw)`;
  const k = Math.round(x);
  raceSpeed.parentElement.hidden = k !== 1;
  if (k !== shownSlide || !dots[k].hasAttribute('aria-current')) { shownSlide = k; dots.forEach((d, i) => d.toggleAttribute('aria-current', i === k)); }
  dots.forEach((d, i) => d.style.setProperty('--fill', i === k ? '100%' : '0%'));
}
const goSlide = k => scrollTo({top: stageTop() + Math.ceil(Math.max(0, Math.min(slideEls.length - 1, k)) / (slideEls.length - 1) * slideTravel()), behavior: reducedMotion.matches ? 'instant' : 'smooth'});
document.addEventListener('scrollend', () => {
  if (stackedEvidence.matches) return;
  const remaining = stageTop() + slideTravel() - scrollY;
  if (approachingReplay && remaining > 1 && remaining < slideTravel() * 0.1) {
    goSlide(slideEls.length - 1);
  }
});
dots.forEach((d, k) => d.onclick = () => goSlide(k));
document.querySelector('.sprev').onclick = () => goSlide(shownSlide - 1);
document.querySelector('.snext').onclick = () => goSlide(shownSlide + 1);
addEventListener('scroll', slideByScroll, {passive: true});
addEventListener('resize', slideByScroll);
slideByScroll();

// Hover previews a task; activating its name keeps the corresponding card in view.
const taskChoices = [...document.querySelectorAll('.sub')];
function highlightTask(choice) {
  track.classList.toggle('has-selection', Boolean(choice));
  for (const sub of taskChoices) {
    const card = byId('card-' + sub.dataset.sub);
    sub.classList.toggle('lit', sub === choice);
    card.classList.toggle('lit', sub === choice);
    if (sub === choice) {
      const offset = card.getBoundingClientRect().left - track.getBoundingClientRect().left;
      track.scrollTo({left: track.scrollLeft + offset - (track.clientWidth - card.offsetWidth) / 2,
        behavior: reducedMotion.matches ? 'instant' : 'smooth'});
    }
  }
}
function selectTask(choice) {
  if (selectedTask) selectedTask.removeAttribute('aria-current');
  selectedTask = choice;
  if (choice) choice.setAttribute('aria-current', 'true');
  highlightTask(choice);
  scheduleGallery();
}
for (const sub of taskChoices) {
  sub.setAttribute('aria-controls', 'card-' + sub.dataset.sub);
  sub.addEventListener('mouseenter', () => { if (!selectedTask) highlightTask(sub); });
  sub.addEventListener('mouseleave', () => { if (!selectedTask) highlightTask(null); });
  sub.addEventListener('click', () => selectTask(sub === selectedTask ? null : sub));
}

// Scene wall: hover plays a small orbit preview; click opens a two-slide modal (orbit, then first-person walk).
const sceneButtons = [...document.querySelectorAll('.wall button')];
for (const [index, btn] of sceneButtons.entries()) {
  let v;
  btn.addEventListener('mouseenter', () => {
    v = document.createElement('video');
    Object.assign(v, {muted: true, playsInline: true, loop: true, src: btn.dataset.prev});
    btn.prepend(v); v.play().catch(() => {});
  });
  btn.addEventListener('mouseleave', () => { if (v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); v = null; } });
  btn.addEventListener('click', () => openScene(index));
}
const sceneModal = byId('scene-modal');
const smVideos = [...sceneModal.querySelectorAll('.sm-slide video')];
const smDots = [...sceneModal.querySelectorAll('.sm-dots button')];
let smIndex = 0, smCount = 2;
let sceneIndex = 0;
function previewFirstPerson() {
  if (sceneModal.open && smVideos[0].currentTime >= 2) smGo(1);
}
function smGo(i) {
  smVideos[0].removeEventListener('timeupdate', previewFirstPerson);
  smIndex = Math.max(0, Math.min(smCount - 1, i));
  smVideos.forEach((v, k) => { if (k === smIndex) { v.currentTime = 0; v.play().catch(() => {}); } else v.pause(); });
  smDots.forEach((d, k) => d.classList.toggle('on', k === smIndex));
  sceneModal.classList.toggle('at-start', smIndex === 0);
  sceneModal.classList.toggle('at-end', smIndex === smCount - 1);
}
function openScene(index) {
  sceneIndex = (index + sceneButtons.length) % sceneButtons.length;
  const btn = sceneButtons[sceneIndex];
  smDown = null;
  smWheel = 0;
  smLock = 0;
  byId('sm-position').textContent = `Scene ${sceneIndex + 1} / ${sceneButtons.length}`;
  byId('sm-title').textContent = btn.dataset.name;
  byId('sm-cat').textContent = btn.dataset.cat;
  smCount = btn.dataset.tour ? 2 : 1;
  sceneModal.classList.toggle('single', smCount === 1);
  smVideos[0].poster = btn.querySelector('img').src;
  smVideos[0].src = btn.dataset.orbit;
  if (smCount === 2) { smVideos[1].src = btn.dataset.tour; smVideos[1].preload = 'auto'; } else smVideos[1].removeAttribute('src');
  smGo(0);
  // Finish the previous view's fade before displaying the new orbit.
  smVideos[1].parentElement.getAnimations().forEach(animation => animation.finish());
  if (!sceneModal.open) sceneModal.showModal();
  if (smCount === 2) smVideos[0].addEventListener('timeupdate', previewFirstPerson);
}
byId('sm-previous').onclick = () => openScene(sceneIndex - 1);
byId('sm-next').onclick = () => openScene(sceneIndex + 1);
sceneModal.querySelector('.sm-arrow.prev').onclick = () => smGo(smIndex - 1);
sceneModal.querySelector('.sm-arrow.next').onclick = () => smGo(smIndex + 1);
smDots.forEach((d, k) => { d.onclick = () => smGo(k); });
sceneModal.addEventListener('keydown', e => {
  if (e.key === 'ArrowUp') openScene(sceneIndex - 1);
  else if (e.key === 'ArrowDown') openScene(sceneIndex + 1);
  else if (e.key === 'ArrowRight') smGo(smIndex + 1);
  else if (e.key === 'ArrowLeft') smGo(smIndex - 1);
  else return;
  e.preventDefault();
});
// Trackpad two-finger swipe and mouse drag both turn the slide.
let smWheel = 0, smLock = 0;
sceneModal.addEventListener('wheel', e => {
  if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
  e.preventDefault(); if (Date.now() < smLock) return;
  smWheel += e.deltaX;
  if (Math.abs(smWheel) > 60) { smGo(smIndex + Math.sign(smWheel)); smWheel = 0; smLock = Date.now() + 700; }
}, {passive: false});
let smDown = null;
const smView = sceneModal.querySelector('.sm-view');
smView.addEventListener('pointerdown', e => { if (!e.target.closest('button')) smDown = e.clientX; });
window.addEventListener('pointerup', e => { if (smDown === null) return; const dx = e.clientX - smDown; smDown = null; if (Math.abs(dx) > 50) smGo(smIndex - Math.sign(dx)); });
sceneModal.querySelector('.tm-close').onclick = () => sceneModal.close();
sceneModal.addEventListener('click', e => { if (e.target === sceneModal) sceneModal.close(); });
sceneModal.addEventListener('close', () => {
  if (sceneModal.open) return;
  smVideos[0].removeEventListener('timeupdate', previewFirstPerson);
  for (const v of smVideos) { v.pause(); v.removeAttribute('src'); v.load(); }
});
// What-comes-next cards: click to view the full illustration.
const imgModal = byId('img-modal'), imgFull = byId('im-img');
for (const b of document.querySelectorAll('.next-zoom')) {
  b.addEventListener('click', () => {
    imgFull.src = b.dataset.full;
    imgFull.alt = b.querySelector('img').alt;
    imgModal.showModal();
  });
}
imgModal.querySelector('.tm-close').onclick = () => imgModal.close();
imgModal.addEventListener('click', e => { if (e.target === imgModal || e.target === imgFull) imgModal.close(); });
