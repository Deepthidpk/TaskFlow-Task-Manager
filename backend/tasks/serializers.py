import re
from datetime import date
from django.utils import timezone
from rest_framework import serializers
from .models import Task, TaskActivityHistory


def _add_years(source_date, years):
    try:
        return source_date.replace(year=source_date.year + years)
    except ValueError:
        # Handle Feb 29 -> Feb 28 in non-leap year
        return source_date.replace(month=2, day=28, year=source_date.year + years)


class TaskSerializer(serializers.ModelSerializer):
    is_overdue = serializers.BooleanField(read_only=True)

    class Meta:
        model = Task
        fields = [
            'id',
            'title',
            'description',
            'due_date',
            'priority',
            'status',
            'is_overdue',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'is_overdue', 'created_at', 'updated_at']

    def validate_title(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Task title is required.')
        if not re.fullmatch(r'[A-Za-z ]+', cleaned):
            raise serializers.ValidationError(
                'Only letters and spaces are allowed. Numbers and special characters are not allowed.'
            )
        if len(cleaned) < 3:
            raise serializers.ValidationError('Task title must be at least 3 characters long.')
        return re.sub(r'\s+', ' ', cleaned)

    def validate_description(self, value):
        cleaned = value.strip() if value else ''
        if cleaned and len(cleaned) < 5:
            raise serializers.ValidationError('Description must be at least 5 characters if provided.')
        if len(cleaned) > 1000:
            raise serializers.ValidationError('Description cannot exceed 1000 characters.')
        return cleaned

    def validate_due_date(self, value):
        if value is None:
            return value
        today = timezone.localdate()
        max_date = _add_years(today, 2)
        if value < today:
            raise serializers.ValidationError('Due date cannot be in the past.')
        if value > max_date:
            raise serializers.ValidationError('Due date must be within 2 years from today.')
        return value


class TaskActivitySerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source='user.full_name', read_only=True)
    task_title = serializers.CharField(source='task.title', read_only=True)

    class Meta:
        model = TaskActivityHistory
        fields = [
            'id',
            'task_id',
            'task_title',
            'user_id',
            'actor_name',
            'action_type',
            'description',
            'old_value',
            'new_value',
            'created_at',
        ]
        read_only_fields = fields
