# Versões avaliadas

O arquivo recebido não tinha o histórico do Git (`.git`). Por isso, as versões são identificadas pelo **hash SHA-256** dos arquivos. Ao publicar esta revisão no GitHub, crie as tags indicadas abaixo e cite o commit no TCC.

## Versão 1.0: apresentada na primeira versão do TCC (nov/2026)

| Item | SHA-256 |
|---|---|
| Arquivo `Fluxograma-Saude--main.zip` recebido | `877cb58b56ff33d8065cadc761aa00fdce3200096d8cc356a2629de99a9bbe64` |
| `assets/js/core/triagem.js` (motor de regras) | `d3c8f625b673a9676a14cfd112b9a7ebb2670fa4a24ec381b079d2fc60e64577` |
| `assets/js/publico.js` (página pública) | `00b200ce8b541cef01c20e1428ad0d09e8793b65556ff01be39369026ab697f5` |
| `supabase/functions/interpretar-publico/index.ts` | `79fa9e76a2fb389518dbd566e3acb19aa03050f749d1fddac1ea482f7f3ceac1` |

Comportamento: relato sem correspondência nas regras → **UBS por padrão**.

## Versão 1.1: revisão após o parecer (nov/2026)

- **Motor de regras sem alteração**: `triagem.js` tem o mesmo SHA-256 da versão 1.0. As regras e os alertas avaliados são os mesmos (ver `avaliacao/regras_versao_avaliada.json`).
- Mudanças: modo demonstração, resposta de incerteza no lugar da UBS por padrão, minimização de dados, testes reorganizados, protocolo de avaliação. Lista completa em [CHANGELOG.md](CHANGELOG.md).

## Versão 1.2: revisão conforme o documento de orientação (26/11/2026)

Versão anterior. Testes executados em 26/11/2026 (`relatorios/ambiente.txt`).

| Item | SHA-256 |
|---|---|
| `assets/js/core/triagem.js` | `18c50b6f61219ec7135b2366299981f1c9203ac9f2795de590c9a3ccf60c4bd6` |
| `assets/js/publico.js` | `e0a85959f8a58207785d382d44c0673f6317f10bdf092f4f5a765ba17a189124` |
| `supabase/functions/interpretar-publico/index.ts` | `723ec825b3b1891ac7a33f4913a8e2c1c1c250ddc5933b459d5bf4e86f7f842d` |
| `supabase/migrations/20261126000000_bloqueio_demonstracao.sql` | `57b46d43162a95c6e5075ddfcd3266c33443f1053caa5d709c8952e691a1d1f2` |

Mudanças em relação à 1.1: bloqueio da demonstração no servidor, mensagem de segurança, títulos não imperativos na demonstração, aviso de privacidade, correção de "grandes queimaduras" no motor, função da IA testável e testes separados em A/B/C. Os 40 cenários dão o mesmo resultado na 1.1 e na 1.2 (nenhum contém "queimaduras").

**Commit:** a preencher depois de enviar ao GitHub (passos abaixo). O arquivo recebido não tinha histórico Git.

## Versão 1.3: revisão técnica completa (03/12/2026) — versão descrita no TCC final

Identificação formal: **`MANIFESTO_SHA256.txt`**, com o SHA-256 completo de cada arquivo e o hash agregado. Testes executados em 03/12/2026 (`relatorios/`). Os 40 casos fictícios dão resultados idênticos na 1.2 e na 1.3 (`avaliacao/resultados/v1.2/` × `avaliacao/resultados/`).

O SHA-256 completo do motor de regras está no manifesto e em `avaliacao/regras_versao_avaliada.json`.

**Commit:** inexistente (o arquivo recebido não tinha histórico Git). Ao enviar ao GitHub, crie a tag `v1.3-tcc-final`.

## Como fixar no GitHub

```bash
# 1. no commit que corresponde à versão 1.0 (o que estava publicado antes desta revisão)
git tag -a v1.0-tcc -m "Versão apresentada na primeira versão do TCC" <commit-antigo>
# 2. depois de enviar esta revisão
git add -A && git commit -m "Versão 1.3: revisão técnica completa"
git tag -a v1.3-tcc-final -m "Versão descrita no TCC final"
git push origin main --tags
git rev-parse v1.3-tcc-final   # copie este hash para o TCC
```
