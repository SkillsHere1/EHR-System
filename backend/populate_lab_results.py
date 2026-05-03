import os
import sys
import django
import random
from datetime import datetime, timedelta, date

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from patients.models import Patient
from lab_results.models import LabResult

tests = [
    ("Complete Blood Count (CBC)", "14.2", "g/dL", "13.5 - 17.5"),
    ("Lipid Panel (Cholesterol)", "195", "mg/dL", "< 200"),
    ("Hemoglobin A1c", "5.4", "%", "4.0 - 5.6"),
    ("Fasting Blood Sugar", "92", "mg/dL", "70 - 100"),
    ("Thyroid Stimulating Hormone (TSH)", "2.1", "mIU/L", "0.4 - 4.0"),
    ("Vitamin D (25-OH)", "32", "ng/mL", "30 - 100"),
    ("Creatinine", "0.9", "mg/dL", "0.7 - 1.3"),
    ("Liver Function Test (ALT)", "25", "U/L", "7 - 56"),
    ("Serum Potassium", "4.1", "mEq/L", "3.6 - 5.2"),
    ("Serum Calcium", "9.5", "mg/dL", "8.5 - 10.2")
]

statuses = ['normal', 'abnormal', 'pending']
notes_list = [
    "Sample received in good condition.", 
    "Routine checkup.", 
    "Patient fasted for 12 hours prior.", 
    "Slightly hemolyzed sample, but acceptable.", 
    ""
]

patients = list(Patient.objects.all())
if not patients:
    print("No patients found! Please create patients first.")
    sys.exit(1)

print("Creating 7 random lab results...")

created_count = 0
for _ in range(7):
    patient = random.choice(patients)
    test_type, base_val, unit, ref_range = random.choice(tests)
    status = random.choice(statuses)
    
    # Randomize the value a bit based on status
    result_val = base_val
    if status == 'abnormal':
        try:
            val_float = float(base_val)
            result_val = str(round(val_float * random.uniform(1.3, 1.8), 1))
        except ValueError:
            result_val = base_val + " (High)"
    elif status == 'pending':
        result_val = ""
        
    test_date = date.today() - timedelta(days=random.randint(0, 14))
    
    LabResult.objects.create(
        patient=patient,
        test_type=test_type,
        result_value=result_val,
        unit=unit if status != 'pending' else "",
        reference_range=ref_range,
        status=status,
        notes=random.choice(notes_list),
        date=test_date
    )
    created_count += 1

print(f"Successfully created {created_count} lab results.")
