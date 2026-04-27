import time
from django.utils.deprecation import MiddlewareMixin
from .models import AccessLog


class AccessLogMiddleware(MiddlewareMixin):
    """
    Simple middleware to log all API access
    """
    
    def process_request(self, request):
        # Store start time for response time calculation
        request._start_time = time.time()
        return None
    
    def process_response(self, request, response):
        # Only log API endpoints (not static files, admin, etc.)
        if request.path.startswith('/api/'):
            try:
                # Calculate response time
                response_time = None
                if hasattr(request, '_start_time'):
                    response_time = int((time.time() - request._start_time) * 1000)  # Convert to milliseconds
                
                # Get client IP
                ip_address = self.get_client_ip(request)
                
                # Get user agent
                user_agent = request.META.get('HTTP_USER_AGENT', '')
                
                # Create access log entry
                AccessLog.objects.create(
                    user=request.user if request.user.is_authenticated else None,
                    endpoint=request.path,
                    method=request.method,
                    status_code=response.status_code,
                    ip_address=ip_address,
                    user_agent=user_agent,
                    response_time_ms=response_time
                )
            except Exception as e:
                # Don't let logging errors break the response
                print(f"Error logging access: {e}")
        
        return response
    
    def get_client_ip(self, request):
        """
        Get the client's IP address from the request
        """
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip
