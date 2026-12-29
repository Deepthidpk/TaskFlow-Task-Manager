from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import AdminAuditLog, User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    ordering = ['-date_joined']
    list_display = ['id', 'email', 'full_name', 'role', 'account_status', 'is_active', 'date_joined']
    list_filter = ['role', 'account_status', 'is_active']
    search_fields = ['email', 'full_name']
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Personal Info', {'fields': ('full_name', 'profile_photo')}),
        ('Role & Status', {'fields': ('role', 'account_status', 'is_active', 'is_staff', 'is_superuser')}),
        ('Important Dates', {'fields': ('last_login', 'date_joined')}),
    )
    add_fieldsets = (
        (
            None,
            {
                'classes': ('wide',),
                'fields': ('email', 'full_name', 'role', 'account_status', 'password1', 'password2'),
            },
        ),
    )


@admin.register(AdminAuditLog)
class AdminAuditLogAdmin(admin.ModelAdmin):
    list_display = ['id', 'action_type', 'admin', 'target_user', 'created_at']
    list_filter = ['action_type']
    ordering = ['-created_at']
