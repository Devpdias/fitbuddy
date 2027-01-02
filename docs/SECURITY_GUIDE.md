# Guia de segurança

As regras curtas estão em `.claude/rules/security.md`. Os motivos, em [decisoes.md](decisoes.md) e na seção 6 de [planejamento.md](planejamento.md).

## Controles atuais

| Tema | Controle |
| --- | --- |
| Acesso aos dados | RLS em todas as tabelas, grants por coluna, teste com dois usuários |
| Funções | Públicas repassam para `private`, com `search_path` vazio e execução revogada de visitantes |
| Sessão | Cifrada no AsyncStorage, com a chave no SecureStore. `allowBackup` desligado no Android |
| Login | PKCE e a mesma mensagem para conta inexistente e senha errada |
| Chaves | `src/lib/env.ts` recusa chave que começa com `sb_secret_`, mas ainda aceita uma `service_role` antiga, em JWT. O app leva só a publicável |
| Menores | Idade mínima de 13 anos no app e no banco, aviso com aceite, sem estimativa de calorias nem objetivo de emagrecer até os 17 |

## Lista de auditoria

Para cada item: aprovado, reprovado, não se aplica ou não verificado.

1. Tabela nova tem RLS, grants mínimos e teste com dois usuários e com visitante.
2. Função `security definer` fica em `private`, confere o usuário e tem `search_path` vazio.
3. O app não envia id de outro usuário, XP, moeda ou preço que o servidor aceite sem conferir.
4. Nenhum segredo no código, no histórico ou em `EXPO_PUBLIC_*`.
5. Nenhum dado pessoal ou de saúde em log, erro, URL ou teste.
6. Trocar de conta apaga cache, stores e lembretes.
7. Links de entrada validam o que recebem.
8. Entradas têm limite no app e no banco.
9. Dado novo tem finalidade informada, consentimento quando preciso e exclusão junto com a conta.
10. Proteções dos 13 aos 17 anos valem no banco, não só na tela.
11. Permissão nativa nova é necessária, explicada e pedida na hora do uso.
12. Dependência nova não tem falha conhecida: `npm audit --omit=dev`.

## Pendências conhecidas

- Recusar também a `service_role` em JWT em `src/lib/env.ts`.
- Função nova em `private` ou `public` nasce executável por padrão no PostgreSQL. Toda migration que cria função precisa do `revoke` explícito de `public`, `anon` e `authenticated`.
- Exclusão da conta e exportação dos dados ainda não existem.
- Termos e política de privacidade são rascunhos.
- Metas de calorias dos 13 aos 17 anos: decidido exigir confirmação de plano feito por profissional e um piso próprio. Falta implementar, e o valor do piso precisa vir de um profissional.
- A forma de autorização do responsável depende de um advogado.

## Se um segredo vazar

1. Avise o responsável e revogue a chave no serviço de origem. Apagar do código não basta.
2. Troque a chave onde é usada.
3. Veja o histórico do git e os registros de acesso do período.
4. Registre o ocorrido. Se houve dado pessoal exposto, avalie a comunicação exigida pela LGPD.
