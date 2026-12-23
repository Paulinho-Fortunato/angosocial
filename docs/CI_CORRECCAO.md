# Correcção do check SAST — passo manual (1 edição pequena, GitHub Web)

## Estado actual

Depois do merge do PR #1, o job de qualidade passou ✅, mas o job SAST
continua a falhar no **setup** (nunca chegou aos scanners):

> `Unable to resolve action aquasecurity/setup-trivy@v0.2.1, unable to find version v0.2.1`

Causa: a versão `trivy-action@v0.28.0` fixada no workflow referencia
internamente `setup-trivy@v0.2.1` — uma tag que **nunca existiu**
(as tags reais são `v0.2.6`, `v0.3.0`, `v0.3.1`…). Bug a montante, confirmado
nos `action.yaml` de ambas as repos.

Correcção: passar para **`trivy-action@v0.36.0`**, que fixa o setup-trivy
por SHA (`v0.2.6`) e mantém todos os inputs usados (`scan-type`, `scanners`,
`severity`, `exit-code`, `ignore-unfixed`).

O token da IA continua sem permissão `workflows` para alterar
`.github/workflows/*` directamente, por isso esta edição é feita na web
(1 linha). A versão completa e corrigida do ficheiro está em
[`docs/security-quality.yml`](security-quality.yml) nesta branch.

## Como aplicar (na branch do PR, `arena/20873422-angosocial`)

### Opção A — trocar só a versão (a mais rápida)

1. Abre `.github/workflows/security-quality.yml` nesta branch:
   `https://github.com/Paulinho-Fortunato/angosocial/blob/arena/20873422-angosocial/.github/workflows/security-quality.yml`
2. Lápis ✏️ → encontra a linha
   `uses: aquasecurity/trivy-action@v0.28.0`
   e troca para
   `uses: aquasecurity/trivy-action@v0.36.0`
3. “Commit changes” directamente nesta branch.

### Opção B — substituir o ficheiro todo

Igual à anterior, mas colando o conteúdo completo de
`docs/security-quality.yml` (já com a v0.36.0 e um comentário a explicar).

Depois do commit, os checks correm de novo sozinhos. É a primeira vez que
Semgrep/Gitleaks/Trivy executam mesmo — se algum scanner encontrar algo,
a anotação do check diz qual é o achado e trata-se na sessão seguinte.
As advisories `tar`/`sharp` já estão no `.trivyignore`.

(Opcional, depois de verde: apaga `docs/security-quality.yml` e este
`CI_CORRECCAO.md` pelo ícone do caixote do lixo, nesta branch.)
