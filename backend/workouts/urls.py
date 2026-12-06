from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ExerciseViewSet, WorkoutRoutineViewSet, WorkoutSessionViewSet, RoutineExerciseViewSet

router = DefaultRouter()
router.register(r'exercises', ExerciseViewSet)
router.register(r'routines', WorkoutRoutineViewSet)
router.register(r'sessions', WorkoutSessionViewSet)
router.register(r'routine-exercises', RoutineExerciseViewSet)

urlpatterns = [
    path('', include(router.urls)),
]