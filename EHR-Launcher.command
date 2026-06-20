#!/bin/bash
# ═══════════════════════════════════════════════
#  EHR System Launcher for macOS
#  Double-click this file to start the system.
# ═══════════════════════════════════════════════

# Navigate to the directory where this script lives
cd "$(dirname "$0")"

# Run the cross-platform Python launcher
python3 launcher.py
