from rest_framework.permissions import BasePermission
from .models import User


class IsAdminRole(BasePermission):
    """Allow access only to authenticated, active users with the ADMIN role."""

    message = 'Administrator privileges are required to access this resource.'

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.role == User.Role.ADMIN
            and user.account_status == User.AccountStatus.ACTIVE
            and user.is_active
        )
