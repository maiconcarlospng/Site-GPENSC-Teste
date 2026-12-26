/* GPENSC — faixa de fotografias: centralizada no primeiro quadro e contínua.
   A galeria pausa enquanto o mouse está sobre as fotos; no toque, retoma após o gesto.
   Pausa com interação manual, foco pelo teclado e preferência de movimento reduzido. */
(() => {
  "use strict";
  const iniciar = () => {
    document.querySelectorAll(".galeria--faixa").forEach(galeria => {
      if (galeria.dataset.galeriaAtiva === "1") return;
      const faixa = galeria.querySelector(".galeria-faixa");
      const fotos = faixa ? [...faixa.querySelectorAll(":scope > .galeria-item")] : [];
      if (!faixa || !fotos.length) return;
      galeria.dataset.galeriaAtiva = "1";
      if (fotos.length < 2) return;

      const total = fotos.length;
      const quantidadeClones = Math.min(3, total);
      const clonar = foto => {
        const copia = foto.cloneNode(true);
        copia.setAttribute("aria-hidden", "true");
        copia.dataset.galeriaClone = "1";
        copia.querySelectorAll("img").forEach(img => {
          img.alt = "";
          img.loading = "eager";
          img.removeAttribute("id");
        });
        // Slides clonados não devem duplicar links navegáveis pelo teclado.
        copia.querySelectorAll("a,button").forEach(el => {
          el.tabIndex = -1;
          el.removeAttribute("id");
        });
        return copia;
      };
      // Moldura anterior e posterior: os dois extremos podem fazer a volta
      // sem mostrar espaço vazio nem inverter a direção do movimento.
      const clonesInicio = fotos.slice(-quantidadeClones).map(clonar);
      [...clonesInicio].reverse().forEach(copia => faixa.insertBefore(copia, faixa.firstChild));
      const clonesFim = fotos.slice(0, quantidadeClones).map(clonar);
      clonesFim.forEach(copia => faixa.appendChild(copia));
      const itensTrilho = [...clonesInicio, ...fotos, ...clonesFim];
      const deslocamento = foto => {
        const fr = faixa.getBoundingClientRect();
        const ir = foto.getBoundingClientRect();
        let destino = faixa.scrollLeft + ir.left - fr.left;
        if (matchMedia("(max-width:767.98px)").matches) {
          destino -= (fr.width - ir.width) / 2;
        }
        return Math.max(0, destino);
      };

      const criarControle = (classe, simbolo, texto) => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "galeria-controle " + classe;
        botao.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="' + (simbolo === "‹" ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6") + '"/></svg>';
        botao.setAttribute("aria-label", texto);
        botao.title = texto;
        botao.setAttribute("aria-controls", faixa.id);
        galeria.appendChild(botao);
        return botao;
      };
      const anterior = criarControle("galeria-controle--anterior", "‹", "Fotografia anterior");
      const proximo = criarControle("galeria-controle--proximo", "›", "Próxima fotografia");
      // Barra de navegação separada da área das fotografias.
      const navegacao = document.createElement("div");
      navegacao.className = "gp-galeria-navegacao";
      navegacao.setAttribute("role", "group");
      navegacao.setAttribute("aria-label", "Navegação da galeria");
      navegacao.append(anterior, proximo);
      galeria.appendChild(navegacao);
      const reduzir = matchMedia("(prefers-reduced-motion: reduce)");
      const emCelular = () => matchMedia("(max-width:767.98px)").matches;

      // A posição corresponde às fotos originais, sem os clones da rolagem circular.
      const posicao = document.createElement("div");
      posicao.className = "gp-galeria-posicao";
      const seletor = document.createElement("input");
      seletor.type = "range";
      seletor.min = "1";
      seletor.max = String(total);
      seletor.setAttribute("aria-label", "Selecionar fotografia");
      seletor.setAttribute("aria-controls", faixa.id);
      const contador = document.createElement("span");
      contador.setAttribute("aria-hidden", "true");
      const numero = document.createElement("strong");
      const formatar = n => String(n).padStart(String(total).length, "0");
      contador.append(numero, " / " + total);
      posicao.append(seletor, contador);
      navegacao.insertBefore(posicao, proximo);
      let atual = 0, timer = null, retomada = null, scrollFim = null, saltar = null;
      const atualizarIndicadores = () => {
        numero.textContent = formatar(atual + 1);
        seletor.style.setProperty("--progresso", (100 * atual / (total - 1)) + "%");
        seletor.value = String(atual + 1);
        seletor.setAttribute("aria-valuetext", "Fotografia " + (atual + 1) + " de " + total);
      };
      atualizarIndicadores();
      seletor.addEventListener("input", () => mover(seletor.valueAsNumber - 1, true));
      let programaticoAte = 0;
      const limparTempo = id => { if (id !== null) clearTimeout(id); };
      const parar = () => { if (timer !== null) clearInterval(timer); timer = null; };
      const ir = (foto, suave = true) => {
        if (!foto) return;
        programaticoAte = Date.now() + (suave ? 900 : 120);
        faixa.scrollTo({
          left: deslocamento(foto),
          behavior: suave && !reduzir.matches && !document.documentElement.classList.contains("gp-a11y-motion") ? "smooth" : "auto"
        });
      };
      const voltarAoOriginal = foto => {
        if (!foto) return;
        programaticoAte = Date.now() + 240;
        faixa.style.setProperty("scroll-behavior", "auto", "important");
        faixa.style.setProperty("scroll-snap-type", "none", "important");
        faixa.scrollLeft = deslocamento(foto);
        requestAnimationFrame(() => {
          faixa.style.removeProperty("scroll-behavior");
          faixa.style.removeProperty("scroll-snap-type");
        });
      };
      const mover = (i, manual = false) => {
        if (manual) {
          parar();
          limparTempo(retomada);
          retomada = setTimeout(iniciarAutomatico, 7000);
        }
        limparTempo(scrollFim);
        limparTempo(saltar);
        if (i >= total) {
          atual = 0;
          ir(clonesFim[0], true);
          saltar = setTimeout(() => voltarAoOriginal(fotos[0]), reduzir.matches ? 80 : 800);
        } else if (i < 0) {
          atual = total - 1;
          ir(clonesInicio[clonesInicio.length - 1], true);
          saltar = setTimeout(() => voltarAoOriginal(fotos[total - 1]), reduzir.matches ? 80 : 800);
        } else {
          atual = i;
          ir(fotos[atual], true);
        }
        atualizarIndicadores();
      };
      let manual=false, mouseSobreFotos=false;
      const pause=document.createElement('button');
      pause.type='button';pause.className='gp-pause';
      pause.setAttribute('aria-controls',faixa.id);
      const syncPause=()=>{
        pause.hidden=reduzir.matches||document.documentElement.classList.contains('gp-a11y-motion');
        pause.innerHTML=manual?'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>':'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 5v14M15 5v14"/></svg>';
        pause.setAttribute('aria-label',manual?'Retomar galeria':'Pausar galeria');
        pause.title=manual?'Retomar galeria':'Pausar galeria';
      };
      syncPause();
      navegacao.appendChild(pause);
      reduzir.addEventListener?.('change',()=>{syncPause();iniciarAutomatico()});
      new MutationObserver(syncPause).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
      pause.onclick=()=>{manual=!manual;limparTempo(retomada);syncPause();iniciarAutomatico()};
      const podeAvancar = () => {
        if(manual||mouseSobreFotos)return false;
        if (document.hidden || reduzir.matches || document.documentElement.classList.contains("gp-a11y-motion")) return false;
        if (document.activeElement!==pause && galeria.contains(document.activeElement)) return false;
        return true;
      };
      const iniciarAutomatico = () => {
        parar();
        if (!podeAvancar()) return;
        timer = setInterval(() => {
          if (podeAvancar()) mover(atual + 1);
          else parar();
        }, 5000);
      };
      const pausarTemporariamente = () => {
        parar();
        limparTempo(retomada);
        retomada = setTimeout(iniciarAutomatico, 7000);
      };

      anterior.addEventListener("click", event => {
        mover(atual - 1, true);
        if (event.detail > 0) anterior.blur();
      });
      proximo.addEventListener("click", event => {
        mover(atual + 1, true);
        if (event.detail > 0) proximo.blur();
      });
      document.addEventListener("gp:a11y-change", () => {
        if (document.documentElement.classList.contains("gp-a11y-motion")) parar();
        else iniciarAutomatico();
      });
      galeria.addEventListener("focusin", parar);
      galeria.addEventListener("focusout", () => setTimeout(iniciarAutomatico, 50));
      // Não usar :hover no celular: o toque pode simular hover persistente.
      faixa.addEventListener("pointerenter", event => {
        if(event.pointerType!=="mouse")return;
        mouseSobreFotos=true;
        parar();
      });
      faixa.addEventListener("pointerleave", event => {
        if(event.pointerType!=="mouse")return;
        mouseSobreFotos=false;
        iniciarAutomatico();
      });
      faixa.addEventListener("pointerdown", pausarTemporariamente, { passive: true });
      const terminarGesto = () => {
        // No celular, o navegador pode cancelar o ponteiro ao iniciar o deslize.
        // Retomar após o gesto, sem retirar o foco de quem navega por teclado.
        requestAnimationFrame(() => {
          if (document.activeElement === faixa) faixa.blur();
          pausarTemporariamente();
        });
      };
      faixa.addEventListener("pointerup", terminarGesto, { passive: true });
      faixa.addEventListener("pointercancel", terminarGesto, { passive: true });
      faixa.addEventListener("touchend", terminarGesto, { passive: true });
      faixa.addEventListener("touchcancel", terminarGesto, { passive: true });
      faixa.addEventListener("keydown", event => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          mover((atual + (event.key === "ArrowRight" ? 1 : total - 1)) % total, true);
        }
      });
      faixa.addEventListener("scroll", () => {
        if (Date.now() < programaticoAte) return;
        limparTempo(scrollFim);
        scrollFim = setTimeout(() => {
          const viewport = faixa.getBoundingClientRect();
          const centro = emCelular() ? viewport.left + viewport.width / 2 : viewport.left + 16;
          let melhor = 0, distanciaMinima = Infinity;
          itensTrilho.forEach((item, i) => {
            const r = item.getBoundingClientRect();
            const x = emCelular() ? r.left + r.width / 2 : r.left;
            const distancia = Math.abs(x - centro);
            if (distancia < distanciaMinima) { distanciaMinima = distancia; melhor = i; }
          });
          const base = clonesInicio.length;
          if (melhor < base) {
            atual = (total - base + melhor + total) % total;
            voltarAoOriginal(fotos[atual]);
          } else if (melhor >= base + total) {
            atual = (melhor - base - total) % total;
            voltarAoOriginal(fotos[atual]);
          } else {
            atual = melhor - base;
          }
          atualizarIndicadores();
          pausarTemporariamente();
        }, 160);
      }, { passive: true });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) parar();
        else iniciarAutomatico();
      });
      let larguraAnterior = faixa.clientWidth;
      window.addEventListener("resize", () => {
        // A barra de endereço móvel muda a altura da viewport ao rolar.
        // Não reiniciar o cronômetro quando a largura da galeria não mudou.
        const largura = faixa.clientWidth;
        if (largura === larguraAnterior) return;
        larguraAnterior = largura;
        parar();
        ir(fotos[atual], false);
        iniciarAutomatico();
      }, { passive: true });

      // Recentraliza no início depois que layout e fotos estiverem prontos.
      // O segundo frame e o evento load evitam que celulares mostrem o trilho
      // na posição zero enquanto imagens ainda estão carregando.
      const ajustarInicio = () => {
        if (atual !== 0) return;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (atual === 0) voltarAoOriginal(fotos[0]);
        }));
      };
      faixa.querySelectorAll("img").forEach(img => {
        if (!img.complete) img.addEventListener("load", ajustarInicio, { once: true });
      });
      window.addEventListener("pageshow", ajustarInicio, { once: true });
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (atual === 0) voltarAoOriginal(fotos[0]);
        iniciarAutomatico();
      }));
    });
  };
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", iniciar, { once: true });
  else iniciar();
})();
