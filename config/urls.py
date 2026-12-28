"""URL configuration for K-Lingo."""
from django.urls import path, re_path

from klingo import views

urlpatterns = [
    # Health check
    path("api/health", views.health),
    # Auth & Recovery
    path("api/auth/me", views.auth_me),
    path("api/auth/register", views.auth_register),
    path("api/auth/login", views.auth_login),
    path("api/auth/logout", views.auth_logout),
    path("api/auth/resend-verification", views.auth_resend_verification),
    path("api/auth/forgot-password", views.auth_forgot_password),
    path("api/auth/verify-email", views.auth_verify_email),
    path("api/auth/reset-password", views.auth_reset_password),
    path("api/dev/mail", views.dev_mail_preview),
    # Course & Practice
    path("api/course", views.course_list),
    path("api/course/<str:course_id>", views.course_detail),
    path("api/practice/history", views.practice_history),
    path("api/practice/dictation", views.practice_dictation),
    path("api/guest/practice/dictation", views.guest_practice_dictation),
    path("api/practice/writing", views.practice_writing),
    path("api/guest/practice/writing", views.guest_practice_writing),
    # Lessons, Saved Expressions & Quiz
    path("api/lessons", views.lessons_list),
    path("api/state", views.study_state),
    path("api/saved/<int:segment_id>", views.saved_expression),
    path("api/quiz/<int:lesson_id>", views.quiz_submit),
    path("api/guest/quiz/<int:lesson_id>", views.guest_quiz_submit),
    # Sentence Tutor
    path("api/correction", views.sentence_correction),
    path("api/guest/correction", views.guest_sentence_correction),
    # Daily Vocabulary
    path("api/daily/progress", views.daily_progress),
    # Daily Push Reminder
    path("api/reminder/key", views.reminder_key),
    path("api/reminder", views.reminder_manage),
    # Static frontend assets (wwwroot/)
    path("", views.serve_index),
    re_path(r"^(?P<asset_path>.+)$", views.serve_wwwroot),
]
