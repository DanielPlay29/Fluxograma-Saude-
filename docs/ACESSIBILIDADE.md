# Acessibilidade (versão 1.3)

Referência: WCAG 2.2. **Não há declaração de conformidade**: a verificação é parcial.

## Método

| Item | Detalhe |
|---|---|
| Ferramenta automatizada | `tests/e2e/verificar_acessibilidade.py`: script próprio sobre Playwright 1.63.0 (Python) e Chromium. **Não foram usados** axe-core, Lighthouse, WAVE nem outro verificador de mercado |
| Ferramenta manual | Cálculo da razão de contraste das cores das extremidades dos gradientes; inspeção do HTML e dos atributos ARIA |
| Leitores de tela | **Nenhum usado** (NVDA, JAWS, TalkBack e VoiceOver não testados) |
| Tamanhos | Computador 1280 × 900 px; celular 390 × 844 px (toque) |
| Telas | Página pública (formulário e resultado), login (incluindo mensagem de erro), página pública no celular, aviso de privacidade |
| Data | 03/12/2026 (`relatorios/A_acessibilidade.txt`) |

## Verificações

| Critério (WCAG 2.2) | Como | Resultado v1.3 |
|---|---|---|
| Contraste de texto (1.4.3) | Automatizado, só sobre fundo sólido | OK |
| Contraste sobre gradientes | Manual: cálculo das cores das extremidades | OK nas extremidades conferidas |
| Tamanho da fonte (celular) | Automatizado, mínimo adotado de 12 px | OK (12 px) |
| Navegação por teclado (2.1.1) e foco visível (2.4.7) | Automatizado: Tab, setas e Enter até o resultado | OK |
| Identificação dos campos (1.3.1, 4.1.2) | Automatizado: nome acessível em botões, links e campos | OK |
| Textos alternativos (1.1.1) | Automatizado | OK |
| Hierarquia de títulos (1.3.1) | Automatizado: primeiro título h1, sem salto de nível | OK; **corrigido na v1.3** (o login tinha h2 antes do h1) |
| Mensagens de erro (3.3.1, 4.1.3) | Automatizado: erro de login em região anunciada | OK; **corrigido na v1.3** (a mensagem não era anunciada) |
| Responsividade e reflow (1.4.10) | Automatizado: sem rolagem horizontal a 390 px | OK |
| Área de toque (2.5.8) | Automatizado: mínimo de 24 × 24 px | OK |
| Idioma (3.1.1) | Automatizado: `lang="pt-BR"` | OK |
| Leitura por leitor de tela | **Não executado** (sem NVDA, TalkBack ou VoiceOver neste ambiente) | Pendente |
| Ampliação de 200% e 400%, alto contraste, redução de movimento | **Não executado** | Pendente |
| Facilidade de navegação com usuários reais | **Não executado** (exige apreciação ética) | Pendente |

Também houve inspeção manual do código (HTML e ARIA). Não houve teste manual com tecnologia assistiva.

## Correções por versão

| Versão | Problema | Correção |
|---|---|---|
| 1.1 | Texto cinza com contraste de 3,3:1 | `#5f6e68` (≥ 4,9:1) |
| 1.1 | Cartão "UPA" com 4,2:1 | Gradiente escurecido (5,3:1) |
| 1.1 | Dois botões com 19–20 px de altura | Mínimo de 24 px |
| 1.2 | Texto de 11 px no celular | 12 px |
| 1.3 | Login com h2 antes do h1 | Destaque lateral virou parágrafo estilizado |
| 1.3 | Erro de login não anunciado a leitores de tela | `role="alert"` e `aria-live` |

## Roteiro manual pendente

Com NVDA e Chrome: (1) navegar só com Tab, Shift+Tab, setas e Enter até um resultado; (2) conferir se o aviso, cada caso e o resultado são lidos; (3) ampliar para 200% e conferir se nada some; (4) repetir no celular com TalkBack. Registrar data, aparelho, navegador e falhas.
