from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    AnalyticsView,
    CategoryViewSet,
    DashboardStatsView,
    TagViewSet,
    TaskActivityFeedView,
    TaskViewSet,
)

router = DefaultRouter()
router.register(r'tasks', TaskViewSet, basename='task')
router.register(r'categories', CategoryViewSet, basename='category')
router.register(r'tags', TagViewSet, basename='tag')

urlpatterns = [
    path('dashboard/stats/', DashboardStatsView.as_view(), name='dashboard-stats'),
    path('analytics/', AnalyticsView.as_view(), name='analytics'),
    path('activity/', TaskActivityFeedView.as_view(), name='task-activity-feed'),
    path('', include(router.urls)),
]
