#!/usr/bin/env python
"""Django's command-line utility for administrative tasks."""
import json
import os
import sys


def main():
    if "--generate-push-keys" in sys.argv:
        from klingo.push_service import generate_vapid_keys

        keys = generate_vapid_keys()
        print(json.dumps(keys, ensure_ascii=False))
        return

    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    from django.core.management import execute_from_command_line

    execute_from_command_line(sys.argv)


if __name__ == "__main__":
    main()
