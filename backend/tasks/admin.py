from django.contrib import admin
from .models import Category, Tag, Task, TaskActivityHistory


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'color', 'is_default', 'user', 'created_at']
    list_filter = ['is_default']
    search_fields = ['name', 'user__email']


@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'user', 'created_at']
    search_fields = ['name', 'user__email']


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ['id', 'title', 'user', 'category', 'priority', 'status', 'due_date', 'created_at']
    list_filter = ['status', 'priority', 'due_date', 'category']
    search_fields = ['title', 'description', 'user__email']
    ordering = ['-created_at']


@admin.register(TaskActivityHistory)
class TaskActivityHistoryAdmin(admin.ModelAdmin):
    list_display = ['id', 'task', 'user', 'action_type', 'created_at']
    list_filter = ['action_type']
    ordering = ['-created_at']
