import os
import sys
import django
import random
from datetime import date, timedelta

# Set up Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from patients.models import Patient
from reports.models import Report

report_types = [
    'Complete Blood Count',
    'Lipid Panel',
    'Comprehensive Metabolic Panel',
    'Thyroid Function Panel',
    'Urinalysis',
    'Hemoglobin A1c',
    'Liver Function Panel',
]

statuses = ['finalized', 'pending', 'in-review']
physicians = ['Dr. Ahmed', 'Dr. Sarah', 'Lab Technician', 'Dr. Ali']
notes = ['Patient looks healthy.', 'Needs follow up in 2 weeks.', 'Routine checkup.', 'Levels are slightly elevated.', 'All normal.']

def generate_reports(count=5):
    patients = list(Patient.objects.all())
    if not patients:
        print("No patients found. Please populate patients first.")
        return

    for i in range(count):
        patient = random.choice(patients)
        report_type = random.choice(report_types)
        status = random.choice(statuses)
        physician = random.choice(physicians)
        file_size = f"{random.randint(10, 500)} KB"
        note = random.choice(notes)
        report_date = date.today() - timedelta(days=random.randint(0, 30))

        Report.objects.create(
            patient=patient,
            report_type=report_type,
            status=status,
            physician=physician,
            file_size=file_size,
            notes=note,
            date=report_date
        )
    
    print(f"Successfully generated {count} random reports.")

if __name__ == '__main__':
    generate_reports(5)
