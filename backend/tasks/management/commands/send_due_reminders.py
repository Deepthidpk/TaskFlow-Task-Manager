from collections import defaultdict
from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from tasks.models import Task


class Command(BaseCommand):
    help = 'Send email reminders to users for incomplete tasks due tomorrow.'

    def handle(self, *args, **options):
        tomorrow = timezone.localdate() + timedelta(days=1)

        due_tasks = (
            Task.objects.filter(
                due_date=tomorrow,
                user__is_active=True,
            )
            .exclude(status=Task.Status.DONE)
            .exclude(reminder_sent_for_date=tomorrow)
            .select_related('user')
            .order_by('user_id', 'priority', 'title')
        )

        tasks_by_user = defaultdict(list)
        for task in due_tasks:
            tasks_by_user[task.user].append(task)

        emails_sent = 0
        tasks_reminded = 0

        for user, user_tasks in tasks_by_user.items():
            task_lines = '\n'.join(
                f'- {t.title} [Priority: {t.priority}, Status: {t.status}]'
                for t in user_tasks
            )
            subject = (
                f'TaskFlow Reminder: {len(user_tasks)} '
                f'{"task" if len(user_tasks) == 1 else "tasks"} due tomorrow ({tomorrow.isoformat()})'
            )
            body = (
                f'Hello {user.full_name},\n\n'
                f'This is a reminder that you have the following incomplete '
                f'{"task" if len(user_tasks) == 1 else "tasks"} due tomorrow ({tomorrow.strftime("%b %d, %Y")}):\n\n'
                f'{task_lines}\n\n'
                f'Open your TaskFlow workspace to review or update them:\n'
                f'{settings.FRONTEND_URL.rstrip("/")}/tasks\n\n'
                '— TaskFlow'
            )

            with transaction.atomic():
                sent = send_mail(
                    subject=subject,
                    message=body,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[user.email],
                    fail_silently=False,
                )
                if sent:
                    Task.objects.filter(id__in=[t.id for t in user_tasks]).update(
                        reminder_sent_for_date=tomorrow
                    )
                    emails_sent += 1
                    tasks_reminded += len(user_tasks)

        self.stdout.write(
            self.style.SUCCESS(
                f'Sent {emails_sent} reminder email(s) for {tasks_reminded} task(s) due {tomorrow.isoformat()}.'
            )
        )
