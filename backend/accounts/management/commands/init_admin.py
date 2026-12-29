import os
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

User = get_user_model()


class Command(BaseCommand):
    help = 'Safely initialize the dedicated TaskFlow ADMIN user from environment variables.'

    def handle(self, *args, **options):
        admin_email = os.environ.get('ADMIN_EMAIL', '').strip().lower()
        admin_password = os.environ.get('ADMIN_INITIAL_PASSWORD', '')

        if not admin_email:
            raise CommandError('ADMIN_EMAIL environment variable is required.')
        if not admin_password:
            raise CommandError('ADMIN_INITIAL_PASSWORD environment variable is required.')

        existing = User.objects.filter(email__iexact=admin_email).first()
        if existing:
            updated_fields = []
            if existing.role != User.Role.ADMIN:
                existing.role = User.Role.ADMIN
                updated_fields.append('role')
            if existing.account_status != User.AccountStatus.ACTIVE:
                existing.account_status = User.AccountStatus.ACTIVE
                updated_fields.append('account_status')
            if not existing.is_staff:
                existing.is_staff = True
                updated_fields.append('is_staff')
            if updated_fields:
                existing.save()
                self.stdout.write(
                    self.style.SUCCESS(f'Updated existing admin account ({admin_email}).')
                )
            else:
                self.stdout.write(
                    self.style.NOTICE(f'Admin account ({admin_email}) already initialized.')
                )
            return

        User.objects.create_user(
            email=admin_email,
            full_name='TaskFlow Admin',
            password=admin_password,
            role=User.Role.ADMIN,
            account_status=User.AccountStatus.ACTIVE,
            is_staff=True,
        )
        self.stdout.write(
            self.style.SUCCESS(f'Created dedicated admin account: {admin_email}')
        )
