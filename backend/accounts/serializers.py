import re
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from rest_framework import serializers
from .models import AdminAuditLog, User


class UserSerializer(serializers.ModelSerializer):
    """Public user representation — never exposes password or internal fields."""

    class Meta:
        model = User
        fields = [
            'id',
            'full_name',
            'email',
            'profile_photo',
            'role',
            'account_status',
            'date_joined',
            'is_active',
        ]
        read_only_fields = [
            'id',
            'email',
            'role',
            'account_status',
            'date_joined',
            'is_active',
        ]

    def validate_full_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError('Full name must be at least 2 characters long.')
        if not re.fullmatch(r'[A-Za-z ]+', cleaned):
            raise serializers.ValidationError(
                'Only letters and spaces are allowed. Special characters and numbers are not allowed.'
            )
        return re.sub(r'\s+', ' ', cleaned)

    def validate_profile_photo(self, value):
        if value is None:
            return value
        max_size = 5 * 1024 * 1024
        if value.size > max_size:
            raise serializers.ValidationError('Profile photo must be 5 MB or smaller.')
        content_type = getattr(value, 'content_type', '')
        allowed_types = {'image/jpeg', 'image/png', 'image/webp', 'image/gif'}
        if content_type and content_type not in allowed_types:
            raise serializers.ValidationError('Unsupported image format. Use JPEG, PNG, WebP, or GIF.')
        return value


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150, required=True)
    email = serializers.EmailField(max_length=255, required=True)
    password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})
    confirm_password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})

    def validate_full_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError('Full name must be at least 2 characters long.')
        if not re.fullmatch(r'[A-Za-z ]+', cleaned):
            raise serializers.ValidationError(
                'Only letters and spaces are allowed. Special characters and numbers are not allowed.'
            )
        return re.sub(r'\s+', ' ', cleaned)

    def validate_email(self, value):
        normalized = value.strip().lower()
        if ' ' in normalized:
            raise serializers.ValidationError('Email address cannot contain spaces.')
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError('An account with this email address already exists.')
        return normalized

    def validate(self, attrs):
        password = attrs.get('password', '')
        confirm_password = attrs.get('confirm_password', '')

        if ' ' in password:
            raise serializers.ValidationError({'password': 'Password cannot contain spaces.'})
        if not re.search(r'[A-Z]', password):
            raise serializers.ValidationError({'password': 'Password must contain at least one uppercase letter.'})
        if not re.search(r'[a-z]', password):
            raise serializers.ValidationError({'password': 'Password must contain at least one lowercase letter.'})
        if not re.search(r'[0-9]', password):
            raise serializers.ValidationError({'password': 'Password must contain at least one number.'})
        if not re.search(r'[^A-Za-z0-9\s]', password):
            raise serializers.ValidationError({'password': 'Password must contain at least one special character.'})

        if password != confirm_password:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})

        temp_user = User(email=attrs.get('email', ''), full_name=attrs.get('full_name', ''))
        try:
            validate_password(password, user=temp_user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'password': list(exc.messages)})

        return attrs

    def create(self, validated_data):
        return User.objects.create_user(
            email=validated_data['email'],
            full_name=validated_data['full_name'],
            password=validated_data['password'],
            role=User.Role.USER,
            account_status=User.AccountStatus.ACTIVE,
        )


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})

    def validate(self, attrs):
        email = attrs.get('email', '').strip().lower()
        password = attrs.get('password', '')

        user = User.objects.filter(email__iexact=email).first()
        if user is None or not user.check_password(password):
            raise serializers.ValidationError('Invalid email address or password.')

        if user.account_status == User.AccountStatus.DEACTIVATED or not user.is_active:
            raise serializers.ValidationError(
                'Your account has been deactivated. Please contact the administrator for assistance.'
            )

        attrs['user'] = user
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True, required=True)
    new_password = serializers.CharField(write_only=True, required=True)
    confirm_password = serializers.CharField(write_only=True, required=True)

    def validate(self, attrs):
        user = self.context['request'].user
        if not user.check_password(attrs.get('current_password', '')):
            raise serializers.ValidationError({'current_password': 'Current password is incorrect.'})

        new_password = attrs.get('new_password', '')
        confirm_password = attrs.get('confirm_password', '')
        if new_password != confirm_password:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})

        if ' ' in new_password:
            raise serializers.ValidationError({'new_password': 'Password cannot contain spaces.'})
        if not re.search(r'[A-Z]', new_password):
            raise serializers.ValidationError({'new_password': 'Password must contain at least one uppercase letter.'})
        if not re.search(r'[a-z]', new_password):
            raise serializers.ValidationError({'new_password': 'Password must contain at least one lowercase letter.'})
        if not re.search(r'[0-9]', new_password):
            raise serializers.ValidationError({'new_password': 'Password must contain at least one number.'})
        if not re.search(r'[^A-Za-z0-9\s]', new_password):
            raise serializers.ValidationError({'new_password': 'Password must contain at least one special character.'})

        try:
            validate_password(new_password, user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'new_password': list(exc.messages)})

        return attrs


class AdminUserSerializer(serializers.ModelSerializer):
    task_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = User
        fields = [
            'id',
            'full_name',
            'email',
            'profile_photo',
            'role',
            'account_status',
            'date_joined',
            'last_login',
            'task_count',
        ]
        read_only_fields = fields


class AdminAuditLogSerializer(serializers.ModelSerializer):
    admin_name = serializers.CharField(source='admin.full_name', read_only=True)
    admin_email = serializers.CharField(source='admin.email', read_only=True)
    target_user_email = serializers.CharField(source='target_user.email', read_only=True, default=None)

    class Meta:
        model = AdminAuditLog
        fields = [
            'id',
            'admin_id',
            'admin_name',
            'admin_email',
            'target_user_id',
            'target_user_email',
            'action_type',
            'description',
            'created_at',
        ]
        read_only_fields = fields


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)

    def validate_email(self, value):
        return value.strip().lower()


class ResetPasswordSerializer(serializers.Serializer):
    uid = serializers.CharField(required=True)
    token = serializers.CharField(required=True)
    new_password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})
    confirm_password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})

    def validate(self, attrs):
        uid = attrs.get('uid', '')
        token = attrs.get('token', '')
        new_password = attrs.get('new_password', '')
        confirm_password = attrs.get('confirm_password', '')

        if new_password != confirm_password:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id, is_active=True)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            raise serializers.ValidationError({'detail': 'Invalid or expired password reset link.'})

        if not default_token_generator.check_token(user, token):
            raise serializers.ValidationError({'detail': 'Invalid or expired password reset link.'})

        try:
            validate_password(new_password, user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'new_password': list(exc.messages)})

        attrs['user'] = user
        return attrs
