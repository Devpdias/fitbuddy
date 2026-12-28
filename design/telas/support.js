// Motor mínimo que desenha as telas *.dc.html no navegador, sem instalar nada.
// Cada tela tem um template (<x-dc>) e uma classe Component. renderVals() devolve
// os valores que preenchem as lacunas {{ nome }} do template.
(() => {
  const semEstilo = document.createElement('style');
  semEstilo.textContent = 'x-dc{display:none}body{min-height:100vh;background:#E9E3D5}#app{width:max-content;margin:0 auto}';
  document.head.append(semEstilo);
  const vp = document.createElement('meta');
  vp.name = 'viewport'; vp.content = 'width=390';
  document.head.append(vp);

  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(s) { this.state = { ...this.state, ...(typeof s === 'function' ? s(this.state) : s) }; this._desenha?.(); }
    forceUpdate() { this._desenha?.(); }
  }

  // "a.b.c" -> contexto.a.b.c
  const pega = (caminho, ctx) => {
    const p = caminho.trim();
    if (p === 'true') return true;
    if (p === 'false') return false;
    return p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), ctx);
  };
  const preenche = (texto, ctx) => texto.replace(/{{(.*?)}}/g, (_, p) => pega(p, ctx) ?? '');
  const lacuna = (v) => v.replace(/^\s*{{|}}\s*$/g, '');

  // Template + contexto -> lista de nós prontos
  function monta(no, ctx) {
    if (no.nodeType === 3) return [document.createTextNode(preenche(no.data, ctx))];
    if (no.nodeType !== 1 || no.localName === 'helmet') return [];
    const filhos = (c) => [...no.childNodes].flatMap((f) => monta(f, c));
    if (no.localName === 'sc-if') return pega(lacuna(no.getAttribute('value')), ctx) ? filhos(ctx) : [];
    if (no.localName === 'sc-for') {
      const lista = pega(lacuna(no.getAttribute('list')), ctx) || [];
      return lista.flatMap((item, i) => filhos({ ...ctx, [no.getAttribute('as')]: item, $index: i }));
    }
    if (no.localName === 'dc-import') {
      const props = Object.fromEntries([...no.attributes].map((a) => [a.name, a.value]));
      const { template, Component } = COMPONENTES[props.name];
      const t = document.createElement('template');
      t.innerHTML = template;
      const c = new Component(props);
      return [...t.content.childNodes].flatMap((f) => monta(f, c.renderVals()));
    }
    const el = no.cloneNode(false);
    el._ev = {};
    for (const { name, value } of [...no.attributes]) {
      if (!value.includes('{{')) continue;
      if (name.startsWith('on')) {
        el.removeAttribute(name);
        el._ev[name.slice(2)] = pega(lacuna(value), ctx);
      } else el.setAttribute(name, preenche(value, ctx));
    }
    el.append(...filhos(ctx));
    return [el];
  }

  const liga = (el) => {
    for (const tipo of Object.keys(el._ev || {})) {
      if (el['_' + tipo]) continue;
      el['_' + tipo] = true;
      el.addEventListener(tipo, (e) => el._ev[tipo]?.(e));
    }
    [...(el.children || [])].forEach(liga);
  };

  // Atualiza só o que mudou, para não interromper transições nem o arrastar dos sliders
  function atualiza(pai, novos) {
    const velhos = [...pai.childNodes];
    novos.forEach((n, i) => {
      const v = velhos[i];
      if (!v) { pai.append(n); liga(n); return; }
      if (v.nodeType !== n.nodeType || v.nodeName !== n.nodeName) { v.replaceWith(n); liga(n); return; }
      if (n.nodeType === 3) { if (v.data !== n.data) v.data = n.data; return; }
      for (const a of [...v.attributes]) if (!n.hasAttribute(a.name)) v.removeAttribute(a.name);
      for (const a of [...n.attributes]) if (v.getAttribute(a.name) !== a.value) {
        v.setAttribute(a.name, a.value);
        if (a.name === 'value') v.value = a.value;
      }
      v._ev = n._ev;
      liga(v);
      atualiza(v, [...n.childNodes]);
    });
    velhos.slice(novos.length).forEach((v) => v.remove());
  }

  // Peças compartilhadas. Se mudar BarraInferior.dc.html, copie a mudança para cá.
  const COMPONENTES = {
    BarraInferior: {
      template: "<nav aria-label=\"Principal\" style=\"width: 390px; height: 84px; box-sizing: border-box; display: flex; padding: 2px 12px 0; background: #FFFCF4; border-top: 1.5px solid #E9E3D5; font-family: Nunito, sans-serif\"><sc-if value=\"{{ inicio }}\" hint-placeholder-val=\"{{ true }}\"><a href=\"Inicio.dc.html\" class=\"t\" aria-current=\"page\" style=\"flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; text-decoration: none; color: #446326; font-size: 12px; font-weight: 800; padding-top: 6px\"><span style=\"display: flex; align-items: center; justify-content: center; width: 58px; height: 32px; border-radius: 16px; background: #DFEBC6\"><svg aria-hidden=\"true\" width=\"23\" height=\"23\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#446326\" stroke-width=\"2.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"flex: none; \"><path d=\"M3 11.500 12 4l9 7.500V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z\"/></svg></span>Início</a></sc-if><sc-if value=\"{{ n_inicio }}\" hint-placeholder-val=\"{{ false }}\"><a href=\"Inicio.dc.html\" class=\"t\"  style=\"flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; text-decoration: none; color: #6B5C44; font-size: 12px; font-weight: 800; padding-top: 6px\"><span style=\"display: flex; align-items: center; justify-content: center; width: 58px; height: 32px; border-radius: 16px; background: transparent\"><svg aria-hidden=\"true\" width=\"23\" height=\"23\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#6B5C44\" stroke-width=\"2.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"flex: none; \"><path d=\"M3 11.500 12 4l9 7.500V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z\"/></svg></span>Início</a></sc-if><sc-if value=\"{{ alimentacao }}\" hint-placeholder-val=\"{{ false }}\"><a href=\"Alimentacao.dc.html\" class=\"t\" aria-current=\"page\" style=\"flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; text-decoration: none; color: #446326; font-size: 12px; font-weight: 800; padding-top: 6px\"><span style=\"display: flex; align-items: center; justify-content: center; width: 58px; height: 32px; border-radius: 16px; background: #DFEBC6\"><svg aria-hidden=\"true\" width=\"23\" height=\"23\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#446326\" stroke-width=\"2.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"flex: none; \"><path d=\"M7 3v7a2.500 2.500 0 0 1-5 0V3M4.500 3v18M17 21v-7h-3V8c0-3 1.500-5 3-5Z\" transform=\"translate(2 0)\"/></svg></span>Alimentação</a></sc-if><sc-if value=\"{{ n_alimentacao }}\" hint-placeholder-val=\"{{ true }}\"><a href=\"Alimentacao.dc.html\" class=\"t\"  style=\"flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; text-decoration: none; color: #6B5C44; font-size: 12px; font-weight: 800; padding-top: 6px\"><span style=\"display: flex; align-items: center; justify-content: center; width: 58px; height: 32px; border-radius: 16px; background: transparent\"><svg aria-hidden=\"true\" width=\"23\" height=\"23\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#6B5C44\" stroke-width=\"2.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"flex: none; \"><path d=\"M7 3v7a2.500 2.500 0 0 1-5 0V3M4.500 3v18M17 21v-7h-3V8c0-3 1.500-5 3-5Z\" transform=\"translate(2 0)\"/></svg></span>Alimentação</a></sc-if><sc-if value=\"{{ treinos }}\" hint-placeholder-val=\"{{ false }}\"><a href=\"Treinos.dc.html\" class=\"t\" aria-current=\"page\" style=\"flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; text-decoration: none; color: #446326; font-size: 12px; font-weight: 800; padding-top: 6px\"><span style=\"display: flex; align-items: center; justify-content: center; width: 58px; height: 32px; border-radius: 16px; background: #DFEBC6\"><svg aria-hidden=\"true\" width=\"23\" height=\"23\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#446326\" stroke-width=\"2.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"flex: none; \"><path d=\"M7 12h10M6 7v10M18 7v10M3 9.500v5M21 9.500v5\"/></svg></span>Treinos</a></sc-if><sc-if value=\"{{ n_treinos }}\" hint-placeholder-val=\"{{ true }}\"><a href=\"Treinos.dc.html\" class=\"t\"  style=\"flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; text-decoration: none; color: #6B5C44; font-size: 12px; font-weight: 800; padding-top: 6px\"><span style=\"display: flex; align-items: center; justify-content: center; width: 58px; height: 32px; border-radius: 16px; background: transparent\"><svg aria-hidden=\"true\" width=\"23\" height=\"23\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#6B5C44\" stroke-width=\"2.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"flex: none; \"><path d=\"M7 12h10M6 7v10M18 7v10M3 9.500v5M21 9.500v5\"/></svg></span>Treinos</a></sc-if><sc-if value=\"{{ conquistas }}\" hint-placeholder-val=\"{{ false }}\"><a href=\"Conquistas.dc.html\" class=\"t\" aria-current=\"page\" style=\"flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; text-decoration: none; color: #446326; font-size: 12px; font-weight: 800; padding-top: 6px\"><span style=\"display: flex; align-items: center; justify-content: center; width: 58px; height: 32px; border-radius: 16px; background: #DFEBC6\"><svg aria-hidden=\"true\" width=\"23\" height=\"23\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#446326\" stroke-width=\"2.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"flex: none; \"><path d=\"M7 4h10v5a5 5 0 0 1-10 0ZM7 5H4c0 3 1 5 3.500 5M17 5h3c0 3-1 5-3.500 5M12 14v4M8 21h8M9.500 18h5V21h-5Z\"/></svg></span>Conquistas</a></sc-if><sc-if value=\"{{ n_conquistas }}\" hint-placeholder-val=\"{{ true }}\"><a href=\"Conquistas.dc.html\" class=\"t\"  style=\"flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; text-decoration: none; color: #6B5C44; font-size: 12px; font-weight: 800; padding-top: 6px\"><span style=\"display: flex; align-items: center; justify-content: center; width: 58px; height: 32px; border-radius: 16px; background: transparent\"><svg aria-hidden=\"true\" width=\"23\" height=\"23\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#6B5C44\" stroke-width=\"2.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"flex: none; \"><path d=\"M7 4h10v5a5 5 0 0 1-10 0ZM7 5H4c0 3 1 5 3.500 5M17 5h3c0 3-1 5-3.500 5M12 14v4M8 21h8M9.500 18h5V21h-5Z\"/></svg></span>Conquistas</a></sc-if></nav>",
      Component: class extends DCLogic {


renderVals() {
const a=this.props.ativo??'inicio';const o={};['inicio','alimentacao','treinos','conquistas'].forEach(k=>{o[k]=a===k;o['n_'+k]=a!==k});return o;
}
},
    },
  };

  addEventListener('DOMContentLoaded', () => {
    const template = document.querySelector('x-dc');
    const codigo = document.querySelector('script[data-dc-script]').textContent;
    const Component = new Function('DCLogic', codigo + '; return Component;')(DCLogic);
    const tela = new Component({});
    const app = document.createElement('div');
    app.id = 'app';
    document.body.append(app);
    tela._desenha = () => atualiza(app, [...template.childNodes].flatMap((n) => monta(n, tela.renderVals())).filter((n) => n.nodeType === 1));
    tela._desenha();
    tela.componentDidMount?.();
  });
})();
