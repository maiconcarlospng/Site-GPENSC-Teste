(function () {
  const html = window.html;
  const { useState, useEffect } = CMS.React;

  const normalizar = (value) => {
    if (Array.isArray(value)) return value.map(String);
    if (value && typeof value.toJS === "function") {
      const v = value.toJS();
      return Array.isArray(v) ? v.map(String) : [];
    }
    return value ? [String(value)] : [];
  };

  const VinculosCheckboxes = ({ forID, value, onChange, field }) => {
    const [opcoes, setOpcoes] = useState([]);
    const [erro, setErro] = useState("");
    const [carregando, setCarregando] = useState(true);
    const selecionados = normalizar(value);
    const arquivo = field && typeof field.get === "function" ? field.get("source_file") : "";

    useEffect(() => {
      let ativo = true;
      const carregar = async () => {
        try {
          const url = new URL(arquivo, window.location.href);
          const resposta = await fetch(url.toString(), { cache: "no-store" });
          if (!resposta.ok) throw new Error("Não foi possível carregar as opções.");
          const texto = await resposta.text();
          const yaml = window.jsyaml || window.jsYaml || window.YAML;
          if (!yaml || typeof yaml.load !== "function") throw new Error("O leitor de dados do painel não foi carregado.");
          const dados = yaml.load(texto) || {};
          const itens = Array.isArray(dados.itens) ? dados.itens : [];
          const novos = itens.filter(item => item && item.id).map(item => ({
            value: String(item.id),
            label: String(item.nome || item.titulo || item.id)
          }));
          if (ativo) setOpcoes(novos);
        } catch (e) {
          if (ativo) setErro(e && e.message ? e.message : "Erro ao carregar opções.");
        } finally {
          if (ativo) setCarregando(false);
        }
      };
      carregar();
      return () => { ativo = false; };
    }, [arquivo]);

    const alternar = (id) => {
      const novos = selecionados.includes(id)
        ? selecionados.filter(item => item !== id)
        : [...selecionados, id];
      onChange(novos);
    };

    const nomes = new Map(opcoes.map(item => [item.value, item.label]));
    const desconhecidos = selecionados.filter(id => !nomes.has(id));
    return html`
      <div class="gpen-vinculos" id=${forID}>
        <div class="gpen-vinculos__topo">
          <strong>${selecionados.length} ${selecionados.length === 1 ? "selecionado" : "selecionados"}</strong>
          ${selecionados.length > 0 && html`<button type="button" class="gpen-vinculos__limpar" onClick=${() => onChange([])}>Limpar seleção</button>`}
        </div>
        ${carregando && html`<p class="gpen-vinculos__estado">Carregando opções…</p>`}
        ${erro && html`<p class="gpen-vinculos__erro" role="alert">${erro}</p>`}
        ${!carregando && !erro && opcoes.length === 0 && html`<p class="gpen-vinculos__estado">Nenhuma opção cadastrada.</p>`}
        <div class="gpen-vinculos__lista">
          ${opcoes.map(item => html`
            <label class="gpen-vinculos__opcao" key=${item.value}>
              <input type="checkbox" checked=${selecionados.includes(item.value)} onChange=${() => alternar(item.value)} />
              <span>${item.label}</span>
            </label>
          `)}
          ${desconhecidos.map(id => html`
            <label class="gpen-vinculos__opcao gpen-vinculos__antigo" key=${id}>
              <input type="checkbox" checked onChange=${() => alternar(id)} />
              <span>${id} — vínculo já cadastrado (opção não encontrada)</span>
            </label>
          `)}
        </div>
      </div>
    `;
  };

  CMS.registerFieldType("vinculos-checkboxes", VinculosCheckboxes);
})();