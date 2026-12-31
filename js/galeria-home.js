/* Galeria da home: navegação direta por toque, mouse ou teclado. */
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

      const reduzir = matchMedia("(prefers-reduced-motion: reduce)");
      const emCelular = () => matchMedia("(max-width:767.98px)").matches;
      faixa.setAttribute("role", "group");
      faixa.setAttribute("aria-label", "Fotografias do GPENSC. Deslize ou use as setas do teclado.");
      let atual = 0, scrollFim = null, saltar = null;
      let programaticoAte = 0;
      const limparTempo = id => { if (id !== null) clearTimeout(id); };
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
      const mover = i => {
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
      };

      // O toque usa a rolagem nativa. Só capturar o mouse após iniciar um arraste,
      // para preservar cliques em fotografias com link de evento.
      let inicio = null, arrastou = false;
      let velocidade = 0, ultimoX = 0, ultimoT = 0, impulso = 0;
      const gm = window.GPenscMotion;
      if (gm && 'IntersectionObserver' in window && Element.prototype.animate) {
        const barra = document.createElement('span');
        barra.className='gm-track';
        barra.setAttribute('aria-hidden','true');
        const botao = document.createElement('button');
        botao.type='button';
        botao.className='gm-control';
        botao.setAttribute('aria-label','Pausar avanço automático da galeria');
        botao.setAttribute('aria-pressed','false');
        galeria.append(barra,botao);
        faixa.querySelectorAll('.galeria-item').forEach(item=>{
          const img=item.querySelector('img');
          if(!img)return;
          if(!img.complete){
            item.classList.add('gm-pending');
            const fim=()=>item.classList.remove('gm-pending');
            img.addEventListener('load',fim,{once:true});
            img.addEventListener('error',fim,{once:true});
          }
          const texto=img.dataset.legenda||img.title||img.alt;
          if(texto){
            const legenda=document.createElement('span');
            legenda.className='gm-caption';legenda.setAttribute('aria-hidden','true');
            legenda.textContent=texto;item.append(legenda);
          }
        });
        let visivel=false, pausa=false, sobre=false, tocando=false, espera=0, ciclo;
        const ajustar=()=>{
          if(!visivel||pausa||sobre||tocando||espera||faixa.matches(':focus-within')||!gm.live()){
            ciclo?.pause();return;
          }
          if(ciclo){ciclo.play();return}
          ciclo=barra.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],
            {duration:gm.cfg.foto,easing:'linear'});
          ciclo.onfinish=()=>{
            ciclo=null;
            if(gm.live()&&visivel&&!pausa&&!sobre&&!tocando&&!espera&&!inicio)mover(atual+1);
            ajustar();
          };
        };
        const adiar=()=>{
          clearTimeout(espera);
          ciclo?.cancel();ciclo=null;
          espera=setTimeout(()=>{espera=0;ajustar()},2000);
        };
        botao.onclick=()=>{
          pausa=!pausa;botao.setAttribute('aria-pressed',String(pausa));ajustar();
        };
        galeria.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){sobre=true;ajustar()}});
        galeria.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){sobre=false;ajustar()}});
        faixa.addEventListener('focusin',ajustar);
        faixa.addEventListener('focusout',()=>requestAnimationFrame(ajustar));
        faixa.addEventListener('pointerdown',()=>{tocando=true;ajustar()});
        const soltar=()=>{if(tocando){tocando=false;adiar()}};
        for(const tipo of ['pointerup','pointercancel','blur'])window.addEventListener(tipo,soltar);
        faixa.addEventListener('wheel',adiar,{passive:true});
        faixa.addEventListener('keydown',adiar);
        gm.visible(galeria,on=>{visivel=on;ajustar()});
      }
      faixa.addEventListener("dragstart", evento => evento.preventDefault());
      faixa.addEventListener("pointerdown", evento => {
        arrastou = false;
        cancelAnimationFrame(impulso);faixa.classList.remove("gp-arrastando");velocidade=0;ultimoX=evento.clientX;ultimoT=performance.now();
        limparTempo(saltar);
        programaticoAte = 0;
        if (evento.pointerType !== "mouse" || evento.button !== 0) return;
        inicio = { x: evento.clientX, id: evento.pointerId, left: faixa.scrollLeft };
      });
      faixa.addEventListener("pointermove", evento => {
        if (!inicio || inicio.id !== evento.pointerId || !(evento.buttons & 1)) return;
        const delta = inicio.x - evento.clientX;
        if (!arrastou && Math.abs(delta) < 6) return;
        if (!arrastou) {
          arrastou = true;
          faixa.setPointerCapture(evento.pointerId);
          faixa.classList.add("gp-arrastando");
        }
        const now=performance.now();
        velocidade=(ultimoX-evento.clientX)/Math.max(8,now-ultimoT);
        ultimoX=evento.clientX;ultimoT=now;
        faixa.scrollLeft = inicio.left + delta;
      });
      const terminar = evento => {
        if (!inicio) return;
        inicio = null;
        const fim=()=>{
          faixa.classList.remove("gp-arrastando");
          if(arrastou)sincronizar();
        };
        if(!arrastou||evento.type!=='pointerup'||!gm?.live()||performance.now()-ultimoT>70||Math.abs(velocidade)<.12){fim();return}
        const x=faixa.scrollLeft,dist=Math.max(-150,Math.min(150,velocidade*88)),t0=performance.now();
        // Inércia adicional apenas no mouse. Touch mantém a física do navegador.
        const deslizar=t=>{
          const k=Math.min(1,(t-t0)/260);
          faixa.scrollLeft=x+dist*(1-(1-k)**3);
          if(k<1&&gm.live())impulso=requestAnimationFrame(deslizar);else fim();
        };
        impulso=requestAnimationFrame(deslizar);
      };
      faixa.addEventListener("pointerup", terminar);
      faixa.addEventListener("pointercancel", terminar);
      faixa.addEventListener("lostpointercapture", terminar);
      faixa.addEventListener("click", evento => {
        if (arrastou && evento.detail > 0) {
          evento.preventDefault();
          evento.stopImmediatePropagation();
        }
      }, true);
      faixa.addEventListener("keydown", event => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          mover(atual + (event.key === "ArrowRight" ? 1 : -1));
        }
      });
      const sincronizar = () => {
        if (inicio || Date.now() < programaticoAte) return;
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
        }, 160);
      };
      faixa.addEventListener("scroll", sincronizar, { passive: true });
      let larguraAnterior = faixa.clientWidth;
      window.addEventListener("resize", () => {
        // A barra de endereço móvel muda a altura da viewport ao rolar.
        // Não reiniciar o cronômetro quando a largura da galeria não mudou.
        const largura = faixa.clientWidth;
        if (largura === larguraAnterior) return;
        larguraAnterior = largura;

        ir(fotos[atual], false);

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

      }));
    });
  };
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", iniciar, { once: true });
  else iniciar();
})();
