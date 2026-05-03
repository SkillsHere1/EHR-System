from rest_framework import serializers
from .models import Report


class ReportSerializer(serializers.ModelSerializer):
    """Serializer for Report model"""
    patient_name = serializers.SerializerMethodField()
    # Generate report ID like RPT-2026-0001
    report_id = serializers.SerializerMethodField()

    class Meta:
        model = Report
        fields = [
            'id', 'report_id', 'patient', 'patient_name',
            'report_type', 'status', 'physician', 'file_size',
            'attached_file', 'notes', 'date',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_patient_name(self, obj):
        return f"{obj.patient.first_name} {obj.patient.last_name}"

    def get_report_id(self, obj):
        year = obj.date.year if obj.date else obj.created_at.year
        return f"RPT-{year}-{str(obj.id).zfill(4)}"
