"""Django settings for K-Lingo."""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.environ.get(
    "DJANGO_SECRET_KEY",
    "klingo-dev-insecure-change-me-in-production-7c4e9f2a1b8d",
)

DEBUG = os.environ.get("DJANGO_DEBUG", "true").lower() in ("1", "true", "yes", "on")

_allowed = os.environ.get("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1,[::1],testserver")
ALLOWED_HOSTS = [h.strip() for h in _allowed.split(",") if h.strip()]

INSTALLED_APPS = [
    "django.contrib.contenttypes",
    "klingo.apps.KLingoConfig",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "klingo.middleware.KLingoSecurityMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = []

WSGI_APPLICATION = "config.wsgi.application"

# Django's default DB is only used by Django internals/test runner if needed;
# K-Lingo's own tables are managed via klingo.db (PyMySQL matching database.sql or SQLite).
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": os.environ.get("KLINGO_SQLITE_PATH", str(BASE_DIR / "App_Data" / "klingo.sqlite3")),
    }
}

PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.PBKDF2PasswordHasher",
]

LANGUAGE_CODE = "ko-kr"
TIME_ZONE = "UTC"
USE_I18N = False
USE_TZ = True

STATIC_URL = "/static/"
WWWROOT_DIR = BASE_DIR / "wwwroot"
DATA_DIR = BASE_DIR / "Data"
APP_DATA_DIR = Path(os.environ.get("KLINGO_APP_DATA", str(BASE_DIR / "App_Data")))

# K-Lingo MySQL configuration (optional; falls back to SQLite if unset)
KLINGO_MYSQL_CONNECTION = os.environ.get("KLINGO_MYSQL_CONNECTION", "")
KLINGO_MYSQL_HOST = os.environ.get("MYSQL_HOST", "")
KLINGO_MYSQL_PORT = int(os.environ.get("MYSQL_PORT", "3306"))
KLINGO_MYSQL_DATABASE = os.environ.get("MYSQL_DATABASE", "klingo")
KLINGO_MYSQL_USER = os.environ.get("MYSQL_USER", "")
KLINGO_MYSQL_PASSWORD = os.environ.get("MYSQL_PASSWORD", "")

# Mail configuration (Disabled | Pickup | Resend)
KLINGO_MAIL_MODE = os.environ.get("KLINGO_MAIL_MODE", "Pickup" if DEBUG else "Disabled")
KLINGO_MAIL_PUBLIC_BASE_URL = os.environ.get(
    "KLINGO_MAIL_PUBLIC_BASE_URL",
    "http://127.0.0.1:8000" if DEBUG else "",
)
KLINGO_MAIL_FROM = os.environ.get("KLINGO_MAIL_FROM", "")
KLINGO_MAIL_RESEND_API_KEY = os.environ.get("KLINGO_MAIL_RESEND_API_KEY", "")

# Web Push (VAPID) configuration
KLINGO_PUSH_SUBJECT = os.environ.get("KLINGO_PUSH_SUBJECT", "")
KLINGO_PUSH_PUBLIC_KEY = os.environ.get("KLINGO_PUSH_PUBLIC_KEY", "")
KLINGO_PUSH_PRIVATE_KEY = os.environ.get("KLINGO_PUSH_PRIVATE_KEY", "")

# Local AI Tutor (Ollama) configuration
KLINGO_TUTOR_MODEL = os.environ.get("KLINGO_TUTOR_MODEL", "")
KLINGO_OLLAMA_URL = os.environ.get("KLINGO_OLLAMA_URL", "http://127.0.0.1:11434")

# Security & Rate Limit tunables
KLINGO_MAX_BODY_BYTES = 64 * 1024
KLINGO_RECOVERY_DELAY_MS = int(os.environ.get("KLINGO_RECOVERY_DELAY_MS", "500"))
KLINGO_RATE_LIMIT_ENABLED = os.environ.get("KLINGO_RATE_LIMIT_ENABLED", "true").lower() in ("1", "true", "yes")

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
        },
    },
    "root": {
        "handlers": ["console"],
        "level": "WARNING",
    },
    "loggers": {
        "klingo": {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        },
    },
}
