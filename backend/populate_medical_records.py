import os
import sys
import django
import random
from datetime import date, timedelta

# Set up Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from patients.models import Patient, MedicalRecord
from django.contrib.auth import get_user_model

User = get_user_model()

diagnoses = [
    'Acute bronchitis', 'Essential hypertension', 'Type 2 diabetes mellitus',
    'Gastroesophageal reflux disease', 'Migraine without aura',
    'Allergic rhinitis', 'Urinary tract infection', 'Asthma, unspecified',
    'Major depressive disorder', 'Anxiety disorder, unspecified'
]

examinations = [
    'General: Alert, well-appearing. HEENT: Normal. Lungs: Clear to auscultation.',
    'General: Appears fatigued. CV: RRR, no murmurs. Lungs: Mild expiratory wheezing.',
    'Vitals stable. Abdomen: Soft, non-tender, non-distended, normal bowel sounds.',
    'Neuro: Cranial nerves II-XII intact. Motor: 5/5 throughout. Sensory: Intact to light touch.',
    'Skin: Warm and dry, no rashes or lesions noted.'
]

treatments = [
    'Instructed patient to rest and increase fluid intake.',
    'Prescribed antibiotics for 7 days. Advised to complete full course.',
    'Recommended dietary changes and exercise 30 mins/day.',
    'Started on low dose antihypertensive medication. Return in 2 weeks.',
    'Referred to specialist for further evaluation.'
]

notes = [
    'Patient responded well to initial treatment.',
    'Advised patient on potential side effects of new medication.',
    'Patient requested copy of lab results.',
    'Discussed importance of medication adherence.',
    'Follow-up appointment scheduled.'
]

def generate_medical_records():
    patients = Patient.objects.all()
    if not patients:
        print("No patients found. Please populate patients first.")
        return

    doctors = User.objects.filter(is_staff=True)
    
    created_count = 0
    for patient in patients:
        # Generate 1 to 3 random records per patient
        num_records = random.randint(1, 3)
        for _ in range(num_records):
            doctor = random.choice(doctors) if doctors.exists() else None
            record_date = date.today() - timedelta(days=random.randint(0, 365))
            
            MedicalRecord.objects.create(
                patient=patient,
                doctor=doctor,
                diagnosis=random.choice(diagnoses),
                examinations=random.choice(examinations),
                procedures='None' if random.random() > 0.3 else 'Blood draw for routine labs.',
                prescriptions_note='None' if random.random() > 0.5 else 'New prescription sent to pharmacy.',
                treatment=random.choice(treatments),
                notes=random.choice(notes),
                visit_date=record_date
            )
            created_count += 1
            
    print(f"Successfully generated {created_count} random medical records for {patients.count()} patients.")

if __name__ == '__main__':
    generate_medical_records()
