from django.urls import path
from . import views

urlpatterns = [
    # Protected endpoints (require Keycloak authentication)
    path('protected/', views.ProtectedView.as_view(), name='protected'),
    path('profile/', views.UserProfileView.as_view(), name='user_profile'),
    path('health/', views.health_check, name='health_check'),
    
    # Public endpoints
    path('public/health/', views.public_health_check, name='public_health_check'),
]
