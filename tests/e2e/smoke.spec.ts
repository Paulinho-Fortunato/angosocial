import { test, expect } from "@playwright/test";

const publicRoutes = [
  "/login",
  "/registo",
  "/templates",
  "/privacidade",
  "/termos",
  "/eliminacao-de-dados",
];

test.describe("rotas públicas", () => {
  for (const route of publicRoutes) {
    test(`${route} carrega sem erro`, async ({ page }) => {
      const response = await page.goto(route);
      expect(response?.status(), `HTTP de ${route}`).toBeLessThan(400);
      await expect(page.locator("body")).not.toBeEmpty();
    });
  }
});

test("login expõe formulário acessível e responsivo", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: /entrar na tua conta/i })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Palavra-passe")).toBeVisible();
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
});

test("registo apresenta campos obrigatórios sem submeter dados", async ({ page }) => {
  await page.goto("/registo");
  await expect(page.getByRole("heading", { name: /cria a tua conta/i })).toBeVisible();
  await expect(page.getByLabel("Nome")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Palavra-passe")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveAttribute("type", "email");
});

test("rotas privadas redireccionam para autenticação quando não há sessão", async ({ page }) => {
  for (const route of [
    "/dashboard", "/criar", "/criar-qualquer-coisa", "/calendario", "/marcas",
    "/ficheiros", "/projetos", "/ligacoes", "/conteudos", "/definicoes",
    "/equipa", "/ferramentas", "/ai", "/analytics", "/ideias", "/imagem",
    "/concorrentes", "/onboarding", "/previa", "/editor/audit-smoke-id",
  ]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login(?:\?|$)/);
  }
});

test("templates permitem pesquisar e navegar no mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/templates");
  await expect(page.getByRole("heading", { name: "Templates" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: /pesquisar templates/i })).toBeVisible();
});
