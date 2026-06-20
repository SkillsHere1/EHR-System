from rest_framework import permissions

class IsAdmin(permissions.BasePermission):
    """Allows access only to Admin users."""
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == 'ADMIN')

class HasDoctorAccess(permissions.BasePermission):
    """Allows access to Admin and Doctor users."""
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role in ['ADMIN', 'DOCTOR'])

class HasPharmacistAccess(permissions.BasePermission):
    """Allows access to Admin, Pharmacist, and Doctor users (for prescribing)."""
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role in ['ADMIN', 'PHARMACIST', 'DOCTOR'])

class HasLabTechAccess(permissions.BasePermission):
    """Allows access to Admin, Lab Tech, and Doctor users (for viewing results)."""
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role in ['ADMIN', 'LAB_TECH', 'DOCTOR'])

class HasPatientAccess(permissions.BasePermission):
    """Allows access to Admin, Doctor, and Patient users."""
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role in ['ADMIN', 'DOCTOR', 'PATIENT'])
