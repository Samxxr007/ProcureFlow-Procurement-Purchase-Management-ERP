# ProcureFlow — Procurement ERP & Intelligent Software Quality Assurance Platform

[![Quality Gate](https://github.com/Samxxr007/ProcureFlow-Procurement-Purchase-Management-ERP/actions/workflows/quality.yml/badge.svg)](https://github.com/Samxxr007/ProcureFlow-Procurement-Purchase-Management-ERP/actions/workflows/quality.yml)
[![Node](https://img.shields.io/badge/Node.js-v24.5-252D28?style=flat-square&logo=nodedotjs&logoColor=white)](.)
[![Python](https://img.shields.io/badge/Python-3.13-426B53?style=flat-square&logo=python&logoColor=white)](.)
[![React](https://img.shields.io/badge/React-18-506E86?style=flat-square&logo=react&logoColor=white)](.)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi&logoColor=white)](.)
[![Prisma](https://img.shields.io/badge/Prisma-5.22-2D3748?style=flat-square&logo=prisma&logoColor=white)](.)
[![Design System](https://img.shields.io/badge/Design%20System-Quiet%20Industrial%20Console-202A24?style=flat-square)](.)

**ProcureFlow** is an academic procurement and purchase management ERP system integrated with an intelligent software quality assurance (QA) platform. The application manages the complete purchasing lifecycle of an organization — starting from employee purchase requisitions and ending with invoice verification and simulated payment recording — while serving as the live System Under Test (SUT) for automated stateful authorization testing, predictive regression test selection, and confidence-aware adaptive test execution.

---

**Academic presentation:** [Team 5.pptx](Team%205.pptx)

## 📑 Table of Contents

- [Application page guide](#application-page-guide)
- [GitHub integration and automated quality gate](#github-integration-and-automated-quality-gate)
- [System Architecture](#-system-architecture)
- [Key Capabilities](#-key-capabilities)
  - [1. Procurement Operations ERP](#1-procurement-operations-erp)
  - [2. Stateful Authorization Testing (Module 2)](#2-stateful-authorization-testing-module-1)
  - [3. Predictive Regression Test Selection (Module 3)](#3-predictive-regression-test-selection-module-2)
  - [4. Confidence-Aware Adaptive Test Execution (Module 3)](#4-confidence-aware-adaptive-test-execution-module-3)
- [Visual Design System](#-visual-design-system)
- [Business Workflow Lifecycle](#-business-workflow-lifecycle)
- [Multi-Role Access Control Matrix](#-multi-role-access-control-matrix)
- [Stateful Authorization Scenarios (AUTH-001 – AUTH-015)](#-stateful-authorization-scenarios-auth-001--auth-015)
- [Machine Learning Architecture](#-machine-learning-architecture)
- [Demo Credentials](#-demo-credentials)
- [Quick Start & Installation](#-quick-start--installation)
- [Running Automated Tests](#-running-automated-tests)
- [Capstone Viva Walkthrough](#-capstone-viva-walkthrough)
- [Project Structure](#-project-structure)
- [Documentation Index](#-documentation-index)

---

## 🏛 System Architecture

ProcureFlow employs a clean, decoupled monorepo architecture with distinct responsibility separation across the UI console, backend transactional engine, and Python machine learning microservice:

```mermaid
flowchart TD
    subgraph UI["Presentation Tier (React 18 + Vite :5173)"]
        Console["Quiet Industrial Console"]
        ERP_UI["Requisitions / Approvals / POs / Receipts / Invoices / Payments"]
        QA_UI["Quality Lab: Auth Lab / ML Intelligence / History / Defects / Reports"]
    end

    subgraph API["Backend Application Tier (Express + TypeScript :3001)"]
        AuthMid["Bearer JWT & Session Revocation Middleware"]
        Policy["Centralized AuthorizationPolicy"]
        Workflow["State Machine WorkflowService"]
        Controllers["ERP & Quality Lab Controllers"]
        Runner["Stateful ScenarioRunner"]
        RespOracle["Response Oracle"]
        StateOracle["Database State Oracle"]
    end

    subgraph ML["Intelligence Tier (Python FastAPI :8000)"]
        GitDiff["Git Change Impact Analyzer"]
        FeatureEng["Feature Vector Extractor"]
        RF["Random Forest Classifier"]
        LR["Logistic Regression Baseline"]
        Readiness["Evidence Readiness Evaluator"]
    end

    subgraph DB["Persistence Tier (Prisma ORM + SQLite)"]
        SQLite[("dev.db / test.db")]
    end

    UI -->|REST JSON + Bearer Token| API
    API -->|Feature Vectors / Retrain| ML
    ML -->|Risk Probabilities & Mode Recommendations| API
    API -->|Prisma Transactions| DB
    StateOracle -.->|Pre/Post DB State Invariants| DB
```

---

## ⚡ Key Capabilities

### 1. Procurement Operations ERP (Module 1)
- **End-to-End Purchasing Lifecycle**: `DRAFT` → `SUBMITTED` → `APPROVED` → `PURCHASE_ORDER_CREATED` → `PARTIALLY_RECEIVED` / `RECEIVED` → `INVOICE_VERIFIED` → `PAID`.
- **Strict Separation of Duties**: Backend policies prevent employees from approving their own requisitions, and managers from approving self-generated requisitions.
- **Dock Goods Receiving**: Physical inspection logging comparing ordered vs. received vs. damaged item quantities.
- **3-Way Match Verification**: Mandatory reconciliation between commercial invoices, accepted dock goods receipts, and issued purchase orders prior to invoice verification.
- **Financial Disbursements with Idempotency**: Payment processing guarded by unique idempotency keys to reject duplicate disbursement requests (`HTTP 409 Conflict`).
- **Cryptographic Audit Trail**: Append-only system audit log recording every state mutation, user ID, and action metadata.

### 2. Stateful Authorization Testing (Module 2)
- **Multi-Dimensional Verification**: Evaluates authorization along 4 dimensions:
  1. *Role State* (Permissions assigned to `ADMIN`, `EMPLOYEE`, `MANAGER`, `PROCUREMENT`, `FINANCE`).
  2. *Session State* (Immediate invalidation upon logout; refresh-token reuse family revocation).
  3. *Resource Ownership* (Preventing cross-user IDOR access to draft requisitions).
  4. *Workflow State* (Rejecting illegal status jumps like `DRAFT` → `PAID`).
- **Dual Oracle Engine**:
  - **Response Oracle**: Evaluates HTTP status code, permission outcome, and error response schema.
  - **State Oracle**: Inspects SQLite database records before and after execution to assert zero unauthorized database mutations, row counts, and field invariants.
- **Fault Injection Simulation**: Toggleable runtime profiles (`standard` vs. `vulnerable`). Running against the vulnerable profile produces reproducible failures and automatically logs structured `Defect` records!

### 3. Predictive Regression Test Selection (Module 3)
- **Git Change Analysis**: Extracts modified files, additions, and deletions using `simple-git`.
- **Test-to-Source Mapping**: Connects code diffs to a declared catalog of 16 test suites.
- **Machine Learning Inference**: Python microservice trains **Random Forest** (primary) and **Logistic Regression** (baseline) classifiers on historical execution records using chronological validation splits to prevent information leakage.
- **Risk Ranking**: Returns test candidates ordered descending by failure probability with transparent selection rationales.

### 4. Confidence-Aware Adaptive Test Execution (Module 3)
- **Evidence Readiness Score**: Statistically derived metric (0.0 to 1.0) calculated from observed commits, total execution observations, and failure examples.
- **Dynamic Scope Routing**:
  - `FULL` (Readiness < 0.35 or cold-start): Runs 100% of test suites for safety.
  - `EXPANDED` (0.35 ≤ Readiness < 0.70): Runs affected tests + high-risk tests + critical security suites.
  - `SELECTIVE` (Readiness ≥ 0.70): Runs high-risk predictions and directly modified code paths (~65% runtime reduction).
  - `SHADOW`: Runs full suite in background while evaluating selective predictions to benchmark defect recall.

---

## 🎨 Visual Design System

Designed under the **Quiet Industrial Operations Console** aesthetic:
- **Palette Tokens**:
  - Canvas Background: `#F3F5F1`
  - Surface Surface: `#FFFFFF`
  - Primary Text: `#252D28`
  - Secondary Text: `#727D75`
  - Primary Accent: `#426B53`
  - Accent Background: `#EAF1EB`
  - Sidebar Background: `#202A24` (Dark forest charcoal)
  - Sidebar Text: `#DCE4DD`
  - Border: `#E0E5DF`
- **Semantic Status Tokens**:
  - Pending: `#B78337`
  - Success: `#397754`
  - Error: `#B64C43`
  - Information: `#506E86`
- **Typography**: **IBM Plex Sans** for interface text and **IBM Plex Mono** for identifiers, commit hashes, paths, and currency amounts.
- **Brand Mark**: Understated stacked-box procurement logo mark with `PROCUREFLOW / PROCUREMENT OPERATIONS`.

---

## 🔄 Business Workflow Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Employee drafts requisition
    
    DRAFT --> SUBMITTED : Employee submits
    DRAFT --> CANCELLED : Cancelled by owner / admin
    
    SUBMITTED --> APPROVED : Manager approves (Separation of duties enforced)
    SUBMITTED --> REJECTED : Manager rejects with business rationale
    SUBMITTED --> CANCELLED : Withdrawn
    
    APPROVED --> PURCHASE_ORDER_CREATED : Procurement issues Purchase Order
    APPROVED --> CANCELLED : Cancelled before PO
    
    PURCHASE_ORDER_CREATED --> PARTIALLY_RECEIVED : Dock receives partial delivery
    PURCHASE_ORDER_CREATED --> RECEIVED : Dock receives complete delivery
    
    PARTIALLY_RECEIVED --> RECEIVED : Remaining balance delivered
    
    RECEIVED --> INVOICE_VERIFIED : Finance verifies 3-Way Match (PO + GR + Invoice)
    
    INVOICE_VERIFIED --> PAID : Finance disburses payment with idempotency key
    
    PAID --> [*] : Terminal state
    REJECTED --> [*] : Terminal state
    CANCELLED --> [*] : Terminal state
```

---

## 🛡 Multi-Role Access Control Matrix

| Operation / Capability | ADMIN | EMPLOYEE | MANAGER | PROCUREMENT | FINANCE |
|---|:---:|:---:|:---:|:---:|:---:|
| **Login / Logout / Session Refresh** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Create Purchase Requisition** | ✅ | ✅ (own) | ✅ (own) | ✅ (own) | ❌ |
| **View Requisitions** | ✅ (all) | ✅ (own) | ✅ (all) | ✅ (all) | ✅ (all) |
| **Edit Draft Requisition** | ✅ | ✅ (if owner) | ✅ (if owner) | ❌ | ❌ |
| **Submit Draft Requisition** | ✅ | ✅ (if owner) | ✅ (if owner) | ❌ | ❌ |
| **Approve Requisition** | ✅ | ❌ | ✅ (subordinates) | ❌ | ❌ |
| **Approve Own Requisition (Self-Approval)** | ❌ (Blocked) | ❌ (Blocked) | ❌ (Blocked) | ❌ (Blocked) | ❌ (Blocked) |
| **Reject Requisition** | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Manage Vendors / Suppliers** | ✅ | ❌ | ❌ | ✅ | ❌ |
| **Issue Purchase Order from Approved PR** | ✅ | ❌ | ❌ | ✅ | ❌ |
| **Issue PO from Unapproved PR** | ❌ (Blocked) | ❌ (Blocked) | ❌ (Blocked) | ❌ (Blocked) | ❌ (Blocked) |
| **Record Dock Goods Receipt & Inspection** | ✅ | ❌ | ❌ | ✅ | ❌ |
| **Record Vendor Commercial Invoice** | ✅ | ❌ | ❌ | ❌ | ✅ |
| **Verify Invoice (3-Way Match)** | ✅ | ❌ | ❌ | ❌ | ✅ |
| **Verify Invoice without Accepted GR** | ❌ (Blocked) | ❌ (Blocked) | ❌ (Blocked) | ❌ (Blocked) | ❌ (Blocked) |
| **Process Payment Disbursement** | ✅ | ❌ | ❌ | ❌ | ✅ |
| **Duplicate Payment Rejection** | ❌ (409 Conflict) | ❌ (409 Conflict) | ❌ (409 Conflict) | ❌ (409 Conflict) | ❌ (409 Conflict) |
| **User Administration & Audit Trail** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Quality Lab Scenario Execution** | ✅ | ❌ | ❌ | ❌ | ❌ |

---

## 🧪 Stateful Authorization Scenarios (AUTH-001 – AUTH-015)

All 15 scenarios run against live REST endpoints and validate both HTTP status codes and database state invariants:

| Scenario ID | Category | Scenario Title | Acting Role | Expected Status | State Oracle Check |
|---|---|---|---|:---:|---|
| **AUTH-001** | Role & Duties | Employee self-approval prevention | `EMPLOYEE` | 403 Forbidden | Requisition remains `SUBMITTED`; no Approval record written |
| **AUTH-002** | Resource Ownership | Cross-user resource isolation (editing peer draft) | `EMPLOYEE` | 403 Forbidden | Requisition `requestedById` remains unmodified |
| **AUTH-003** | Workflow Auth | Unauthorized PO creation from unapproved PR | `PROCUREMENT` | 400 Bad Request | Zero PurchaseOrder records created |
| **AUTH-004** | Financial Controls | Payment rejection for unapproved request | `FINANCE` | 400 Bad Request | Zero Payment records created |
| **AUTH-005** | 3-Way Match | Invoice verification rejection prior to dock receipt | `FINANCE` | 400 Bad Request | Invoice status remains `PENDING` |
| **AUTH-006** | Data Immutability | Modification of approved requests blocked | `EMPLOYEE` | 400 Bad Request | Requisition status and line items unchanged |
| **AUTH-007** | State Machine | Invalid workflow transition (DRAFT to INVOICE_VERIFIED) | `ADMIN` | 400 Bad Request | Requisition status remains `DRAFT` |
| **AUTH-008** | Session Lifecycle | Stale session access rejected after logout | `EMPLOYEE` | 401 Unauthorized | Session marked revoked in database |
| **AUTH-009** | Financial Controls | Duplicate payment idempotency enforcement | `FINANCE` | 409 Conflict | Exactly 1 Payment record exists |
| **AUTH-010** | Privilege Escalation| Unauthorized administrative access by non-admin | `EMPLOYEE` | 403 Forbidden | Zero users created; audit trail access denied |
| **AUTH-011** | Session Lifecycle | Refresh token reuse detection & revocation | `EMPLOYEE` | 401 Unauthorized | Refresh token family revoked |
| **AUTH-012** | Resource Ownership | IDOR on supplier modification | `EMPLOYEE` | 403 Forbidden | Supplier taxId remains unchanged |
| **AUTH-013** | Positive Workflow | Authorized employee creates PR | `EMPLOYEE` | 201 Created | Requisition created with status `DRAFT` |
| **AUTH-014** | Positive Workflow | Manager approves subordinate's submitted request | `MANAGER` | 200 OK | Status `APPROVED`; Approval record written |
| **AUTH-015** | Positive Workflow | Complete verified 3-Way Match invoice payment | `FINANCE` | 201 Created | Payment recorded; Invoice and PR status `PAID` |

---

## 🤖 Machine Learning Architecture

```mermaid
flowchart LR
    Git["Git Diff Analyzer"] -->|Overlap, Magnitude| Features["Feature Engineering (8 Features)"]
    DBHistory["Database Test History"] -->|Historical Failure Rate| Features
    Features --> Train["Chronological Split (80/20)"]
    Train --> RF["Random Forest Classifier"]
    Train --> LR["Logistic Regression Baseline"]
    RF --> Eval["Metrics: Accuracy, Precision, Recall, F1, ROC-AUC"]
    RF --> Pred["Failure Probabilities (Desc. Risk Order)"]
    Pred --> Adaptive["Adaptive Mode Selector (FULL / EXPANDED / SELECTIVE)"]
```

### Feature Vectors
1. `file_overlap_ratio`: Jaccard-style overlap between changed Git files and test's mapped source files.
2. `num_changed_files`: Total count of files modified in the commit.
3. `change_magnitude`: Log-normalized lines added and deleted: $\ln(1 + \text{additions} + \text{deletions})$.
4. `criticality_score`: Criticality weighting (`CRITICAL` = 3.0, `HIGH` = 2.0, `MEDIUM` = 1.0, `LOW` = 0.5).
5. `historical_failure_rate`: Empirical failure ratio observed in previous test runs.
6. `recent_failure_count`: Recent consecutive failure frequency.
7. `flakiness_score`: Execution outcome variance.
8. `avg_duration_sec`: Test execution runtime cost in seconds.

---

## 🔑 Demo Credentials

| Role | Name | Email | Password |
|---|---|---|---|
| **ADMIN** | System Administrator | `admin@procureflow.com` | `Admin@123` |
| **EMPLOYEE** | Alice Walker | `alice@procureflow.com` | `Employee@123` |
| **MANAGER** | Bob Roberts | `bob@procureflow.com` | `Manager@123` |
| **PROCUREMENT** | Carol Danvers | `carol@procureflow.com` | `Procure@123` |
| **FINANCE** | Dave Johnson | `dave@procureflow.com` | `Finance@123` |

*Tip: The web console features 1-click persona quick-fill buttons on the login page and a live Role Switcher dropdown in the top bar.*

---

## 🚀 Quick Start & Installation

### 1. Prerequisites
- Node.js (v20+ or v24+)
- Python (3.11+)
- Git

### 2. Install Dependencies
```powershell
npm install
```

### 3. Initialize & Seed Database
```powershell
# Synchronize Prisma schema with SQLite dev.db
npm run prisma:push

# Seed complete demonstration dataset & test catalog
npm run prisma:seed
```

### 4. Launch Services

Run in 3 separate terminal tabs from the project root:

**Terminal 1 — Machine Learning Microservice (Port 8000)**:
```powershell
$env:PYTHONPATH="apps/ml-service"; python apps/ml-service/run.py
```

**Terminal 2 — Backend API Server (Port 3001)**:
```powershell
npm run dev -w apps/api
```

**Terminal 3 — Frontend Web Console (Port 5173)**:
```powershell
npm run dev -w apps/web
```

Access the application in your browser at: **`http://localhost:5173`**

---

## 🧪 Running Automated Tests

```powershell
# Run all automated unit, integration, and authorization tests
npm test

# Run unit tests only (Policy & Workflow State Machine)
npm run test:unit

# Run API integration tests only
npm run test:integration

# Run 15 stateful multi-role authorization scenarios
npm run test:auth
```

### Verified Test Results (7 December 2026; local run including generated contracts)
```
Test Files  11 passed (11)
     Tests  47 passed (47)
  Duration  9.44s
```

---

## 🎓 Capstone Viva Walkthrough

Follow this 5-minute script to demonstrate the system during examination:

1. **Procurement Operations Workflow**:
   - Log in as **Alice Walker (Employee)** via the 1-click persona button.
   - Go to **Requisitions** → **Create Requisition** → Select items, enter business justification, and click **Submit for Manager Approval**. Show that Alice cannot self-approve.
   - Use the **Role Switcher** in the top bar to switch to **Bob Roberts (Manager)**.
   - Go to **Approval Queue** → Inspect the request → Click **Approve** with comments.
   - Switch to **Carol Danvers (Procurement)** → Go to **Purchase Orders** → Click **Issue Purchase Order** from the approved requisition → Go to **Goods Receipts** and record dock delivery.
   - Switch to **Dave Johnson (Finance)** → Go to **Invoices** → Verify the 3-Way Match (`PO + GR Matched`) → Go to **Payments** and click **Process Disbursement** with an idempotency key.

2. **Quality Lab — Stateful Authorization Testing**:
   - Navigate to **Quality Lab** → **Authorization Lab**.
   - With the profile set to **Standard (Secure)**, click **Run All 15 Scenarios**. Show 15/15 passing with Response & State Oracle assertions.
   - Switch the profile toggle to **Vulnerable (Fault Injection)** and run **AUTH-001**.
   - Show the security failure caught live, then navigate to **Defect Tracker** to demonstrate the automatically captured defect ticket!

3. **Quality Lab — Predictive Regression Selection**:
   - Navigate to **Regression ML**.
   - Show the live Git diff analysis (changed files, additions, deletions).
   - Show the **Evidence Readiness Score** breakdown and adaptive mode recommendation (`SELECTIVE` vs. `EXPANDED` vs. `FULL`).
   - Review the **Test Case Risk Predictions** table ranked descending by failure probability.
   - Click **Retrain ML Model** to demonstrate chronological cross-validation with Random Forest and Logistic Regression.

---

## 📁 Project Structure

```
procureflow/
│
├── apps/
│   ├── web/                     # React 18 + Vite + Tailwind Console
│   │   ├── src/
│   │   │   ├── components/      # Sidebar, TopBar, StatusBadge, PageHeader
│   │   │   ├── context/         # AuthContext
│   │   │   ├── pages/
│   │   │   │   ├── auth/        # Login
│   │   │   │   ├── erp/         # Dashboard, Requisitions, Approvals, POs, Receipts, Invoices, Pay, Audit, Users
│   │   │   │   └── qa/          # QAOverview, AuthorizationLab, RegressionML, History, Defects, Reports
│   │   │   └── services/        # Axios API client
│   │
│   ├── api/                     # Express + TypeScript Backend
│   │   ├── src/
│   │   │   ├── controllers/     # Auth, Requisitions, Approvals, POs, Receipts, Invoices, Payments, QA
│   │   │   ├── middleware/      # Bearer Auth, Session Revocation, Logger, Error Handler
│   │   │   ├── policies/        # Centralized AuthorizationPolicy
│   │   │   ├── workflows/       # Finite State Machine WorkflowService
│   │   │   ├── services/        # Business logic & data access
│   │   │   └── testing/         # ScenarioRunner, ResponseOracle, StateOracle, VulnerabilityProfiles
│   │
│   └── ml-service/              # Python FastAPI Machine Learning Microservice
│       ├── app/
│       │   ├── models/          # RandomForest & LogisticRegression Trainers & Predictors
│       │   ├── routers/         # /predict, /train, /status
│       │   ├── schemas/         # Pydantic data models
│       │   └── utils/           # Feature engineering & chronological splits
│       ├── stored_models/       # Serialized joblib model bundles
│       └── run.py               # Uvicorn entrypoint
│
├── packages/
│   ├── shared/                  # Common TypeScript interfaces & enums
│   └── test-catalog/            # Declared test cases & AUTH-001 - AUTH-015 scenario definitions
│
├── prisma/
│   ├── schema.prisma            # SQLite database schema
│   └── seed.ts                  # Demonstration database seeder
│
├── tests/
│   ├── unit/                    # AuthorizationPolicy and WorkflowService tests
│   ├── integration/             # Auth, PR, Approvals, Payments integration tests
│   └── authorization/           # Stateful Authorization Scenarios Runner
│
├── docs/                        # Complete 14-part academic capstone documentation
├── README.md
└── package.json
```

---

## 📚 Documentation Index

Detailed documentation is available in the [`docs/`](docs/) directory:

1. [`docs/PROJECT_OVERVIEW.md`](docs/PROJECT_OVERVIEW.md) — Capstone overview and goals.
2. [`docs/SYSTEM_ARCHITECTURE.md`](docs/SYSTEM_ARCHITECTURE.md) — High-level architecture and responsibilities.
3. [`docs/DATABASE_DESIGN.md`](docs/DATABASE_DESIGN.md) — Schema models, relationships, and constraints.
4. [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md) — Complete REST API reference.
5. [`docs/ROLE_PERMISSION_MATRIX.md`](docs/ROLE_PERMISSION_MATRIX.md) — Role-based permission matrix.
6. [`docs/WORKFLOW_STATE_DIAGRAM.md`](docs/WORKFLOW_STATE_DIAGRAM.md) — State machine transition diagrams.
7. [`docs/TEST_PLAN.md`](docs/TEST_PLAN.md) — Comprehensive QA test plan.
8. [`docs/TEST_SCENARIOS.md`](docs/TEST_SCENARIOS.md) — Detailed specifications of AUTH-001 through AUTH-015.
9. [`docs/AUTHORIZATION_TESTING.md`](docs/AUTHORIZATION_TESTING.md) — Dual Oracle verification engine.
10. [`docs/REGRESSION_SELECTION_METHOD.md`](docs/REGRESSION_SELECTION_METHOD.md) — Feature engineering & selection algorithms.
11. [`docs/ML_TRAINING_AND_EVALUATION.md`](docs/ML_TRAINING_AND_EVALUATION.md) — Model training and evaluation methodology.
12. [`docs/QUALITY_METRICS.md`](docs/QUALITY_METRICS.md) — Performance, runtime reduction, and security metrics.
13. [`docs/DEMO_GUIDE.md`](docs/DEMO_GUIDE.md) — Step-by-step viva presentation script.
14. [`docs/KNOWN_LIMITATIONS.md`](docs/KNOWN_LIMITATIONS.md) — Real technical trade-offs and design boundaries.

---

## 📜 License

This project is created for academic capstone demonstration purposes.

## GitHub integration and automated quality gate

The workflow automatically assesses main pushes and pull requests: CRITICAL and IMPORTANT changes execute only impacted suites, while ROUTINE changes publish a no-test report and await manual execution. Manual dispatch is available from **Quality Lab → GitHub Selective Testing**. Enter the repository, branch and a fine-grained GitHub personal access token with Contents read and Actions read/write permission. The server keeps the token in the current session memory for up to 8 hours, and forgets it on disconnect or restart. Analyze changes against the last successful manual run (or previous commit), review selected suites and unmapped changes, then click **Run selected tests on GitHub**. The workflow checks out the exact analyzed commit, recomputes the impact plan, runs only selected suites and generated mapping contracts, and publishes a job summary and downloadable artifacts. Shared dependencies can affect every mapped suite. Unmapped changes are disclosed rather than claimed as tested. Critical authorization, workflow, finance, shared dependencies and high-risk source changes trigger selective tests automatically. Routine documentation and presentation-only changes do not.

### Manual GitHub testing setup

1. Create a fine-grained PAT in [GitHub token settings](https://github.com/settings/personal-access-tokens).
2. Select **Only select repositories** and choose ProcureFlow. Grant **Actions: Read and write**, **Contents: Read-only**, and **Metadata: Read-only**. No account permissions are needed.
3. In ProcureFlow, sign in as Admin and open **Quality Lab → GitHub Selective Testing**. Enter the repository, branch and token, then authorize.
4. Analyze changes, review mapped suites and risk, and click **Run selected tests on GitHub**.
5. Watch the inline submission feedback and execution reports. GitHub status refreshes automatically; reports link to the run summary and downloadable artifacts.

A token with only public repository read access can analyze but cannot dispatch workflows. GitHub does not display an existing token again; regenerate only if lost, then save it securely. Connection state resides in server session memory (eight hours maximum) and is lost on backend restart. Browser refresh alone should retain a valid session. Do not commit tokens.

The GitHub selector uses deterministic test-to-source mappings, unlike the local ML regression selector. Generated tests verify mapping contracts; they do not automatically invent new functional test cases. Reports are published to GitHub Actions rather than committed as code.

### GitHub sign-in

Register a GitHub OAuth App with homepage `http://localhost:5173` and callback `http://localhost:5173/api/auth/github/callback`. Configure `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL`, and `APP_ORIGIN` in the API environment (never commit the secret). In production use HTTPS and the deployed origin. The verified primary GitHub email must match an existing active ERP account. OAuth never creates accounts or grants roles.

### Isolated Quality Lab

Run the app from a full repository checkout with dependencies installed and Node.js 22.13+ (the isolated test runner uses Node SQLite). The administrator can execute an authorization scenario or regression run from Quality Lab. Every run receives a fresh seeded temporary DB with a separate process; only test result metadata is imported into the application database. Deliberate faults are available only in the isolated test worker. Regression selection remains conservative until sufficient actual training evidence exists. Catalog entries mapped to the same test file share its suite-level outcome. GitHub CI assesses risk and runs mapped suites for manual dispatch or important/critical changes. Routine changes publish a report without executing tests. Use `npm test` for a local full-suite run.


## Application page guide

| Page | Purpose |
| --- | --- |
| Login | ERP credentials, demo personas and optional configured GitHub OAuth sign-in. |
| Dashboard | Live procurement metrics and workflow status. |
| Requisitions | List and filter purchase requests. |
| Create requisition | Enter items, quantities and justification, then save or submit. |
| Requisition details | Inspect items, status, history and permitted workflow actions. |
| Approval queue | Review submitted requests and approve or reject with comments. Self-approval is blocked. |
| Suppliers | Maintain vendor records and contacts. |
| Purchase orders | Issue purchase orders against approved requests. |
| Goods receipts | Record deliveries, partial quantities and damages. |
| Invoices | Compare purchase order, receipts and invoice through three-way matching. |
| Payments | Record validated simulated disbursements; idempotency prevents duplicate processing. |
| Audit trail | Review workflow and security events and integrity evidence. |
| User roles | Admin manages users, roles and departments. |
| QA overview | View test and defect analytics. |
| Authorization lab | Execute 15 stateful scenarios against isolated secure or deliberately vulnerable profiles. |
| GitHub selective testing | Authorize a repository, preview impacted tests, dispatch workflow, track runs and obtain reports. |
| Regression ML | Analyze local Git changes, model readiness and predicted test risks; train and execute adaptive runs. |
| Execution history | Inspect local QA run outcomes and oracle evidence. |
| Defect tracker | Review recorded defects and retest status. |
| Quality reports | Export QA evidence and testing reports. |

### Academic module mapping
- **Module 1:** Procurement ERP and business workflows.
- **Module 2:** Stateful authorization testing with response and database-state oracles.
- **Module 3:** Predictive/adaptive regression testing and GitHub selective CI.

The application is an academic demonstrator, not a production banking or enterprise procurement deployment. ML predictions require adequate representative failure history; test selection is not a guarantee of complete coverage.
