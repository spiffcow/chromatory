// Preserve incoming links to the former homepage video library.
const movedAnchors = {
  '#tutorials': 'tutorials.html',
  '#painting-tutorial': 'tutorials.html#painting-tutorial',
  '#trailers': 'tutorials.html#trailers',
};
if (!location.pathname.endsWith('/tutorials.html') && Object.hasOwn(movedAnchors, location.hash)) {
  location.replace(movedAnchors[location.hash]);
}
document.getElementById('yr').textContent = new Date().getFullYear();

// Give visitors who prefer less motion manual controls for the feature loops.
const loops = document.querySelectorAll('video[data-loop]');
if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
  loops.forEach(video => { video.controls = true; });
} else {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.play().catch(() => {});
      } else {
        entry.target.pause();
      }
    }
  }, { threshold: 0.25 });
  loops.forEach(video => observer.observe(video));
}

const lessonsAndTrailer = document.querySelectorAll('video[controls]:not([data-loop])');
function playVideo(video) {
  video.parentElement.querySelector('.play')?.remove();
  video.controls = true;
  video.play().catch(() => {});
}

// The title comes right under its picture, so a lesson's button stands at the end of the title's row of facts.
function below(video) {
  const row = document.createElement('p');
  row.className = 'video-row';
  const by = video.closest('.lesson')?.querySelector('.by');
  if (by) by.after(row); else video.parentElement.after(row);
  return row;
}

function showOpenVideo(video, button) {
  const link = document.createElement('a');
  link.className = 'video-expand';
  link.href = video.src;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = 'Open video';
  if (button) {
    button.replaceWith(link);
    link.focus();
  } else {
    below(video).append(link);
  }
}

function addFullscreenControl(video) {
  if (!document.fullscreenEnabled || !video.requestFullscreen) {
    showOpenVideo(video);
    return;
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'video-expand';
  button.textContent = 'Full screen';
  button.addEventListener('click', () => {
    video.requestFullscreen().catch(() => showOpenVideo(video, button));
    playVideo(video);
  });
  below(video).append(button);
}

// Keep the poster visible until playback is requested.
for (const video of lessonsAndTrailer) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'play';
  button.setAttribute('aria-label', 'Play. ' + video.getAttribute('aria-label'));
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5v17l14-8.5z"/></svg>';
  button.addEventListener('click', () => playVideo(video));
  video.parentElement.appendChild(button);
  video.controls = false;
  addFullscreenControl(video);
  video.addEventListener('play', () => {
    for (const other of lessonsAndTrailer) {
      if (other !== video) other.pause();
    }
  });
}

const trailer = document.getElementById('film');
if (trailer) {
  const choices = document.querySelectorAll('[data-film]');
  function selectTrailer(choice) {
    for (const button of choices) {
      button.setAttribute('aria-pressed', String(button === choice));
    }
    const asset = 'assets/' + choice.dataset.film;
    trailer.poster = asset + '.jpg';
    trailer.src = asset + '.mp4';
    const openLink = trailer.parentElement.nextElementSibling?.querySelector('a.video-expand');
    if (openLink) openLink.href = trailer.src;
    const label = 'Trailer: ' + choice.firstChild.textContent.trim();
    trailer.setAttribute('aria-label', label);
    trailer.parentElement.querySelector('.play')?.setAttribute('aria-label', 'Play. ' + label);
  }

  for (const choice of choices) {
    choice.addEventListener('click', () => {
      selectTrailer(choice);
      playVideo(trailer);
    });
  }
  if (location.hash === '#phone-demo') selectTrailer(document.getElementById('phone-demo'));
}

// Two pictures of one view: lit on one side of the divider and as paint by numbers on the other.
const split = document.querySelector('.split');
if (split) {
  const range = split.querySelector('input');
  const place = value => split.style.setProperty('--at', value + '%');
  const start = Number(range.value);
  range.addEventListener('input', () => place(Number(range.value)));
  place(start);
  // Once, when it comes into view: the numbers are drawn over the lit model.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    let from = null, stopped = false;
    range.addEventListener('pointerdown', () => { stopped = true; }, { once: true });
    range.addEventListener('keydown', () => { stopped = true; }, { once: true });
    const sweep = now => {
      if (stopped) return;
      from ??= now;
      const t = Math.min(1, (now - from) / 1400), eased = 1 - Math.pow(1 - t, 3);
      place(start * eased);
      if (t < 1) requestAnimationFrame(sweep);
    };
    const seen = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      seen.disconnect();
      if (stopped) return;
      place(0);
      Promise.all([...split.querySelectorAll('img')].map(img => img.decode().catch(() => {}))).then(() => requestAnimationFrame(sweep));
    }, { threshold: 0.5 });
    seen.observe(split);
  }
}

// A guide: the list of guides is folded on a small screen, and the section being read is marked on the right.
const guideList = document.querySelector('.guide-list');
if (guideList) {
  const small = matchMedia('(max-width: 900px)');
  const fold = () => { guideList.open = !small.matches; };
  small.addEventListener('change', fold);
  fold();
  guideList.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  const marks = new Map([...document.querySelectorAll('.guide-toc a')].map(a => [a.hash.slice(1), a]));
  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting || !marks.has(e.target.id)) continue;
        marks.forEach(a => a.removeAttribute('aria-current'));
        marks.get(e.target.id).setAttribute('aria-current', 'true');
      }
    }, { rootMargin: '-15% 0px -75% 0px' });
    document.querySelectorAll('.guide section[id]').forEach(s => seen.observe(s));
  }
}

// The pictures of a guide, and of the re-Support page, are of a whole window, so one that is shown much smaller than it is opens at a readable size.
const shots = document.querySelectorAll('.guide figure img, .shots figure img');
if (shots.length && 'HTMLDialogElement' in window) {
  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.innerHTML = '<div class="viewer-pan" tabindex="0"></div><button type="button" class="viewer-close" autofocus>Close</button>';
  const pan = viewer.firstChild;
  viewer.addEventListener('click', event => { if (event.target.tagName !== 'IMG') viewer.close(); });
  document.body.append(viewer);

  const open = shot => {
    const picture = new Image(shot.naturalWidth, shot.naturalHeight);
    picture.src = shot.src;
    picture.alt = shot.alt;
    const { clientWidth: across, clientHeight: down } = document.documentElement;
    const fits = Math.min(across / shot.naturalWidth, (down - 84) / shot.naturalHeight);
    // On a phone it fills the height and you drag it sideways. It is never drawn larger than it is.
    const size = Math.min(1, across < 760 ? Math.max(across / shot.naturalWidth, (down - 84) / shot.naturalHeight) : fits);
    picture.width = Math.round(shot.naturalWidth * size);
    picture.height = Math.round(shot.naturalHeight * size);
    pan.replaceChildren(picture);
    viewer.setAttribute('aria-label', 'Picture: ' + shot.alt);
    viewer.showModal();
    pan.scrollTo(0, 0);
  };
  const offer = shot => {
    if (shot.closest('.enlarge,a') || shot.naturalWidth < shot.clientWidth * 1.25) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'enlarge';
    button.title = 'Enlarge';
    shot.replaceWith(button);
    button.append(shot);
    button.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M11 2h5v5M16 2l-6 6M7 16H2v-5M2 16l6-6"/></svg>');
    button.addEventListener('click', () => open(shot));
  };
  for (const shot of shots) {
    if (shot.complete && shot.naturalWidth) offer(shot);
    else shot.addEventListener('load', () => offer(shot), { once: true });
  }
}

// A table that is wider than the screen says that it moves.
for (const table of document.querySelectorAll('table.numbers')) {
  if (table.scrollWidth <= table.clientWidth + 1) continue;
  const hint = document.createElement('p');
  hint.className = 'table-hint';
  hint.textContent = 'Swipe the table sideways to see the rest.';
  table.before(hint);
  table.tabIndex = 0;
}
