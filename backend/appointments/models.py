from django.db import models
from django.conf import settings


class Appointment(models.Model):
    """Appointment model linking patients to providers with scheduling data"""

    TYPE_CHOICES = [
        ('consultation', 'Consultation'),
        ('blood_draw', 'Blood Draw'),
        ('x_ray', 'X-Ray'),
        ('ultrasound', 'Ultrasound'),
        ('vaccination', 'Vaccination'),
        ('follow_up', 'Follow-up'),
        ('physical_exam', 'Physical Exam'),
        ('lab_test', 'Lab Test'),
    ]

    STATUS_CHOICES = [
        ('scheduled', 'Scheduled'),
        ('confirmed', 'Confirmed'),
        ('checked_in', 'Checked-in'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    patient = models.ForeignKey(
        'patients.Patient', on_delete=models.CASCADE, related_name='appointments'
    )
    provider = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='appointments'
    )
    date = models.DateField()
    time = models.TimeField()
    end_time = models.TimeField()
    duration = models.PositiveIntegerField(help_text='Duration in minutes')
    type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='consultation')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-date', '-time']

    def __str__(self):
        return f"Appointment for {self.patient} on {self.date} at {self.time}"
