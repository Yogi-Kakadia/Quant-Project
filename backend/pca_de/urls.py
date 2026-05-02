from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/algorithms/', include('algorithms.urls')),
    path('api/problems/', include('problems.urls')),
    path('api/experiments/', include('experiments.urls')),
    path('api/market/', include('market_data.urls')),
    path('api/portfolio/', include('portfolio.urls')),
]
