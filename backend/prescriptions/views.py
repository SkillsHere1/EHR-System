from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Prescription
from .serializers import PrescriptionSerializer
from core.permissions import HasPharmacistAccess


class PrescriptionViewSet(viewsets.ModelViewSet):
    """ViewSet for Prescription CRUD operations"""
    queryset = Prescription.objects.all()
    serializer_class = PrescriptionSerializer
    permission_classes = [HasPharmacistAccess]
    pagination_class = None

    def get_queryset(self):
        queryset = Prescription.objects.all().order_by('-created_at')

        # Filter by patient
        patient_id = self.request.query_params.get('patient', None)
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)

        # Filter by status
        status = self.request.query_params.get('status', None)
        if status:
            queryset = queryset.filter(status=status)

        # Search
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(medication_name__icontains=search)

        return queryset

    @action(detail=True, methods=['post'])
    def discontinue(self, request, pk=None):
        """Discontinue a prescription with a reason"""
        prescription = self.get_object()
        reason = request.data.get('reason', '')
        prescription.status = 'discontinued'
        prescription.discontinue_reason = reason
        prescription.save()
        serializer = self.get_serializer(prescription)
        return Response(serializer.data)
