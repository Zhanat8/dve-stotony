(function () {
  /* Калькулятор сроков (ст. 392 и ст. 14 ТК РФ, без переноса выходных) */
  const form = document.getElementById("calc");
  const when = document.getElementById("when");
  const out = document.querySelector(".result");
  const resDate = document.getElementById("resDate");
  const resLeft = document.getElementById("resLeft");

  function addMonths(date, n) {
    const y = date.getFullYear(), m = date.getMonth() + n;
    const lastDay = new Date(y, m + 1, 0).getDate();
    return new Date(y, m, Math.min(date.getDate(), lastDay));
  }
  function plural(n, a, b, c) {
    const d = n % 10, h = n % 100;
    if (d === 1 && h !== 11) return a;
    if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return b;
    return c;
  }
  function calc() {
    out.classList.remove("late");
    if (!when.value) { resDate.textContent = "—"; resLeft.textContent = "Укажите дату"; return; }
    const [y, m, d] = when.value.split("-").map(Number);
    const end = addMonths(new Date(y, m - 1, d), Number(form.elements.kind.value));
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const left = Math.round((end - today) / 864e5);
    resDate.textContent = end.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
    if (left < 0) {
      out.classList.add("late");
      resLeft.textContent = "Срок, похоже, прошёл. Обсудите с юристом, можно ли его восстановить.";
    } else if (left === 0) {
      out.classList.add("late");
      resLeft.textContent = "Это сегодня.";
    } else {
      resLeft.textContent = "Осталось " + left + " " + plural(left, "день", "дня", "дней");
    }
  }
  form.addEventListener("input", calc);
  form.addEventListener("submit", e => e.preventDefault());

  document.getElementById("lead").addEventListener("submit", e => {
    e.preventDefault();
    document.getElementById("leadMsg").textContent = "Это демо: заявка никуда не отправлена.";
  });

  /* Анимации */
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {
    gsap.from("h1 .line span", { yPercent: 110, duration: 1.1, ease: "power4.out", stagger: 0.12 });
    gsap.from(".lead-in, .hero__sub, .actions", { y: 24, autoAlpha: 0, duration: 0.8, delay: 0.45, stagger: 0.1 });
    gsap.utils.toArray("h2, .intro, .cases li, details, .calc > form, .result").forEach(el => {
      gsap.from(el, { y: 50, autoAlpha: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 92%" } });
    });
    gsap.fromTo(".band__row", { x: 0 }, { x: () => -innerWidth * 0.25, ease: "none", scrollTrigger: { trigger: ".band", start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true } });
  });

  gsap.to(".progress i", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: true } });

  /* Горизонтальная лента этапов: только на широких и достаточно высоких экранах */
  mm.add("(min-width: 801px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)", () => {
    document.documentElement.classList.add("js-pin");
    const track = document.querySelector(".steps__track");
    const view = document.querySelector(".steps__view");
    const distance = () => Math.max(0, track.scrollWidth - view.clientWidth);
    gsap.to(track, { x: () => -distance(), ease: "none", scrollTrigger: { trigger: ".steps__pin", start: "top top", end: () => "+=" + distance(), pin: true, scrub: 0.6, invalidateOnRefresh: true } });
    return () => document.documentElement.classList.remove("js-pin");
  });

  document.querySelectorAll("details").forEach(d => d.addEventListener("toggle", () => ScrollTrigger.refresh()));
  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
