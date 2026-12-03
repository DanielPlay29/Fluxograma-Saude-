# Arquitetura, tecnologias e dependências (versão 1.3)

## Componentes

```
Navegador (HTML, CSS, JavaScript em módulos ES, sem etapa de build)
 ├─ index.html + assets/js/publico.js ── página pública (modo demonstração ou estudo)
 │    └─ assets/js/core/triagem.js ──── motor de regras: 10 alertas + 60 regras (determinístico)
 ├─ entrar.html, app.html ───────────── área restrita (login, atendimentos, painel)
 └─ @supabase/supabase-js 2.45.4 ────── acesso ao Supabase com a chave pública
Supabase
 ├─ PostgreSQL + RLS ── unidades, regras, atendimentos, auditoria, configuracao_publica
 ├─ Auth ────────────── login de profissionais, gestores e administradores
 └─ Edge Functions (Deno)
      ├─ interpretar-publico ── IA da página pública (desligada por padrão)
      ├─ interpretar-sintomas ─ IA da área restrita
      └─ gerenciar-usuarios ─── criação de usuários pelo administrador
Serviços externos: Google Gemini API, Web Speech API, Google Maps, GitHub Pages, jsDelivr, Google Fonts
```

## Como a página pública decide

1. **Entrada:** na demonstração, um dos 8 casos fictícios (`assets/js/core/casos-demo.js`).
2. **Alertas:** 10 categorias de padrões de texto. Um alerta não negado leva à emergência.
3. **Regras:** 60 termos. Prevalece o nível mais complexo encontrado.
4. **Sem correspondência:** resposta de incerteza ("não foi possível orientar com segurança"), que não classifica a gravidade e remete a um profissional e ao 192.
5. **IA (só no modo de estudo, se ligada):** converte o relato em termos técnicos. Termos sem trecho literal no relato são descartados. **A IA não decide o destino** (v1.3): um termo da IA que corresponda a uma regra, sem que essa regra apareça literalmente no relato, é registrado como "sugestão da IA" e não muda o destino. Só alertas sugeridos pela IA elevam a resposta, para emergência.
6. **Reconhecimento (v1.3):** os termos das regras são procurados como palavras inteiras, aceitando plural em -s/-es.

## Inventário de dependências

| Dependência | Versão | Onde |
|---|---|---|
| @supabase/supabase-js | 2.45.4 (fixa) | Navegador (jsDelivr) e Edge Functions (`npm:`) |
| Chart.js | 4.4.6 | Painel (CDN) |
| jsPDF / jspdf-autotable | 2.5.2 / 3.8.4 | Relatórios em PDF (CDN) |
| SheetJS (xlsx) | 0.18.5 | Exportação de planilha (CDN) |
| Google Gemini API | modelo `gemini-3.6-flash` (variável `GEMINI_MODEL`) | Edge Functions |
| Node.js (testes) | ≥ 22.6; execução de referência 22.23.5 | Testes unitários e de integração simulada |
| Python + Playwright (testes) | 3.13 + 1.63.0 | Testes de interface e de acessibilidade |
| PostgreSQL (testes) | 16.15 | Testes do banco |

## Configurações relevantes (sem credenciais)

| Configuração | Onde | Valor publicado |
|---|---|---|
| `MODO_PUBLICO` | `assets/js/config.js` | `"demonstracao"` |
| `IA_PUBLICA` | `assets/js/config.js` | `false` |
| `configuracao_publica.modo` | Banco | `demonstracao` (só o administrador do banco altera) |
| `IA_PUBLICA_HABILITADA` | Segredo da Edge Function | Ausente (IA desligada) |
| `GEMINI_API_KEY`, `ALLOWED_ORIGIN` | Segredos da Edge Function | Não versionados |

A chave pública do Supabase fica em `config.js` por projeto: sozinha, ela não dá acesso a dados protegidos por RLS.
