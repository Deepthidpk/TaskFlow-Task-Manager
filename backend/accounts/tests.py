from io import BytesIO
import re
from PIL import Image
from unittest.mock import patch
from django.contrib.auth import get_user_model
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import AdminAuditLog
from tasks.models import Task

User = get_user_model()


class AuthenticationTests(APITestCase):
    def setUp(self):
        self.register_url = reverse('auth-register')
        self.login_url = reverse('auth-login')
        self.logout_url = reverse('auth-logout')
        self.refresh_url = reverse('auth-refresh')
        self.profile_url = reverse('auth-profile')
        self.user_payload = {
            'full_name': 'Alice Johnson',
            'email': 'alice@example.com',
            'password': 'StrongPassword123!',
            'confirm_password': 'StrongPassword123!',
        }

    def test_register_success_and_password_hashed(self):
        res = self.client.post(self.register_url, self.user_payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn('access_token', res.cookies)
        self.assertIn('refresh_token', res.cookies)
        self.assertNotIn('password', res.data['user'])

        user = User.objects.get(email='alice@example.com')
        self.assertNotEqual(user.password, self.user_payload['password'])
        self.assertTrue(user.check_password(self.user_payload['password']))

    def test_register_rejects_duplicate_email(self):
        self.client.post(self.register_url, self.user_payload, format='json')
        res = self.client.post(self.register_url, self.user_payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', res.data)

    def test_register_rejects_password_mismatch(self):
        bad_payload = {**self.user_payload, 'confirm_password': 'DifferentPassword123!'}
        res = self.client.post(self.register_url, bad_payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('confirm_password', res.data)

    def test_login_valid_and_invalid_credentials(self):
        User.objects.create_user(
            email='alice@example.com',
            full_name='Alice Johnson',
            password='StrongPassword123!',
        )
        res = self.client.post(
            self.login_url,
            {'email': 'alice@example.com', 'password': 'StrongPassword123!'},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn('access_token', res.cookies)
        self.assertEqual(res.data['user']['email'], 'alice@example.com')

        bad_res = self.client.post(
            self.login_url,
            {'email': 'alice@example.com', 'password': 'WrongPassword!'},
            format='json',
        )
        self.assertEqual(bad_res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_protected_profile_requires_auth(self):
        res = self.client.get(self.profile_url)
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_profile_get_and_patch(self):
        self.client.post(self.register_url, self.user_payload, format='json')
        res = self.client.get(self.profile_url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['full_name'], 'Alice Johnson')

        patch_res = self.client.patch(
            self.profile_url,
            {'full_name': 'Alice Marie Johnson'},
            format='json',
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data['full_name'], 'Alice Marie Johnson')

        bad_patch_res = self.client.patch(
            self.profile_url,
            {'full_name': 'Alice@123'},
            format='json',
        )
        self.assertEqual(bad_patch_res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_logout_blacklists_refresh_token(self):
        reg_res = self.client.post(self.register_url, self.user_payload, format='json')
        old_refresh = reg_res.data['refresh']

        logout_res = self.client.post(self.logout_url)
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

        refresh_res = self.client.post(self.refresh_url, {'refresh': old_refresh}, format='json')
        self.assertEqual(refresh_res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_profile_photo_upload_and_remove(self):
        self.client.post(self.register_url, self.user_payload, format='json')

        buf = BytesIO()
        Image.new('RGB', (32, 32), color=(111, 78, 55)).save(buf, format='PNG')
        buf.seek(0)
        photo = SimpleUploadedFile('avatar.png', buf.read(), content_type='image/png')

        upload_res = self.client.patch(
            self.profile_url,
            {'full_name': 'Alice Photo', 'profile_photo': photo},
            format='multipart',
        )
        self.assertEqual(upload_res.status_code, status.HTTP_200_OK)
        self.assertEqual(upload_res.data['full_name'], 'Alice Photo')
        self.assertIsNotNone(upload_res.data['profile_photo'])

        clear_res = self.client.patch(
            self.profile_url,
            {'profile_photo': None},
            format='json',
        )
        self.assertEqual(clear_res.status_code, status.HTTP_200_OK)
        self.assertIsNone(clear_res.data['profile_photo'])

    def test_forgot_and_reset_password_flow(self):
        User.objects.create_user(
            email='reset@example.com',
            full_name='Reset User',
            password='OldPassword123!',
        )

        forgot_url = reverse('auth-forgot-password')
        reset_url = reverse('auth-reset-password')

        forgot_res = self.client.post(forgot_url, {'email': 'reset@example.com'}, format='json')
        self.assertEqual(forgot_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mail.outbox), 1)
        match = re.search(r'uid=([^&\s]+)&token=([^\s]+)', mail.outbox[0].body)
        self.assertIsNotNone(match)
        uid, token = match.group(1), match.group(2)

        reset_res = self.client.post(
            reset_url,
            {
                'uid': uid,
                'token': token,
                'new_password': 'NewStrongPassword123!',
                'confirm_password': 'NewStrongPassword123!',
            },
            format='json',
        )
        self.assertEqual(reset_res.status_code, status.HTTP_200_OK)

        # Login with new password succeeds
        login_res = self.client.post(
            self.login_url,
            {'email': 'reset@example.com', 'password': 'NewStrongPassword123!'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)

        # Reusing the same reset token fails
        reuse_res = self.client.post(
            reset_url,
            {
                'uid': uid,
                'token': token,
                'new_password': 'AnotherPassword123!',
                'confirm_password': 'AnotherPassword123!',
            },
            format='json',
        )
        self.assertEqual(reuse_res.status_code, status.HTTP_400_BAD_REQUEST)


class AdminAndAccountStatusSecurityTests(APITestCase):
    def setUp(self):
        self.login_url = reverse('auth-login')
        self.refresh_url = reverse('auth-refresh')
        self.profile_url = reverse('auth-profile')
        self.change_password_url = reverse('auth-change-password')
        self.admin_dashboard_url = reverse('admin-dashboard')
        self.admin_users_url = reverse('admin-users')

        self.admin_user = User.objects.create_user(
            email='deepthidpk004@gmail.com',
            full_name='TaskFlow Admin',
            password='AdminStrongPassword123!',
            role=User.Role.ADMIN,
            account_status=User.AccountStatus.ACTIVE,
        )
        self.normal_user = User.objects.create_user(
            email='user1@example.com',
            full_name='Normal User One',
            password='UserStrongPassword123!',
            role=User.Role.USER,
            account_status=User.AccountStatus.ACTIVE,
        )
        self.other_user = User.objects.create_user(
            email='user2@example.com',
            full_name='Normal User Two',
            password='UserStrongPassword123!',
            role=User.Role.USER,
            account_status=User.AccountStatus.DEACTIVATED,
        )
        self.user_task = Task.objects.create(
            user=self.normal_user,
            title='Persisted User Task',
            description='Must survive deactivation',
            priority=Task.Priority.HIGH,
            status=Task.Status.TODO,
        )

    def _login_and_get_tokens(self, email, password):
        res = self.client.post(
            self.login_url,
            {'email': email, 'password': password},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        return res

    @patch.dict(
        'os.environ',
        {
            'ADMIN_EMAIL': 'initadmin@example.com',
            'ADMIN_INITIAL_PASSWORD': 'InitAdminPassword123!',
        },
    )
    def test_init_admin_idempotent(self):
        call_command('init_admin')
        call_command('init_admin')
        admins = User.objects.filter(email='initadmin@example.com')
        self.assertEqual(admins.count(), 1)
        admin = admins.first()
        self.assertEqual(admin.role, User.Role.ADMIN)
        self.assertEqual(admin.account_status, User.AccountStatus.ACTIVE)
        self.assertTrue(admin.check_password('InitAdminPassword123!'))

    def test_admin_login_creates_audit_log_and_never_exposes_password(self):
        res = self._login_and_get_tokens('deepthidpk004@gmail.com', 'AdminStrongPassword123!')
        self.assertEqual(res.data['user']['role'], User.Role.ADMIN)
        self.assertNotIn('password', res.data['user'])
        self.assertTrue(
            AdminAuditLog.objects.filter(
                admin=self.admin_user,
                action_type=AdminAuditLog.ActionType.ADMIN_LOGIN,
            ).exists()
        )

    def test_non_admin_cannot_access_admin_endpoints_or_elevate_role(self):
        login_res = self._login_and_get_tokens('user1@example.com', 'UserStrongPassword123!')
        access = login_res.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')

        self.assertEqual(self.client.get(self.admin_dashboard_url).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get(self.admin_users_url).status_code, status.HTTP_403_FORBIDDEN)

        activate_url = reverse('admin-user-activate', args=[self.other_user.id])
        deactivate_url = reverse('admin-user-deactivate', args=[self.other_user.id])
        self.assertEqual(self.client.patch(activate_url).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.patch(deactivate_url).status_code, status.HTTP_403_FORBIDDEN)

        # Attempt self-elevation via profile patch
        patch_res = self.client.patch(
            self.profile_url,
            {'full_name': 'Normal User One', 'role': 'ADMIN', 'account_status': 'DEACTIVATED'},
            format='json',
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.normal_user.refresh_from_db()
        self.assertEqual(self.normal_user.role, User.Role.USER)
        self.assertEqual(self.normal_user.account_status, User.AccountStatus.ACTIVE)

    def test_deactivate_and_activate_user_workflow_and_token_revocation(self):
        # Normal user logs in first to obtain active JWT & refresh token
        user_login = self._login_and_get_tokens('user1@example.com', 'UserStrongPassword123!')
        user_access = user_login.data['access']

        # Admin logs in
        admin_login = self._login_and_get_tokens('deepthidpk004@gmail.com', 'AdminStrongPassword123!')
        admin_access = admin_login.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {admin_access}')

        # Admin cannot deactivate self
        self_deactivate = self.client.patch(reverse('admin-user-deactivate', args=[self.admin_user.id]))
        self.assertEqual(self_deactivate.status_code, status.HTTP_400_BAD_REQUEST)

        # Admin deactivates user1
        deactivate_res = self.client.patch(reverse('admin-user-deactivate', args=[self.normal_user.id]))
        self.assertEqual(deactivate_res.status_code, status.HTTP_200_OK)
        self.normal_user.refresh_from_db()
        self.assertEqual(self.normal_user.account_status, User.AccountStatus.DEACTIVATED)
        self.assertFalse(self.normal_user.is_active)
        self.assertTrue(
            AdminAuditLog.objects.filter(
                admin=self.admin_user,
                target_user=self.normal_user,
                action_type=AdminAuditLog.ActionType.USER_DEACTIVATED,
            ).exists()
        )

        # Previously issued access token for deactivated user is rejected immediately
        self.client.cookies.clear()
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {user_access}')
        self.assertEqual(self.client.get(reverse('task-list')).status_code, status.HTTP_401_UNAUTHORIZED)

        # Deactivated user cannot log in and sees exact message
        self.client.credentials()
        blocked_login = self.client.post(
            self.login_url,
            {'email': 'user1@example.com', 'password': 'UserStrongPassword123!'},
            format='json',
        )
        self.assertEqual(blocked_login.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn(
            'Your account has been deactivated. Please contact the administrator for assistance.',
            str(blocked_login.data),
        )

        # Tasks remain intact in PostgreSQL
        self.assertTrue(Task.objects.filter(id=self.user_task.id, user=self.normal_user).exists())

        # Admin reactivates user1
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {admin_access}')
        activate_res = self.client.patch(reverse('admin-user-activate', args=[self.normal_user.id]))
        self.assertEqual(activate_res.status_code, status.HTTP_200_OK)
        self.normal_user.refresh_from_db()
        self.assertEqual(self.normal_user.account_status, User.AccountStatus.ACTIVE)
        self.assertTrue(self.normal_user.is_active)

        # Reactivated user can log in again and still see tasks
        self.client.credentials()
        relogin = self._login_and_get_tokens('user1@example.com', 'UserStrongPassword123!')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {relogin.data["access"]}')
        tasks_res = self.client.get(reverse('task-list'))
        self.assertEqual(tasks_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(tasks_res.data['results']), 1)

    def test_admin_users_search_and_filters(self):
        admin_login = self._login_and_get_tokens('deepthidpk004@gmail.com', 'AdminStrongPassword123!')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {admin_login.data["access"]}')

        res_deactivated = self.client.get(f'{self.admin_users_url}?status=DEACTIVATED')
        self.assertEqual(res_deactivated.status_code, status.HTTP_200_OK)
        self.assertEqual(res_deactivated.data['count'], 1)
        self.assertEqual(res_deactivated.data['results'][0]['email'], 'user2@example.com')

        res_search = self.client.get(f'{self.admin_users_url}?search=user1')
        self.assertEqual(res_search.status_code, status.HTTP_200_OK)
        self.assertEqual(res_search.data['count'], 1)
        self.assertEqual(res_search.data['results'][0]['email'], 'user1@example.com')

        res_role = self.client.get(f'{self.admin_users_url}?role=ADMIN')
        self.assertEqual(res_role.status_code, status.HTTP_200_OK)
        self.assertEqual(res_role.data['count'], 1)

    def test_change_password_endpoint(self):
        login_res = self._login_and_get_tokens('user1@example.com', 'UserStrongPassword123!')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {login_res.data["access"]}')

        res = self.client.post(
            self.change_password_url,
            {
                'current_password': 'UserStrongPassword123!',
                'new_password': 'BrandNewPassword123!',
                'confirm_password': 'BrandNewPassword123!',
            },
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.normal_user.refresh_from_db()
        self.assertTrue(self.normal_user.check_password('BrandNewPassword123!'))
