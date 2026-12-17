(() => {
  const cord = $("#cord"),
    garden = $(".garden canvas"),
    frames = [...document.querySelectorAll(".film button")];
  const pause = document.createElement("button");
  pause.id = "motion-toggle";
  $(".garden").prepend(pause);
  let stopped = reduce.matches,
    time = 0,
    down = null,
    active = -1,
    lastSpark = 0,
    skyWidth = 0;
  const paint = (c) => {
    const g = c.getContext("2d");
    return (x, y, w, h, color) => {
      g.fillStyle = color;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    };
  };
  const pixel = paint(sky),
    plot = paint(garden);
  const mod = (x, n) => ((x % n) + n) % n;
  function motion() {
    document.body.classList.toggle("paused", stopped);
    pause.textContent = stopped ? "Resume motion" : "Pause motion";
    pause.setAttribute("aria-pressed", String(stopped));
    if (stopped) {
      document.querySelectorAll(".spark").forEach((e) => e.remove());
      cord.classList.remove("hint");
    }
  }
  pause.onclick = () => {
    stopped = !stopped;
    motion();
  };
  reduce.addEventListener("change", () => {
    stopped = reduce.matches;
    motion();
  });
  motion();
  const glyphs = {
    Email: icons.mail,
    GitHub: "M2 1h1v1h6V1h1v3h1v4h-1v1H8v2H7V8H5v3H4V9H2V8H1V7h2v1h1V7H2V6H1V4h1zM3 4v2h6V4z",
    Resume: "M1 1h10v10H1zm1 1v8h8V2zm1 1h6v1H3zm0 2h6v1H3zm0 2h4v1H3z",
  };
  document.querySelectorAll("header a:not(.brand)").forEach((el, j) => {
    const name = Object.keys(glyphs)[j];
    el.setAttribute("aria-label", name);
    el.className = "hero-action";
    el.innerHTML =
      '<i><svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="' +
      glyphs[name] +
      '"/></svg></i>';
  });
  let lastCell = "";
  document.addEventListener(
    "pointermove",
    (e) => {
      if (
        stopped ||
        e.pointerType !== "mouse" ||
        e.target === garden ||
        performance.now() - lastSpark < 26
      )
        return;
      const x = Math.floor(e.clientX / 12) * 12,
        y = Math.floor(e.clientY / 12) * 12;
      if (lastCell === x + "," + y) return;
      lastCell = x + "," + y;
      lastSpark = performance.now();
      const dot = document.createElement("span");
      dot.className = "spark";
      dot.setAttribute("aria-hidden", "true");
      Object.assign(dot.style, {
        left: x + "px",
        top: y + "px",
        background:
          Math.random() < 0.5 ? "var(--blue)" : "color-mix(in srgb,var(--blue) 46%,white)",
      });
      document.body.append(dot);
      setTimeout(() => dot.remove(), 500);
    },
    { passive: true },
  );
  if (!stopped) cord.classList.add("hint");
  cord.onpointerdown = (e) => {
    if (e.button !== 0) return;
    cord.classList.remove("hint");
    down = e.clientY;
    cord.setPointerCapture(e.pointerId);
    cord.classList.add("pulling");
  };
  cord.onpointermove = (e) => {
    if (down !== null) cord.style.height = 105 + Math.min(74, Math.max(0, e.clientY - down)) + "px";
  };
  function release() {
    down = null;
    cord.style.height = "";
    cord.classList.remove("pulling");
  }
  cord.onpointercancel = release;
  cord.onpointerup = release;
  cord.onclick = () => {
    release();
    cord.classList.remove("hint");
    const closed = document.body.classList.toggle("closed");
    updateClock();
    cord.setAttribute("aria-pressed", !closed);
    cord.setAttribute("aria-label", closed ? "Raise blinds" : "Lower blinds");

    if (!stopped)
      cord.animate([{ height: "135px" }, { height: "92px" }, { height: "105px" }], {
        duration: 470,
      });
    drawSky();
  };
  cord.setAttribute("aria-label", "Lower blinds");
  const skyBase = document.createElement("canvas"),
    cloudBank = document.createElement("canvas");
  const scale = 6,
    layer = paint(skyBase),
    cloud = paint(cloudBank);
  let palette = "",
    stars = [];
  function prepareSky(w, col, night) {
    skyBase.width = w;
    skyBase.height = 32;
    for (let y = 0; y < 31; y++)
      layer(0, y, w, 1, "rgba(" + col + "," + Math.pow(1 - y / 31, 1.48) + ")");
    let seed = 712;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    stars = night
      ? Array.from({ length: Math.ceil(w / 3) }, () => [
          Math.round(rand() * w),
          Math.round(rand() * 18),
        ])
      : [];
    cloudBank.width = 512;
    cloudBank.height = 32;
    for (let x = 0; x < 256; x++) {
      const k = (x * Math.PI * 2) / 256,
        y = Math.round(
          18 + 2 * Math.sin(k * 11) + 1.7 * Math.sin(k * 18) + Math.cos(k * 29) + rand() * 2,
        );
      cloud(x, y, 1, 8, "#f4f4f2");
      if (rand() > 0.57) cloud(x, y - 1, 2, 1, "#f4f4f2");
      if (rand() > 0.88) cloud(x, y - 3, 1, 1, "#fff");
      cloud(x, y + 3 + rand() * 3, 1, 2, "#818bd00c");
    }
    cloudBank.getContext("2d").drawImage(cloudBank, 0, 0, 256, 32, 256, 0, 256, 32);
  }
  function drawSky() {
    const w = sky.width / scale,
      hr = hour(),
      night = hr < 5.5 || hr >= 19,
      twilight = hr < 7.5 || hr >= 17;
    const col = night ? "117,127,186" : twilight ? "242,172,140" : "124,194,237";
    if (palette !== col || skyBase.width !== w) {
      palette = col;
      document.body.style.setProperty(
        "--accent",
        night ? "#393fa5" : twilight ? "#8e412b" : "#0c4a5a",
      );
      prepareSky(w, col, night);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, 32);
    ctx.drawImage(skyBase, 0, 0);
    for (let i = 0; i < stars.length; i++) {
      ctx.globalAlpha = 0.62 + 0.37 * Math.sin(time * 2 + i);
      pixel(stars[i][0], stars[i][1], 1, 1, "white");
    }
    ctx.globalAlpha = 1;
    const sx = w < 138 ? Math.floor(w * 0.71) : Math.min(19, Math.floor(w * 0.095)),
      sy = 7;
    for (let j = -3; j <= 3; j++) {
      const r = Math.round(Math.sqrt(11 - j * j));
      pixel(sx - r, sy + j, 2 * r + 1, 1, night ? "#fff" : "#ffe599");
      if (night && Math.abs(j) < 3) pixel(sx + 1, sy + j, r, 1, "#8792c9");
    }
    if (!night)
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4,
          b = 5 + Math.round(Math.sin(time * 1.5 + j) * 0.65);
        pixel(sx + Math.cos(a) * b, sy + Math.sin(a) * b, 1, 1, "#ffefb4");
      }
    for (let i = 0; i < Math.ceil(w / 65); i++) {
      const x = mod(i * 67 + time * (1.5 + (i % 3) * 0.4) + 37, w + 22) - 20,
        y = 5 + ((i * 5) % 9);
      const c = night ? "#ffffff3d" : "#ffffffe6";
      ctx.fillStyle = c;
      const left = Math.round(x * scale) / scale;
      ctx.fillRect(left, y, 15, 1);
      ctx.fillRect(left + 3, y - 1, 9, 1);
      ctx.fillRect(left + 6, y - 2, 4, 1);
    }
    const shift = (Math.round(time * 0.8 * scale) / scale) % 256;
    for (let x = -shift; x < w; x += 512) ctx.drawImage(cloudBank, x, 0);
    ctx.fillStyle = "#38445488";
    for (let i = 0; i < (night ? 2 : 4); i++) {
      const x =
        Math.round(mod(w * (0.23 + i * 0.31) + time * (5 + i * 0.44), w + 14) * scale) / scale - 7;
      const y = Math.round((4 + (i % 3) * 4 + Math.sin(time * 1.2 + i) * 1.6) * scale) / scale;
      const flap = Math.round(Math.sin(time * 8 + i * 2));
      ctx.fillRect(x, y, 3, 1);
      ctx.fillRect(x - 1, y + flap, 1, 1);
      ctx.fillRect(x + 3, y + flap, 1, 1);
    }
  }
  const messages = [
    "PocketCode · Stream an AI reply on Android.",
    "Dex · Run a desktop command by voice.",
    "Nudgr · Start a focus session.",
    "Auvia · Find details in a scanned receipt.",
  ];
  const reel = $(".reel"),
    print = $(".print");
  let dismiss;
  function selectFrame(j) {
    clearTimeout(dismiss);
    active = j;
    frames.forEach((b, i) => b.setAttribute("aria-pressed", i === j));
    print.hidden = j < 0;
    if (j < 0) return;
    const card = document.querySelectorAll("article")[j];
    const thumb = card.querySelector(".art").cloneNode(true);
    const link = card.querySelector("a").cloneNode(true);
    const name = document.createElement("small"),
      caption = document.createElement("div");
    [name.textContent, caption.textContent] = messages[j].split(" · ");
    print.replaceChildren(thumb, name, caption, link);
    const rect = frames[j].getBoundingClientRect(),
      box = reel.getBoundingClientRect();
    const left = rect.x - box.x + (rect.width - print.offsetWidth) / 2;
    print.style.left = Math.min(box.width - print.offsetWidth, Math.max(0, left)) + "px";
    print.style.setProperty("--tilt", j % 2 ? "2.5deg" : "-2deg");
    print.classList.toggle("above", innerHeight - rect.bottom < 315 && rect.top > 315);
    if (!stopped)
      print.animate(
        [{ opacity: 0, scale: ".88" }, { opacity: 1, scale: "1.025" }, { scale: "1" }],
        { duration: 310 },
      );
  }
  frames.forEach((b, j) => {
    b.onpointerenter = (e) => {
      if (e.pointerType === "mouse") selectFrame(j);
    };
    b.onfocus = () => selectFrame(j);
    b.onclick = () => selectFrame(j);
  });
  reel.onpointerleave = (e) => {
    if (e.pointerType === "mouse") dismiss = setTimeout(() => selectFrame(-1), 180);
  };
  reel.onpointerenter = () => clearTimeout(dismiss);
  document.addEventListener("pointerdown", (e) => {
    if (!reel.contains(e.target)) selectFrame(-1);
  });
  reel.onfocusout = (e) => {
    if (!reel.contains(e.relatedTarget)) selectFrame(-1);
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") selectFrame(-1);
  });
  function film() {
    frames.forEach((b, j) => {
      const r = paint(b.firstElementChild),
        t = stopped ? 1 : time * (active === j ? 1 : 0.5);
      const ink = "#30364d",
        paper = "#fffaf0";
      r(0, 0, 48, 36, ["#bbd7f3", "#9fa8df", "#f6dbac", "#b2dacb"][j]);
      r(0, 30, 48, 6, "#22273826");
      r(8, 31, 32, 2, "#22273829");
      if (j === 0) {
        r(14, 3, 20, 30, ink);
        r(16, 5, 16, 26, paper);
        r(20, 5, 8, 1, ink);
        r(19, 10, 11, 5, "#6684cf");
        r(17, 17, 13, 6, "#cee0f7");
        r(18, 19, 1 + (Math.floor(t * 9) % 11), 1, ink);
        r(18, 26, 12, 2, "#cbcdd9");
      } else if (j === 1) {
        r(21, 24, 6, 6, ink);
        r(16, 30, 16, 2, ink);
        r(5, 6, 38, 21, ink);
        r(7, 8, 34, 16, "#171c38");
        for (let i = 0; i < 13; i++) {
          const h = 1 + Math.round(5 * Math.abs(Math.sin(t * 4 + i * 0.88)) * Math.sin(i * 0.26));
          r(11 + i * 2, 16 - h, 1, h * 2, "#b1deff");
        }
      } else if (j === 2) {
        r(14, 8, 20, 22, "#548678");
        r(12, 11, 24, 16, "#548678");
        r(15, 12, 18, 14, paper);
        r(17, 10, 14, 18, paper);
        r(21, 4, 6, 3, ink);
        r(23, 6, 2, 3, ink);
        for (let i = 0; i < 7; i++)
          r(24 + Math.sin(t * 2) * i, 19 - Math.cos(t * 2) * i, 2, 2, "#ca6646");
        r(19, 19, 6, 1, ink);
      } else {
        r(10, 9, 12, 5, "#b8844c");
        r(10, 12, 28, 18, "#b8844c");
        r(15, 5, 19, 22, paper);
        for (let i = 0; i < 6; i++) r(18, 8 + i * 2, i % 2 ? 9 : 13, 1, "#8089ae");
        r(12, 19, 28, 12, "#efb959");
        r(12, 5 + (Math.floor(t * 8) % 14), 25, 1, "#4562ad");
      }
    });
  }

  const can = document.createElement("img");
  can.src = "assets/can.svg";
  can.alt = "";
  can.className = "pour";
  $(".garden").append(can);
  let plants = [],
    drops = [],
    gardenVisible = false,
    filmVisible = false,
    lastWater = 0;
  const flowers = ["#ff907d", "#b69aea", "#ffbe4d", "#ef839e", "#83bdf7"];
  const meadow = document.createElement("canvas");
  function resize() {
    if (active >= 0) selectFrame(-1);
    skyWidth = innerWidth;
    sky.width = Math.ceil(skyWidth / scale) * scale;
    sky.height = 32 * scale;
    garden.width = Math.ceil(skyWidth / 6);
    garden.height = 40;
    const total = Math.floor(garden.width / 7);
    plants = Array.from({ length: total }, (_, i) => ({
      x: Math.round(((i + 0.5) * garden.width) / total + Math.sin(i * 57) * 1.4),
      h: 6 + Math.floor(17 * (0.5 + 0.5 * Math.sin(67.46 * i + 1))),
      amount: plants[i]?.amount || 0,
      goal: plants[i]?.goal || 0,
      autoAt: plants[i]?.autoAt || (planted ? time + 0.5 : 0),
    }));
    prepareMeadow();
    drawSky();
    drawGarden();
    film();
  }
  function prepareMeadow() {
    const w = (meadow.width = garden.width);
    meadow.height = 40;
    const g = meadow.getContext("2d"),
      plot = paint(meadow);
    let seed = 27;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const mist = g.createLinearGradient(0, 3, 0, 39);
    mist.addColorStop(0, "#e8f4de66");
    mist.addColorStop(0.48, "#d0e9b9");
    mist.addColorStop(1, "#a6ce85");
    for (let x = 0; x < w; x++) {
      const h = Math.round(13 + Math.sin(x * 0.22) * 3 + Math.sin(x * 0.49) * 2 + rand() * 3);
      plot(x, h, 1, 37 - h, mist);
      for (let y = h - 7; y < h + 2; y++) if (rand() > 0.58) plot(x, y, 2, 2, mist);
      plot(x, 37, 1, 3, "#8b6a50");
      if (rand() > 0.6) plot(x, 38 + Math.round(rand()), 1, 1, "#72543b");
      if (x % 2 === 0)
        for (let k = 0; k < 4; k++) plot(x - Math.floor(k / 2), 36 - k, 1, 1, "#88b877");
    }
  }
  function drawGarden(delta = 0) {
    const g = garden.getContext("2d"),
      step = delta / 0.08;
    g.clearRect(0, 0, garden.width, 40);
    g.drawImage(meadow, 0, 0);
    plants.forEach((p, i) => {
      p.amount = stopped ? p.goal : Math.min(p.goal, p.amount + 0.06 * step);
      const a = p.amount,
        top = Math.round(33 - p.h * a - (p.bounce > 0 ? 3 * Math.sin(p.bounce * Math.PI) : 0));
      p.bounce = Math.max(0, (p.bounce || 0) - 0.09 * step);
      const green = a > 0.05 ? "#6fb057" : "#84b660",
        light = a > 0.05 ? "#9bd574" : "#a5d580";
      const sway = Math.round(Math.sin(time * 1.6 + i * 2) * a);
      for (let y = 36; y >= top; y--) plot(p.x + (y < top + 5 ? sway : 0), y, 1, 1, green);
      for (let y = 32; y > top + 3; y -= 8) {
        plot(p.x - 3, y - 2, 3, 2, light);
        plot(p.x - 4, y - 3, 3, 2, light);
        plot(p.x + 1, y - 4, 3, 2, green);
        plot(p.x + 2, y - 5, 3, 2, green);
      }
      plot(p.x, 35, 1, 2, green);
      if (a > 0.7) {
        const c = flowers[i % flowers.length],
          x = p.x + sway;
        if (i % 3 === 1) {
          plot(x - 1, top - 2, 2, 4, c);
          plot(x - 2, top - 1, 4, 2, c);
          plot(x, top - 1, 1, 2, "#ffefaa");
          return;
        }
        if (i % 3 === 0) {
          plot(x - 2, top - 3, 6, 4, c);
          plot(x - 1, top + 1, 4, 1, c);
          for (let k = -2; k < 4; k += 2) plot(x + k, top - 4, 1, 2, c);
        } else {
          plot(x - 1, top - 4, 3, 7, c);
          plot(x - 3, top - 2, 7, 3, c);
          plot(x - 2, top - 3, 5, 5, c);
        }
        plot(x, top - 1, 2, 2, "#fff2b2");
        plot(x - 1, top - 2, 1, 1, "#fff7");
      } else {
        plot(p.x - 1, top - 1, 3, 2, light);
      }
    });
    drops = drops.filter((d) => d.y < 36);
    drops.forEach((d) => {
      d.y += d.v * step;
      d.v += 0.22 * step;
      plot(d.x, d.y, 1, 2, "#629de6");
    });
  }
  function water(x, y, radius = 10) {
    const now = performance.now();
    if (!stopped && lastWater && now - lastWater < 65) return;
    lastWater = now;
    for (const p of plants)
      if (Math.abs(x - p.x) <= radius) {
        p.goal = 1;
        if (!stopped) p.bounce = 1;
        if (!stopped)
          for (let j = 0; j < 4; j++)
            drops.push({
              x: p.x + Math.random() * 7 - 3,
              y: Math.max(1, Math.min(y, 30 - p.h) - Math.random() * 5),
              v: 0.45 + Math.random(),
            });
      }
    if (stopped) drawGarden();
    if (plants.every((p) => p.goal === 1)) {
      $(".bloom").textContent = "In full bloom!";
      $(".water-all").textContent = "Plant again";
    }
  }
  function pourAt(x) {
    if (stopped) return;
    can.style.left = Math.max(2, Math.min(garden.clientWidth - 54, x)) + "px";
    can.getAnimations().forEach((a) => a.cancel());
    can.animate(
      [
        { opacity: 0, transform: "translateY(-6px)" },
        { opacity: 1, transform: "rotate(-26deg)", offset: 0.28 },
        { opacity: 1, transform: "rotate(-26deg)", offset: 0.72 },
        { opacity: 0, transform: "translateY(-6px)" },
      ],
      { duration: 950 },
    );
  }
  function sprinkle(e) {
    const r = garden.getBoundingClientRect();
    if (e.type === "pointerdown") {
      lastWater = 0;
      if (e.pointerType !== "mouse") pourAt(e.clientX - r.left);
    }
    water(((e.clientX - r.left) * garden.width) / r.width, (e.clientY - r.top) / 5);
  }
  garden.onpointermove = sprinkle;
  garden.onpointerdown = sprinkle;
  $(".water-all").onclick = () => {
    if (plants.every((p) => p.goal === 1)) {
      plants.forEach((p) => (p.autoAt = p.goal = p.amount = 0));
      drops = [];
      $(".bloom").textContent = "";
      $(".water-all").textContent = "Water the garden";
      drawGarden();
    } else {
      lastWater = 0;
      pourAt(garden.clientWidth * 0.5 + 66);
      water(0, 3, garden.width);
    }
  };
  let planted = false;
  new IntersectionObserver(([entry]) => {
    gardenVisible = entry.isIntersecting;
    schedule();
    fitMusic();
    if (gardenVisible && !planted) {
      planted = true;
      plants.forEach((p, i) => {
        p.autoAt = time + 0.35 + ((i * 7) % 13) * 0.26;
        if (stopped) p.amount = p.goal = 0.96;
      });
      drawGarden();
    }
  }).observe(garden);
  new IntersectionObserver(([entry]) => {
    filmVisible = entry.isIntersecting;
    schedule();
  }).observe($(".film"));
  resize();
  addEventListener("resize", () => {
    if (innerWidth !== skyWidth) resize();
  });
  let last = 0,
    frameId = 0,
    lastFilm = 0,
    lastGarden = 0,
    lastSky = 0,
    scrollUntil = 0;
  addEventListener(
    "scroll",
    () => {
      scrollUntil = performance.now() + 130;
    },
    { passive: true },
  );
  function animate(now) {
    frameId = 0;
    if (stopped || document.hidden) return;
    const elapsed = last ? Math.min(0.08, (now - last) / 1000) : 0;
    last = now;
    time += elapsed;
    const open = !document.body.classList.contains("closed");
    const period = 1000 / (now < scrollUntil ? 30 : 60);
    if (open && now - lastSky >= period - 0.7) {
      drawSky();
      lastSky = now - lastSky > period * 1.9 ? now : lastSky + period;
    }
    if (gardenVisible && time - lastGarden >= (drops.length ? 0.016 : 0.032)) {
      for (const p of plants) if (!p.goal && p.autoAt && time > p.autoAt) p.goal = 0.96;
      drawGarden(Math.min(0.08, time - lastGarden));
      lastGarden = time;
    }
    if (filmVisible && time - lastFilm >= 0.032) {
      film();
      lastFilm = time;
    }
    if (open || gardenVisible || filmVisible) frameId = requestAnimationFrame(animate);
  }
  function schedule() {
    if (frameId) cancelAnimationFrame(frameId);
    last = 0;
    frameId = 0;
    if (!stopped && !document.hidden) frameId = requestAnimationFrame(animate);
  }
  document.addEventListener("visibilitychange", schedule);
  pause.addEventListener("click", schedule);
  reduce.addEventListener("change", schedule);
  cord.addEventListener("click", schedule);
  schedule();
  function updateClock() {
    const h = hour(),
      clock = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }).format(new Date());
    $(".ist").textContent = clock + " IST";
    const period =
      h < 5.5 || h >= 19 ? "night" : h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
    $(".weather").textContent =
      "Patna · " +
      clock +
      " IST\n" +
      (document.body.classList.contains("closed")
        ? "Pull to see the " + period + " sky."
        : "Pull to close the blinds.");
  }
  updateClock();
  setInterval(updateClock, 30000);
  let greeting = 0,
    typing;
  function sayHi() {
    const h = hour(),
      g = $("#greeting"),
      icon = $(".hello i");
    const texts = [
      "Namaste",
      h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : "Good Evening",
      "Hello",
    ];
    const paths = [
      icons.hands,
      "M1 3h9v1h2v4h-2v1H9v1h2v1H0v-1h2V9H1zm1 1v4h6V4zm8 1v2h1V5zM3 0h1v2H3zM6 1h1v1H6z",
      "M2 2h1v3h1V1h1v4h1V0h1v5h1V2h1v5h1V5h1v4h-1v1H9v1H4v-1H3V8H2z",
    ];
    const msg = texts[greeting % 3];
    icon.querySelector("path").setAttribute("d", paths[greeting % 3]);
    greeting++;
    clearInterval(typing);
    g.textContent = msg;
    if (stopped) return;
    let n = 0;
    g.classList.add("typing");
    typing = setInterval(() => {
      g.textContent = msg.slice(0, ++n);
      if (stopped || n === msg.length) {
        clearInterval(typing);
        g.textContent = msg;
        g.classList.remove("typing");
      }
    }, 59);
  }
  sayHi();
  setInterval(() => {
    if (!stopped && !document.hidden && scrollY < 300) sayHi();
  }, 5200);
  const portrait = $(".portrait");
  portrait.onclick = () => {
    portrait.setAttribute("aria-pressed", portrait.getAttribute("aria-pressed") !== "true");
  };
  portrait.onpointerleave = (e) => {
    if (e.pointerType === "mouse") portrait.setAttribute("aria-pressed", "false");
  };

  document.querySelectorAll("h1 em").forEach((el, i) => {
    el.dataset.note = [
      "Flutter · Android, iOS & web",
      "PocketCode · Auvia · Dex",
      "Dex runs on your computer",
    ][i];
    el.tabIndex = 0;
  });
  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        target.classList.add("entered");
        observer.unobserve(target);
      }),
    { threshold: 0.04 },
  );
  document
    .querySelectorAll("section h2,article,dl dd,#me p,.reel")
    .forEach((el) => observer.observe(el));
  let count = 0;
  function titleWords(el) {
    for (const n of [...el.childNodes]) {
      if (n.nodeType === 3) {
        n.replaceWith(
          ...n.textContent.split(/(\s+)/).map((txt) => {
            if (!txt.trim()) return document.createTextNode(txt);
            const span = document.createElement("span");
            span.textContent = txt;
            span.className = "word";
            span.style.setProperty("--delay", count++ * 25 + "ms");
            return span;
          }),
        );
      } else titleWords(n);
    }
  }
  $("h1").setAttribute("aria-label", $("h1").textContent);
  titleWords($("h1"));
  function fitMusic() {
    const bottom = gardenVisible
      ? Math.max(0, innerHeight - $(".garden").getBoundingClientRect().top)
      : 0;
    $("#music").style.bottom =
      Math.max(document.querySelector("#nl-badge-frame") ? 71 : 23, bottom - 13) + "px";
  }
  let checkMusic = false;
  fitMusic();
  addEventListener(
    "scroll",
    () => {
      if (!checkMusic && gardenVisible) {
        checkMusic = true;
        requestAnimationFrame(() => {
          checkMusic = false;
          fitMusic();
        });
      }
    },
    { passive: true },
  );
  addEventListener("resize", fitMusic);
  setTimeout(fitMusic, 2000);
  const badgeCheck = new MutationObserver(() => {
    if (document.querySelector("#nl-badge-frame")) {
      fitMusic();
      badgeCheck.disconnect();
    }
  });
  if (!document.querySelector("#nl-badge-frame"))
    badgeCheck.observe(document.body, { childList: true });
  setTimeout(() => badgeCheck.disconnect(), 15000);
})();
