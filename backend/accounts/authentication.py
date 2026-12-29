from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication
from .models import User


class CookieJWTAuthentication(JWTAuthentication):
    """
    Authenticate using Authorization: Bearer <token> header first,
    falling back to the HttpOnly 'access_token' cookie.
    Enforces ACTIVE account_status on every protected API request.
    """

    def authenticate(self, request):
        header = self.get_header(request)
        if header is not None:
            raw_token = self.get_raw_token(header)
        else:
            raw_token = request.COOKIES.get('access_token')

        if raw_token is None:
            return None

        validated_token = self.get_validated_token(raw_token)
        user = self.get_user(validated_token)

        if user.account_status != User.AccountStatus.ACTIVE or not user.is_active:
            raise AuthenticationFailed(
                'Your account has been deactivated. Please contact the administrator for assistance.'
            )

        return user, validated_token
