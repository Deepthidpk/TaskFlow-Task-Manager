from django.db.models import Count, F, Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Task
from .permissions import IsTaskOwner
from .serializers import TaskSerializer


class TaskViewSet(viewsets.ModelViewSet):
    """CRUD API for tasks, strictly scoped to the authenticated user."""

    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated, IsTaskOwner]

    def get_queryset(self):
        queryset = Task.objects.filter(user=self.request.user)

        search = self.request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.filter(title__icontains=search)

        status_filter = self.request.query_params.get('status', '').strip()
        if status_filter and status_filter in Task.Status.values:
            queryset = queryset.filter(status=status_filter)

        priority_filter = self.request.query_params.get('priority', '').strip()
        if priority_filter and priority_filter in Task.Priority.values:
            queryset = queryset.filter(priority=priority_filter)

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
        serializer.save(user=self.request.user)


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
