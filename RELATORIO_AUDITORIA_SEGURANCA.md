# AngoSocial — Relatório inicial de segurança e qualidade

**Data da verificação:** 22-12-2026 (local Africa/Luanda)  
**Escopo:** código local em `/home/user/angosocial`, metadados do Supabase `qioynwnxerzmmouznukv` e configuração do processo de CI.  
**Tipo:** auditoria inicial, sem exploração agressiva. Não equivale a pentest nem a revisão externa.

## Resumo executivo

- **Críticas confirmadas:** 0 encontradas nas verificações efectuadas.
- **Altas confirmadas:** 3 advisories de dependências no `npm audit` (2 árvores afectadas: `@huggingface/transformers`/`sharp` e `tar`).
- **Médias confirmadas:** políticas RLS de leitura global em `comments` e `team_members`; as tabelas têm RLS ligado, mas políticas de leitura permissivas expõem linhas a qualquer cliente abrangido pela policy.
- **Segredo local:** o ficheiro `.env.local` contém uma credencial privilegiada Supabase. O ficheiro está coberto por `.gitignore`; não foi possível confirmar estado de tracking/histórico porque esta cópia de trabalho não contém `.git`. Não se imprime nem se inclui o valor neste relatório. Rotacionar se alguma vez foi commitado, partilhado ou exposto.
- **Automação:** adicionados workflow GitHub Actions, configuração Playwright e testes smoke. Ainda não activados numa execução GitHub, pois não foi detectado checkout Git nem repositório remoto nesta pasta.
- **Editor:** melhorados alinhamento magnético com guias visuais, atalhos (mover, duplicar, Undo/Redo, repor zoom), controlos de zoom no mobile e estado de erro/autosave. Build, TypeScript e smoke test passaram após as alterações.

## Achados

### H-01 — Dependências com advisories de alta gravidade
- **Gravidade:** Alta.
- **Estado:** confirmado pelo `npm audit` em 22-12-2026.
- **Localização:** `package-lock.json`; árvore `@huggingface/transformers@3.8.1` → `sharp@0.34.5`; `tar@7.5.24` sob `onnxruntime-node`.
- **Risco:** advisories publicados para componentes nativos e extracção de arquivos. O impacto prático depende dos caminhos em que estas dependências são invocadas e de entradas controladas por utilizadores.
- **Correcção proposta:** avaliar actualização compatível do Transformers e override/actualização transitiva do `tar`; testar remoção de fundo, runtime ONNX, build e exportação. Não foi aplicada actualização major automaticamente: a tentativa de instalar `@huggingface/transformers@4.3.2` terminou por falta de recursos (processo de extracção ONNX terminou com código 137), sem concluir instalação nem validar compatibilidade.
- **Seguimento:** aberto; não marcar como corrigido até actualizar e validar.

### M-01 — Leitura global de comentários
- **Gravidade:** Média; pode subir após confirmação do conteúdo e do modelo de colaboração.
- **Estado:** policy confirmada por consulta de metadados Supabase.
- **Localização:** `public.comments`, policy `comments read`, `SELECT`, expressão `true`.
- **Risco:** qualquer papel permitido pela policy pode ler comentários de todas as linhas, não apenas os comentários próprios/de publicações autorizadas.
- **Dados efectivamente expostos:** não foram consultadas linhas nem o seu conteúdo; exposição de dados reais não verificada.
- **Correcção proposta:** restringir SELECT ao dono do comentário e/ou ao owner da publicação e membros autorizados do projecto, de acordo com o produto. Aplicação suspensa até confirmar requisitos de partilha; não foi alterada a policy.

### M-02 — Leitura global de membros de equipa
- **Gravidade:** Média.
- **Estado:** policy confirmada por consulta de metadados Supabase.
- **Localização:** `public.team_members`, policy `team visible`, `SELECT`, expressão `true`. A tabela contém `project_id`, `user_id`, `role` e `created_at`.
- **Risco:** enumeração de IDs de utilizadores, project IDs e funções de equipa por clientes abrangidos pela policy.
- **Dados efectivamente expostos:** linhas não consultadas; exposição de valores reais não verificada.
- **Correcção proposta:** permitir SELECT apenas ao próprio membro e a utilizadores autorizados no projecto (p.ex. owner/admin), com policy sem recursão RLS. Não foi alterada sem confirmar o comportamento de colaboração esperado.

### M-03 — Credencial privilegiada em ficheiro local
- **Gravidade:** Alta se o ficheiro tiver sido publicado/partilhado; caso contrário, baixo risco local.
- **Estado:** presença confirmada no `.env.local`; tracking Git e exposição externa não verificáveis nesta cópia sem `.git`.
- **Risco:** uma chave `service_role` permite operações administrativas e contorna RLS.
- **Mitigação observada:** `.gitignore` inclui `.env*`; arquivo de deploy anterior exclui `.env.local`.
- **Acção urgente:** como o conteúdo foi lido durante a verificação, tratar a credencial como potencialmente exposta e rodá-la antes de nova publicação. Coordenar a substituição nos ambientes que a usam (incluindo Vercel, se aplicável) e nos scripts locais; não enviar a chave em chat. Manter `.env.local` fora de commits/artefactos. A rotação não foi executada automaticamente para evitar interromper serviços sem janela de manutenção.

### Informação de configuração
- Todas as 18 tabelas `public` devolvidas pela consulta têm `ROW LEVEL SECURITY` ligado.
- As políticas observadas em `profiles`, `brands`, `posts`, `projects`, `files`, `favorites`, `notifications`, `subscriptions`, `competitors`, `competitor_snapshots` e `ai_usage` têm condições de owner/user; validação de bypass com contas distintas ainda não foi executada.
- `storage.objects` tem políticas observadas para bucket `ficheiros` e ownership; limites de MIME/tamanho e autorização de cada fluxo de upload não foram testados end-to-end.
- `meta_oauth_states` tem RLS ligado e não apareceu nas policies listadas; acesso efectivo por roles não foi testado.
- A Edge Function `meta-oauth` usa service role no servidor e verifica o utilizador no início do fluxo. Revisão estática completa das Edge Functions em produção não foi possível porque o source local das funções não está versionado nesta cópia (há apenas ficheiros locais parciais).

## Testes executados e resultado

| Verificação | Resultado | Nota |
|---|---|---|
| `npm audit --json` | Falhou: 3 advisories High, 0 Critical | Detalhes acima. |
| `npm run build` antes de instalar Playwright | Passou | Build da alteração de UI anterior. |
| `npx playwright install chromium` | Passou | Chromium instalado localmente; WebKit não instalado. |
| Playwright smoke (primeira execução) | Resolvido após build limpo | A primeira execução ocorreu contra artefacto `.next` inconsistente e tentou abrir WebKit. Após build limpo e mudança para emulação Pixel 7/Chromium, os 20 testes passaram. |
| `npx tsc --noEmit` | Passou | TypeScript sem erros depois das alterações no editor. |
| `npx eslint src/components/editor/Editor.tsx` | Passou com 4 avisos preexistentes | Sem erros; avisos de variáveis/hooks não relacionados com as alterações desta ronda. |
| `npm run build` (após alterações editor/Playwright) | Passou | Next compilou, executou TypeScript e gerou as 36 páginas. Aviso do ambiente local Node 20; CI recomenda Node 22 e Vercel usa Node 26. |
| `npx playwright test` | Passou: 20/20 | Chromium desktop e emulação mobile; rotas públicas, formulários sem submissão, redirects privados e templates. Não cobre operações autenticadas. |
| Semgrep, Gitleaks, Trivy, OWASP ZAP CLI, Docker | Não instalados localmente | Configurados no workflow GitHub Actions ou previstos como execução manual passiva. Resultados ainda não existem. |
| Cloudflare Security Audit Skill | Não encontrado | Apenas skill Impeccable está presente; integração específica Cloudflare não adicionada. |
| GitHub Actions | Criado, ainda não executado | Necessita repositório GitHub, secrets de ambiente de teste e branch protection com checks obrigatórios. |

## Limitações e próximos passos

1. Rever e corrigir policies `comments` e `team_members` após confirmar regras de colaboração; testar acesso cruzado com duas contas de teste.
2. Resolver advisories High sem actualização major não validada; executar novamente `npm audit`, build, Playwright e remoção de fundo.
3. Corrigir o teste mobile para Chromium em viewport mobile e repetir build limpo. Ampliar a suite de forma gradual para editor, uploads com ficheiros de teste, persistência, calendário e projectos; evitar contas/dados de produção.
4. Executar Semgrep, Gitleaks e Trivy no GitHub; rever cada finding. Fazer ZAP Baseline apenas contra URL de staging explicitamente autorizada.
5. No GitHub, adicionar secrets de teste `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; activar branch protection e tornar os jobs `static-and-dependency-security` e `quality-and-e2e` obrigatórios antes de merge/deploy.
6. Confirmar se `.env.local` alguma vez foi enviado ou partilhado; rodar a credencial privilegiada se houver qualquer possibilidade de exposição.
