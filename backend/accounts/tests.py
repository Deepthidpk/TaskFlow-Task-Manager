from io import BytesIO
import re
from PIL import Image
from django.contrib.auth import get_user_model
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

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
