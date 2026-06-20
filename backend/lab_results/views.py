from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import LabResult
from .serializers import LabResultSerializer
from core.permissions import HasLabTechAccess


class LabResultViewSet(viewsets.ModelViewSet):
    """ViewSet for LabResult CRUD operations"""
    queryset = LabResult.objects.all()
    serializer_class = LabResultSerializer
    permission_classes = [HasLabTechAccess]
    pagination_class = None

    def get_queryset(self):
        queryset = LabResult.objects.all().order_by('-date', '-created_at')

        # Filter by patient
        patient_id = self.request.query_params.get('patient', None)
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)

        # Filter by status
        status = self.request.query_params.get('status', None)
        if status:
            queryset = queryset.filter(status=status)

        # Filter by date
        date_from = self.request.query_params.get('date_from', None)
        date_to = self.request.query_params.get('date_to', None)
        if date_from:
            queryset = queryset.filter(date__gte=date_from)
        if date_to:
            queryset = queryset.filter(date__lte=date_to)

        # Search by test type or patient name
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(
                test_type__icontains=search
            ) | queryset.filter(
                patient__first_name__icontains=search
            ) | queryset.filter(
                patient__last_name__icontains=search
            )

        return queryset
