from django.contrib import admin
from django.utils.html import format_html
from .models import AccessLog


@admin.register(AccessLog)
class AccessLogAdmin(admin.ModelAdmin):
    list_display = ['user_display', 'method', 'endpoint', 'colored_status_code', 'access_time', 'response_time_ms', 'ip_address']
    list_filter = ['method', 'status_code', 'access_time', 'endpoint']
    search_fields = ['user__username', 'endpoint', 'ip_address', 'user_agent']
    readonly_fields = ['access_time']
    date_hierarchy = 'access_time'
    list_per_page = 100
    
    def user_display(self, obj):
        return obj.user.username if obj.user else 'Anonymous'
    user_display.short_description = 'User'
    user_display.admin_order_field = 'user__username'
    
    def colored_status_code(self, obj):
        color = obj.status_color
        return format_html(
            '<span style="color: {}; font-weight: bold;">{}</span>',
            color,
            obj.status_code
        )
    colored_status_code.short_description = 'Status'
    colored_status_code.admin_order_field = 'status_code'
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('user')
    
    fieldsets = (
        ('Request Info', {
            'fields': ('user', 'method', 'endpoint', 'status_code')
        }),
        ('Client Info', {
            'fields': ('ip_address', 'user_agent')
        }),
        ('Timing', {
            'fields': ('access_time', 'response_time_ms')
        })
    )


# Customize admin site header and title
admin.site.site_header = "📊 API Access Logs"
admin.site.site_title = "Access Logs"
admin.site.index_title = "API Access Monitoring"
