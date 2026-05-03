from django.urls import path
from .views import (
    RegisterView, LoginView, LogoutView, UserProfileView,
    ProvidersListView, GoogleLoginView,
    QRGenerateView, QRStatusView, QRApproveView,
    StaffListView, StaffDeleteView,
    PasswordResetRequestView, PasswordResetConfirmView,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('login/google/', GoogleLoginView.as_view(), name='google_login'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('password-reset/', PasswordResetRequestView.as_view(), name='password_reset_request'),
    path('password-reset/<uidb64>/<token>/', PasswordResetConfirmView.as_view(), name='password_reset_confirm'),
    path('profile/', UserProfileView.as_view(), name='profile'),
    path('providers/', ProvidersListView.as_view(), name='providers'),

    # Staff Management (Admin)
    path('staff/', StaffListView.as_view(), name='staff_list'),
    path('staff/<int:pk>/', StaffDeleteView.as_view(), name='staff_delete'),

    # QR Code Authentication
    path('qr/generate/', QRGenerateView.as_view(), name='qr_generate'),
    path('qr/status/<uuid:token>/', QRStatusView.as_view(), name='qr_status'),
    path('qr/approve/<uuid:token>/', QRApproveView.as_view(), name='qr_approve'),
]
