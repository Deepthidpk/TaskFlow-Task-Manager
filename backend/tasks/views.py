from datetime import timedelta
from django.db import transaction
from django.db.models import Count, F, Q
from django.db.models.functions import TruncDate, TruncMonth
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Category, Tag, Task, TaskActivityHistory, ensure_default_categories
from .permissions import IsTaskOwner
from .serializers import (
    CategorySerializer,
    TagSerializer,
    TaskActivitySerializer,
    TaskSerializer,
)


class CategoryViewSet(viewsets.ModelViewSet):
    """CRUD API for user-owned task categories with automatic default seeding."""

    serializer_class = CategorySerializer
    permission_classes = [IsAuthenticated, IsTaskOwner]
    pagination_class = None

    def get_queryset(self):
        ensure_default_categories(self.request.user)
        return (
            Category.objects.filter(user=self.request.user)
            .annotate(task_count=Count('tasks'))
            .order_by('-is_default', 'name')
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user, is_default=False)

    def destroy(self, request, *args, **kwargs):
        category = self.get_object()
        if category.is_default:
            return Response(
                {'detail': 'Default categories cannot be deleted.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)


class TagViewSet(viewsets.ModelViewSet):
    """CRUD API for user-owned reusable task tags."""

    serializer_class = TagSerializer
    permission_classes = [IsAuthenticated, IsTaskOwner]
    pagination_class = None

    def get_queryset(self):
        return (
            Tag.objects.filter(user=self.request.user)
            .annotate(task_count=Count('tasks'))
            .order_by('name')
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class TaskViewSet(viewsets.ModelViewSet):
    """CRUD API for tasks, strictly scoped to the authenticated user."""

    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated, IsTaskOwner]

    def get_queryset(self):
        queryset = (
            Task.objects.filter(user=self.request.user)
            .select_related('category')
            .prefetch_related('tags')
        )

        search = self.request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.filter(title__icontains=search)

        status_filter = self.request.query_params.get('status', '').strip()
        if status_filter and status_filter in Task.Status.values:
            queryset = queryset.filter(status=status_filter)

        priority_filter = self.request.query_params.get('priority', '').strip()
        if priority_filter and priority_filter in Task.Priority.values:
            queryset = queryset.filter(priority=priority_filter)

        category_filter = self.request.query_params.get('category', '').strip()
        if category_filter:
            parts = [p.strip() for p in category_filter.split(',') if p.strip()]
            if 'uncategorized' in parts:
                cat_ids = [int(p) for p in parts if p.isdigit()]
                if cat_ids:
                    queryset = queryset.filter(Q(category__isnull=True) | Q(category_id__in=cat_ids))
                else:
                    queryset = queryset.filter(category__isnull=True)
            else:
                cat_ids = [int(p) for p in parts if p.isdigit()]
                if cat_ids:
                    queryset = queryset.filter(category_id__in=cat_ids)

        tag_filter = self.request.query_params.get('tag', '').strip()
        if tag_filter:
            tag_ids = [int(p.strip()) for p in tag_filter.split(',') if p.strip().isdigit()]
            if tag_ids:
                queryset = queryset.filter(tags__id__in=tag_ids).distinct()

        ordering = self.request.query_params.get('ordering', '-created_at').strip()
        ordering_map = {
            'due_date': F('due_date').asc(nulls_last=True),
            '-due_date': F('due_date').desc(nulls_last=True),
            'created_at': 'created_at',
            '-created_at': '-created_at',
        }
        order_expr = ordering_map.get(ordering, '-created_at')
        return queryset.order_by(order_expr)

    def perform_create(self, serializer):
        with transaction.atomic():
            tag_ids = serializer.validated_data.pop('tag_ids', [])
            task = serializer.save(user=self.request.user)
            if tag_ids:
                task.tags.set(tag_ids)
            actor_name = self.request.user.full_name
            TaskActivityHistory.objects.create(
                task=task,
                user=self.request.user,
                action_type=TaskActivityHistory.ActionType.CREATED,
                description=f'{actor_name} created this task.',
                new_value=task.title,
            )

    def perform_update(self, serializer):
        with transaction.atomic():
            instance = serializer.instance
            has_tag_ids = 'tag_ids' in serializer.validated_data
            tag_ids = serializer.validated_data.pop('tag_ids', None)

            old_values = {
                'title': instance.title,
                'description': instance.description,
                'due_date': instance.due_date.isoformat() if instance.due_date else None,
                'priority': instance.priority,
                'status': instance.status,
                'category': instance.category.name if instance.category else None,
            }

            task = serializer.save()
            if has_tag_ids and tag_ids is not None:
                task.tags.set(tag_ids)
            actor_name = self.request.user.full_name

            new_values = {
                'title': task.title,
                'description': task.description,
                'due_date': task.due_date.isoformat() if task.due_date else None,
                'priority': task.priority,
                'status': task.status,
                'category': task.category.name if task.category else None,
            }

            logs = []
            field_labels = {
                'title': 'title',
                'description': 'description',
                'due_date': 'due date',
                'priority': 'priority',
                'category': 'category',
            }

            for field, label in field_labels.items():
                old_val = old_values[field]
                new_val = new_values[field]
                if old_val != new_val:
                    if field == 'description':
                        desc = 'Updated description.'
                    else:
                        desc = f'Updated {label} from {old_val or "None"} to {new_val or "None"}.'
                    logs.append(
                        TaskActivityHistory(
                            task=task,
                            user=self.request.user,
                            action_type=TaskActivityHistory.ActionType.UPDATED,
                            description=desc,
                            old_value=old_val,
                            new_value=new_val,
                        )
                    )

            old_status = old_values['status']
            new_status = new_values['status']
            if old_status != new_status:
                if new_status == Task.Status.DONE:
                    logs.append(
                        TaskActivityHistory(
                            task=task,
                            user=self.request.user,
                            action_type=TaskActivityHistory.ActionType.COMPLETED,
                            description=f'{actor_name} marked this task as completed.',
                            old_value=old_status,
                            new_value=new_status,
                        )
                    )
                else:
                    logs.append(
                        TaskActivityHistory(
                            task=task,
                            user=self.request.user,
                            action_type=TaskActivityHistory.ActionType.STATUS_CHANGED,
                            description=f'Changed status from {old_status} to {new_status}.',
                            old_value=old_status,
                            new_value=new_status,
                        )
                    )

            if logs:
                TaskActivityHistory.objects.bulk_create(logs)

    @action(detail=True, methods=['get'], url_path='activity')
    def activity(self, request, pk=None):
        task = self.get_object()
        queryset = task.activities.select_related('user').all()
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = TaskActivitySerializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = TaskActivitySerializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class DashboardStatsView(APIView):
    """Return dynamically calculated task statistics for the authenticated user."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        today = timezone.localdate()
        user_tasks = Task.objects.filter(user=request.user)

        aggregates = user_tasks.aggregate(
            total_tasks=Count('id'),
            todo_count=Count('id', filter=Q(status=Task.Status.TODO)),
            in_progress_count=Count('id', filter=Q(status=Task.Status.IN_PROGRESS)),
            completed_count=Count('id', filter=Q(status=Task.Status.DONE)),
            overdue_count=Count(
                'id',
                filter=Q(due_date__lt=today) & ~Q(status=Task.Status.DONE),
            ),
        )

        total = aggregates['total_tasks']
        completed = aggregates['completed_count']
        completion_percentage = round((completed / total) * 100, 1) if total > 0 else 0.0

        recent_tasks = user_tasks.order_by('-created_at')[:5]
        upcoming_tasks = (
            user_tasks.filter(due_date__gte=today)
            .exclude(status=Task.Status.DONE)
            .order_by('due_date', '-created_at')[:5]
        )
        overdue_tasks = (
            user_tasks.filter(due_date__lt=today)
            .exclude(status=Task.Status.DONE)
            .order_by('due_date', '-created_at')[:5]
        )

        return Response(
            {
                **aggregates,
                'completion_percentage': completion_percentage,
                'recent_tasks': TaskSerializer(recent_tasks, many=True).data,
                'upcoming_tasks': TaskSerializer(upcoming_tasks, many=True).data,
                'overdue_tasks': TaskSerializer(overdue_tasks, many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class AnalyticsView(APIView):
    """PostgreSQL-aggregated productivity analytics strictly scoped to request.user."""

    permission_classes = [IsAuthenticated]

    VALID_RANGES = {'7d', '30d', 'month', 'year'}

    def get(self, request):
        date_range = request.query_params.get('range', '7d').strip()
        if date_range not in self.VALID_RANGES:
            return Response(
                {'detail': 'Invalid range. Must be one of: 7d, 30d, month, year.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        raw_week_offset = request.query_params.get('week_offset', '0').strip()
        try:
            week_offset = int(raw_week_offset)
        except ValueError:
            return Response(
                {'detail': 'Invalid week_offset. Must be an integer.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        today = timezone.localdate()
        user_tasks = Task.objects.filter(user=request.user)

        # 1. All-time overview aggregates
        overview_agg = user_tasks.aggregate(
            total_tasks=Count('id'),
            completed_tasks=Count('id', filter=Q(status=Task.Status.DONE)),
            todo_tasks=Count('id', filter=Q(status=Task.Status.TODO)),
            in_progress_tasks=Count('id', filter=Q(status=Task.Status.IN_PROGRESS)),
            overdue_tasks=Count(
                'id',
                filter=Q(due_date__lt=today) & ~Q(status=Task.Status.DONE),
            ),
        )
        total = overview_agg['total_tasks']
        completed = overview_agg['completed_tasks']
        pending = overview_agg['todo_tasks'] + overview_agg['in_progress_tasks']
        completion_pct = round((completed / total) * 100, 1) if total > 0 else 0.0

        # 2. Date-range bounds
        if date_range == '7d':
            range_start = today - timedelta(days=6)
        elif date_range == '30d':
            range_start = today - timedelta(days=29)
        elif date_range == 'month':
            range_start = today.replace(day=1)
        else:  # 'year'
            range_start = today.replace(month=1, day=1)

        range_agg = user_tasks.aggregate(
            created_in_range=Count('id', filter=Q(created_at__date__gte=range_start, created_at__date__lte=today)),
            completed_in_range=Count(
                'id',
                filter=Q(
                    status=Task.Status.DONE,
                    completed_at__date__gte=range_start,
                    completed_at__date__lte=today,
                ),
            ),
        )

        # 3. Daily Productivity (today + trend for selected range)
        daily_agg = user_tasks.aggregate(
            created_today=Count('id', filter=Q(created_at__date=today)),
            completed_today=Count(
                'id',
                filter=Q(status=Task.Status.DONE, completed_at__date=today),
            ),
        )
        daily_total_activity = daily_agg['created_today'] + daily_agg['completed_today']
        daily_completion_pct = (
            round((daily_agg['completed_today'] / daily_agg['created_today']) * 100, 1)
            if daily_agg['created_today'] > 0
            else (100.0 if daily_agg['completed_today'] > 0 else 0.0)
        )

        if date_range == 'year':
            completed_by_month = dict(
                user_tasks.filter(
                    status=Task.Status.DONE,
                    completed_at__date__gte=range_start,
                    completed_at__date__lte=today,
                )
                .annotate(bucket=TruncMonth('completed_at'))
                .values('bucket')
                .annotate(c=Count('id'))
                .values_list('bucket', 'c')
            )
            created_by_month = dict(
                user_tasks.filter(
                    created_at__date__gte=range_start,
                    created_at__date__lte=today,
                )
                .annotate(bucket=TruncMonth('created_at'))
                .values('bucket')
                .annotate(c=Count('id'))
                .values_list('bucket', 'c')
            )
            # Normalize keys to (year, month)
            comp_ym = {(k.year, k.month): v for k, v in completed_by_month.items() if k}
            crea_ym = {(k.year, k.month): v for k, v in created_by_month.items() if k}
            daily_trend = []
            for m in range(1, today.month + 1):
                m_date = today.replace(month=m, day=1)
                daily_trend.append({
                    'date': m_date.isoformat(),
                    'label': m_date.strftime('%b'),
                    'completed': comp_ym.get((today.year, m), 0),
                    'created': crea_ym.get((today.year, m), 0),
                })
        else:
            completed_by_day = dict(
                user_tasks.filter(
                    status=Task.Status.DONE,
                    completed_at__date__gte=range_start,
                    completed_at__date__lte=today,
                )
                .annotate(day=TruncDate('completed_at'))
                .values('day')
                .annotate(c=Count('id'))
                .values_list('day', 'c')
            )
            created_by_day = dict(
                user_tasks.filter(
                    created_at__date__gte=range_start,
                    created_at__date__lte=today,
                )
                .annotate(day=TruncDate('created_at'))
                .values('day')
                .annotate(c=Count('id'))
                .values_list('day', 'c')
            )
            num_days = (today - range_start).days + 1
            daily_trend = []
            for i in range(num_days):
                d = range_start + timedelta(days=i)
                daily_trend.append({
                    'date': d.isoformat(),
                    'label': d.strftime('%b %d'),
                    'completed': completed_by_day.get(d, 0),
                    'created': created_by_day.get(d, 0),
                })

        # 4. Weekly Productivity (Monday -> Sunday)
        current_monday = today - timedelta(days=today.weekday())
        week_start = current_monday + timedelta(weeks=week_offset)
        week_end = week_start + timedelta(days=6)

        week_completed_map = dict(
            user_tasks.filter(
                status=Task.Status.DONE,
                completed_at__date__gte=week_start,
                completed_at__date__lte=week_end,
            )
            .annotate(day=TruncDate('completed_at'))
            .values('day')
            .annotate(c=Count('id'))
            .values_list('day', 'c')
        )
        week_created_map = dict(
            user_tasks.filter(
                created_at__date__gte=week_start,
                created_at__date__lte=week_end,
            )
            .annotate(day=TruncDate('created_at'))
            .values('day')
            .annotate(c=Count('id'))
            .values_list('day', 'c')
        )

        weekly_days = []
        created_this_week = 0
        completed_this_week = 0
        for i in range(7):
            d = week_start + timedelta(days=i)
            comp_c = week_completed_map.get(d, 0)
            crea_c = week_created_map.get(d, 0)
            created_this_week += crea_c
            completed_this_week += comp_c
            weekly_days.append({
                'date': d.isoformat(),
                'day': d.strftime('%a'),
                'completed': comp_c,
                'created': crea_c,
            })

        weekly_completion_pct = (
            round((completed_this_week / created_this_week) * 100, 1)
            if created_this_week > 0
            else (100.0 if completed_this_week > 0 else 0.0)
        )

        # 5. Status Distribution (all-time)
        status_distribution = [
            {
                'status': 'To Do',
                'count': overview_agg['todo_tasks'],
                'percentage': round((overview_agg['todo_tasks'] / total) * 100, 1) if total > 0 else 0.0,
            },
            {
                'status': 'In Progress',
                'count': overview_agg['in_progress_tasks'],
                'percentage': round((overview_agg['in_progress_tasks'] / total) * 100, 1) if total > 0 else 0.0,
            },
            {
                'status': 'Done',
                'count': completed,
                'percentage': completion_pct,
            },
        ]

        # 6. Overdue Task List
        overdue_qs = (
            user_tasks.filter(due_date__lt=today)
            .exclude(status=Task.Status.DONE)
            .order_by('due_date', '-created_at')
        )
        overdue_list = []
        for task in overdue_qs:
            serialized = TaskSerializer(task).data
            serialized['days_overdue'] = (today - task.due_date).days
            overdue_list.append(serialized)

        return Response(
            {
                'overview': {
                    'total_tasks': total,
                    'completed_tasks': completed,
                    'pending_tasks': pending,
                    'overdue_tasks': overview_agg['overdue_tasks'],
                    'completion_percentage': completion_pct,
                    'remaining_tasks': pending,
                },
                'range_summary': {
                    'range': date_range,
                    'start_date': range_start.isoformat(),
                    'end_date': today.isoformat(),
                    **range_agg,
                },
                'daily': {
                    'created_today': daily_agg['created_today'],
                    'completed_today': daily_agg['completed_today'],
                    'pending_now': pending,
                    'daily_completion_percentage': daily_completion_pct,
                    'has_activity': daily_total_activity > 0 or any(p['completed'] > 0 for p in daily_trend),
                    'trend': daily_trend,
                },
                'weekly': {
                    'week_offset': week_offset,
                    'week_start': week_start.isoformat(),
                    'week_end': week_end.isoformat(),
                    'week_label': f"{week_start.strftime('%b %d')} – {week_end.strftime('%b %d, %Y')}",
                    'created_this_week': created_this_week,
                    'completed_this_week': completed_this_week,
                    'pending_now': pending,
                    'weekly_completion_percentage': weekly_completion_pct,
                    'days': weekly_days,
                },
                'status_distribution': status_distribution,
                'overdue_list': overdue_list,
            },
            status=status.HTTP_200_OK,
        )


class TaskActivityFeedView(APIView):
    """List all task activity history entries for the authenticated user."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = TaskActivityHistory.objects.filter(
            task__user=request.user
        ).select_related('task', 'user')

        action_type = request.query_params.get('action_type', '').strip()
        if action_type and action_type in TaskActivityHistory.ActionType.values:
            queryset = queryset.filter(action_type=action_type)

        paginator = TaskViewSet.pagination_class()
        page = paginator.paginate_queryset(queryset, request, view=self)
        if page is not None:
            serializer = TaskActivitySerializer(page, many=True)
            return paginator.get_paginated_response(serializer.data)

        serializer = TaskActivitySerializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
