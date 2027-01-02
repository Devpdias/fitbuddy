# Estratégia de testes

## Níveis

| Nível | Ferramenta | Onde | Cobre |
| --- | --- | --- | --- |
| Unitário | Jest | `src/**/*.test.ts` | Fórmulas, datas, validações, stores, erros |
| Tela e service | React Native Testing Library | `tests/` | Formulários, estados, chamadas ao service |
| Banco | pgTAP | `supabase/tests/` | RLS, funções, limites de idade |
| Isolamento | `scripts/check-isolation.mjs` | Supabase local | Dois usuários reais pela API |
| Equipe de agentes | `.claude/team/test-hooks.mjs` | Repositório temporário | Hooks e permissões |

## Quando rodar

| Momento | O que |
| --- | --- |
| A cada edição | ESLint do arquivo (hook) |
| Fim de tarefa | Tipos, lint e testes relacionados (hook) |
| Integração | `npm run check` |
| Mudança em `supabase/` | `npm run db:reset`, `npm run db:test`, `npm run db:isolation` |
| Versão | Tudo, mais aparelho real |

## Um bom teste

- Falha quando o comportamento quebra. Se nunca falhou, desconfie.
- Simula a fronteira (service, rede, relógio), não a unidade testada.
- Busca por papel e rótulo, como a pessoa usa a tela. `tests/helpers.tsx` monta o ambiente.
- Cobre limite, erro do servidor, falta de rede e vazio, não só o caminho feliz.
- Em saúde, testa 12, 13, 17 e 18 anos. Em dados, testa o acesso de outro usuário.
- Em prêmios, testa repetição e concorrência.

## Lacunas

- Não há teste E2E. O CI em `.github/workflows/ci.yml` roda `npm run check`, o empacotamento e os testes de banco.
- Nenhum teste roda em aparelho Android ou iOS real.
- Leitor de tela não é testado.
- Sem Docker, os testes de banco não rodam. Relate como "não executado".
