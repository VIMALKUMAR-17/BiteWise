from django.urls import path
from .chat import AssistantChatView, ConversationDetailView, ConversationListView
from .scanner import FoodScanView
from .reviews import FoodAnalysisReviewView

urlpatterns = [
    path("scan/", FoodScanView.as_view(), name="food-scan"),
    path("reviews/", FoodAnalysisReviewView.as_view(), name="food-analysis-review"),
    path("chat/", AssistantChatView.as_view(), name="assistant-chat"),
    path("conversations/", ConversationListView.as_view(), name="assistant-conversations"),
    path("conversations/<int:pk>/", ConversationDetailView.as_view(), name="assistant-conversation-detail"),
]
