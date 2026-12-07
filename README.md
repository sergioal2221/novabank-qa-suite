# NovaBank QA Automation & Performance Suite

![NovaBank QA Pipeline](https://github.com/sergioal2221/novabank-qa-suite/actions/workflows/qa-pipeline.yml/badge.svg)

Repositorio de portafolio integral de **QA Automation & Performance Engineering** construido sobre **NovaBank**, una aplicación bancaria full-stack local (Node.js + Express + Swagger/OpenAPI) diseñada para demostrar pruebas de extremo a extremo siguiendo la pirámide de testing y flujo profesional de Git (Feature Branches, Pull Requests y CI/CD).

---

## Arquitectura del Repositorio

```text
novabank-qa-suite/
├── app/                     # Aplicación bajo prueba (API REST + UI Web + Swagger/OpenAPI)
├── docs/                    # Historias de usuario y criterios de aceptación (Scrum)
├── postman/                 # Colección exploratoria de API (JWT, roles y scripts)
├── e2e/                     # Suite E2E en Playwright + TypeScript (POM + Custom Fixtures)
├── api-restassured/         # Suite de regresión API en Java 21 + RestAssured + JUnit 5 + Maven
├── perf-jmeter/             # Plan de carga en Apache JMeter (Correlación JWT + SLA)
└── .github/workflows/       # Pipeline CI/CD en GitHub Actions (Linux paralelo + Artifacts)
```

---

## Stack Tecnológico y Cobertura

| Capa de Pruebas | Herramientas | Patrones y Prácticas Aplicadas |
| :--- | :--- | :--- |
| **Exploración API** | Postman, OpenAPI / Swagger | Manejo dinámico de JWT por variables, pruebas de autenticación (`401`) y autorización por rol (`403`). |
| **Regresión API (CI)** | Java 21, RestAssured, JUnit 5, Maven | Estructura BDD (`given/when/then`), `@BeforeAll` para tokens reutilizables y validación estricta de contratos con **JSON Schema**. |
| **Pruebas E2E (UI)** | Playwright, TypeScript | **Page Object Model (POM)**, **Custom Fixtures** (`customerDashboard`), locators semánticos (`getByTestId`, `getByRole`), auto-waiting y **Trace Viewer**. |
| **Rendimiento / Carga** | Apache JMeter 5.6.3 | Ejecución **Non-GUI** vía CLI, correlación dinámica con `JSON Extractor`, `Duration Assertion` (SLA < 500 ms) y **HTML Dashboard Report** (20 usuarios concurrentes, Ramp-Up 5s, 600 peticiones, `100% PASS`, `APDEX 1.000`). |
| **CI/CD y Control de Versiones** | Git, GitHub Actions | GitHub Flow (ramas por módulo y PRs), jobs en paralelo en `ubuntu-latest`, levantamiento automático del SUT y publicación de reportes (`if: always()`). |

---

## Defectos Detectados y Ciclo de Corrección

Durante el diseño y ejecución de las suites se identificaron y evidenciaron automáticamente 3 defectos funcionales y de contrato en el pipeline CI/CD (PR #6), los cuales fueron corregidos y validados en regresión verde en el PR #8:

| ID | Capa / Endpoint | Herramienta que lo atrapó | Comportamiento Esperado vs. Detectado | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **Bug #1** | Backend (`POST /api/transfers`) | Postman + RestAssured (`API-05`) | **Esperado:** rechazar transferencias con monto `0` devolviendo `400 Bad Request`. **Detectado:** procesaba la transferencia con `201 Created`. | Resuelto (PR #8) |
| **Bug #2** | Contrato (`GET /api/admin/audit`) | RestAssured + JSON Schema (`API-04`) | **Esperado:** `totalTransactions` de tipo `integer` según `audit-schema.json` y OpenAPI. **Detectado:** devolvía tipo `string` (`"4"`). | Resuelto (PR #8) |
| **Bug #3** | Frontend (Dashboard de Cliente) | Playwright E2E + Trace Viewer (`E2E-04`) | **Esperado:** al transferir `$50`, el saldo visible en pantalla (`account-balance`) se actualiza de `$2500.00` a `$2450.00`. **Detectado:** el historial se actualizaba, pero el saldo quedaba congelado en `$2500.00`. | Resuelto (PR #8) |
---

## Cómo Ejecutar Localmente

### 1. Levantar la aplicación NovaBank (SUT)
```bash
cd app
npm install
node server.js
```
* **App Web:** `http://localhost:3000`
* **Swagger UI:** `http://localhost:3000/api-docs`

### 2. Ejecutar suite E2E (Playwright)
```bash
cd e2e
npm install
npx playwright install chromium
npx playwright test
npx playwright show-report
```

### 3. Ejecutar suite de API (Java + RestAssured)
```bash
cd api-restassured
mvn test
```

### 4. Ejecutar prueba de carga (Apache JMeter en modo Non-GUI)
```bash
cd perf-jmeter
jmeter -n -t novabank-load.jmx -l results.jtl -e -o report
```
Abre `perf-jmeter/report/index.html` en tu navegador para inspeccionar el Dashboard de métricas (`APDEX`, `p95`, `Throughput` y gráficas).

---

## Pipeline CI/CD (GitHub Actions)

El archivo `.github/workflows/qa-pipeline.yml` se ejecuta automáticamente en cada `push` o `pull_request` hacia `main` (y bajo demanda mediante `workflow_dispatch`):

1. Levanta dos runners Linux (`ubuntu-latest`) en paralelo: **`API Tests (Java + RestAssured)`** y **`E2E Tests (Playwright)`**.
2. Inicia el servidor de NovaBank en segundo plano y verifica disponibilidad en el puerto `3000`.
3. Ejecuta las suites de regresión y sube como artefactos descargables el **HTML Report de Playwright** y los reportes **Surefire XML de Maven**.