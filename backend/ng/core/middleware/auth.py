"""
Simplified main decorators - just handle auth and input validation.
Resource loading and permissions are handled by separate decorators.
"""

from functools import wraps

from ..utils.current_user import get_current_user
from flask import request, abort

from ...user.models.User import User
from ..exceptions import ValidationError, AuthenticationError
from ...permissions.models.enums import RoleEnum
from ...permissions.controllers.get_user_roles import get_user_roles
from .error_handler import handle_exceptions


def api_endpoint(auth_required=True, admin_required=False, json_required=False, validation_func=None):
    """
    API endpoint decorator that handles:
    - Authentication (optional/required/admin)
    - JSON body validation and parsing
    - Input data validation
    - Error handling

    Resource loading and permission checking is handled by other decorators.

    Args:
        auth_required: Whether authentication is required
        admin_required: Whether admin privileges are required
        json_required: Whether JSON body is required
        validation_func: Function to validate request data

    Usage:
        @api_endpoint(auth_required=True, json_required=True, validation_func=validate_team_creation)
        @load_event()  # Loads event from route params
        def create_team(self, event_id, event, validated_data, current_user):
            validated_data  # Already parsed and validated
            event # Already loaded
            current_user # Already loaded
            # ... business logic
    """

    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if admin_required:
                return admins_only(_auth_handler(f, auth_required, json_required, validation_func))(*args, **kwargs)
            else:
                return _auth_handler(f, auth_required, json_required, validation_func)(*args, **kwargs)

        return decorated_function

    return decorator


def _auth_handler(f, auth_required, json_required, validation_func):
    """Internal helper to handle the actual endpoint logic"""

    @handle_exceptions
    @wraps(f)
    def decorated_function(*args, **kwargs):
        current_user = get_current_user()
        if not current_user and auth_required:
            raise AuthenticationError("Authentication is required to access this endpoint.")
        if current_user:
            if current_user.banned:
                raise AuthenticationError("Your account has been banned.")
            kwargs["current_user"] = User.find_or_create_by_ctfd_id(current_user.id)

        if json_required:
            if not request.is_json:
                raise ValidationError("Request must have a JSON body.")

            try:
                data = request.get_json(force=False, silent=False)
                # Explicitly check that data is a dictionary because get_json can sometimes return a string
                if not isinstance(data, dict):
                    raise ValidationError("JSON body must be an object (dictionary).")
            except Exception as e:
                raise ValidationError(f"JSON body is malformed: {str(e)}") from e

            kwargs["json_data"] = data
            if validation_func:
                kwargs["validated_data"] = validation_func(data)
        return f(*args, **kwargs)

    return decorated_function

def admins_only(f):
    """
    Decorator that requires the user to be authenticated and an admin
    :param f:
    :return:
    """

    @wraps(f)
    def admins_only_wrapper(*args, **kwargs):
        if RoleEnum.ADMIN in get_user_roles():
            return f(*args, **kwargs)
        else:
            # Custom description so the frontend can tell this apart from CTFd's bare CSRF 403
            abort(403, description="You must be an admin to perform this action.")

    return admins_only_wrapper


# Convenience decorators for common patterns
def user_endpoint(json_required=False, validation_func=None):
    """Shorthand for authenticated user endpoints"""
    return api_endpoint(
        auth_required=True,
        admin_required=False,
        json_required=json_required,
        validation_func=validation_func,
    )


def admin_endpoint(json_required=False, validation_func=None):
    """Shorthand for admin-only endpoints"""
    return api_endpoint(
        auth_required=True,
        admin_required=True,
        json_required=json_required,
        validation_func=validation_func,
    )


def public_endpoint(json_required=False, validation_func=None):
    """Shorthand for public endpoints (no auth required)"""
    return api_endpoint(
        auth_required=False,
        admin_required=False,
        json_required=json_required,
        validation_func=validation_func,
    )
