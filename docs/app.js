'use strict';
const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(hover: none)');
const player = $('#player');
const clip = $('video', player);
const figureView = $('#figureView');
const hero = $('#heroVideo');
const comparison = $('#triptych');
const icon = (button, id) => $('use', button).setAttribute('href', '#' + id);
const play = video => video.play().catch(() => {});
const inDialog = () => player.open || figureView.open;
const timestamp = s => [Math.floor(s / 60), Math.floor(s % 60)].map(n => String(n).padStart(2, '0')).join(':');
function select(group, active) {
  all('button', group).forEach(button => button.setAttribute('aria-pressed', button === active));
}

// Section navigation
const menu = $('nav');
const hamburger = $('#hamburger');
function openMenu(value) {
  menu.classList.toggle('open', value);
  hamburger.setAttribute('aria-expanded', value);
  icon(hamburger, value ? 'close' : 'menu');
}
hamburger.onclick = () => openMenu(!menu.classList.contains('open'));
document.addEventListener('click', event => {
  if (!hamburger.contains(event.target)) openMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) { openMenu(false); hamburger.focus(); }
});
const links = all('a',menu);
const sections = links.map(a => $(a.hash));
function indicateSection(){
  let index = 0;
  sections.forEach((section, i) => { if (section.getBoundingClientRect().top <= 130) index = i; });
  if (window.innerHeight + window.scrollY > document.documentElement.scrollHeight - 5) index = sections.length - 1;
  links.forEach((a,i) => {
    if (index === i) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',indicateSection,{passive:true});
indicateSection();

// Pause out-of-view media, preserving the visitor's own play/pause choice.
const states = new Map();
function resumeVisible() {
  for (const [video,state] of states) {
    if (state.inView && state.wantsPlay && !document.hidden && !inDialog()) play(video);
    else video.pause();
  }
}
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    states.get(entry.target === $('.compareBox') ? comparison : hero).inView = entry.isIntersecting;
  });
  resumeVisible();
},{threshold:0.12});
motion.addEventListener('change', () => {
  for(const state of states.values()) state.wantsPlay = !motion.matches;
  resumeVisible();
});
document.addEventListener('visibilitychange',resumeVisible);

function rateControls(video, button){
  function reflect(){
    const half = video.playbackRate === 0.5;
    button.setAttribute('aria-pressed', half);
    button.textContent = half ? '0.5×' : '1×';
    button.title = half ? 'Normal speed' : 'Half speed';
  }
  button.onclick = () => { video.playbackRate = video.playbackRate === 0.5 ? 1 : 0.5; };
  video.addEventListener('ratechange',reflect);
  reflect();
}
for (const controls of all('[data-controls]')) {
  const video = document.getElementById(controls.dataset.controls);
  const state = {inView:false,wantsPlay:!motion.matches};
  states.set(video,state);
  const btn = $('.toggle',controls);
  const range = $('.scrub',controls);
  const time = $('output',controls);
  const label = video === hero ? 'motion sequence' : 'comparison';
  function updateButton() {
    icon(btn, video.paused ? 'play' : 'pause');
    btn.setAttribute('aria-label',(video.paused ? 'Play ' : 'Pause ') + label);
  }
  function updateTime() {
    if (Number.isFinite(video.duration)) range.max = video.duration;
    range.value = video.currentTime;
    time.textContent = timestamp(video.currentTime);
    range.setAttribute('aria-valuetext',timestamp(video.currentTime));
    range.style.setProperty('--progress', (100 * video.currentTime / range.max) + '%');
  }
  btn.onclick = () => {
    state.wantsPlay = video.paused;
    if (state.wantsPlay) play(video);
    else video.pause();
  };
  video.onclick = btn.onclick;
  video.addEventListener('play',updateButton);
  video.addEventListener('pause',updateButton);
  video.addEventListener('timeupdate',updateTime);
  video.addEventListener('loadedmetadata',updateTime);
  range.oninput = () => { video.currentTime = Number(range.value); updateTime(); };
  if (video === comparison) rateControls(video,$('.speed',controls));
  observer.observe(video === hero ? $('.stage') : $('.compareBox'));
}
$('.enlarge').onclick = () => {
  if (hero.requestFullscreen && document.fullscreenEnabled) hero.requestFullscreen().catch(() => openVideo('hero',hero.currentTime));
  else if (hero.webkitEnterFullscreen) hero.webkitEnterFullscreen();
  else openVideo('hero',hero.currentTime);
};
document.addEventListener('fullscreenchange', () => {
  hero.controls = document.fullscreenElement === hero;
  if (!hero.controls) states.get(hero).wantsPlay = !hero.paused;
});

// Each card has a poster. Its preview is fetched only on intent.
const reels = $('.reels');
const cards = all('.reel',reels);
const stepWidth = () => cards[1].offsetLeft - cards[0].offsetLeft;
function updateCount(){
  const start = Math.round(reels.scrollLeft / stepWidth()) + 1;
  const end = Math.min(cards.length, start + Math.round(reels.clientWidth / stepWidth()) - 1);
  $('.count').firstChild.textContent = [start, end].map(n => String(n).padStart(2,'0')).join('–') + ' ';
}
function moveReels(direction){
  const max = reels.scrollWidth - reels.clientWidth;
  const next = reels.scrollLeft + stepWidth()*direction;
  const left = next > max + 5 ? 0 : next < -5 ? max : Math.min(next,max);
  reels.scrollTo({left,behavior:motion.matches ? 'instant' : 'smooth'});
}
$('.next').onclick = () => moveReels(1);
$('.back').onclick = () => moveReels(-1);
reels.addEventListener('scroll', updateCount, {passive:true});
window.addEventListener('resize',updateCount);
updateCount();
function stopPreview(card){
  $('video',card)?.pause();
  card.classList.remove('previewing');
}
cards.forEach(card => {
  const thumb = $('.thumb',card);
  thumb.insertAdjacentHTML('beforeend','<span class="playBadge"><svg aria-hidden="true"><use href="#play"/></svg></span>');
  let timer;
  card.addEventListener('mouseenter', () => {
    if(touch.matches || motion.matches || inDialog()) return;
    timer = setTimeout(() => {
      if (inDialog() || !card.matches(':hover')) return;
      let preview = $('video',card);
      if (!preview) {
        preview = document.createElement('video');
        preview.muted = true;
        preview.playsInline = true;
        preview.loop = true;
        preview.src = card.href;
        preview.setAttribute('aria-hidden','true');
        preview.onplaying = () => {
          if (card.matches(':hover') && !inDialog()) card.classList.add('previewing');
          else stopPreview(card);
        };
        thumb.prepend(preview);
      }
      play(preview);
    },180);
  });
  card.addEventListener('mouseleave',() => { clearTimeout(timer);stopPreview(card); });
});

// Full demo, including the original film's chapter boundaries.
const chapters = $('.chapters');
const chapterButtons = all('button',chapters);
function openVideo(id,seek = 0){
  const source = cards.find(a => a.dataset.watch === id);
  const demo = id === 'demo';
  cards.forEach(stopPreview);
  $('#clipName').textContent = source ? $('strong',source).textContent : demo ? 'CoSTA4D · Full demo' : 'CoSTA4D · Motion sequence';
  $('.dialogBottom span').textContent = source ? source.lastElementChild.textContent : demo ? 'Full HD · 2 min 19 sec' : 'Five time offsets';
  chapters.hidden = !demo;
  player.classList.toggle('portrait',!!source && !$('.wide',source));
  clip.poster = 'media/' + id + '.webp';
  clip.src = 'media/' + id + '.mp4';
  clip.loop = !demo;
  clip.playbackRate = 1;
  if (seek) clip.currentTime = seek;
  $('.dialogBottom a').href = clip.src;
  player.showModal();
  resumeVisible();
  play(clip);
}
all('[data-watch]').forEach(a => a.onclick = event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openVideo(a.dataset.watch,Number(a.dataset.seek || 0));
});
clip.ontimeupdate = () => {
  if(chapters.hidden) return;
  chapterButtons.forEach((button,i) => {
    button.classList.toggle('current',clip.currentTime >= Number(button.dataset.start) && (!chapterButtons[i+1] || clip.currentTime < Number(chapterButtons[i+1].dataset.start)));
  });
};
chapterButtons.forEach(button => button.onclick = () => { clip.currentTime = Number(button.dataset.start); play(clip); });
rateControls(clip,$('.speed',player));
for (const dialog of [player,figureView]){
  $('.dismiss',dialog).onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if(event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if(event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.onclose = () => {
    if(dialog === player){
      clip.pause();
      clip.removeAttribute('src');
      clip.removeAttribute('poster');
      clip.load();
    }
    resumeVisible();
  };
}

// Each panel comes from the same video frame. No independent playback clocks.
const wipe = $('.wipe');
const divider = $('input',wipe);
const canvas = $('canvas',wipe);
const ctx = canvas.getContext('2d',{alpha:false});
// Horizontal foreground centers sampled at 5 Hz on the right panel.
// Use the same offset and magnification for every method at a given time.
const centers = [387,390,393,395,395,391,386,384,384,383,371,350,332,323,328,353,381,392,389,384,379,369,351,328,307,295,288,278,264,254,250,254,262,271,281,291,298,302,305,308,311,315,318,319,324,337,352,364,374,384,394,402,405,406,407,412,417,416,406,395,393,399,404,405,405,405,405,405,406,406,406,406,406,406,409,417,425,430,431,429,426,426,426,425,418,404,384,363,343,330,325,327,331,335,338,339,340,344,354,368,381,388,391,395,398,395,386,378,379,384,387,389,389,389,389,389,388,388,388];
const details = all('.detail');
const detailContexts = details.map(item => $('canvas',item).getContext('2d'));
const showDetails = matchMedia('(min-width: 901px)');
showDetails.addEventListener('change', () => paint());
let baseline = 0, scheduled = false;
const still = new Image();
still.onload = paint;
still.src = comparison.poster;
function paint(){
  if (wipe.hidden) return;
  const source = comparison.readyState >= 2 ? comparison : still;
  if (source === still && !still.naturalWidth) return;
  const x = Math.round(canvas.width * divider.valueAsNumber / 100);
  // Panel centers in the 1908px crop are 346, 954 and 1562px.
  const frameIndex = Math.min(centers.length - 1, (source === still ? 2.1 : comparison.currentTime) * 5);
  const k = Math.floor(frameIndex);
  const center = Math.round(centers[k] + (frameIndex - k) * ((centers[k+1] ?? centers[k]) - centers[k]));
  const left = 42 + 608 * baseline;
  function drawPanel(offset,start,end) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(start,0,end-start,736);
    ctx.clip();
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,608,736);
    ctx.drawImage(source,offset+4,0,600,736,308-center,0,600,736);
    ctx.restore();
  }
  drawPanel(left,0,x);
  drawPanel(1258,x,608);
  if (showDetails.matches) {
    [left,1258].forEach((offset,i) => {
      detailContexts[i].drawImage(source,offset+center-116,188,232,232,0,0,232,232);
    });
  }
}
function schedulePaint(){
  if (scheduled || wipe.hidden || comparison.paused) return;
  scheduled = true;
  const next = () => { scheduled = false; paint(); schedulePaint(); };
  if (comparison.requestVideoFrameCallback) comparison.requestVideoFrameCallback(next);
  else requestAnimationFrame(next);
}
['seeked','loadeddata','pause'].forEach(type => comparison.addEventListener(type,paint));
comparison.addEventListener('play',schedulePaint);
divider.oninput = () => { wipe.style.setProperty('--pos',divider.value + '%'); paint(); };
all('#baseline button').forEach(button => button.onclick = () => {
  select($('#baseline'),button);
  baseline = Number(button.dataset.source);
  $('strong', details[0]).textContent = button.textContent;
  paint();
});
all('#layout button').forEach(button => button.onclick = () => {
  const sliding = button.dataset.mode === 'wipe';
  select($('#layout'),button);
  $('.compareBox').classList.toggle('sliding',sliding);
  $('.gridLabels').hidden = sliding;
  details.forEach(item => { item.hidden = !sliding; });
  $('.wipeLabels').hidden = wipe.hidden = !sliding;
  $('#compareHint').textContent = sliding
    ? 'Choose a baseline and drag the divider. The CoSTA4D rendering is on the right.'
    : 'Follow the folds of the dress as the camera orbits. All three methods share a single timeline.';
  if (sliding && comparison.readyState < 2) comparison.preload = 'auto';
  paint();schedulePaint();
});

// Paper figures
const titles = {
  pipeline:'CoSTA4D reconstruction pipeline', camera:'Camera estimation over time',
  propagation:'Effect of Gaussian propagation', dna:'Novel views on DNA-Rendering', capture:'Novel views on self-captured sequences'
};
const diagram = $('.diagram');
all('[data-step]').forEach(btn => btn.onclick = () => {
  select($('.steps'),btn);
  const id = btn.dataset.step;
  diagram.dataset.figure = id;
  $('img',diagram).src = 'figures/preview/' + id + '.webp';
  $('img',diagram).alt = titles[id];
});
const frame = $('.figScroll');
const figureImage = $('img',frame);
function zoom(full) {
  frame.classList.toggle('full', full);
  $('.zoom').textContent = full ? 'Fit image' : 'Zoom in';
  frame.scrollLeft = frame.scrollTop = 0;
}
$('.zoom').onclick = figureImage.onclick = () => zoom(!frame.classList.contains('full'));
all('[data-figure]').forEach(btn => btn.onclick = () => {
  const id = btn.dataset.figure;
  $('#figName').textContent = figureImage.alt = titles[id];
  const preview = $('img',btn).src;
  figureImage.src = preview;
  figureView.showModal();
  zoom(false);resumeVisible();
  // Keep the preview visible until the matching lossless figure is ready.
  const full = new Image();
  full.onload = () => {
    if (figureView.open && figureImage.src === preview) figureImage.src = full.src;
  };
  full.src = 'figures/' + id + '.webp?v=figures2';
});

// Matched, calibration-free settings from the main paper and appendix.
// Column order is PSNR, SSIM, LPIPS, tOF, tLP × 100 in every dataset.
const scores = [
  ['30 unseen subjects, evaluated across all timestamps. Higher PSNR and SSIM are better. Lower LPIPS, tOF and tLP are better.',
   'AnySplat 24.8063 0.9654 0.0505 2.9902 0.3489',
   'HiReFF 26.6225 0.9688 0.0422 3.1570 0.2278',
   'Forge4D 28.8507 0.9721 0.0392 3.2886 0.2192',
   'CoSTA4D 31.3429 0.9781 0.0289 1.7954 0.1405'],
  ['Two self-captured dance sequences, evaluated without fine-tuning or test-time optimization.',
   'AnySplat 28.7384 0.9736 0.0529 1.0663 0.6619',
   'HiReFF 28.3025 0.9697 0.0618 1.2153 0.5140',
   'Forge4D 27.9093 0.9739 0.0359 1.5666 0.3063',
   'CoSTA4D 30.1472 0.9742 0.0351 0.6637 0.2795'],
  ['Cross-dataset evaluation on ZJU-MoCap without adaptation.',
   'AnySplat 26.2705 0.9667 0.0320 2.3312 0.4714',
   'HiReFF 23.0948 0.9631 0.0330 1.9044 0.3319',
   'Forge4D 23.1048 0.9506 0.0543 1.7375 0.4764',
   'CoSTA4D 27.8002 0.9743 0.0231 1.0460 0.1467'],
  ['The target viewpoint moves while the person moves. Both methods use the same four fixed input views.',
   'Forge4D 23.930 0.94221 0.05871 0.7358 0.5738',
   'CoSTA4D 25.806 0.96081 0.03150 0.4674 0.1630']
];
const datasets = all('#dataset button');
function showDataset(index){
  select($('#dataset'),datasets[index]);
  const [note,...rows] = scores[index];
  $('#resultNote').textContent = note;
  const entries = rows.map(row => row.split(' '));
  const labels = ['PSNR ↑','SSIM ↑','LPIPS ↓','tOF ↓','tLP × 100 ↓'];
  $('.smallMetrics').innerHTML = '<thead><tr><th scope="col">Metric</th>' +
    entries.map(row => '<th scope="col">' + row[0] + '</th>').join('') + '</tr></thead><tbody>' +
    labels.map((label,i) => '<tr><th scope="row">' + label + '</th>' +
      entries.map(row => '<td>' + row[i+1] + '</td>').join('') + '</tr>').join('') + '</tbody>';
  $('.tableWrap table:first-child tbody').innerHTML = rows.map(row => {
    const [name,...cells] = row.split(' ');
    return '<tr><th scope="row">' + name + '</th><td>' + cells.join('</td><td>') + '</td></tr>';
  }).join('');
}
datasets.forEach((button,i) => button.onclick = () => showDataset(i));
showDataset(0);
