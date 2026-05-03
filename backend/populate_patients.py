import os
import sys
import django
import random
from datetime import datetime, timedelta

# Set up Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from patients.models import Patient

first_names_male = ['Ali', 'Ahmed', 'Mohammed', 'Mustafa', 'Hussein', 'Hassan', 'Omar', 'Ammar', 'Qasim', 'Abbas', 'Yousif', 'Karrar', 'Muntadher', 'Sajjad']
first_names_female = ['Fatima', 'Zainab', 'Maryam', 'Zahra', 'Noor', 'Aya', 'Huda', 'Ruqayya', 'Ban', 'Dina', 'Dania', 'Sarah', 'Farah']
last_names = ['Al-Shammary', 'Al-Dulaimi', 'Al-Jubouri', 'Al-Tamimi', 'Al-Maliki', 'Al-Asadi', 'Al-Zaidy', 'Al-Khazraji', 'Al-Rubaie', 'Al-Saadi', 'Al-Kinani', 'Al-Lami']

cities = ['Baghdad, Iraq', 'Basra, Iraq', 'Erbil, Iraq', 'Mosul, Iraq', 'Najaf, Iraq', 'Karbala, Iraq', 'Sulaymaniyah, Iraq', 'Kirkuk, Iraq', 'Nasiriyah, Iraq', 'Amara, Iraq']

phone_prefixes = ['078', '079', '077', '075']

blood_types = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
smoking_choices = ['non_smoker', 'former', 'current']
alcohol_choices = ['none', 'occasional', 'moderate', 'heavy']

def generate_iraqi_phone():
    prefix = random.choice(phone_prefixes)
    suffix = ''.join([str(random.randint(0, 9)) for _ in range(7)])
    return f"{prefix}{suffix}"

def generate_patient():
    is_male = random.choice([True, False])
    first_name = random.choice(first_names_male) if is_male else random.choice(first_names_female)
    last_name = random.choice(last_names)
    gender = 'M' if is_male else 'F'
    
    # Generate random DOB between 1950 and 2015
    start_date = datetime(1950, 1, 1)
    end_date = datetime(2015, 12, 31)
    time_between_dates = end_date - start_date
    days_between_dates = time_between_dates.days
    random_number_of_days = random.randrange(days_between_dates)
    dob = (start_date + timedelta(days=random_number_of_days)).date()
    
    phone = generate_iraqi_phone()
    address = random.choice(cities)
    national_id = ''.join([str(random.randint(0, 9)) for _ in range(12)])
    
    return {
        'national_id': national_id,
        'first_name': first_name,
        'last_name': last_name,
        'date_of_birth': dob,
        'gender': gender,
        'phone_number': phone,
        'email': f"{first_name.lower()}.{last_name.lower().replace('-', '')}{random.randint(10, 99)}@example.com",
        'address': address,
        'blood_type': random.choice(blood_types),
        'smoking': random.choice(smoking_choices),
        'alcohol_consumption': random.choice(alcohol_choices),
        'emergency_contact_name': f"{random.choice(first_names_male)} {last_name}",
        'emergency_contact_phone': generate_iraqi_phone(),
    }

print("Creating 10 random Iraqi patients...")
created_count = 0
for _ in range(10):
    data = generate_patient()
    # ensure uniqueness of national_id
    while Patient.objects.filter(national_id=data['national_id']).exists():
        data['national_id'] = ''.join([str(random.randint(0, 9)) for _ in range(12)])
    
    Patient.objects.create(**data)
    created_count += 1

print(f"Successfully created {created_count} patients.")
