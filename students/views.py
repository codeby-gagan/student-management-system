
from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from rest_framework import viewsets, filters
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth import login
from django.shortcuts import render, redirect
from django.views.decorators.csrf import ensure_csrf_cookie
from .models import Student
from .serializers import StudentSerializer
from django.utils import timezone

import csv
import io

from django.http import JsonResponse
from django.views.decorators.http import require_POST

@login_required
@ensure_csrf_cookie
def home(request):

    total_students = Student.objects.count()

    total_courses = Student.objects.values(
        'course'
    ).distinct().count()

    new_students = Student.objects.filter(
        created_at__date=timezone.localdate()
    ).count()

    context = {
        'total_students': total_students,
        'total_courses': total_courses,
        'new_students': new_students,
    }

    return render(request, 'index.html', context)

def register(request):

    if request.method == 'POST':

        form = UserCreationForm(request.POST)

        if form.is_valid():

            user = form.save()

            login(request, user)

            return redirect('home')

    else:

        form = UserCreationForm()

    return render(request, 'registration/register.html', {
        'form': form
    })


class StudentPagination(PageNumberPagination):
    page_size = 10


class StudentViewSet(viewsets.ModelViewSet):
    serializer_class = StudentSerializer
    pagination_class = StudentPagination

    permission_classes = [IsAuthenticated]

    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'email', 'course']

    def get_queryset(self):
        queryset = Student.objects.all()

        course = self.request.query_params.get('course')

        if course:
            queryset = queryset.filter(
                course__icontains=course
            )

        return queryset

@login_required
@require_POST
def import_students(request):

    file = request.FILES.get('file')

    if not file:
        return JsonResponse(
            {'error': 'Please select a CSV file.'},
            status=400
        )

    if not file.name.lower().endswith('.csv'):
        return JsonResponse(
            {'error': 'Only CSV files are allowed.'},
            status=400
        )

    if file.size > 2 * 1024 * 1024:
        return JsonResponse(
            {'error': 'File must be smaller than 2 MB.'},
            status=400
        )

    try:
        decoded_file = file.read().decode('utf-8-sig')
        reader = csv.DictReader(io.StringIO(decoded_file))

        required_columns = {'name', 'email', 'age', 'course'}

        if not reader.fieldnames or not required_columns.issubset(
            set(reader.fieldnames)
        ):
            return JsonResponse({
                'error': 'CSV must contain name, email, age, course columns.'
            }, status=400)

        imported = 0
        errors = []

        for row_number, row in enumerate(reader, start=2):
            serializer = StudentSerializer(data=row)

            if serializer.is_valid():
                serializer.save()
                imported += 1
            else:
                errors.append({
                    'row': row_number,
                    'errors': serializer.errors
                })

        return JsonResponse({
            'message': 'Import completed',
            'imported': imported,
            'failed': len(errors),
            'errors': errors
        })

    except (UnicodeDecodeError, csv.Error):
        return JsonResponse({
            'error': 'Invalid CSV file.'
        }, status=400)
