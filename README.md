# AI-Powered Faculty Administration System 🎓🤖
**Final Year Computer Science Engineering Mini Project — Phase 1**

An enterprise-quality cognitive dashboard for higher education institutions that automates faculty administrative scheduling, cognitive workload re-balancing, burnout prediction, substitute allocations, and ServiceNow ITSM incident logging.

---

## 🏗️ Architecture Design & Tech Stack

This application is built with a production-ready, full-stack monorepo architecture:

### 1. Web Application Core (Vite + Express Full-Stack)
* **Frontend**: React 19, TypeScript, Tailwind CSS (with glassmorphic dark themes), Lucide Icons, and responsive interactive grids.
* **Backend**: Express Server running on Port 3000, acting as the secure proxy for institutional databases and Google Gemini API keys.
* **Authentication**: Custom Role-Based Access Control (RBAC) mapping session tokens to specific HTTPOnly headers and local caches, mimicking standard Auth.js behaviors.
* **Storage Layer**: Type-safe local JSON-file persistent database (`data/db.json`) modeled after Prisma schemas. Self-healing database initializer automatically seeds full institution tables on start.

### 2. Decision Support Microservice (Python FastAPI)
* **Microservice**: Located in `/fastapi_microservice`, containing working code for predictive analytics.
* **Libraries**: FastAPI, Pandas, NumPy, Pydantic.
* **Simulated ML Models**: Uses NumPy regression matrices to compute Burnout indices, and Pandas Series to evaluate attrition risk and room session overlaps.

---

## 👥 Roles & Authorization Map

The application enforces strict access controls at the middleware level:

| Institutional Role | Access Scope |
| :--- | :--- |
| **ADMIN** | Full system controls, all audit trails, workload reallocation commands, and ticket queue overrides. |
| **PRINCIPAL** | Global read-only analytical insight, institutional audits, and leave request oversight. |
| **HOD (Department Head)** | Workload optimizations, department leave approvals, and student-teacher substitute assignments. |
| **FACULTY** | Personal workload dashboards, professional development recommendation tracking, leave filing, and ServiceNow IT logging. |
| **STAFF (IT Ops / Support)** | ITSM incident management, ticket comment logging, and technical incident progression. |

---

## 🗄️ Initial Database Schema (`src/types/schema.ts`)

Our schema model mirrors advanced database relations:
* **User**: Unified credentials mapping names, roles, and departments.
* **Department**: Institution academic groups led by assigned HODs.
* **FacultyProfile**: Credentials, contact hours, active burnout indices, and attrition coefficients.
* **Subject**: Curricular courses matching credits and contact hours.
* **Workload**: Real-time course teaching assignments per term.
* **LeaveRequest & LeaveApproval**: Sabbatical workflows routed to HOD approval tables.
* **ServiceNowTicket**: Incident response mappings synchronized with IT queues.
* **AIRecommendation**: Dynamic outputs from predictive intelligence.

---

## 🚀 Launching & Testing Phase 1

### Prerequisites
* Ensure a valid **GEMINI_API_KEY** is configured in your Environment Secrets (accessible via Settings > Secrets in the UI). This enables live natural language chatbot reasoning.

### Local Development Start
1. Run the Express dev server:
   ```bash
   npm run dev
   ```
2. Open the browser to see the Portal. Use the **Quick-Evaluation Gateway** buttons on the Login card to quickly test each specific role context!

### Testing the Python FastAPI Microservice Reference
The FastAPI files are structured and ready to run inside any standard Python environment:
```bash
cd fastapi_microservice
pip install -r requirements.txt
uvicorn main:app --port 8000 --reload
```
Once launched, you can call the predictive endpoints (`/api/predict/burnout`, `/api/substitute/recommend`) to return predictive heuristics.
