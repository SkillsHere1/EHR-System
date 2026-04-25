from rest_framework import serializers
from .models import LabResult


class LabResultSerializer(serializers.ModelSerializer):
    """Serializer for LabResult model"""
    patient_name = serializers.SerializerMethodField()

    class Meta:
        model = LabResult
        fields = [
            'id', 'patient', 'patient_name',
            'test_type', 'result_value', 'unit', 'reference_range',
            'status', 'notes', 'date',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_patient_name(self, obj):
        return f"{obj.patient.first_name} {obj.patient.last_name}"
