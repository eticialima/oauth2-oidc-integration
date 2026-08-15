from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


class AccessLog(models.Model):
    """
    Simple model to track API access logs
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    endpoint = models.CharField(max_length=255)
    method = models.CharField(max_length=10)
    status_code = models.IntegerField()
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    access_time = models.DateTimeField(default=timezone.now)
    response_time_ms = models.IntegerField(null=True, blank=True)
    
    class Meta:
        ordering = ['-access_time']
        verbose_name = "Access Log"
        verbose_name_plural = "Access Logs"
    
    def __str__(self):
        user_str = self.user.username if self.user else 'Anonymous'
        return f"{user_str} - {self.method} {self.endpoint} ({self.status_code})"
    
    @property
    def status_color(self):
        if self.status_code < 300:
            return 'green'
        elif self.status_code < 400:
            return 'orange'
        else:
            return 'red'
