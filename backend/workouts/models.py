from django.db import models
from django.contrib.auth.models import User

class Exercise(models.Model):
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=50)

    def __str__(self):
        return self.name

class WorkoutRoutine(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True, null=True)

    def __str__(self):
        return self.name

class RoutineExercise(models.Model):
    routine = models.ForeignKey(WorkoutRoutine, related_name='exercises', on_delete=models.CASCADE)
    exercise = models.ForeignKey(Exercise, on_delete=models.CASCADE)
    target_sets = models.IntegerField(default=3)
    target_reps = models.CharField(max_length=20, default='10')
    rest_time_seconds = models.IntegerField(default=60)
    order = models.IntegerField(default=1)

    def __str__(self):
        return f"{self.routine.name} - {self.exercise.name}"

class WorkoutSession(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    routine = models.ForeignKey(WorkoutRoutine, on_delete=models.SET_NULL, null=True, blank=True)
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()

    def __str__(self):
        return f"Sessão {self.id} - {self.start_time}"

class ExerciseLog(models.Model):
    session = models.ForeignKey(WorkoutSession, related_name='logs', on_delete=models.CASCADE)
    exercise = models.ForeignKey(Exercise, on_delete=models.CASCADE)
    set_number = models.IntegerField()
    reps_completed = models.IntegerField(default=10) # <--- Adicionado default=10
    weight_kg = models.FloatField(default=0.0)

    def __str__(self):
        return f"{self.exercise.name} - Série {self.set_number}"