from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import AnalyticsView, DashboardStatsView, TaskActivityFeedView, TaskViewSet

router = DefaultRouter()
router.register(r'tasks', TaskViewSet, basename='task')

urlpatterns = [
    path('dashboard/stats/', DashboardStatsView.as_view(), name='dashboard-stats'),
    path('analytics/', AnalyticsView.as_view(), name='analytics'),
    path('activity/', TaskActivityFeedView.as_view(), name='task-activity-feed'),
    path('', include(router.urls)),
]
