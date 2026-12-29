from datetime import timedelta
from django.contrib.auth import get_user_model
from django.core import mail
from django.core.management import call_command
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from .models import Category, Tag, Task, TaskActivityHistory

User = get_user_model()


class TaskAndSecurityTests(APITestCase):
    def setUp(self):
        self.user_a = User.objects.create_user(
            email='usera@example.com',
            full_name='User A',
            password='Password123!',
        )
        self.user_b = User.objects.create_user(
            email='userb@example.com',
            full_name='User B',
            password='Password123!',
        )
        self.list_url = reverse('task-list')
        self.stats_url = reverse('dashboard-stats')

    def _auth_as(self, user):
        self.client.force_authenticate(user=user)

    def test_unauthenticated_access_rejected(self):
        res = self.client.get(self.list_url)
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

        stats_res = self.client.get(self.stats_url)
        self.assertEqual(stats_res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_create_update_delete_task(self):
        self._auth_as(self.user_a)
        create_res = self.client.post(
            self.list_url,
            {
                'title': 'Prepare assessment submission',
                'description': 'Write tests and README',
                'priority': 'High',
                'status': 'To Do',
                'due_date': (timezone.localdate() + timedelta(days=2)).isoformat(),
            },
            format='json',
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        task_id = create_res.data['id']

        patch_res = self.client.patch(
            reverse('task-detail', args=[task_id]),
            {'status': 'In Progress'},
            format='json',
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data['status'], 'In Progress')

        del_res = self.client.delete(reverse('task-detail', args=[task_id]))
        self.assertEqual(del_res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Task.objects.filter(id=task_id).exists())

    def test_validation_rejects_blank_title(self):
        self._auth_as(self.user_a)
        res = self.client.post(self.list_url, {'title': '   '}, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_validation_rejects_past_and_far_future_due_dates(self):
        self._auth_as(self.user_a)
        today = timezone.localdate()

        past_res = self.client.post(
            self.list_url,
            {
                'title': 'Past Date Task',
                'due_date': (today - timedelta(days=1)).isoformat(),
            },
            format='json',
        )
        self.assertEqual(past_res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('due_date', past_res.data)

        far_res = self.client.post(
            self.list_url,
            {
                'title': 'Far Future Task',
                'due_date': (today + timedelta(days=735)).isoformat(),
            },
            format='json',
        )
        self.assertEqual(far_res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('due_date', far_res.data)

    def test_analytics_endpoint_and_user_isolation(self):
        today = timezone.localdate()
        Task.objects.create(user=self.user_a, title='Done Task', status='Done', due_date=today)
        Task.objects.create(user=self.user_a, title='Overdue Task', status='To Do', due_date=today - timedelta(days=3))
        Task.objects.create(user=self.user_a, title='Active Task', status='In Progress')
        # User B task must never appear in User A analytics
        Task.objects.create(user=self.user_b, title='User B Done', status='Done', due_date=today)

        analytics_url = reverse('analytics')
        self.assertEqual(self.client.get(analytics_url).status_code, status.HTTP_401_UNAUTHORIZED)

        self._auth_as(self.user_a)
        res = self.client.get(analytics_url, {'range': '7d', 'week_offset': '0'})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['overview']['total_tasks'], 3)
        self.assertEqual(res.data['overview']['completed_tasks'], 1)
        self.assertEqual(res.data['overview']['pending_tasks'], 2)
        self.assertEqual(res.data['overview']['overdue_tasks'], 1)
        self.assertEqual(res.data['overview']['completion_percentage'], 33.3)
        self.assertEqual(len(res.data['overdue_list']), 1)
        self.assertEqual(res.data['overdue_list'][0]['days_overdue'], 3)
        self.assertEqual(len(res.data['weekly']['days']), 7)

        bad_range = self.client.get(analytics_url, {'range': 'invalid'})
        self.assertEqual(bad_range.status_code, status.HTTP_400_BAD_REQUEST)

    def test_task_activity_history_logging_and_isolation(self):
        self._auth_as(self.user_a)
        # 1. Create -> CREATED event
        create_res = self.client.post(
            self.list_url,
            {'title': 'Audit Log Task', 'priority': 'Medium', 'status': 'To Do'},
            format='json',
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        task_id = create_res.data['id']
        detail_url = reverse('task-detail', args=[task_id])
        activity_url = reverse('task-activity', args=[task_id])

        # 2. Edit title & priority -> UPDATED events
        self.client.patch(
            detail_url,
            {'title': 'Audit Log Task Updated', 'priority': 'High'},
            format='json',
        )
        # 3. Status change -> STATUS_CHANGED
        self.client.patch(detail_url, {'status': 'In Progress'}, format='json')
        # 4. Complete -> COMPLETED
        self.client.patch(detail_url, {'status': 'Done'}, format='json')
        # 5. Repeated Done request should NOT create duplicate COMPLETED event
        self.client.patch(detail_url, {'status': 'Done'}, format='json')

        act_res = self.client.get(activity_url)
        self.assertEqual(act_res.status_code, status.HTTP_200_OK)
        results = act_res.data['results']
        action_types = [item['action_type'] for item in results]
        # Newest-first order
        self.assertEqual(action_types, ['COMPLETED', 'STATUS_CHANGED', 'UPDATED', 'UPDATED', 'CREATED'])
        self.assertEqual(results[0]['actor_name'], 'User A')

        # 6. Multi-user isolation: User B cannot view User A's task activity
        self._auth_as(self.user_b)
        self.assertEqual(self.client.get(activity_url).status_code, status.HTTP_404_NOT_FOUND)
        feed_url = reverse('task-activity-feed')
        self.assertEqual(self.client.get(feed_url).data['count'], 0)

        # User A sees their feed and can filter by action_type
        self._auth_as(self.user_a)
        feed_res = self.client.get(feed_url, {'action_type': 'COMPLETED'})
        self.assertEqual(feed_res.status_code, status.HTTP_200_OK)
        self.assertEqual(feed_res.data['count'], 1)
        self.assertEqual(feed_res.data['results'][0]['task_title'], 'Audit Log Task Updated')

        # 7. Task deletion cascades to activity records (no orphans)
        self._auth_as(self.user_a)
        self.assertEqual(self.client.delete(detail_url).status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(TaskActivityHistory.objects.filter(task_id=task_id).count(), 0)

    def test_send_due_reminders_day_before_and_no_duplicates(self):
        tomorrow = timezone.localdate() + timedelta(days=1)
        Task.objects.create(user=self.user_a, title='Due Tomorrow Todo', status='To Do', priority='High', due_date=tomorrow)
        Task.objects.create(user=self.user_a, title='Due Tomorrow Done', status='Done', due_date=tomorrow)
        Task.objects.create(user=self.user_a, title='Due Later', status='To Do', due_date=tomorrow + timedelta(days=2))

        call_command('send_due_reminders')
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ['usera@example.com'])
        self.assertIn('Due Tomorrow Todo', mail.outbox[0].body)
        self.assertNotIn('Due Tomorrow Done', mail.outbox[0].body)
        self.assertNotIn('Due Later', mail.outbox[0].body)

        # Running again on the same day should not send duplicate emails
        call_command('send_due_reminders')
        self.assertEqual(len(mail.outbox), 1)

    def test_categories_tags_crud_filtering_and_isolation(self):
        cat_list_url = reverse('category-list')
        tag_list_url = reverse('tag-list')

        self._auth_as(self.user_a)
        # 1. Default categories initialized idempotently
        cats_res = self.client.get(cat_list_url)
        self.assertEqual(cats_res.status_code, status.HTTP_200_OK)
        names = [c['name'] for c in cats_res.data]
        self.assertEqual(set(names), {'Work', 'Personal', 'Study', 'Projects'})

        # Calling again does not duplicate
        cats_res2 = self.client.get(cat_list_url)
        self.assertEqual(len(cats_res2.data), 4)

        # Cannot delete default category
        work_cat = next(c for c in cats_res.data if c['name'] == 'Work')
        self.assertEqual(
            self.client.delete(reverse('category-detail', args=[work_cat['id']])).status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        # 2. Custom category create, duplicate check, edit
        custom_res = self.client.post(
            cat_list_url,
            {'name': 'Research', 'description': 'Deep dives', 'color': '#493323'},
            format='json',
        )
        self.assertEqual(custom_res.status_code, status.HTTP_201_CREATED)
        custom_cat_id = custom_res.data['id']
        dup_cat = self.client.post(cat_list_url, {'name': 'research'}, format='json')
        self.assertEqual(dup_cat.status_code, status.HTTP_400_BAD_REQUEST)

        # 3. Create multiple tags & prevent duplicates
        t1 = self.client.post(tag_list_url, {'name': 'Documentation'}, format='json').data
        t2 = self.client.post(tag_list_url, {'name': 'Important'}, format='json').data
        self.assertEqual(
            self.client.post(tag_list_url, {'name': 'important'}, format='json').status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        # 4. Create task with category & multiple tags
        task_res = self.client.post(
            self.list_url,
            {
                'title': 'Complete Project Docs',
                'priority': 'High',
                'status': 'To Do',
                'category_id': custom_cat_id,
                'tag_ids': [t1['id'], t2['id']],
            },
            format='json',
        )
        self.assertEqual(task_res.status_code, status.HTTP_201_CREATED)
        task_id = task_res.data['id']
        self.assertEqual(task_res.data['category']['name'], 'Research')
        self.assertEqual({t['name'] for t in task_res.data['tags']}, {'Documentation', 'Important'})

        # 5. Filter by category + tag + status
        filtered = self.client.get(
            self.list_url,
            {'category': str(custom_cat_id), 'tag': str(t1['id']), 'status': 'To Do'},
        )
        self.assertEqual(filtered.data['count'], 1)

        # 6. Deleting custom category sets task.category to NULL without deleting task
        del_cat = self.client.delete(reverse('category-detail', args=[custom_cat_id]))
        self.assertEqual(del_cat.status_code, status.HTTP_204_NO_CONTENT)
        task_after = self.client.get(reverse('task-detail', args=[task_id])).data
        self.assertIsNone(task_after['category'])
        self.assertEqual(len(task_after['tags']), 2)

        # 7. Multi-user isolation: User B cannot assign or access User A's tags
        self._auth_as(self.user_b)
        self.assertEqual(
            self.client.get(reverse('tag-detail', args=[t1['id']])).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        bad_task = self.client.post(
            self.list_url,
            {'title': 'Steal Tag Task', 'tag_ids': [t1['id']]},
            format='json',
        )
        self.assertEqual(bad_task.status_code, status.HTTP_400_BAD_REQUEST)

    def test_search_and_filter_tasks(self):
        self._auth_as(self.user_a)
        Task.objects.create(user=self.user_a, title='Design database schema', status='Done', priority='High')
        Task.objects.create(user=self.user_a, title='Build React UI', status='In Progress', priority='Medium')

        search_res = self.client.get(self.list_url, {'search': 'React'})
        self.assertEqual(search_res.data['count'], 1)
        self.assertEqual(search_res.data['results'][0]['title'], 'Build React UI')

        filter_res = self.client.get(self.list_url, {'status': 'Done', 'priority': 'High'})
        self.assertEqual(filter_res.data['count'], 1)
        self.assertEqual(filter_res.data['results'][0]['title'], 'Design database schema')

    def test_multi_user_idor_isolation(self):
        task_a = Task.objects.create(user=self.user_a, title='User A Secret Task')
        task_b = Task.objects.create(user=self.user_b, title='User B Task')

        self._auth_as(self.user_b)
        list_res = self.client.get(self.list_url)
        ids = [item['id'] for item in list_res.data['results']]
        self.assertIn(task_b.id, ids)
        self.assertNotIn(task_a.id, ids)

        detail_url = reverse('task-detail', args=[task_a.id])
        self.assertEqual(self.client.get(detail_url).status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(
            self.client.patch(detail_url, {'title': 'Hacked'}, format='json').status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(self.client.delete(detail_url).status_code, status.HTTP_404_NOT_FOUND)

    def test_dashboard_stats_dynamic_calculation(self):
        today = timezone.localdate()
        Task.objects.create(user=self.user_a, title='T1', status='Done', due_date=today - timedelta(days=1))
        Task.objects.create(user=self.user_a, title='T2', status='To Do', due_date=today - timedelta(days=2))
        Task.objects.create(user=self.user_a, title='T3', status='In Progress', due_date=today + timedelta(days=3))
        Task.objects.create(user=self.user_a, title='T4', status='To Do')
        # User B task should not be counted
        Task.objects.create(user=self.user_b, title='Other User', status='Done')

        self._auth_as(self.user_a)
        res = self.client.get(self.stats_url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['total_tasks'], 4)
        self.assertEqual(res.data['todo_count'], 2)
        self.assertEqual(res.data['in_progress_count'], 1)
        self.assertEqual(res.data['completed_count'], 1)
        self.assertEqual(res.data['overdue_count'], 1)
        self.assertEqual(res.data['completion_percentage'], 25.0)
