# Testes

- Validação proporcional: por edição, lint do arquivo (hook); por tarefa, tipos e testes relacionados (hook); na integração, `npm run check` completo.
- Mudança em `supabase/` pede também `npm run db:reset`, `npm run db:test` e `npm run db:isolation`, com o Docker ligado.
- Um teste precisa falhar quando o comportamento quebra. Bug corrigido deixa um teste que falhava antes.
- Simule a fronteira (service, rede, relógio), nunca a unidade testada.
- Não pule, enfraqueça nem apague teste para ficar verde.
- Relate o comando e o resultado real. O que não rodou é "não executado", com o motivo.

Estratégia: `docs/TESTING_STRATEGY.md`.
