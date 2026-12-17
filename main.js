const $ = (s) => document.querySelector(s);
const icons = {
  hands:
    "M2 1h1v2H2zm7 0h1v2H9zM0 4h1v2H0zm11 0h1v2h-1zM5 1h2v2h1v4h2v2H8v1h2v1H2v-1h2V9H2V7h2V3h1zM5 4v5h2V4z",
  time: "M1 0h10v1H1zm1 1h8v2H9v1H8v1H7v2h1v1h1v1h1v1H8V9H7V8H5v1H4v1H2V9h1V8h1V7h1V5H4V4H3V3H2zM1 10h10v1H1z",
  case: "M3 1h6v2h3v7H0V3h3zm1 1v1h4V2zM1 4v2h4V5h2v1h4V4zm0 3v2h10V7z",
  star: "M5 0h2v3h2v1h3v2h-2v1H9v2h1v2H8v-1H7V9H5v1H4v1H2V9h1V7H2V6H0V4h3V3h2z",
  smile:
    "M3 0h6v1h2v2h1v6h-1v1H9v1H3v-1H1V9H0V3h1V1h2zm0 1v1H2v1H1v6h2v1h6V9h2V3h-1V2H9V1zm0 2h1v2H3zm5 0h1v2H8zM3 6h1v1h4V6h1v1H8v1H4V7H3z",
  mail: "M0 2h12v8H0zm1 2v5h10V4H9v1H8v1H7v1H5V6H4V5H3V4zm2-1v1h2v1h2V4h2V3z",
  record:
    "M3 1h6v1h2v2h1v5h-2v2H8v1H4v-1H2V9H1V4h1V2h1zm0 2v1H2v4h1v2h6V9h1V4H9V3zm1 1h4v1h1v3H8v1H4V8H3V5h1zm1 2v1h2V6z",
};
document
  .querySelectorAll("i")
  .forEach(
    (i) =>
      (i.innerHTML =
        '<svg aria-hidden="true" viewBox="0 0 12 12" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="' +
        icons[i.dataset.icon] +
        '"/></svg>'),
  );
const sky = $("#sky"),
  ctx = sky.getContext("2d"),
  reduce = matchMedia("(prefers-reduced-motion: reduce)");
function hour() {
  return (new Date().getUTCHours() + 5.5 + new Date().getUTCMinutes() / 60) % 24;
}
const sections = [...document.querySelectorAll("section")],
  rail = [...document.querySelectorAll("nav a")];
let selectedSection,
  scrollPending = false;
function track() {
  scrollPending = false;
  const section = sections.filter((s) => s.getBoundingClientRect().top < innerHeight * 0.42).pop();
  document.body.classList.toggle("scrolled", scrollY > 140);
  if (section !== selectedSection) {
    selectedSection = section;
    rail.forEach((a) => a.classList.toggle("active", a.hash === "#" + section?.id));
  }
}
addEventListener("pageshow", () => requestAnimationFrame(track));
addEventListener(
  "scroll",
  () => {
    if (!scrollPending) {
      scrollPending = true;
      requestAnimationFrame(track);
    }
  },
  { passive: true },
);
let audio, timer;
function music() {
  if (audio) {
    clearInterval(timer);
    audio.close();
    audio = null;
  } else {
    audio = new AudioContext();
    const chords = [
      [41, 57, 60, 64, 67],
      [40, 55, 59, 62, 67],
      [38, 53, 57, 60, 64],
      [43, 53, 57, 59, 64],
    ];
    let bar = 0;
    function note(key, start, length, level) {
      const osc = audio.createOscillator(),
        gain = audio.createGain();
      osc.frequency.value = 440 * 2 ** ((key - 69) / 12);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(level, start + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain).connect(audio.destination);
      osc.start(start);
      osc.stop(start + length);
    }
    function phrase() {
      const t = audio.currentTime + 0.04,
        c = chords[bar % 4];
      c.forEach((k, i) => note(k, t + i * 0.024, 3.3, i ? 0.065 : 0.13));
      note(c[0] + 7, t + 1.6, 1.65, 0.09);
      [0.55, 1.2, 2.35].forEach((offset, i) =>
        note(c[1 + ((bar + i) % 4)] + 12, t + offset, 1.3, 0.029),
      );
      bar++;
    }
    phrase();
    timer = setInterval(phrase, 3200);
  }
  $("#music").setAttribute("aria-pressed", !!audio);
  $("#play").textContent = audio ? "Pause" : "Play";
  $("#music").setAttribute("aria-label", audio ? "Pause mellow jazz" : "Play mellow jazz");
}
$("#music").setAttribute("aria-label", "Play mellow jazz");
$("#music").onclick = music;
