"""
EHR System Launcher
Starts both the Django backend and Vite frontend with a single click.
Works on Windows, macOS, and Linux.
"""
import subprocess
import sys
import os
import platform
import signal
import time
import shutil

# ── Resolve paths relative to this script / exe ──────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(sys.argv[0]))
BACKEND_DIR = os.path.join(BASE_DIR, "backend")
FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")

# ── Platform-aware venv python path ──────────────────────────────────────
IS_WINDOWS = platform.system() == "Windows"
if IS_WINDOWS:
    VENV_PYTHON = os.path.join(BACKEND_DIR, "venv", "Scripts", "python.exe")
else:
    # macOS / Linux
    VENV_PYTHON = os.path.join(BACKEND_DIR, "venv", "bin", "python")

# ── Pretty console helpers ───────────────────────────────────────────────
CYAN = "\033[96m"
GREEN = "\033[92m"
YELLOW = "\033[93m"
RED = "\033[91m"
BOLD = "\033[1m"
RESET = "\033[0m"

def banner():
    if IS_WINDOWS:
        os.system("")  # enable ANSI on Windows
    print(f"""
{CYAN}{BOLD}╔══════════════════════════════════════════════╗
║           EHR System Launcher                ║
╚══════════════════════════════════════════════╝{RESET}
""")

def log(color, label, msg):
    print(f"  {color}{BOLD}[{label}]{RESET} {msg}")

# ── Pre-flight checks ───────────────────────────────────────────────────
def preflight():
    ok = True

    if not os.path.isdir(BACKEND_DIR):
        log(RED, "ERROR", f"Backend directory not found: {BACKEND_DIR}")
        ok = False

    if not os.path.isdir(FRONTEND_DIR):
        log(RED, "ERROR", f"Frontend directory not found: {FRONTEND_DIR}")
        ok = False

    if not os.path.isfile(VENV_PYTHON):
        log(RED, "ERROR", f"Python venv not found: {VENV_PYTHON}")
        if IS_WINDOWS:
            log(YELLOW, "HINT", "Run:  cd backend && python -m venv venv && venv\\Scripts\\pip install -r requirements.txt")
        else:
            log(YELLOW, "HINT", "Run:  cd backend && python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt")
        ok = False

    npm = shutil.which("npm")
    if npm is None:
        log(RED, "ERROR", "npm is not installed or not on PATH")
        ok = False

    if not os.path.isdir(os.path.join(FRONTEND_DIR, "node_modules")):
        log(YELLOW, "WARN", "node_modules missing – will run 'npm install' first")

    return ok

# ── Main ─────────────────────────────────────────────────────────────────
def main():
    banner()
    log(GREEN, "INFO", f"Project root: {BASE_DIR}")
    log(GREEN, "INFO", f"Platform:     {platform.system()} ({platform.machine()})")
    print()

    if not preflight():
        log(RED, "FAIL", "Pre-flight checks failed. Fix the issues above and try again.")
        input("\nPress Enter to exit...")
        sys.exit(1)

    processes = []

    try:
        # ── npm install if needed ────────────────────────────────────────
        if not os.path.isdir(os.path.join(FRONTEND_DIR, "node_modules")):
            log(YELLOW, "SETUP", "Installing frontend dependencies (npm install)...")
            subprocess.run(
                ["npm", "install"],
                cwd=FRONTEND_DIR,
                shell=IS_WINDOWS,  # shell=True only needed on Windows for npm
                check=True,
            )
            log(GREEN, "DONE", "Frontend dependencies installed.")
            print()

        # ── Start Django backend ─────────────────────────────────────────
        log(CYAN, "BACKEND", "Starting Django server on http://127.0.0.1:8000 ...")
        backend_kwargs = dict(cwd=BACKEND_DIR)
        if IS_WINDOWS:
            backend_kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
        else:
            backend_kwargs["preexec_fn"] = os.setsid

        backend_proc = subprocess.Popen(
            [VENV_PYTHON, "manage.py", "runserver", "0.0.0.0:8000"],
            **backend_kwargs,
        )
        processes.append(("Backend", backend_proc))

        time.sleep(1)  # brief pause so backend starts first

        # ── Start Vite frontend ──────────────────────────────────────────
        log(CYAN, "FRONTEND", "Starting Vite dev server on http://localhost:5173 ...")
        frontend_kwargs = dict(cwd=FRONTEND_DIR)
        if IS_WINDOWS:
            frontend_kwargs["shell"] = True
            frontend_kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
        else:
            frontend_kwargs["preexec_fn"] = os.setsid

        frontend_proc = subprocess.Popen(
            ["npm", "run", "dev"],
            **frontend_kwargs,
        )
        processes.append(("Frontend", frontend_proc))

        print(f"""
{GREEN}{BOLD}══════════════════════════════════════════════
  ✓ Backend  → http://127.0.0.1:8000
  ✓ Frontend → http://localhost:5173

  Press Ctrl+C to stop both servers.
══════════════════════════════════════════════{RESET}
""")

        # ── Wait for either process to exit ──────────────────────────────
        while True:
            for name, proc in processes:
                ret = proc.poll()
                if ret is not None:
                    log(YELLOW, "EXIT", f"{name} exited with code {ret}")
                    raise KeyboardInterrupt
            time.sleep(1)

    except KeyboardInterrupt:
        print()
        log(YELLOW, "STOP", "Shutting down servers...")

    finally:
        for name, proc in processes:
            if proc.poll() is None:
                log(YELLOW, "STOP", f"Terminating {name} (PID {proc.pid})...")
                try:
                    if IS_WINDOWS:
                        proc.terminate()
                    else:
                        # On macOS/Linux, kill the entire process group
                        os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
                    proc.wait(timeout=5)
                except Exception:
                    try:
                        if IS_WINDOWS:
                            proc.kill()
                        else:
                            os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
                    except Exception:
                        pass
        log(GREEN, "DONE", "All servers stopped.")
        input("\nPress Enter to exit...")


if __name__ == "__main__":
    main()
