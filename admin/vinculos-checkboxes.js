(function () {
  'use strict';

  if (!window.CMS || !window.CMS.React) {
    console.error('[GPENSC] Sveltia CMS/React não disponível para registrar vínculos.');
    return;
  }

  const React = window.CMS.React;
  const h = React.createElement;
  const { useEffect, useMemo, useState } = React;

  function toArray(value) {
    if (Array.isArray(value)) return value.map(String);
    if (value && typeof value.toArray === 'function') return value.toArray().map(String);
    if (value && typeof value.toJS === 'function') {
      const plain = value.toJS();
      return Array.isArray(plain) ? plain.map(String) : [];
    }
    return value == null || value === '' ? [] : [String(value)];
  }

  function VínculosCheckboxes(props) {
    const { forID, value, onChange, field } = props;
    const [options, setOptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const selected = useMemo(() => toArray(value), [value]);
    const sourceFile = field && typeof field.get === 'function'
      ? field.get('source_file')
      : (field && typeof field === 'object' ? field.source_file : '');

    useEffect(() => {
      let active = true;
      async function load() {
        setLoading(true);
        setError('');
        try {
          if (!sourceFile) throw new Error('Arquivo de opções não configurado.');
          const base = new URL('../', window.location.href);
          const url = new URL(sourceFile.replace(/^\.\.\//, ''), base);
          const response = await fetch(url.href, { cache: 'no-store' });
          if (!response.ok) throw new Error('Não foi possível carregar a lista (' + response.status + ').');
          const text = await response.text();
          const parser = window.jsyaml || window.jsYaml || window.YAML;
          if (!parser || typeof parser.load !== 'function') throw new Error('Leitor YAML não disponível no painel.');
          const data = parser.load(text) || {};
          const items = Array.isArray(data.itens) ? data.itens : [];
          const list = items.filter(item => item && item.id).map(item => ({
            value: String(item.id),
            label: String(item.nome || item.titulo || item.id),
          }));
          if (active) setOptions(list);
        } catch (err) {
          if (active) setError(err && err.message ? err.message : 'Erro ao carregar as opções.');
        } finally {
          if (active) setLoading(false);
        }
      }
      load();
      return () => { active = false; };
    }, [sourceFile]);

    const labels = new Map(options.map(option => [option.value, option.label]));
    const toggle = (id) => {
      const next = selected.includes(id)
        ? selected.filter(item => item !== id)
        : [...selected, id];
      onChange(next);
    };

    return h('section', { id: forID, className: 'gpen-vinculos', 'aria-label': 'Vínculos disponíveis' },
      h('div', { className: 'gpen-vinculos__topo' },
        h('strong', null, selected.length + (selected.length === 1 ? ' selecionado' : ' selecionados')),
        selected.length > 0 ? h('button', {
          type: 'button',
          className: 'gpen-vinculos__limpar',
          onClick: () => onChange([]),
        }, 'Limpar seleção') : null
      ),
      loading ? h('p', { className: 'gpen-vinculos__estado' }, 'Carregando opções…') : null,
      error ? h('p', { className: 'gpen-vinculos__erro', role: 'alert' }, error) : null,
      !loading && !error && options.length === 0
        ? h('p', { className: 'gpen-vinculos__estado' }, 'Nenhuma opção cadastrada.')
        : null,
      h('div', { className: 'gpen-vinculos__lista' },
        options.map(option => h('label', { className: 'gpen-vinculos__opcao', key: option.value },
          h('input', {
            type: 'checkbox',
            checked: selected.includes(option.value),
            onChange: () => toggle(option.value),
          }),
          h('span', null, option.label)
        )),
        selected.filter(id => !labels.has(id)).map(id => h('label', {
          className: 'gpen-vinculos__opcao gpen-vinculos__antigo',
          key: 'legacy-' + id,
        },
          h('input', { type: 'checkbox', checked: true, onChange: () => toggle(id) }),
          h('span', null, id + ' — vínculo já cadastrado (opção não encontrada)')
        ))
      )
    );
  }

  window.CMS.registerFieldType('vinculos-checkboxes', VínculosCheckboxes);
  console.info('[GPENSC] Campo de vínculos múltiplos registrado.');
})();