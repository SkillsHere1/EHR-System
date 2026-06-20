from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import Report
from .serializers import ReportSerializer
from core.permissions import HasLabTechAccess


class ReportViewSet(viewsets.ModelViewSet):
    """ViewSet for Report CRUD operations"""
    queryset = Report.objects.all()
    serializer_class = ReportSerializer
    permission_classes = [HasLabTechAccess]
    pagination_class = None

    def get_queryset(self):
        queryset = Report.objects.all().order_by('-date', '-created_at')

        # Filter by patient
        patient_id = self.request.query_params.get('patient', None)
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)

        # Filter by status
        status = self.request.query_params.get('status', None)
        if status:
            queryset = queryset.filter(status=status)

        # Filter by report type
        report_type = self.request.query_params.get('report_type', None)
        if report_type and report_type != 'All Types':
            queryset = queryset.filter(report_type=report_type)

        # Filter by date
        date = self.request.query_params.get('date', None)
        if date:
            queryset = queryset.filter(date=date)

        # Search
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(
                report_type__icontains=search
            ) | queryset.filter(
                patient__first_name__icontains=search
            ) | queryset.filter(
                patient__last_name__icontains=search
            )

        return queryset
