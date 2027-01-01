// Shared by the single-canvas simulators. On a phone the canvas is only part of
// its container, and the drawing code listens for mouse events only.
window.SimStage = (() => {
  const phone = window.matchMedia('(max-width: 768px)');
  const isPhone = () => phone.matches;
  const height = canvas => isPhone() ? canvas.clientHeight : canvas.parentElement.clientHeight;

  // Mobile browsers fire "resize" whenever the address bar hides. Redrawing then
  // would wipe the picture, so only a real change of the canvas size counts.
  function onResize(canvas, callback) {
    touchAsMouse(canvas);
    let last = window.innerWidth + 'x' + canvas.clientHeight;
    window.addEventListener('resize', () => {
      const next = window.innerWidth + 'x' + canvas.clientHeight;
      if (isPhone() && next === last) return;
      last = next;
      callback();
    });
  }

  function touchAsMouse(canvas) {
    const send = (type, touch, buttons) => canvas.dispatchEvent(new MouseEvent(type, {
      bubbles: true, cancelable: true, view: window, clientX: touch.clientX, clientY: touch.clientY, button: 0, buttons
    }));
    const spread = touches => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
    let pinch = 0;

    canvas.addEventListener('touchstart', event => {
      event.preventDefault();
      if (event.touches.length === 1) {
        send('mousemove', event.touches[0], 0);
        send('mousedown', event.touches[0], 1);
      } else if (event.touches.length === 2) pinch = spread(event.touches);
    }, { passive: false });

    canvas.addEventListener('touchmove', event => {
      event.preventDefault();
      if (event.touches.length === 1 && !pinch) return void send('mousemove', event.touches[0], 1);
      if (event.touches.length !== 2) return;
      const now = spread(event.touches);
      if (Math.abs(now / pinch - 1) < .08) return;
      canvas.dispatchEvent(new WheelEvent('wheel', {
        bubbles: true, cancelable: true, deltaY: now > pinch ? -100 : 100,
        clientX: (event.touches[0].clientX + event.touches[1].clientX) / 2,
        clientY: (event.touches[0].clientY + event.touches[1].clientY) / 2
      }));
      pinch = now;
    }, { passive: false });

    const end = event => {
      event.preventDefault();
      if (event.touches.length) return;
      pinch = 0;
      send('mouseup', event.changedTouches[0], 0);
    };
    canvas.addEventListener('touchend', end, { passive: false });
    canvas.addEventListener('touchcancel', end, { passive: false });
  }

  return { isPhone, height, onResize };
})();
