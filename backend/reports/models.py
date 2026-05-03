from django.db import models


class Report(models.Model):
    """Report model for managing patient medical reports"""

    STATUS_CHOICES = [
        ('finalized', 'Finalized'),
        ('pending', 'Pending'),
        ('in-review', 'In Review'),
    ]

    patient = models.ForeignKey(
        'patients.Patient', on_delete=models.CASCADE, related_name='reports'
    )
    report_type = models.CharField(max_length=255, help_text='e.g. Complete Blood Count, Lipid Panel')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    physician = models.CharField(max_length=255, blank=True, default='Lab Technician')
    file_size = models.CharField(max_length=50, blank=True, default='—')
    attached_file = models.FileField(upload_to='reports_files/', blank=True, null=True)
    notes = models.TextField(blank=True, default='')
    date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-date', '-created_at']

    def __str__(self):
        return f"Report {self.report_type} for {self.patient} on {self.date}"
