# Auditoria final — AngoSocial

**Data:** 21 de Dezembro de 2026  
**Produção:** https://angosocial.vercel.app  
**Deployment:** `dpl_2bUznnAao85TF8ZCMtyjdNsTktRY` — READY/PROMOTED

## Resumo executivo

Foram corrigidos problemas de segurança de rotas e redireccionamento, removidos claims públicos sem suporte verificável e implantadas melhorias do OAuth Meta e validação de contas. As alterações foram compiladas e publicadas em produção. O login Meta, contudo, **não está pronto para uso real**: falta configurar as credenciais Meta e concluir os testes com uma conta real e os acessos/revisões exigidos pela Meta. Não se deve interpretar o deployment como aprovação ou validação da Meta.

## Implementado

- Protecção da área privada, inclusive `/ferramentas` e `/criar-qualquer-coisa`; o parâmetro `next` só aceita destino local seguro.
- Removida a possibilidade de entrar por uma conta de demonstração visível no login.
- Páginas públicas revistas: preços/subscrições, métricas, testemunhos, suporte e conteúdo demonstrativo deixaram de se apresentar como funcionalidades/dados reais. O calendário de exemplo está identificado como ilustrativo.
- Limpeza de lint que bloqueava a verificação de hooks e estado compartilhado do editor; componente demo não utilizado removido.
- OAuth Meta individual, com state temporário de utilização única/expiração, troca de token no servidor e token não devolvido ao browser. Função exige sessão na iniciação; contas consultadas por proprietário. Fluxo de colar token removido.
- Validação rigorosa dos hosts de perfil e bloqueio de redireccionamento na importação pública. Falhas da fonte não são convertidas em métricas fictícias.
- Edge Functions `meta-oauth` e `social-import` implantadas. A UI não apresenta conexão activa se a configuração OAuth estiver ausente.

## Verificações

| Verificação | Resultado |
|---|---|
| `npx tsc --noEmit` | Passou |
| `npm run build` | Passou; rotas compiladas |
| ESLint `src` | 0 erros, 28 avisos não bloqueantes |
| Rotas públicas `/`, `/login`, `/planos`, `/ajuda`, `/templates` | HTTP 200 |
| 22 rotas privadas sem sessão | Redireccionam para `/login?next=...` interno |
| Função `meta-oauth` | OPTIONS 200; sem sessão 401; callback sem state não vincula conta; sem secrets 503 informativo |
| `social-import` | Status 200; token manual 410; host/URL inseguros 400; bloqueio de leitura pública reportado sem dados inventados |
| OAuth real com Meta/conta cliente | **Não testado** — faltam credenciais e revisão/acesso da Meta |
| QA visual automatizado em browser | **Não executado** |

O smoke test do perfil público do Instagram foi bloqueado pelo ambiente de execução; portanto, não se comprovou a disponibilidade da fonte nem a recolha de métricas públicas.

## Requisitos pendentes para Meta

1. Configurar `META_APP_ID` e `META_APP_SECRET` nos secrets do Supabase (não em Vercel/browser/repositório).
2. Registar como callback exacto `https://qioynwnxerzmmouznukv.supabase.co/functions/v1/meta-oauth` na configuração OAuth da app Meta.
3. Fazer teste real de consentimento, retorno, persistência server-side, leitura, renovação/expiração e desligamento.
4. Obter da Meta os níveis de acesso, App Review e, conforme aplicável, Business Verification. Não há confirmação de aprovação.
5. Publicação automática não foi implementada e não é anunciada como disponível.

## Dados demonstrativos da conta de teste

Foi identificado no Supabase um utilizador reservado de demonstração e dados associados: 2 marcas, 2 projectos, 9 posts, 5 registos de ficheiros, 3 notificações, 3 registos de uso AI e 1 subscrição, além do perfil Auth. Não havia contas sociais ligadas nem concorrentes associados. Após o login demo ser removido, os dados de seed perderam a finalidade de autenticação de demonstração. Foram removidos os registos associados e os três objectos de storage correspondentes; o utilizador Auth e perfil também foram eliminados. Verificação posterior confirmou zero linhas para utilizador, perfil, marcas, projectos, posts, ficheiros e subscrição. As duas entradas de ficheiro de seed sem objecto de storage também foram limpas. Nenhum dado de outro utilizador foi visado. Isto remove apenas o conjunto de dados associado ao utilizador reservado de demonstração; não é uma alegação de que todos os conteúdos de exemplo existentes na plataforma foram eliminados.

## Estado final

As alterações locais foram implantadas e o domínio de produção está no deployment READY/PROMOTED. A aplicação compila e as verificações HTTP de rotas e Edge Functions passaram nos cenários descritos. Não declarar OAuth Meta funcional ou aprovado até concluir a configuração e o teste end-to-end real.
