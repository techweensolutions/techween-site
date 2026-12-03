document.getElementById('year').textContent = new Date().getFullYear();

// Subtle parallax tilt on the hero mark — desktop only, respects reduced motion
var mark = document.querySelector('.mark');
var stage = document.querySelector('.mark-stage');
var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var isTouch = window.matchMedia('(pointer: coarse)').matches;

if(mark && stage && !prefersReduced && !isTouch){
  stage.addEventListener('mousemove', function(e){
    var rect = stage.getBoundingClientRect();
    var x = (e.clientX - rect.left) / rect.width - 0.5;
    var y = (e.clientY - rect.top) / rect.height - 0.5;
    mark.style.transform = 'rotateX(' + (y * -8) + 'deg) rotateY(' + (x * 10) + 'deg)';
  });
  stage.addEventListener('mouseleave', function(){
    mark.style.transform = 'rotateX(0deg) rotateY(0deg)';
  });
}

// ---------- Salfah: features reveal as they scroll into view ----------
(function(){
  var feats = document.querySelector('.salfah-features');
  if(!feats) return;
  if(!('IntersectionObserver' in window)){ feats.classList.add('is-in'); return; }
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(e.isIntersecting){ feats.classList.add('is-in'); io.disconnect(); }
    });
  }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  io.observe(feats);
})();

// ---------- Salfah: how a message travels ----------
// Ahmad writes, Ahmad's phone seals it, the server holds ciphertext it cannot read,
// Noura's phone opens it and the server's copy is gone. Then Noura replies in Arabic.
(function(){
  var flow = document.querySelector('.flow');
  if(!flow) return;

  var $ = function(id){ return document.getElementById(id); };
  var packet = $('packet');
  var packetText = $('packet-text');
  var count = $('srv-count');
  var caption = flow.querySelector('.flow-caption');
  var text = $('flow-text');
  var dots = flow.querySelectorAll('.flow-dots i');
  var msgs = {
    aOut: $('m-a-out'), aIn: $('m-a-in'),
    bOut: $('m-b-out'), bIn: $('m-b-in')
  };

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced){
    // A still picture: both messages delivered, the server empty.
    flow.classList.add('static');
    Object.keys(msgs).forEach(function(k){ msgs[k].classList.add('show'); });
    flow.querySelectorAll('.ticks').forEach(function(t){ t.textContent = '✓✓'; t.classList.add('read'); });
    return;
  }

  // Where the envelope sits: on the sender's bubble, in the server's slot, on the recipient's bubble.
  var at = {
    aFrom: [96, 101], aTo: [504, 101],
    bFrom: [523, 149], bTo: [77, 149],
    server: [300, 150]
  };

  var visible = false;
  var waiters = [];
  function release(){
    if(visible && !document.hidden){ var w = waiters; waiters = []; w.forEach(function(f){ f(); }); }
  }
  function whenVisible(){
    return new Promise(function(r){ waiters.push(r); release(); });
  }
  function sleep(ms){
    return new Promise(function(r){ setTimeout(r, ms); }).then(whenVisible);
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(entries){
      visible = entries[0].isIntersecting; release();
    }, { threshold: 0.25 }).observe(flow);
  } else { visible = true; }
  document.addEventListener('visibilitychange', release);

  function say(i, words){
    caption.classList.add('swap');
    setTimeout(function(){
      text.textContent = words;
      caption.classList.remove('swap');
    }, 220);
    dots.forEach(function(d, j){ d.classList.toggle('on', j === i); });
  }
  function setCount(n){
    count.textContent = 'Waiting: ' + n;
    count.classList.remove('bump');
    void count.getBoundingClientRect();
    count.classList.add('bump');
  }
  function moveTo(p, instant){
    if(instant) packet.classList.add('instant');
    packet.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
    if(instant){ void packet.getBoundingClientRect(); packet.classList.remove('instant'); }
  }
  function cipher(){
    var h = '0123456789abcdef', s = '';
    for(var i = 0; i < 8; i++){ s += h[Math.floor(Math.random() * 16)]; if(i === 3) s += '·'; }
    return s;
  }

  async function send(out, inn, from, to, lines){
    var ticks = out.querySelector('.ticks');
    say(0, lines[0]);
    out.classList.add('show');
    await sleep(1500);

    say(1, lines[1]);
    out.classList.add('sealed');
    await sleep(900);
    packetText.textContent = cipher();
    moveTo(from, true);
    packet.classList.add('on');
    await sleep(350);
    out.classList.remove('sealed');

    say(2, lines[2]);
    moveTo(at.server);
    await sleep(1100);
    setCount(1);
    ticks.textContent = '✓';
    await sleep(1700);

    say(3, lines[3]);
    moveTo(to);
    await sleep(700);
    setCount(0);
    await sleep(400);
    packet.classList.remove('on');
    inn.classList.add('show', 'opened');
    await sleep(900);

    say(4, lines[4]);
    ticks.textContent = '✓✓';
    ticks.classList.add('read');
    await sleep(2600);
  }

  function reset(){
    Object.keys(msgs).forEach(function(k){ msgs[k].classList.remove('show', 'sealed', 'opened'); });
    flow.querySelectorAll('.ticks').forEach(function(t){ t.textContent = '✓'; t.classList.remove('read'); });
    count.textContent = 'Waiting: 0';
    say(-1, 'Encrypted on the phone, unreadable on the server, deleted once delivered.');
  }

  async function loop(){
    moveTo(at.aFrom, true);
    for(;;){
      await whenVisible();
      await send(msgs.aOut, msgs.aIn, at.aFrom, at.aTo, [
        'Ahmad writes a message.',
        "Ahmad's phone encrypts it before it leaves.",
        'The server holds only ciphertext. It cannot read it.',
        "Only Noura's phone holds the key to open it.",
        'Delivered, and the server keeps no copy.'
      ]);
      await send(msgs.bOut, msgs.bIn, at.bFrom, at.bTo, [
        'Noura replies in Arabic.',
        "Noura's phone encrypts the reply on the spot.",
        'The server passes it along, still unreadable.',
        "Ahmad's phone opens it.",
        'Nothing is left on the server. The chat lives on the two phones.'
      ]);
      await sleep(800);
      reset();
      await sleep(900);
    }
  }
  loop();
})();
