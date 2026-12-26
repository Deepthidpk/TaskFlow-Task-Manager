from rest_framework import serializers
from .models import Task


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
            raise serializers.ValidationError('Task title cannot be empty.')
        if len(cleaned) < 2:
            raise serializers.ValidationError('Task title must be at least 2 characters long.')
        return cleaned

    def validate_description(self, value):
        return value.strip() if value else ''
