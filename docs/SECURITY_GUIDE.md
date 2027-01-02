# Guia de segurança

As regras curtas estão em `.claude/rules/security.md`. Os motivos, em [decisoes.md](decisoes.md) e na seção 6 de [planejamento.md](planejamento.md).

## Controles atuais

| Tema | Controle |
| --- | --- |
| Acesso aos dados | RLS em todas as tabelas, grants por coluna, teste com dois usuários |
| Funções | Públicas repassam para `private`, com `search_path` vazio e execução revogada de visitantes |
| Sessão | Cifrada no AsyncStorage, com a chave no SecureStore. `allowBackup` desligado no Android |
| Login | PKCE e a mesma mensagem para conta inexistente e senha errada |
| Chaves | `src/lib/env.ts` recusa chave que começa com `sb_secret_` e a `service_role` antiga, em JWT. O app leva só a publicável |
| Exclusão da conta | Pela própria pessoa, com a senha digitada até 5 minutos antes, conferida no banco. Apaga todas as linhas dela |
| Dados de saúde em erros | `complete_onboarding` e `save_goals` trocam o erro do PostgreSQL, que levaria a linha inteira para o log, por `invalid_data` |
| Menores | Idade mínima de 13 anos no app e no banco, aviso com aceite, sem objetivo de emagrecer até os 17. Nessa idade a estimativa de calorias não tem déficit, há um mínimo por pessoa no app e no banco, e qualquer outro valor pede a confirmação de um profissional. Data de nascimento não muda depois do onboarding |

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

- Função nova em `private` ou `public` nasce executável por padrão no PostgreSQL. Toda migration que cria função precisa do `revoke` explícito de `public`, `anon` e `authenticated`. `supabase/tests/permissoes.test.sql` falha se `anon` puder executar alguma.
- Exportação dos dados ainda não existe (fase 8).
- O servidor aceita trocar a senha sem a atual. O app já pede e envia a senha atual; falta ligar a exigência no painel do Supabase e conferir se `/nova-senha` continua funcionando.
- O registro de auditoria do Supabase Auth guarda o e-mail depois da exclusão. Falta decidir o prazo e citar na política de privacidade.
- Em `delete_account`, a limpeza de `auth.flow_state` é pulada se o projeto hospedado não der permissão. Conferir no remoto.
- Se a resposta da exclusão se perder na rede, tentar de novo mostra senha errada, embora a conta já não exista.
- A idade informada no cadastro não trava a do primeiro passo do onboarding.
- O fuso horário pode ser alterado pela API e adianta a maioridade em até um dia.
- Termos e política de privacidade são rascunhos.
- Metas de calorias dos 13 aos 17 anos: a fórmula é oficial, mas a aplicação dela no app precisa da revisão de um nutricionista. Sem sexo, altura ou peso, vale o mínimo geral de 1.200 kcal. A confirmação do profissional é declarada pela própria pessoa, e uma chamada direta à API pode gravar como estimativa qualquer valor acima do mínimo.
- A forma de autorização do responsável depende de um advogado.

## Se um segredo vazar

1. Avise o responsável e revogue a chave no serviço de origem. Apagar do código não basta.
2. Troque a chave onde é usada.
3. Veja o histórico do git e os registros de acesso do período.
4. Registre o ocorrido. Se houve dado pessoal exposto, avalie a comunicação exigida pela LGPD.
