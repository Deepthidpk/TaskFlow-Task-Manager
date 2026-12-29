from datetime import timedelta
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework import status
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken

from .models import AdminAuditLog, User
from .permissions import IsAdminRole
from .serializers import (
    AdminAuditLogSerializer,
    AdminUserSerializer,
    ChangePasswordSerializer,
    ForgotPasswordSerializer,
    LoginSerializer,
    RegisterSerializer,
    ResetPasswordSerializer,
    UserSerializer,
)


def _set_auth_cookies(response, access_token, refresh_token=None):
    access_max_age = int(settings.SIMPLE_JWT['ACCESS_TOKEN_LIFETIME'].total_seconds())
    refresh_max_age = int(settings.SIMPLE_JWT['REFRESH_TOKEN_LIFETIME'].total_seconds())

    response.set_cookie(
        key='access_token',
        value=str(access_token),
        max_age=access_max_age,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        path='/',
    )
    if refresh_token is not None:
        response.set_cookie(
            key='refresh_token',
            value=str(refresh_token),
            max_age=refresh_max_age,
            httponly=True,
            secure=settings.COOKIE_SECURE,
            samesite=settings.COOKIE_SAMESITE,
            path='/',
        )


def _clear_auth_cookies(response):
    response.delete_cookie('access_token', path='/', samesite=settings.COOKIE_SAMESITE)
    response.delete_cookie('refresh_token', path='/', samesite=settings.COOKIE_SAMESITE)


class RegisterView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        refresh = RefreshToken.for_user(user)
        access = refresh.access_token

        response = Response(
            {
                'message': 'Registration successful.',
                'user': UserSerializer(user, context={'request': request}).data,
                'access': str(access),
                'refresh': str(refresh),
            },
            status=status.HTTP_201_CREATED,
        )
        _set_auth_cookies(response, access, refresh)
        return response


class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']

        if user.role == User.Role.ADMIN:
            AdminAuditLog.objects.create(
                admin=user,
                action_type=AdminAuditLog.ActionType.ADMIN_LOGIN,
                description=f'Admin {user.email} logged in.',
            )

        refresh = RefreshToken.for_user(user)
        access = refresh.access_token

        response = Response(
            {
                'message': 'Login successful.',
                'user': UserSerializer(user, context={'request': request}).data,
                'access': str(access),
                'refresh': str(refresh),
            },
            status=status.HTTP_200_OK,
        )
        _set_auth_cookies(response, access, refresh)
        return response


class LogoutView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        raw_refresh = request.COOKIES.get('refresh_token') or request.data.get('refresh')
        if raw_refresh:
            try:
                token = RefreshToken(raw_refresh)
                token.blacklist()
            except TokenError:
                pass

        response = Response({'message': 'Logged out successfully.'}, status=status.HTTP_200_OK)
        _clear_auth_cookies(response)
        return response


class RefreshView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        raw_refresh = request.COOKIES.get('refresh_token') or request.data.get('refresh')
        if not raw_refresh:
            return Response(
                {'detail': 'Refresh token is required.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            token_obj = RefreshToken(raw_refresh)
            user_id = token_obj.get('user_id')
            user = User.objects.filter(id=user_id).first()
            if not user or user.account_status != User.AccountStatus.ACTIVE or not user.is_active:
                response = Response(
                    {'detail': 'Your account has been deactivated. Please contact the administrator for assistance.'},
                    status=status.HTTP_401_UNAUTHORIZED,
                )
                _clear_auth_cookies(response)
                return response

            serializer = TokenRefreshSerializer(data={'refresh': raw_refresh})
            serializer.is_valid(raise_exception=True)
        except TokenError:
            response = Response(
                {'detail': 'Invalid or expired refresh token.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
            _clear_auth_cookies(response)
            return response

        access = serializer.validated_data['access']
        new_refresh = serializer.validated_data.get('refresh')

        response = Response(
            {
                'access': access,
                **({'refresh': new_refresh} if new_refresh else {}),
            },
            status=status.HTTP_200_OK,
        )
        _set_auth_cookies(response, access, new_refresh)
        return response


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        return Response(
            UserSerializer(request.user, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        old_photo_name = request.user.profile_photo.name if request.user.profile_photo else None
        old_storage = request.user.profile_photo.storage if request.user.profile_photo else None

        serializer = UserSerializer(
            request.user,
            data=request.data,
            partial=True,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        new_photo_name = user.profile_photo.name if user.profile_photo else None
        if old_photo_name and old_photo_name != new_photo_name and old_storage:
            old_storage.delete(old_photo_name)

        return Response(serializer.data, status=status.HTTP_200_OK)


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = request.user
        user.set_password(serializer.validated_data['new_password'])
        user.save(update_fields=['password'])

        if user.role == User.Role.ADMIN:
            AdminAuditLog.objects.create(
                admin=user,
                action_type=AdminAuditLog.ActionType.ADMIN_PASSWORD_CHANGED,
                description=f'Admin {user.email} updated their password.',
            )

        return Response({'message': 'Password updated successfully.'}, status=status.HTTP_200_OK)


class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email']

        payload = {
            'message': 'If an account exists with this email, a password reset link has been sent.',
        }

        user = User.objects.filter(
            email__iexact=email,
            account_status=User.AccountStatus.ACTIVE,
            is_active=True,
        ).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            reset_path = f'/reset-password?uid={uid}&token={token}'
            reset_link = f"{settings.FRONTEND_URL.rstrip('/')}{reset_path}"

            send_mail(
                subject='Reset your TaskFlow password',
                message=(
                    f'Hello {user.full_name},\n\n'
                    f'Use the link below to reset your TaskFlow password:\n{reset_link}\n\n'
                    'If you did not request this, you can safely ignore this email.'
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=True,
            )

            if settings.DEBUG:
                payload['dev_reset_url'] = reset_path

        return Response(payload, status=status.HTTP_200_OK)


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        user.set_password(serializer.validated_data['new_password'])
        user.save(update_fields=['password'])
        return Response(
            {'message': 'Password reset successful. You can now sign in.'},
            status=status.HTTP_200_OK,
        )


class AdminDashboardView(APIView):
    """Return user statistics and recent admin audit logs."""

    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request):
        recent_cutoff = timezone.now() - timedelta(days=7)
        stats = User.objects.aggregate(
            total_users=Count('id'),
            active_users=Count('id', filter=Q(account_status=User.AccountStatus.ACTIVE)),
            deactivated_users=Count('id', filter=Q(account_status=User.AccountStatus.DEACTIVATED)),
            newly_registered_users=Count('id', filter=Q(date_joined__gte=recent_cutoff)),
        )
        recent_logs = AdminAuditLog.objects.select_related('admin', 'target_user')[:10]
        return Response(
            {
                **stats,
                'recent_audit_logs': AdminAuditLogSerializer(recent_logs, many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class AdminUserListView(APIView):
    """List registered users with search, status/role filters, and pagination."""

    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request):
        queryset = User.objects.annotate(task_count=Count('tasks')).order_by('-date_joined')

        search = request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.filter(
                Q(full_name__icontains=search) | Q(email__icontains=search)
            )

        status_filter = request.query_params.get('status', '').strip()
        if status_filter in User.AccountStatus.values:
            queryset = queryset.filter(account_status=status_filter)

        role_filter = request.query_params.get('role', '').strip()
        if role_filter in User.Role.values:
            queryset = queryset.filter(role=role_filter)

        paginator = PageNumberPagination()
        paginator.page_size = 20
        page = paginator.paginate_queryset(queryset, request, view=self)
        if page is not None:
            serializer = AdminUserSerializer(page, many=True, context={'request': request})
            return paginator.get_paginated_response(serializer.data)

        serializer = AdminUserSerializer(queryset, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class AdminUserDetailView(APIView):
    """Retrieve a single user's account details."""

    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request, pk):
        user = get_object_or_404(User.objects.annotate(task_count=Count('tasks')), pk=pk)
        return Response(
            AdminUserSerializer(user, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )


class AdminUserActivateView(APIView):
    """Activate a deactivated user account without altering their tasks."""

    permission_classes = [IsAuthenticated, IsAdminRole]

    def patch(self, request, pk):
        target = get_object_or_404(User, pk=pk)
        if target.account_status == User.AccountStatus.ACTIVE:
            return Response(
                {
                    'message': 'User account is already active.',
                    'user': AdminUserSerializer(target, context={'request': request}).data,
                },
                status=status.HTTP_200_OK,
            )

        with transaction.atomic():
            target.account_status = User.AccountStatus.ACTIVE
            target.save(update_fields=['account_status', 'is_active'])
            AdminAuditLog.objects.create(
                admin=request.user,
                target_user=target,
                action_type=AdminAuditLog.ActionType.USER_ACTIVATED,
                description=f'Admin {request.user.email} activated user {target.email}.',
            )

        return Response(
            {
                'message': f'Account for {target.email} has been activated.',
                'user': AdminUserSerializer(target, context={'request': request}).data,
            },
            status=status.HTTP_200_OK,
        )


class AdminUserDeactivateView(APIView):
    """Deactivate a normal user account and revoke their active refresh tokens."""

    permission_classes = [IsAuthenticated, IsAdminRole]

    def patch(self, request, pk):
        target = get_object_or_404(User, pk=pk)

        if target.id == request.user.id:
            return Response(
                {'detail': 'You cannot deactivate your own administrator account.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if target.role == User.Role.ADMIN:
            return Response(
                {'detail': 'Administrator accounts cannot be deactivated through user management.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if target.account_status == User.AccountStatus.DEACTIVATED:
            return Response(
                {
                    'message': 'User account is already deactivated.',
                    'user': AdminUserSerializer(target, context={'request': request}).data,
                },
                status=status.HTTP_200_OK,
            )

        with transaction.atomic():
            target.account_status = User.AccountStatus.DEACTIVATED
            target.save(update_fields=['account_status', 'is_active'])

            # Blacklist all outstanding refresh tokens for the deactivated user
            outstanding = OutstandingToken.objects.filter(user=target)
            for token in outstanding:
                BlacklistedToken.objects.get_or_create(token=token)

            AdminAuditLog.objects.create(
                admin=request.user,
                target_user=target,
                action_type=AdminAuditLog.ActionType.USER_DEACTIVATED,
                description=f'Admin {request.user.email} deactivated user {target.email}.',
            )

        return Response(
            {
                'message': f'Account for {target.email} has been deactivated.',
                'user': AdminUserSerializer(target, context={'request': request}).data,
            },
            status=status.HTTP_200_OK,
        )
