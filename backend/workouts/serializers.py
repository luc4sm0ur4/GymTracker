from rest_framework import serializers
from .models import Exercise, WorkoutRoutine, RoutineExercise, WorkoutSession, ExerciseLog

class ExerciseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Exercise
        fields = '__all__'

class RoutineExerciseSerializer(serializers.ModelSerializer):
    exercise_details = ExerciseSerializer(source='exercise', read_only=True)
    
    class Meta:
        model = RoutineExercise
        fields = ['id', 'routine', 'exercise', 'exercise_details', 'target_sets', 'target_reps', 'rest_time_seconds', 'order']

class WorkoutRoutineSerializer(serializers.ModelSerializer):
    exercises = RoutineExerciseSerializer(many=True, read_only=True)

    class Meta:
        model = WorkoutRoutine
        fields = ['id', 'user', 'name', 'description', 'exercises']

class ExerciseLogSerializer(serializers.ModelSerializer):
    exercise_name = serializers.ReadOnlyField(source='exercise.name')

    class Meta:
        model = ExerciseLog
        fields = ['id', 'exercise', 'exercise_name', 'set_number', 'reps_completed', 'weight_kg']

class WorkoutSessionSerializer(serializers.ModelSerializer):
    routine_name = serializers.ReadOnlyField(source='routine.name')
    logs = ExerciseLogSerializer(many=True)

    class Meta:
        model = WorkoutSession
        fields = ['id', 'user', 'routine', 'routine_name', 'start_time', 'end_time', 'logs']

    def create(self, validated_data):
        logs_data = validated_data.pop('logs', [])
        session = WorkoutSession.objects.create(**validated_data)
        for log_data in logs_data:
            ExerciseLog.objects.create(session=session, **log_data)
        return session