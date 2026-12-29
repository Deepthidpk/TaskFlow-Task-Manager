from django.conf import settings
from django.db import models
from django.db.models.functions import Lower
from django.utils import timezone


DEFAULT_CATEGORIES = [
    {
        'name': 'Work',
        'description': 'Professional tasks and deliverables',
        'color': '#6F4E37',
    },
    {
        'name': 'Personal',
        'description': 'Personal errands and goals',
        'color': '#4D6B53',
    },
    {
        'name': 'Study',
        'description': 'Learning, reading, and coursework',
        'color': '#946828',
    },
    {
        'name': 'Projects',
        'description': 'Long-term and side projects',
        'color': '#8C5A3C',
    },
]


class Category(models.Model):
    """User-owned task category (predefined defaults + custom categories)."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='categories',
    )
    name = models.CharField(max_length=60)
    description = models.TextField(blank=True, default='')
    color = models.CharField(max_length=20, default='#6F4E37')
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'categories'
        ordering = ['-is_default', 'name']
        constraints = [
            models.UniqueConstraint(
                Lower('name'),
                'user',
                name='unique_category_name_per_user',
            ),
        ]
        indexes = [
            models.Index(fields=['user', 'name']),
        ]

    def __str__(self):
        return f'{self.name} ({self.user_id})'


class Tag(models.Model):
    """Reusable user-owned tag assignable to multiple tasks."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='tags',
    )
    name = models.CharField(max_length=40)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'tags'
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(
                Lower('name'),
                'user',
                name='unique_tag_name_per_user',
            ),
        ]
        indexes = [
            models.Index(fields=['user', 'name']),
        ]

    def __str__(self):
        return f'{self.name} ({self.user_id})'


def ensure_default_categories(user):
    """Idempotently initialize the 4 predefined categories for a user."""
    if not user or not user.pk:
        return
    existing_names = set(
        Category.objects.filter(user=user).values_list('name', flat=True)
    )
    existing_lower = {name.lower() for name in existing_names}
    to_create = [
        Category(
            user=user,
            name=item['name'],
            description=item['description'],
            color=item['color'],
            is_default=True,
        )
        for item in DEFAULT_CATEGORIES
        if item['name'].lower() not in existing_lower
    ]
    if to_create:
        Category.objects.bulk_create(to_create, ignore_conflicts=True)


class Task(models.Model):
    """Task item owned by a single authenticated user."""

    class Priority(models.TextChoices):
        LOW = 'Low', 'Low'
        MEDIUM = 'Medium', 'Medium'
        HIGH = 'High', 'High'

    class Status(models.TextChoices):
        TODO = 'To Do', 'To Do'
        IN_PROGRESS = 'In Progress', 'In Progress'
        DONE = 'Done', 'Done'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='tasks',
    )
    category = models.ForeignKey(
        Category,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tasks',
    )
    tags = models.ManyToManyField(
        Tag,
        through='TaskTag',
        related_name='tasks',
        blank=True,
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default='')
    due_date = models.DateField(null=True, blank=True, db_index=True)
    priority = models.CharField(
        max_length=10,
        choices=Priority.choices,
        default=Priority.MEDIUM,
        db_index=True,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.TODO,
        db_index=True,
    )
    completed_at = models.DateTimeField(null=True, blank=True, db_index=True)
    reminder_sent_for_date = models.DateField(null=True, blank=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'tasks'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'status']),
            models.Index(fields=['user', 'priority']),
            models.Index(fields=['user', 'due_date']),
            models.Index(fields=['user', 'category']),
        ]

    def save(self, *args, **kwargs):
        if self.status == self.Status.DONE and self.completed_at is None:
            self.completed_at = timezone.now()
        elif self.status != self.Status.DONE and self.completed_at is not None:
            self.completed_at = None
        super().save(*args, **kwargs)

    @property
    def is_overdue(self):
        return bool(
            self.due_date
            and self.status != self.Status.DONE
            and self.due_date < timezone.localdate()
        )

    def __str__(self):
        return f'{self.title} ({self.status})'


class TaskTag(models.Model):
    """Many-to-many join table between tasks and tags."""

    task = models.ForeignKey(
        Task,
        on_delete=models.CASCADE,
        related_name='task_tags',
    )
    tag = models.ForeignKey(
        Tag,
        on_delete=models.CASCADE,
        related_name='task_tags',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'task_tags'
        constraints = [
            models.UniqueConstraint(
                fields=['task', 'tag'],
                name='unique_task_tag',
            ),
        ]

    def __str__(self):
        return f'Task #{self.task_id} -> Tag #{self.tag_id}'


class TaskActivityHistory(models.Model):
    """Audit log entry recording actions performed on a task."""

    class ActionType(models.TextChoices):
        CREATED = 'CREATED', 'Created'
        UPDATED = 'UPDATED', 'Updated'
        STATUS_CHANGED = 'STATUS_CHANGED', 'Status Changed'
        COMPLETED = 'COMPLETED', 'Completed'

    task = models.ForeignKey(
        Task,
        on_delete=models.CASCADE,
        related_name='activities',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='task_activities',
    )
    action_type = models.CharField(
        max_length=20,
        choices=ActionType.choices,
        db_index=True,
    )
    description = models.TextField()
    old_value = models.TextField(null=True, blank=True)
    new_value = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'task_activity_history'
        ordering = ['-created_at', '-id']
        indexes = [
            models.Index(fields=['task', '-created_at']),
        ]

    def __str__(self):
        return f'{self.action_type} on Task #{self.task_id}'
