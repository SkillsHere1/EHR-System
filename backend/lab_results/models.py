from django.db import models


class LabResult(models.Model):
    """Lab result model for storing patient test results"""

    STATUS_CHOICES = [
        ('normal', 'Normal'),
        ('abnormal', 'Abnormal'),
        ('pending', 'Pending'),
    ]

    patient = models.ForeignKey(
        'patients.Patient', on_delete=models.CASCADE, related_name='lab_results'
    )
    test_type = models.CharField(max_length=255, help_text='e.g. Complete Blood Count (CBC)')
    result_value = models.CharField(max_length=255, blank=True, default='')
    unit = models.CharField(max_length=50, blank=True, default='')
    reference_range = models.CharField(max_length=100, blank=True, default='—')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    notes = models.TextField(blank=True, default='')
    date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-date', '-created_at']

    def save(self, *args, **kwargs):
        if self.result_value and self.result_value.strip() != '—':
            if self.reference_range and self.reference_range.strip() != '—':
                self.status = self._calculate_status()
            elif self.status == 'pending':
                self.status = 'normal'
        else:
            self.status = 'pending'
            
        super().save(*args, **kwargs)

    def _calculate_status(self):
        import re
        
        val_match = re.search(r'-?\d+\.?\d*', self.result_value)
        if not val_match:
            return self.status if self.status in ['normal', 'abnormal'] else 'normal'
            
        try:
            val = float(val_match.group())
        except ValueError:
            return self.status
            
        ref_str = self.reference_range.strip()
        
        if ref_str.startswith('<'):
            max_match = re.search(r'-?\d+\.?\d*', ref_str)
            if max_match:
                return 'normal' if val < float(max_match.group()) else 'abnormal'
                
        elif ref_str.startswith('>'):
            min_match = re.search(r'-?\d+\.?\d*', ref_str)
            if min_match:
                return 'normal' if val > float(min_match.group()) else 'abnormal'
                
        else:
            ref_nums = re.findall(r'-?\d+\.?\d*', ref_str)
            if len(ref_nums) >= 2:
                try:
                    min_val = float(ref_nums[0])
                    max_val = float(ref_nums[1])
                    return 'normal' if min_val <= val <= max_val else 'abnormal'
                except ValueError:
                    pass
                    
        return 'normal'

    def __str__(self):
        return f"{self.test_type} for {self.patient} on {self.date}"
