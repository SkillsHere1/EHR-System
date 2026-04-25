from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import LabResultViewSet

router = DefaultRouter()
router.register(r'lab-results', LabResultViewSet, basename='labresult')

urlpatterns = [
    path('', include(router.urls)),
]
