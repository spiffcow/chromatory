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
    video.parentElement.after(link);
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
  video.parentElement.after(button);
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
    const openLink = trailer.parentElement.nextElementSibling;
    if (openLink?.matches('a.video-expand')) openLink.href = trailer.src;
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
