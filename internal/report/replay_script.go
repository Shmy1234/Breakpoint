package report

const replayScript = `
  const initializeReplay = () => {
    const scene = document.getElementById('replay-scene');
    if (!scene) return;
    const frames = Array.from(scene.querySelectorAll('[data-replay-frame]'));
    const frame = document.getElementById('replay-frame');
    const fill = document.getElementById('replay-fill');
    const play = document.getElementById('replay-play');
    const step = document.getElementById('replay-step');
    const reset = document.getElementById('replay-reset');
    const seek = document.getElementById('replay-seek');
    const status = document.getElementById('replay-status');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0;
    let timer = null;
    let animation = null;
    let visible = false;

    const stopAnimation = () => { animation?.cancel(); animation = null; };
    const scaleAt = position => 'scaleX(' + frames[position].dataset.orders / frames[0].dataset.orders + ')';
    const show = (position, animate = false) => {
      const previous = scaleAt(index);
      index = position;
      const current = scaleAt(index);
      stopAnimation();
      fill.style.transform = current;
      if (animate && fill.animate && previous !== current) {
        animation = fill.animate([{ transform: previous }, { transform: current }], {
          duration: 300, easing: 'cubic-bezier(0.77, 0, 0.175, 1)',
        });
      }
      const description = frames[index].textContent.trim();
      frame.textContent = description;
      seek.value = String(index + 1);
      seek.setAttribute('aria-valuetext', (index + 1) + ' of ' + frames.length + ', ' + description);
      step.setAttribute('aria-disabled', String(index === frames.length - 1));
    };

    const pause = message => {
      if (timer === null) return;
      window.clearTimeout(timer);
      timer = null;
      stopAnimation();
      play.textContent = 'Play';
      status.textContent = message;
    };

    const available = () => visible && !document.hidden && !motion.matches && frames.length > 1;
    const sync = () => {
      if (motion.matches && document.activeElement === play) seek.focus();
      play.hidden = motion.matches || frames.length < 2 || !window.IntersectionObserver;
      play.setAttribute('aria-disabled', String(!available()));
      if (!available()) pause('Replay paused.');
    };

    const advance = () => {
      if (!available()) { pause('Replay paused.'); return; }
      if (index === frames.length - 1) { pause('Replay complete.'); return; }
      show(index + 1, true);
      timer = window.setTimeout(advance, 1000);
    };

    play.addEventListener('click', () => {
      if (timer !== null) { pause('Replay paused.'); return; }
      if (!available()) return;
      if (index === frames.length - 1) show(0);
      play.textContent = 'Pause';
      status.textContent = 'Replay playing.';
      timer = window.setTimeout(advance, 1000);
    });

    const goTo = position => {
      pause('');
      show(position);
      status.textContent = seek.getAttribute('aria-valuetext');
    };
    step.addEventListener('click', () => {
      if (index < frames.length - 1) goTo(index + 1);
    });
    reset.addEventListener('click', () => goTo(0));
    seek.addEventListener('input', () => goTo(Number(seek.value) - 1));
    seek.disabled = frames.length < 2;
    if (window.IntersectionObserver) {
      new window.IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio > 0;
        sync();
      }).observe(frame);
    }
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pagehide', () => pause('Replay paused.'));
    show(0);
    sync();
  };
`
