import os
import sys
import django
import random
from datetime import datetime, timedelta, date, time

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from patients.models import Patient
from appointments.models import Appointment
from django.contrib.auth import get_user_model

User = get_user_model()

types = ['consultation', 'blood_draw', 'x_ray', 'ultrasound', 'vaccination', 'follow_up', 'physical_exam', 'lab_test']
statuses = ['scheduled', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled']

patients = list(Patient.objects.all())
if not patients:
    print("No patients found! Please create patients first.")
    sys.exit(1)

providers = list(User.objects.exclude(role='PATIENT'))
provider = random.choice(providers) if providers else None

print("Creating 10 random appointments...")

created_count = 0
for _ in range(10):
    patient = random.choice(patients)
    app_type = random.choice(types)
    status = random.choice(statuses)
    
    # Generate random date between today and 30 days from now
    app_date = date.today() + timedelta(days=random.randint(0, 30))
    
    # Generate random start time between 9 AM and 4 PM
    hour = random.randint(9, 16)
    minute = random.choice([0, 15, 30, 45])
    start_time = time(hour, minute)
    
    duration = random.choice([15, 30, 45, 60])
    
    # Calculate end time
    end_minute = minute + duration
    end_hour = hour + (end_minute // 60)
    end_minute = end_minute % 60
    end_time = time(end_hour, end_minute)
    
    Appointment.objects.create(
        patient=patient,
        provider=provider,
        date=app_date,
        time=start_time,
        end_time=end_time,
        duration=duration,
        type=app_type,
        status=status,
        notes=f"Random {app_type} generated for testing."
    )
    created_count += 1

print(f"Successfully created {created_count} appointments.")
