from django.urls import path
from .views import ProblemListView, ProblemDetailView, ProblemEvaluateView

urlpatterns = [
    path('', ProblemListView.as_view(), name='problem-list'),
    path('<str:name>/', ProblemDetailView.as_view(), name='problem-detail'),
    path('<str:name>/evaluate/', ProblemEvaluateView.as_view(), name='problem-evaluate'),
]
