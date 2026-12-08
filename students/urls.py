
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views
from .views import StudentViewSet

router = DefaultRouter()

router.register(
    'students',
    StudentViewSet,
    basename='student'
)

urlpatterns = [
    path('', views.home, name='home'),
    path('', include(router.urls)),
    path('import/', views.import_students, name='import_students'),
]

