"""
Verificação AUTOMATIZADA e PARCIAL de acessibilidade (não substitui auditoria WCAG
nem teste com usuários). Verifica, na página pública e no login:
  - idioma da página, título, um único h1 e ordem dos títulos;
  - nome acessível em botões, links e campos de formulário;
  - texto alternativo em imagens;
  - contraste de texto (WCAG 2.2, critério 1.4.3: 4,5:1; 3:1 para texto grande),
    apenas onde o fundo é cor sólida (fundos com gradiente são listados à parte);
  - navegação por teclado até os casos fictícios e o botão de envio;
  - área de toque mínima de 24×24 px (critério 2.5.8).
  - no celular (390 px): ausência de rolagem horizontal e fonte mínima de 12 px;
  - página do aviso de privacidade.
Uso: python3 tests/e2e/verificar_acessibilidade.py [arquivo_saida]
"""
import os
import sys

SAIDA = sys.argv[1] if len(sys.argv) > 1 else None
sys.argv = sys.argv[:1]  # o módulo importado lê sys.argv[1] como pasta de capturas
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testar_interface import BASE, preparar, servidor  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402


JS = r"""
() => {
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const visivel = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  function fundo(el) {
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return { gradiente: true };
      const c = rgb(cs.backgroundColor);
      if (c.length >= 3 && (c[3] === undefined || c[3] > 0.95)) return { cor: c };
    }
    return { cor: [255, 255, 255] };
  }
  const nome = (el) => (el.getAttribute('aria-label') || el.getAttribute('title') || el.innerText || el.value || '').trim()
    || (el.id && document.querySelector(`label[for="${el.id}"]`)?.innerText.trim()) || (el.closest('label')?.innerText.trim()) || '';
  const r = { idioma: document.documentElement.lang, titulo: document.title, h1: [...document.querySelectorAll('h1')].filter(visivel).length,
              semNome: [], semAlt: [], contraste: [], gradiente: 0, alvosPequenos: [], titulos: [] };
  document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea').forEach((el) => {
    if (!visivel(el) && !(el.type === 'radio')) return;
    if (!nome(el)) r.semNome.push(el.outerHTML.slice(0, 80));
    if (visivel(el) && el.type !== 'radio') { const b = el.getBoundingClientRect(); if ((b.width < 24 || b.height < 24) && el.tagName !== 'A') r.alvosPequenos.push(`${el.tagName} "${nome(el).slice(0, 30)}" ${Math.round(b.width)}x${Math.round(b.height)}`); }
  });
  document.querySelectorAll('img').forEach((i) => { if (!i.hasAttribute('alt')) r.semAlt.push(i.src); });
  document.querySelectorAll('h1,h2,h3,h4').forEach((h) => { if (visivel(h)) r.titulos.push(h.tagName + ' ' + h.innerText.trim().slice(0, 40)); });
  // Hierarquia: o primeiro título visível é h1 e não há salto de nível (ex.: h1 -> h3)
  r.saltos = [];
  let anterior = 0;
  document.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h) => {
    if (!visivel(h)) return;
    const n = Number(h.tagName[1]);
    if ((anterior === 0 && n !== 1) || (anterior && n > anterior + 1)) r.saltos.push(`${h.tagName} "${h.innerText.trim().slice(0, 30)}" depois de H${anterior || '-'}`);
    anterior = n;
  });
  const vistos = new Set();
  document.querySelectorAll('body *').forEach((el) => {
    if (!visivel(el)) return;
    const texto = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
    if (!texto) return;
    const cs = getComputedStyle(el);
    const f = fundo(el);
    if (f.gradiente) { r.gradiente++; return; }
    const c = rgb(cs.color); const a = c[3] ?? 1;
    const cor = c.slice(0, 3).map((v, i) => v * a + f.cor[i] * (1 - a));
    const L1 = lum(cor), L2 = lum(f.cor.slice(0, 3));
    const razao = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const px = parseFloat(cs.fontSize), negrito = Number(cs.fontWeight) >= 700;
    const grande = px >= 24 || (px >= 18.66 && negrito);
    const minimo = grande ? 3 : 4.5;
    const chave = `${texto.slice(0, 40)}|${razao.toFixed(2)}`;
    if (razao < minimo && !vistos.has(chave)) { vistos.add(chave); r.contraste.push(`${razao.toFixed(2)}:1 (mín. ${minimo}) "${texto.slice(0, 50)}" ${px}px`); }
  });
  return r;
}
"""


def relatorio(nome, r, linhas):
    linhas.append(f"\n## {nome}")
    linhas.append(f"- idioma: {r['idioma']!r} · título: {r['titulo']!r} · h1: {r['h1']}")
    linhas.append(f"- títulos visíveis: {' > '.join(r['titulos'])}")
    for chave, rotulo in [("saltos", "Hierarquia de títulos fora de ordem"), ("semNome", "Controles sem nome acessível"), ("semAlt", "Imagens sem alt"),
                          ("contraste", "Contraste abaixo do mínimo (fundo sólido)"), ("alvosPequenos", "Alvos menores que 24×24 px")]:
        itens = r[chave]
        linhas.append(f"- {rotulo}: {len(itens)}")
        linhas.extend(f"    · {x}" for x in itens)
    linhas.append(f"- Elementos de texto sobre gradiente (contraste NÃO verificado automaticamente): {r['gradiente']}")
    return len(r["saltos"]) + len(r["semNome"]) + len(r["semAlt"]) + len(r["contraste"]) + (0 if r["idioma"] == "pt-BR" else 1) + (0 if r["h1"] == 1 else 1)


def main():
    srv = servidor()
    linhas = ["# Verificação automatizada de acessibilidade (parcial)",
              "Não substitui auditoria WCAG 2.2 completa nem testes com pessoas com deficiência."]
    problemas = 0
    with sync_playwright() as pw:
        nav = pw.chromium.launch(args=["--no-sandbox"])
        ctx = nav.new_context(viewport={"width": 1280, "height": 900}, locale="pt-BR")
        preparar(ctx, [])
        p = ctx.new_page()
        p.goto(f"{BASE}/index.html")
        p.wait_for_selector("[name=caso]", state="attached")
        problemas += relatorio("Página pública (demonstração) — formulário", p.evaluate(JS), linhas)

        # Teclado: Tab até o grupo de casos, setas trocam o caso, Tab chega ao botão e Enter envia
        p.keyboard.press("Tab")
        alcancou = False
        for _ in range(15):
            if p.evaluate("document.activeElement && document.activeElement.name === 'caso'"):
                alcancou = True
                break
            p.keyboard.press("Tab")
        p.keyboard.press("ArrowRight")
        trocou = p.evaluate("document.querySelector('[name=caso]:checked').value") == "D2"
        foco_visivel = p.evaluate("getComputedStyle(document.activeElement.nextElementSibling).outlineStyle") != "none"
        while p.evaluate("document.activeElement.id") != "btn-enviar":
            p.keyboard.press("Tab")
        p.keyboard.press("Enter")
        p.wait_for_selector("#resultado:not(.oculto)")
        foco_resultado = p.evaluate("document.activeElement.id") == "resultado"
        linhas.append("\n## Teclado (página pública)")
        for ok, t in [(alcancou, "Tab alcança o grupo de casos fictícios"), (trocou, "setas trocam o caso selecionado"),
                      (foco_visivel, "foco visível no caso selecionado"), (foco_resultado, "após enviar, o foco vai para o resultado (anunciado por aria-live)")]:
            linhas.append(f"- {'OK ' if ok else 'FALHA'} {t}")
            problemas += 0 if ok else 1
        problemas += relatorio("Página pública — resultado", p.evaluate(JS), linhas)

        p.goto(f"{BASE}/entrar.html")
        problemas += relatorio("Login da área restrita", p.evaluate(JS), linhas)
        # Mensagem de erro anunciada a leitores de tela (região viva) após senha errada
        p.fill("#form-login [name=email]", "admin@teste.local")
        p.fill("#form-login [name=senha]", "errada123")
        p.click("#form-login button[type=submit]")
        p.wait_for_function("document.querySelector('#mensagem').innerText.trim().length > 0")
        viva = p.evaluate("(() => { const m = document.querySelector('#mensagem'); return m.getAttribute('role') === 'alert' || !!m.getAttribute('aria-live'); })()")
        linhas.append("\n## Mensagens de erro (login)")
        linhas.append(f"- {'OK ' if viva else 'FALHA'} erro de login exibido em região anunciada a leitores de tela (role=alert/aria-live)")
        problemas += 0 if viva else 1

        # Celular (390 px): rolagem horizontal, tamanho mínimo de fonte e relatório completo
        cel = nav.new_context(viewport={"width": 390, "height": 844}, locale="pt-BR", is_mobile=True, has_touch=True)
        preparar(cel, [])
        m = cel.new_page()
        m.goto(f"{BASE}/index.html")
        m.wait_for_selector("[name=caso]", state="attached")
        rolagem = m.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
        menor = m.evaluate("""() => Math.min(...[...document.querySelectorAll('body *')].filter(e => {
            const r = e.getBoundingClientRect(); return r.width > 0 && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
          }).map(e => parseFloat(getComputedStyle(e).fontSize)))""")
        linhas.append("\n## Celular (390 × 844 px)")
        for ok, t in [(not rolagem, "sem rolagem horizontal"), (menor >= 12, f"menor fonte de texto visível: {menor:.0f} px (mínimo adotado: 12 px)")]:
            linhas.append(f"- {'OK ' if ok else 'FALHA'} {t}")
            problemas += 0 if ok else 1
        problemas += relatorio("Página pública no celular", m.evaluate(JS), linhas)
        m.goto(f"{BASE}/privacidade.html")
        problemas += relatorio("Aviso de privacidade", m.evaluate(JS), linhas)
        cel.close()
        nav.close()
    srv.shutdown()
    linhas.append(f"\nTotal de problemas encontrados: {problemas}")
    texto = "\n".join(linhas)
    print(texto)
    if SAIDA:
        open(SAIDA, "w", encoding="utf-8").write(texto + "\n")


if __name__ == "__main__":
    main()
