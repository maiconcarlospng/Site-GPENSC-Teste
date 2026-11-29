/* Reaproveita a capa do site e complementa com fotos do Instagram enquanto disponíveis. */
(() => {
  "use strict";
  const prefix = "data/instagram/carrosseis-";
  const files = [1, 2, 3, 4].map(n => prefix + String(n).padStart(2, "0") + ".json").concat("data/instagram/carrosseis-recentes.json");

  function availableImage(value) {
    if (typeof value !== "string" || !value.startsWith("https://")) return false;
    try {
      const url = new URL(value);
      if (!/\.(?:cdninstagram\.com|fbcdn\.net)$/i.test(url.hostname)) return true;
      const expiration = url.searchParams.get("oe");
      return !expiration || !/^[0-9a-f]+$/i.test(expiration) || parseInt(expiration, 16) * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  function button(label, symbol, className) {
    const control = document.createElement("button");
    control.className = className;
    control.type = "button";
    control.setAttribute("aria-label", label);
    control.textContent = symbol;
    return control;
  }

  function build(frame, original) {
    const cover = frame.querySelector(".nt-photo");
    const localCover = cover && new URL(cover.src).origin === location.origin ? cover.src : null;
    const urls = original.map((url, i) => i === 0 && localCover ? localCover : availableImage(url) ? url : null).filter(Boolean);
    if (urls.length < 2 || frame.querySelector(".gp-ig-gallery")) return;

    const holder = document.createElement("div");
    holder.className = "gp-ig-gallery";
    holder.setAttribute("role", "group");
    holder.setAttribute("aria-label", "Fotos da publicação do GPENSC");
    const back = button("Imagem anterior", "‹", "gp-ig-arrow gp-ig-arrow--back");
    const next = button("Próxima imagem", "›", "gp-ig-arrow gp-ig-arrow--next");
    const nav = document.createElement("div");
    nav.className = "gp-ig-indicators";
    nav.setAttribute("aria-label", "Indicadores de imagens");
    const count = document.createElement("span");
    count.className = "gp-ig-count";
    const status = document.createElement("span");
    status.className = "visually-hidden";
    status.setAttribute("role", "status");
    const failed = new Set();
    let current = -1;
    let showing;
    let pending;
    let startX;

    const dots = urls.map((_, index) => {
      const dot = button("", "", "gp-ig-dot");
      dot.addEventListener("click", () => show(index));
      nav.append(dot);
      return dot;
    });

    function available() {
      return urls.map((_, index) => index).filter(index => !failed.has(index));
    }

    function update() {
      const slides = available();
      const position = slides.indexOf(current);
      const hasControls = position !== -1 && slides.length > 1;
      holder.tabIndex = hasControls ? 0 : -1;
      back.hidden = next.hidden = nav.hidden = count.hidden = !hasControls;
      back.disabled = position <= 0;
      next.disabled = position >= slides.length - 1;
      if (position !== -1) count.textContent = (position + 1) + "/" + slides.length;
      dots.forEach((dot, index) => {
        dot.hidden = failed.has(index);
        dot.classList.toggle("is-active", index === current);
        dot.setAttribute("aria-current", String(index === current));
        dot.setAttribute("aria-label", "Mostrar imagem " + (slides.indexOf(index) + 1));
      });
    }

    function step(delta) {
      const slides = available();
      const index = slides[slides.indexOf(current) + delta];
      if (index !== undefined) show(index);
    }

    function show(index) {
      if (index === current || failed.has(index)) return;
      pending?.remove();
      const img = document.createElement("img");
      pending = img;
      img.className = "gp-ig-photo gp-ig-loading";
      img.alt = "";
      img.loading = current === -1 ? "lazy" : "eager";
      img.decoding = "async";
      img.addEventListener("load", () => {
        if (img !== pending) return;
        pending = null;
        showing?.remove();
        showing = img;
        current = index;
        img.alt = "Foto da publicação do GPENSC";
        img.classList.remove("gp-ig-loading");
        holder.style.setProperty("--gp-ig-current-image", "url(" + JSON.stringify(urls[index]) + ")");
        frame.classList.add("gp-ig-gallery-active", "gp-ig-gallery-ready");
        update();
      }, {once: true});
      img.addEventListener("error", () => {
        if (img !== pending) return;
        pending = null;
        img.remove();
        failed.add(index);
        if (showing) {
          const hadFocus = holder.contains(document.activeElement);
          update();
          if (hadFocus && (document.activeElement.hidden || document.activeElement.disabled || nav.hidden)) {
            holder.focus({preventScroll:true});
          }
          status.textContent = "A foto solicitada não está disponível.";
        } else {
          const first = available()[0];
          if (first === undefined) holder.remove();
          else show(first);
        }
      }, {once: true});
      holder.prepend(img);
      img.src = urls[index];
    }

    back.addEventListener("click", () => step(-1));
    next.addEventListener("click", () => step(1));
    holder.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      step(event.key === "ArrowRight" ? 1 : -1);
    });
    holder.addEventListener("touchstart", event => {
      startX = event.touches.length === 1 ? event.touches[0].clientX : undefined;
    }, {passive: true});
    holder.addEventListener("touchend", event => {
      if (startX === undefined || event.changedTouches.length !== 1) return;
      const delta = event.changedTouches[0].clientX - startX;
      startX = undefined;
      if (Math.abs(delta) > 42) step(delta < 0 ? 1 : -1);
    }, {passive: true});
    holder.append(back, next, nav, count, status);
    frame.append(holder);
    update();
    show(0);
  }

  async function init() {
    const frames = document.querySelectorAll(".nt-img[data-gp-instagram-url]");
    if (!frames.length) return;
    const chunks = await Promise.all(files.map(file =>
      fetch(file).then(res => res.ok ? res.json() : {}).catch(() => ({}))
    ));
    const media = Object.assign({}, ...chunks);
    frames.forEach(frame => {
      const match = frame.dataset.gpInstagramUrl.match(/instagram\.com\/(?:p|reel|tv)\/([\w-]+)/i);
      const images = match && media[match[1]];
      if (Array.isArray(images) && images.length >= 2) build(frame, images);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once: true});
  else init();
})();
