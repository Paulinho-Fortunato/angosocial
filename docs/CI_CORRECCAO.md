# Correcção dos checks do PR #1 — passo manual (2 minutos, GitHub Web)

## Porque precisas de fazer isto tu

Os 2 checks vermelhos do PR (`security-quality`) **já falhavam em `main`** —
não foram causados pelo PR:

1. **SAST… falha em 2s no “Set up job”** → `aquasecurity/trivy-action@0.28.0`
   não existe sem o prefixo `v`: a tag correcta é `@v0.28.0`.
2. **Build/TTL… falha em 25s** → faltam os *secrets* do GitHub
   `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

O token com que a IA acede ao GitHub **não tem permissão para alterar
ficheiros em `.github/workflows/`** (o GitHub rejeita o push), por isso estes
dois ajustes têm de ser aplicados na web. O ficheiro `.trivyignore` (aceitação
explícita das vulnerabilidades `tar`/`sharp` já documentadas) já foi enviado
normalmente.

## Opção A — substituir o ficheiro (recomendada)

1. No PR #1, muda para a branch **`arena/c1850c47-angosocial`** (no topo da
   lista de ficheiros do repositório, ou abre directamente:
   `https://github.com/Paulinho-Fortunato/angosocial/blob/arena/c1850c47-angosocial/.github/workflows/security-quality.yml`).
2. Clica no **lápis** (Edit this file).
3. Apaga **todo** o conteúdo e cola o conteúdo de
   [`docs/security-quality.yml`](security-quality.yml) (está nesta branch).
4. No fim da página, em “Commit changes”, escreve:
   `fix(ci): pin v0.28.0 do trivy-action e fallback de config no smoke test`
   e confirma em **Commit changes** (com a branch do PR seleccionada).
5. Os checks voltam a correr automaticamente. Depois passarem —
   ou mesmo antes, tanto faz — apaga os dois ficheiros auxiliares:
   abre `docs/security-quality.yml` e `docs/CI_CORRECCAO.md`, clica no
   **caixote do lixo** e confirma o commit (branch do PR).

## Opção B — duas edições pequenas

1. **Trivy:** na linha do passo “Trivy filesystem…”, troca
   `aquasecurity/trivy-action@0.28.0` por `aquasecurity/trivy-action@v0.28.0`.
2. **Config do smoke test:** no job `quality-and-e2e`, o bloco de env
   passa a usar fallbacks. A versão completa e correcta está em
   `docs/security-quality.yml` — se preferires editar à mão, o essencial é:
   onde hoje lê `secrets.NEXT_PUBLIC_SUPABASE_URL` (sem fallback), passar a
   `secrets.NEXT_PUBLIC_SUPABASE_URL || 'https://ci-placeholder.supabase.co'`,
   e o mesmo para a publishable key com `'sb_publishable_ci_placeholder'`.

## Alternativa permanente (opcional)

Em vez do fallback, podes adicionar os dois *secrets* reais em
**Settings → Secrets and variables → Actions → New repository secret**:

- `NEXT_PUBLIC_SUPABASE_URL` — de Supabase → Settings → API
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — idem (é a chave *publishable*,
  feita para ser pública; **nunca** a `SUPABASE_SECRET_KEY` neste campo)

Se os secrets existirem, o workflow usa-os automaticamente e o fallback
placeholder é ignorado.

## O que esperar depois

É a primeira vez que o SAST corre de verdade (Semgrep + Gitleaks + Trivy
nunca chegaram a executar por causa do pin). Se aparecer algum achado novo,
lê a anotação vermelha no check — são findings do código/lockfile actuais,
não desta correcção. As advisories `tar`/`sharp` já estão tratadas no
`.trivyignore` enviado.
