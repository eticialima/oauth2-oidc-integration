import logging
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes

logger = logging.getLogger(__name__)


class ProtectedView(APIView):
    """
    Example protected view that requires Keycloak authentication.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """
        Return user information from the authenticated JWT token.
        """
        user = request.user
        
        # Log successful access
        logger.info(f"Protected resource accessed by user: {user.username}")
        
        return Response({
            "message": "This is a protected resource!",
            "user": {
                "username": user.username,
                "email": user.email,
                "first_name": user.first_name,
                "last_name": user.last_name,
                "is_staff": user.is_staff,
                "is_active": user.is_active,
                "date_joined": user.date_joined,
            },
            "auth_info": {
                "authentication_method": "Keycloak JWT",
                "token_type": "Bearer"
            }
        }, status=status.HTTP_200_OK)


class UserProfileView(APIView):
    """
    View to get and update user profile information.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """
        Get current user profile.
        """
        user = request.user
        return Response({
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "is_staff": user.is_staff,
            "is_active": user.is_active,
            "date_joined": user.date_joined,
            "last_login": user.last_login,
        })

    def patch(self, request):
        """
        Update user profile (limited fields).
        """
        user = request.user
        data = request.data
        
        # Only allow updating certain fields
        allowed_fields = ['first_name', 'last_name', 'email']
        updated_fields = []
        
        for field in allowed_fields:
            if field in data:
                setattr(user, field, data[field])
                updated_fields.append(field)
        
        if updated_fields:
            user.save()
            logger.info(f"User {user.username} updated fields: {updated_fields}")
        
        return Response({
            "message": "Profile updated successfully",
            "updated_fields": updated_fields,
            "user": {
                "username": user.username,
                "email": user.email,
                "first_name": user.first_name,
                "last_name": user.last_name,
            }
        })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def health_check(request):
    """
    Simple health check endpoint that requires authentication.
    """
    return Response({
        "status": "healthy",
        "message": "API is running and authentication is working",
        "authenticated_user": request.user.username,
        "timestamp": timezone.now().isoformat()
    })


@api_view(['GET'])
@permission_classes([])
def public_health_check(request):
    """
    Public health check endpoint that doesn't require authentication.
    """
    return Response({
        "status": "healthy",
        "message": "API is running",
        "public_access": True,
        "timestamp": timezone.now().isoformat()
    })
