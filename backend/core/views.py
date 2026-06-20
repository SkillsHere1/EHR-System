from rest_framework import status, generics
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate, get_user_model
from .serializers import RegisterSerializer, LoginSerializer, UserSerializer
from .permissions import IsAdmin
import requests
import uuid

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    """User registration endpoint"""
    queryset = User.objects.all()
    permission_classes = (AllowAny,)
    serializer_class = RegisterSerializer
    
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        return Response({
            "user": UserSerializer(user).data,
            "message": "User registered successfully"
        }, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    """User login endpoint"""
    permission_classes = (AllowAny,)
    
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # Get user by email
        try:
            user_obj = User.objects.get(email=serializer.validated_data['email'])
            user = authenticate(
                username=user_obj.username,
                password=serializer.validated_data['password']
            )
        except User.DoesNotExist:
            user = None
        
        if user is not None:
            from django.contrib.auth.models import update_last_login
            update_last_login(None, user)
            
            refresh = RefreshToken.for_user(user)
            return Response({
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'user': UserSerializer(user).data
            })
        elif User.objects.filter(email=serializer.validated_data['email']).exists():
            # Email exists but password is wrong
            return Response({
                'error': 'Invalid password'
            }, status=status.HTTP_401_UNAUTHORIZED)
        else:
            # Email doesn't exist
            return Response({
                'error': 'Email not found. Please register first.'
            }, status=status.HTTP_404_NOT_FOUND)


class GoogleLoginView(APIView):
    """Google Login/Register endpoint"""
    permission_classes = (AllowAny,)

    def post(self, request):
        token = request.data.get('access_token')
        if not token:
            return Response({'error': 'No token provided'}, status=status.HTTP_400_BAD_REQUEST)

        # Verify the token with Google
        try:
            google_response = requests.get(
                'https://www.googleapis.com/oauth2/v3/userinfo',
                headers={'Authorization': f'Bearer {token}'}
            )
            if google_response.status_code != 200:
                return Response({'error': 'Invalid Google token'}, status=status.HTTP_400_BAD_REQUEST)
                
            google_data = google_response.json()
        except Exception as e:
            return Response({'error': 'Failed to verify token'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        email = google_data.get('email')
        if not email:
            return Response({'error': 'No email found in Google token'}, status=status.HTTP_400_BAD_REQUEST)

        first_name = google_data.get('given_name', '')
        last_name = google_data.get('family_name', '')

        # Check if user exists, otherwise create
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            # Create a new user since it's Google login
            base_username = email.split('@')[0]
            username = base_username
            # Ensure unique username
            while User.objects.filter(username=username).exists():
                username = f"{base_username}_{str(uuid.uuid4())[:8]}"

            user = User.objects.create_user(
                username=username,
                email=email,
                password=User.objects.make_random_password(),
                first_name=first_name,
                last_name=last_name,
                role='PATIENT' # Default role
            )

        # Generate tokens
        from django.contrib.auth.models import update_last_login
        update_last_login(None, user)
        
        refresh = RefreshToken.for_user(user)
        return Response({
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'user': UserSerializer(user).data
        })


class LogoutView(APIView):
    """User logout endpoint"""
    permission_classes = (IsAuthenticated,)
    
    def post(self, request):
        try:
            refresh_token = request.data["refresh"]
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({"message": "Logout successful"}, status=status.HTTP_200_OK)
        except Exception:
            return Response({"error": "Invalid token"}, status=status.HTTP_400_BAD_REQUEST)


from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.core.mail import send_mail
from django.conf import settings

class PasswordResetRequestView(APIView):
    """Request a password reset email"""
    permission_classes = (AllowAny,)
    
    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            user = User.objects.get(email=email)
            token = default_token_generator.make_token(user)
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            
            # Use frontend URL
            reset_link = f"http://localhost:5173/reset-password/{uid}/{token}"
            
            # Print directly to console for local development to avoid quoted-printable URL breaking
            print(f"\n\n{'='*50}\nPASSWORD RESET LINK:\n{reset_link}\n{'='*50}\n\n")

            try:
                send_mail(
                    subject='Password Reset Request',
                    message=f'Reset your password using this link:\n\n{reset_link}\n\nIf you did not request this, please ignore this email.',
                    from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@ehr.gov.iq'),
                    recipient_list=[email],
                    fail_silently=False,
                )
            except Exception as mail_err:
                import logging
                logger = logging.getLogger(__name__)
                logger.error(f'Failed to send password reset email: {mail_err}')
                return Response(
                    {'error': 'Failed to send reset email. Please try again later.'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )
        except User.DoesNotExist:
            # Silently pass to prevent email enumeration
            pass
            
        return Response({'message': 'If an account with that email exists, we have sent a reset link.'}, status=status.HTTP_200_OK)


class PasswordResetConfirmView(APIView):
    """Confirm password reset"""
    permission_classes = (AllowAny,)
    
    def post(self, request, uidb64, token):
        password = request.data.get('password')
        if not password:
            return Response({'error': 'New password is required'}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            user = None
            
        if user is not None and default_token_generator.check_token(user, token):
            user.set_password(password)
            user.save()
            return Response({'message': 'Password has been reset successfully'}, status=status.HTTP_200_OK)
        else:
            return Response({'error': 'Invalid or expired reset link'}, status=status.HTTP_400_BAD_REQUEST)


from rest_framework.parsers import MultiPartParser, FormParser

class UserProfileView(generics.RetrieveUpdateAPIView):
    """User profile endpoint"""
    permission_classes = (IsAuthenticated,)
    serializer_class = UserSerializer
    parser_classes = (MultiPartParser, FormParser)
    
    def get_object(self):
        return self.request.user


class ProvidersListView(APIView):
    """List all users who can be providers (doctors, lab techs, etc.)"""
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        providers = User.objects.exclude(role='PATIENT').values(
            'id', 'first_name', 'last_name', 'username', 'role'
        )
        result = []
        for p in providers:
            name = f"{p['first_name']} {p['last_name']}".strip()
            if not name:
                name = p['username']
            role_map = {
                'ADMIN': 'Administration',
                'DOCTOR': 'General Medicine',
                'PHARMACIST': 'Pharmacy',
                'LAB_TECH': 'Laboratory',
            }
            result.append({
                'id': p['id'],
                'name': name,
                'department': role_map.get(p['role'], 'General'),
            })
        return Response(result)


# =============================================================================
# QR Code Authentication Views
# =============================================================================
from django.utils import timezone
from .models import QRLoginSession


class QRGenerateView(APIView):
    """Generate a new QR login session. Returns a unique token to encode in the QR."""
    permission_classes = (AllowAny,)

    def post(self, request):
        session = QRLoginSession.objects.create()
        return Response({
            'token': str(session.token),
            'expires_at': session.expires_at.isoformat(),
        }, status=status.HTTP_201_CREATED)


class QRStatusView(APIView):
    """
    Poll endpoint: Browser checks if the QR session has been approved.
    If approved, returns JWT tokens for the approving user.
    """
    permission_classes = (AllowAny,)

    def get(self, request, token):
        try:
            session = QRLoginSession.objects.get(token=token)
        except QRLoginSession.DoesNotExist:
            return Response({'error': 'Invalid QR session'}, status=status.HTTP_404_NOT_FOUND)

        # Check expiration
        if session.is_expired and session.status == QRLoginSession.Status.PENDING:
            session.status = QRLoginSession.Status.EXPIRED
            session.save()
            return Response({
                'status': 'EXPIRED',
                'message': 'QR session expired'
            })

        if session.status == QRLoginSession.Status.APPROVED and session.approved_by:
            # Generate JWT tokens for the approved user
            user = session.approved_by
            
            from django.contrib.auth.models import update_last_login
            update_last_login(None, user)
            
            refresh = RefreshToken.for_user(user)
            return Response({
                'status': 'APPROVED',
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user': UserSerializer(user).data,
            })

        return Response({
            'status': session.status,
        })


class QRApproveView(APIView):
    """
    Approve a QR login session. Must be called by an authenticated user
    (e.g. from a mobile device or another browser session).
    """
    permission_classes = (IsAuthenticated,)

    def post(self, request, token):
        try:
            session = QRLoginSession.objects.get(token=token)
        except QRLoginSession.DoesNotExist:
            return Response({'error': 'Invalid QR session'}, status=status.HTTP_404_NOT_FOUND)

        if session.is_expired:
            session.status = QRLoginSession.Status.EXPIRED
            session.save()
            return Response({'error': 'QR session expired'}, status=status.HTTP_400_BAD_REQUEST)

        if session.status != QRLoginSession.Status.PENDING:
            return Response({'error': 'QR session already processed'}, status=status.HTTP_400_BAD_REQUEST)

        session.status = QRLoginSession.Status.APPROVED
        session.approved_by = request.user
        session.save()

        return Response({
            'status': 'APPROVED',
            'message': 'Login approved successfully',
            'user': UserSerializer(request.user).data,
        })


# =============================================================================
# Staff Management Views (Admin only)
# =============================================================================

class StaffListView(APIView):
    """List all staff members (non-patient users). Admin only."""
    permission_classes = (IsAdmin,)

    def get(self, request):
        if request.user.role != 'ADMIN':
            raise PermissionDenied('Only administrators can view staff.')

        staff = User.objects.exclude(role='PATIENT').select_related().order_by('-date_joined')
        data = []
        for u in staff:
            name = f"{u.first_name} {u.last_name}".strip()
            if not name:
                name = u.username
            role_display = {
                'ADMIN': 'Administrator',
                'DOCTOR': 'Doctor',
                'PHARMACIST': 'Pharmacist',
                'LAB_TECH': 'Lab Technician',
            }
            data.append({
                'id': u.id,
                'username': u.username,
                'email': u.email,
                'first_name': u.first_name,
                'last_name': u.last_name,
                'full_name': name,
                'role': u.role,
                'role_display': role_display.get(u.role, u.role),
                'phone_number': u.phone_number or '',
                'profile_image': u.profile_image.url if u.profile_image else None,
                'date_joined': u.date_joined.isoformat(),
                'last_login': u.last_login.isoformat() if u.last_login else None,
                'is_active': u.is_active,
            })
        return Response(data)


class StaffDeleteView(APIView):
    """Delete (remove) a staff member. Admin only."""
    permission_classes = (IsAdmin,)

    def delete(self, request, pk):
        if request.user.role != 'ADMIN':
            raise PermissionDenied('Only administrators can remove staff.')

        try:
            staff_user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'error': 'Staff member not found'}, status=status.HTTP_404_NOT_FOUND)

        if staff_user.role == 'PATIENT':
            return Response({'error': 'Cannot remove a patient from this endpoint'}, status=status.HTTP_400_BAD_REQUEST)

        if staff_user.id == request.user.id:
            return Response({'error': 'Cannot remove yourself'}, status=status.HTTP_400_BAD_REQUEST)

        staff_user.delete()
        return Response({'message': 'Staff member removed successfully'}, status=status.HTTP_200_OK)

