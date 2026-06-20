# National EHR System (Electronic Health Record)

This project is a modern, full-stack Electronic Health Record (EHR) system designed to manage patients, doctors, medical records, and clinical workflows efficiently. It features a robust Django REST Framework backend and a highly responsive, aesthetically premium React frontend tailored for clinics and hospitals.

## 🚀 Key Features

### 1. Comprehensive Authentication & Security
- **Multi-Factor Login Methods**: Standard Email/Password login, seamless Google OAuth Integration, and a secure QR Code Login system for rapid mobile-to-desktop authentication.
- **Role-Based Access Control (RBAC)**: Custom User Model supporting Admins, Doctors, Patients, Pharmacists, and Lab Technicians with distinct permissions.
- **Secure Sessions**: Stateless JWT authentication with automatic `last_login` tracking and secure token rotation.
- **Account Recovery**: Full "Forgot Password" workflow with secure email link generation and token validation.

### 2. Patient & Medical Record Management
- **Full Patient Directory**: Add, edit, delete, and view comprehensive patient profiles with National IDs and demographics.
- **Medical Records Drawer**: A unified timeline view of a patient's entire medical history, accessible quickly via a slide-out drawer from any page.
- **Dashboard Analytics**: Real-time statistics, active appointments, pending lab results, and recent patient activity at a glance.

### 3. Clinical Workflows
- **Appointments**: Intuitive calendar and agenda views for scheduling, editing, and managing patient appointments. Integrated directly with patient charts and lab orders.
- **Prescriptions**: Digital prescription management with status tracking (Pending/Completed), dosage instructions, and integrated Arabic/English medication terminology.
- **Lab Results**: Dedicated module for requesting, uploading, and analyzing laboratory tests with automatic reference range validation and abnormal result highlighting.
- **Clinical Reports**: Generate, view, and download comprehensive clinical reports with file attachments and categorized report types.

### 4. Administrative Tools
- **Staff Management**: Dedicated admin portal to view registered staff members, check their last login times, and remove inactive or unauthorized users securely.
- **Settings & Personalization**: User profiles with avatar uploads, password strength indicators, and dynamic UI preferences.

### 5. Localization & User Experience (i18n)
- **Bilingual Interface**: Full, seamless support for **Arabic (RTL)** and **English (LTR)** across all modules.
- **Medical Terminology Translation**: Centralized dictionary mapping complex medical terms (medications, test names, diagnoses) accurately between English and Arabic.
- **Premium UI/UX**: Designed with rich aesthetics, glassmorphism, dynamic gradients, smooth micro-animations, and full Dark Mode support.

---

## 🛠 Tools & Technologies

### Backend (Django)
- **Django Framework**: The core robust web framework.
- **Django REST Framework (DRF)**: Powers the RESTful API endpoints.
- **Simple JWT**: Secure JSON Web Token management.
- **SQLite**: Default database (production-ready for PostgreSQL).
- **Google OAuth**: Integrated for secure social logins.

### Frontend (React)
- **React + Vite**: High-performance frontend build stack.
- **TypeScript**: Ensuring end-to-end type safety.
- **Tailwind CSS**: Utility-first CSS framework for modern, responsive, and dynamic styling.
- **React Hook Form + Zod**: Efficient form state management and strict schema validation.
- **Lucide React**: Beautiful, consistent iconography.

---

## 📂 Project Structure

### Backend (`/backend`)
- **`config/`**: Main Django configuration (Settings, CORS, Installed Apps).
- **`core/`**: Authentication, custom User models, JWT views, QR login logic, and Staff management.
- **`patients/`**: Patient directory and Medical Records timeline logic.
- **`appointments/`**: Scheduling, calendar logic, and appointment states.
- **`prescriptions/`**: Medication dispensing and status tracking.
- **`lab_results/`**: Laboratory test parsing, reference ranges, and result management.
- **`reports/`**: Clinical document generation and file attachments.

### Frontend (`/frontend`)
- **`src/api/`**: Centralized Axios client and modular API endpoints for each feature.
- **`src/components/`**: Reusable UI components, modals, and the Medical Records Drawer.
- **`src/contexts/`**: Global state management (LanguageContext for i18n, ThemeContext for Dark/Light mode).
- **`src/pages/`**: 
  - `auth/`: Login, QR Approval, Password Resets.
  - `dashboard/`: The main application views (Appointments, Patients, Labs, etc.).
- **`src/utils/`**: Helper functions and the Medical Translations dictionary.

---

## ⚙️ How to Run

### Prerequisites
- Python 3.8+ (on macOS: `brew install python` or use the official installer)
- Node.js & npm (on macOS: `brew install node` or use the official installer)
- Git

### Option A: One-Command Launcher (Recommended)

The cross-platform `launcher.py` script starts both servers with a single command:

```bash
# Windows
python launcher.py

# macOS / Linux
python3 launcher.py
```

> The launcher auto-detects your OS, checks for dependencies, runs `npm install` if needed, and starts both the Django backend and Vite frontend simultaneously.

### Option B: Manual Setup

#### 1. Backend Setup

**Windows:**
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```
*Server runs at: `http://localhost:8000`*

#### 2. Frontend Setup (Same on all platforms)
```bash
cd frontend
npm install
npm run dev
```
*App runs at: `http://localhost:5173`*

### Platform Notes

| Component | Windows | macOS / Linux |
|---|---|---|
| Python venv activate | `venv\Scripts\activate` | `source venv/bin/activate` |
| Python command | `python` | `python3` |
| Launcher | `python launcher.py` or `EHR-Launcher.exe` | `python3 launcher.py` |
| All other commands | Same | Same |

> **Note:** The `EHR-Launcher.exe` is a Windows-only convenience binary. On macOS/Linux, use `python3 launcher.py` instead.
