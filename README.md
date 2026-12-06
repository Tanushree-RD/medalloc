# MedAlloc — Emergency Medical Resource Allocation Platform

**MedAlloc** is a full-stack emergency medical resource coordination and allocation platform built around a **7-hospital emergency network in Mangaluru, Karnataka**. It pairs a dual-portal Next.js web application (for **Citizens** and **Hospital Staff**) with an Express.js REST API and a compiled **C algorithm engine** (`dsa/`) for triage ordering, inventory lookup, shortest-path routing, and optimal resource matching.

---

## Architecture Overview

MedAlloc uses a decoupled three-tier architecture, with browser `localStorage` persistence on the client for instant interactive prototyping and an optional Express + C engine backend for server-driven allocation:

```
┌────────────────────────────────────────────────────────────────────┐
│                  Frontend: Next.js 15 (App Router)                 │
│     React 19 • TypeScript • Tailwind CSS v4 • Lucide • Recharts    │
│   Citizen Portal • Hospital Staff Portal • LocalStorage Versioning │
└─────────────────────────────────┬──────────────────────────────────┘
                                  │ HTTP / JSON
                                  ▼
┌────────────────────────────────────────────────────────────────────┐
│                    Backend: Express.js (Node.js)                   │
│             REST API (/api/*) • CORS • IPC Engine Bridge           │
└─────────────────────────────────┬──────────────────────────────────┘
                                  │ stdin / stdout (JSON Payloads)
                                  ▼
┌────────────────────────────────────────────────────────────────────┐
│                  Algorithm Engine: C (C11 / GCC)                   │
│   Max-Heap • Hash Map • Graph • Dijkstra • Bipartite Matching      │
└────────────────────────────────────────────────────────────────────┘
```

---

## Key Features

### Dual-Portal Experience
- **Landing & Role-Based Sign-In (`/`, `/login`, `/app`)**: Clean editorial interface with role-switched authentication (`Citizen / Patient` and `Hospital Staff`) persisted across page refreshes.
- **Citizen Portal**:
  - **Dashboard**: Quick emergency overview and active request tracking.
  - **Submit Emergency Request**: Guided request intake with priority selection and clinical notes.
  - **Track Request Status**: Live 4-stage visual timeline (`Submitted` → `Processing` → `Hospital Assigned` → `Completed`).
  - **Nearby Hospitals & Blood Banks**: Browse Mangaluru facilities ranked by road distance, ICU bed availability, blood groups, and specialist panels.
  - **Emergency Contacts, Request History & Profile**: Quick access to helplines, past dispatches, and personal medical details.
- **Hospital Staff Portal**:
  - **Operational Dashboard**: Live network KPIs (available blood units, open ICU beds, active queue, critical acuity cases), recent requests, live dispatch stream, and stockpile alerts with one-click restocking.
  - **Emergency Requests & Allocation Simulation**: Triage intake with one-click clinical presets, multi-stage animated allocation progress, allocation receipt, and an interactive **Dispatch Verification Pipeline** modal (`AllocationProcessModal`).
  - **Allocation Queue & History**: Searchable, filterable triage queue and auditable dispatch ledger.
  - **Hospitals & Inventory Management**: Facility dossiers, inline inventory stock adjustments (`-` / `+` or click-to-edit), and custom stockpile item creation.
  - **Notifications & Analytics**: Unread notification center, alert thresholds, and network utilization analytics.

### Persistent Client State (`localStorage`)
- Maintains collections for **Requests**, **Hospitals**, **Inventory**, **Allocation History**, **Notifications**, and **Settings** in browser `localStorage` (`client/lib/storage.ts`).
- Includes automatic **dataset versioning** (`DATASET_VERSION`) so outdated cached browser state is migrated seamlessly when the seed dataset updates.

---

## Mangaluru Hospital Network

The platform models seven hospitals across Mangaluru with road distances measured from the city's central emergency catchment:

| ID | Facility | Location | Road Distance |
| :-: | :--- | :--- | :-: |
| 1 | **Indiana Hospital & Heart Institute** | Pumpwell, Mangaluru | 20.8 km |
| 2 | **KMC Hospital (Hampankatta & Attavar)** | Hampankatta, Mangaluru | 19.7 km |
| 3 | **A.J. Hospital & Research Centre** | Kuntikana, Mangaluru | 16.8 km |
| 4 | **Father Muller Hospital** | Kankanady, Mangaluru | 20.6 km |
| 5 | **Yenepoya Speciality Hospital** | Kodailbail, Mangaluru | 19.3 km |
| 6 | **Justice K.S. Hegde Charitable Hospital** | Deralakatte, Mangaluru | 27.8 km |
| 7 | **Unity Hospital** | Kankanady, Mangaluru | 20.3 km |

---

## Algorithm Engine (`dsa/`)

The C allocation engine (`dsa/allocator.c` and `dsa/src/*`) implements five core data structures and algorithms:

| Module | Data Structure / Algorithm | Purpose | Time Complexity |
| :--- | :--- | :--- | :--- |
| `priority_queue.c` | **Max-Heap Priority Queue** | Orders incoming emergency requests by clinical acuity tier | $O(\log N)$ |
| `hashmap.c` | **Hash Map (Separate Chaining)** | Constant-time lookup of hospital blood, medicine, oxygen, ventilator, and ICU reserves | $O(1)$ average |
| `graph.c` | **Weighted Adjacency List Graph** | Models hospitals as nodes and road corridors as weighted edges | $O(V + E)$ |
| `dijkstra.c` | **Dijkstra's Shortest Path** | Computes minimum-distance ambulance transit paths across the network | $O((V + E) \log V)$ |
| `bipartite_matching.c` | **Bipartite Matching** | Matches competing emergency demands to eligible hospital supplies | $O(V \cdot E)$ |

---

## Directory Structure

```text
medalloc/
├── client/                         # Next.js 15 Frontend (React 19 + TypeScript + Tailwind v4)
│   ├── app/                        # App Router pages (/, /login, /app, /test)
│   ├── components/
│   │   ├── citizen/                # Citizen portal views & request timeline
│   │   ├── layout/                 # AppSidebar & AppTopBar
│   │   ├── modals/                 # AllocationProcessModal (pipeline & algorithm details)
│   │   ├── ui/                     # Toast, EmptyState, ErrorCard, LoadingSkeleton
│   │   └── views/                  # Hospital staff portal views (Dashboard, Inventory, etc.)
│   ├── context/                    # AuthContext & MedAllocContext
│   ├── hooks/                      # Custom API & data hooks
│   └── lib/                        # initialData.ts, storage.ts, auth.ts, doctors.ts, types.ts
│
├── server/                         # Node.js + Express Backend
│   └── src/
│       ├── controllers/            # Route handlers (allocator, analytics, dashboard, etc.)
│       ├── routes/                 # Modular Express routers (/api/*)
│       ├── services/               # Business logic & engine bridge coordination
│       ├── utils/                  # dataStore.js & engineBridge.js (IPC via stdin/stdout)
│       └── index.js                # Express entrypoint
│
├── dsa/                            # C Algorithm Engine (C11 / GCC)
│   ├── include/                    # Header files (.h)
│   ├── src/                        # Priority queue, hash map, graph, Dijkstra, matching (.c)
│   ├── build/                      # Compiled engine binary (allocator / allocator.exe)
│   ├── allocator.c                 # Engine CLI & JSON stdin/stdout entrypoint
│   ├── allocator.h                 # Core engine declarations
│   └── Makefile                    # Cross-platform build rules
│
├── scripts/
│   ├── build-engine.js             # Cross-platform C engine build helper
│   └── run-engine.js               # Executes the compiled C engine binary
│
├── package.json                    # Root workspace scripts (concurrently)
└── README.md                       # Project documentation
```

---

## Prerequisites

- **Node.js**: v18.0.0 or later
- **npm**: v9.0.0 or later
- **GCC** (optional, required only to recompile the C engine): MinGW GCC on Windows or GCC/Clang on Linux/macOS
- **Make** (optional): `mingw32-make` (Windows) or `make` (Linux/macOS)

---

## Getting Started

### 1. Install Dependencies

Install dependencies for the root workspace, Express backend, and Next.js frontend:

```bash
npm run install:all
```

### 2. Build & Test the C Engine (Optional)

```bash
# Compile the C allocator binary into dsa/build/
npm run build:engine

# Run the compiled C binary
npm run run:engine
```

### 3. Run in Development Mode

Start both the Express API (`http://localhost:5000`) and the Next.js client (`http://localhost:3000`) together:

```bash
npm run dev
```

Or start each service individually:

```bash
# Frontend only (Next.js with Turbopack)
npm run dev:client

# Backend only (Express with Nodemon)
npm run dev:server
```

### 4. Production Build

```bash
# Build both the C engine and Next.js production bundle
npm run build

# Build frontend only
npm run build:client
```

---

## Portal Demo Credentials

The login screen (`/login`) includes quick-select demo accounts for both portals (`client/lib/auth.ts`):

| Role | Name | Email | Access Key |
| :--- | :--- | :--- | :--- |
| **Citizen / Patient** | Aarav Shetty | `aarav.shetty@gmail.com` | `citizen2026` |
| **Citizen / Patient** | Priya Menon | `priya.menon@gmail.com` | `citizen2026` |
| **Citizen / Patient** | Rahul Verma | `rahul.verma@outlook.com` | `citizen2026` |
| **Hospital Staff** | Dr. Ananya Rao | `ananya.rao@medalloc.health` | `hospital2026` |
| **Hospital Staff** | Dr. Vikram Shetty | `vikram.shetty@medalloc.health` | `hospital2026` |

---

## API Endpoints

The Express server runs on port `5000` by default and exposes the following endpoints:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health`, `/api/health` | Service health check (`{ "status": "ok" }`) |
| `GET` | `/api/dashboard/stats` | Aggregated network KPIs and summary metrics |
| `GET` | `/api/hospitals` | List all hospitals in the network |
| `GET` | `/api/hospitals/:id` | Retrieve detailed profile and stock for one hospital |
| `GET` | `/api/inventory` | Retrieve tracked regional inventory lines |
| `GET` | `/api/requests` | List emergency requests |
| `POST` | `/api/requests` | Submit a new emergency request |
| `GET` | `/api/analytics` | Network allocation and capacity analytics |
| `POST` | `/api/allocate` | Execute allocation routing via the C engine bridge |
