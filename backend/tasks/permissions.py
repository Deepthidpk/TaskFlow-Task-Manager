from rest_framework.permissions import BasePermission


class IsTaskOwner(BasePermission):
    """Ensure only the owning user can access or modify a task."""

    def has_object_permission(self, request, view, obj):
        return obj.user_id == request.user.id
