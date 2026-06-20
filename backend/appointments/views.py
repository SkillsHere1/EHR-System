from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from datetime import datetime
from .models import Appointment
from .serializers import AppointmentSerializer
from core.permissions import HasPatientAccess


class AppointmentViewSet(viewsets.ModelViewSet):
    """ViewSet for Appointment CRUD operations"""
    queryset = Appointment.objects.all()
    serializer_class = AppointmentSerializer
    permission_classes = [HasPatientAccess]
    pagination_class = None

    def get_queryset(self):
        queryset = Appointment.objects.all().order_by('-date', '-time')

        # Filter by patient
        patient_id = self.request.query_params.get('patient', None)
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)

        # Filter by date range
        date_from = self.request.query_params.get('date_from', None)
        date_to = self.request.query_params.get('date_to', None)
        if date_from:
            queryset = queryset.filter(date__gte=date_from)
        if date_to:
            queryset = queryset.filter(date__lte=date_to)

        # Filter by status
        appt_status = self.request.query_params.get('status', None)
        if appt_status:
            queryset = queryset.filter(status=appt_status)

        # Filter by provider
        provider_id = self.request.query_params.get('provider', None)
        if provider_id:
            queryset = queryset.filter(provider_id=provider_id)

        # Search by patient name or national ID
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(
                patient__first_name__icontains=search
            ) | queryset.filter(
                patient__last_name__icontains=search
            ) | queryset.filter(
                patient__national_id__icontains=search
            )

        return queryset

    def create(self, request, *args, **kwargs):
        """Create appointment — accepts patient_id and provider_id from frontend"""
        data = request.data.copy()

        # Map frontend field names to model field names
        if 'patient_id' in data and 'patient' not in data:
            data['patient'] = data.pop('patient_id')
        if 'provider_id' in data and 'provider' not in data:
            data['provider'] = data.pop('provider_id')

        # Calculate end_time from time + duration
        if 'time' in data and 'duration' in data and 'end_time' not in data:
            try:
                t = datetime.strptime(str(data['time']), '%H:%M')
                dur = int(data['duration'])
                end = t.replace(minute=t.minute + dur)
                # Handle overflow
                total_minutes = t.hour * 60 + t.minute + dur
                end_hour = total_minutes // 60
                end_minute = total_minutes % 60
                data['end_time'] = f"{end_hour:02d}:{end_minute:02d}"
            except (ValueError, TypeError):
                pass

        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['patch'], url_path='status')
    def update_status(self, request, pk=None):
        """Update only the status of an appointment"""
        appointment = self.get_object()
        new_status = request.data.get('status')
        if new_status not in dict(Appointment.STATUS_CHOICES):
            return Response(
                {'error': f'Invalid status: {new_status}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        appointment.status = new_status
        appointment.save()
        serializer = self.get_serializer(appointment)
        return Response(serializer.data)
