from rest_framework import viewsets
from .models import Exercise, WorkoutRoutine, WorkoutSession, RoutineExercise
from .serializers import ExerciseSerializer, WorkoutRoutineSerializer, WorkoutSessionSerializer, RoutineExerciseSerializer

class ExerciseViewSet(viewsets.ModelViewSet):
    queryset = Exercise.objects.all()
    serializer_class = ExerciseSerializer

class WorkoutRoutineViewSet(viewsets.ModelViewSet):
    queryset = WorkoutRoutine.objects.all()
    serializer_class = WorkoutRoutineSerializer

class WorkoutSessionViewSet(viewsets.ModelViewSet):
    queryset = WorkoutSession.objects.all()
    serializer_class = WorkoutSessionSerializer

class RoutineExerciseViewSet(viewsets.ModelViewSet):
    queryset = RoutineExercise.objects.all()
    serializer_class = RoutineExerciseSerializer
