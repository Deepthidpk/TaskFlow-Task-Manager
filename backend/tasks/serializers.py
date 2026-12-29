import re
from django.utils import timezone
from rest_framework import serializers
from .models import Category, Tag, Task, TaskActivityHistory


def _add_years(source_date, years):
    try:
        return source_date.replace(year=source_date.year + years)
    except ValueError:
        return source_date.replace(month=2, day=28, year=source_date.year + years)


class CategorySummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'color', 'is_default']


class CategorySerializer(serializers.ModelSerializer):
    task_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Category
        fields = [
            'id',
            'name',
            'description',
            'color',
            'is_default',
            'task_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'is_default', 'task_count', 'created_at', 'updated_at']

    def validate_name(self, value):
        cleaned = re.sub(r'\s+', ' ', (value or '').strip())
        if not cleaned:
            raise serializers.ValidationError('Category name is required.')
        if not re.fullmatch(r'[A-Za-z ]+', cleaned):
            raise serializers.ValidationError(
                'Only letters and spaces are allowed. Numbers and special characters are not allowed.'
            )
        if len(cleaned) < 2:
            raise serializers.ValidationError('Category name must be at least 2 characters long.')
        if len(cleaned) > 60:
            raise serializers.ValidationError('Category name cannot exceed 60 characters.')

        request = self.context.get('request')
        if request and request.user.is_authenticated:
            qs = Category.objects.filter(user=request.user, name__iexact=cleaned)
            if self.instance is not None:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError('You already have a category with this name.')
        return cleaned

    def validate_color(self, value):
        cleaned = (value or '').strip()
        if not re.fullmatch(r'#[0-9A-Fa-f]{6}', cleaned):
            raise serializers.ValidationError('Color must be a valid 6-digit hex code (e.g., #6F4E37).')
        return cleaned.upper()

    def validate_description(self, value):
        cleaned = value.strip() if value else ''
        if cleaned and len(cleaned) < 3:
            raise serializers.ValidationError('Description must be at least 3 characters if provided.')
        if len(cleaned) > 250:
            raise serializers.ValidationError('Description cannot exceed 250 characters.')
        return cleaned


class TagSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ['id', 'name']


class TagSerializer(serializers.ModelSerializer):
    task_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Tag
        fields = ['id', 'name', 'task_count', 'created_at', 'updated_at']
        read_only_fields = ['id', 'task_count', 'created_at', 'updated_at']

    def validate_name(self, value):
        cleaned = re.sub(r'\s+', ' ', (value or '').strip())
        if not cleaned:
            raise serializers.ValidationError('Tag name is required.')
        if not re.fullmatch(r'[A-Za-z ]+', cleaned):
            raise serializers.ValidationError(
                'Only letters and spaces are allowed. Numbers and special characters are not allowed.'
            )
        if len(cleaned) < 2:
            raise serializers.ValidationError('Tag name must be at least 2 characters long.')
        if len(cleaned) > 40:
            raise serializers.ValidationError('Tag name cannot exceed 40 characters.')

        request = self.context.get('request')
        if request and request.user.is_authenticated:
            qs = Tag.objects.filter(user=request.user, name__iexact=cleaned)
            if self.instance is not None:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError('You already have a tag with this name.')
        return cleaned


class TaskSerializer(serializers.ModelSerializer):
    is_overdue = serializers.BooleanField(read_only=True)
    category = CategorySummarySerializer(read_only=True)
    category_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)
    tags = TagSummarySerializer(many=True, read_only=True)
    tag_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        write_only=True,
        required=False,
    )

    class Meta:
        model = Task
        fields = [
            'id',
            'title',
            'description',
            'due_date',
            'priority',
            'status',
            'category',
            'category_id',
            'tags',
            'tag_ids',
            'is_overdue',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'category', 'tags', 'is_overdue', 'created_at', 'updated_at']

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

    def validate_category_id(self, value):
        if value is None:
            return None
        request = self.context.get('request')
        user = request.user if request else None
        if not user or not Category.objects.filter(id=value, user=user).exists():
            raise serializers.ValidationError('Selected category does not exist.')
        return value

    def validate_tag_ids(self, value):
        if not value:
            return []
        unique_ids = list(dict.fromkeys(value))
        request = self.context.get('request')
        user = request.user if request else None
        if not user:
            return []
        owned_count = Tag.objects.filter(user=user, id__in=unique_ids).count()
        if owned_count != len(unique_ids):
            raise serializers.ValidationError('One or more selected tags do not exist.')
        return unique_ids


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
