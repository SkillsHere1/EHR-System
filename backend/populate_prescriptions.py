import os
import sys
import django
import random
from datetime import datetime, timedelta

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from patients.models import Patient
from prescriptions.models import Prescription
from django.contrib.auth import get_user_model

User = get_user_model()

medications = [
    ("Paracetamol", "500mg"),
    ("Amoxicillin", "250mg"),
    ("Ibuprofen", "400mg"),
    ("Lisinopril", "10mg"),
    ("Metformin", "500mg"),
    ("Atorvastatin", "20mg"),
    ("Amlodipine", "5mg"),
    ("Omeprazole", "20mg"),
    ("Losartan", "50mg"),
    ("Azithromycin", "250mg")
]

frequencies = ["Once daily", "Twice a day", "Three times a day", "Every 8 hours", "Every 12 hours", "As needed"]
instructions_list = ["Take after meals", "Take with water", "Take on an empty stomach", "Take before bed"]
statuses = ['active', 'discontinued', 'completed']

patients = list(Patient.objects.all())
if not patients:
    print("No patients found! Please create patients first.")
    sys.exit(1)

doctors = list(User.objects.exclude(role='PATIENT'))
doctor = random.choice(doctors) if doctors else None

print("Creating 10 random prescriptions...")

created_count = 0
for _ in range(10):
    patient = random.choice(patients)
    med_name, dosage = random.choice(medications)
    status = random.choice(statuses)
    
    discontinue_reason = ""
    if status == 'discontinued':
        discontinue_reason = random.choice(["Side effects", "Patient request", "No longer needed", "Changed medication"])
        
    Prescription.objects.create(
        patient=patient,
        doctor=doctor,
        medication_name=med_name,
        dosage=dosage,
        frequency=random.choice(frequencies),
        instructions=random.choice(instructions_list),
        status=status,
        discontinue_reason=discontinue_reason
    )
    created_count += 1

print(f"Successfully created {created_count} prescriptions.")
