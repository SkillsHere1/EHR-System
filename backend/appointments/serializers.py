from rest_framework import serializers
from .models import Appointment


class AppointmentSerializer(serializers.ModelSerializer):
    """Full serializer for Appointment model"""
    patient_name = serializers.SerializerMethodField()
    patient_national_id = serializers.SerializerMethodField()
    provider_name = serializers.SerializerMethodField()
    provider_department = serializers.SerializerMethodField()
    # Accept patient_id from frontend, map to patient FK
    patient_id = serializers.IntegerField(source='patient.id', read_only=True)
    provider_id = serializers.IntegerField(source='provider.id', read_only=True)

    class Meta:
        model = Appointment
        fields = [
            'id', 'patient', 'patient_id', 'patient_name', 'patient_national_id',
            'provider', 'provider_id', 'provider_name', 'provider_department',
            'date', 'time', 'end_time', 'duration',
            'type', 'status', 'notes',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_patient_name(self, obj):
        return f"{obj.patient.first_name} {obj.patient.last_name}"

    def get_patient_national_id(self, obj):
        return obj.patient.national_id

    def get_provider_name(self, obj):
        if obj.provider:
            name = f"{obj.provider.first_name} {obj.provider.last_name}".strip()
            return name or obj.provider.username
        return "—"

    def get_provider_department(self, obj):
        """Use the provider's role as department for now"""
        if obj.provider:
            role_map = {
                'ADMIN': 'Administration',
                'DOCTOR': 'General Medicine',
                'PHARMACIST': 'Pharmacy',
                'LAB_TECH': 'Laboratory',
                'PATIENT': 'Patient',
            }
            return role_map.get(obj.provider.role, 'General')
        return "—"

    def to_representation(self, instance):
        """Format time fields as HH:MM strings"""
        data = super().to_representation(instance)
        if instance.time:
            data['time'] = instance.time.strftime('%H:%M')
        if instance.end_time:
            data['end_time'] = instance.end_time.strftime('%H:%M')
        if instance.date:
            data['date'] = instance.date.strftime('%Y-%m-%d')
        return data
