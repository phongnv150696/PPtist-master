"""Dependency injection for FastAPI."""

from fastapi import Depends, HTTPException, Request
from loguru import logger
from starlette.applications import Starlette

from config.settings import Settings
from config.settings import get_settings as _get_settings
from core.anthropic import get_user_facing_error_message
from providers.base import BaseProvider
from providers.exceptions import (
    AuthenticationError,
    ServiceUnavailableError,
    UnknownProviderTypeError,
)
from providers.registry import PROVIDER_DESCRIPTORS, ProviderRegistry

# Process-level cache: only for :func:`get_provider_for_type` / :func:`get_provider`
# when there is no ``Request``/``app`` (unit tests, scripts). HTTP handlers must pass
# ``app`` to :func:`resolve_provider` so the app-scoped registry is used.
_providers: dict[str, BaseProvider] = {}


def get_settings() -> Settings:
    """Return cached :class:`~config.settings.Settings` (FastAPI-friendly alias)."""
    return _get_settings()


def resolve_provider(
    provider_type: str,
    *,
    app: Starlette | Request | None,
    settings: Settings,
) -> BaseProvider:
    """Resolve a provider using the app-scoped registry when ``app`` is set.

    When ``app`` is not ``None``, the app-owned :attr:`app.state.provider_registry`
    must exist (installed by :class:`~api.runtime.AppRuntime` during startup).
    Callers that construct a bare ``FastAPI`` without lifespan must set
    ``app.state.provider_registry`` explicitly.

    When ``app`` is ``None`` (no HTTP context), uses the process-level
    :data:`_providers` cache only.
    """
    if app is not None:
        # If it's a request, get the app from it and also the state
        real_app = getattr(app, "app", app)
        reg = getattr(real_app.state, "provider_registry", None)
        if reg is None:
            raise ServiceUnavailableError(
                "Provider registry is not configured."
            )
        req_key = getattr(app.state, "provider_key", None) if hasattr(app, "state") else None
        return _resolve_with_registry(reg, provider_type, settings, request_key=req_key)
    return _resolve_with_registry(ProviderRegistry(_providers), provider_type, settings)


def _resolve_with_registry(
    registry: ProviderRegistry, provider_type: str, settings: Settings, request_key: str | None = None
) -> BaseProvider:
    should_log_init = not registry.is_cached(provider_type)
    
    try:
        if request_key:
            from loguru import logger
            logger.error(f"DEBUG resolve: provider_type={provider_type}, request_key={request_key}")
            # Create an uncached provider to avoid race conditions with concurrent requests
            from providers.registry import create_provider
            
            # Temporarily set the setting to bypass the credential check
            from providers.registry import PROVIDER_DESCRIPTORS
            descriptor = PROVIDER_DESCRIPTORS.get(provider_type)
            old_cred = None
            if descriptor and descriptor.credential_attr:
                old_cred = getattr(settings, descriptor.credential_attr, "")
                setattr(settings, descriptor.credential_attr, request_key)
                    
            from loguru import logger
            logger.error(f"DEBUG before create_provider: old_cred={old_cred}, new_cred={getattr(settings, descriptor.credential_attr, '')}")
            provider = create_provider(provider_type, settings)
            logger.error(f"DEBUG after create_provider: success")
            
            # Restore setting
            if descriptor and descriptor.credential_attr:
                setattr(settings, descriptor.credential_attr, old_cred)
                
            provider._config.api_key = request_key
        else:
            provider = registry.get(provider_type, settings)

    except AuthenticationError as e:
        # Provider :class:`~providers.exceptions.AuthenticationError` messages are
        # curated configuration hints (env var names, docs links), not upstream noise.
        detail = str(e).strip() or get_user_facing_error_message(e)
        raise HTTPException(status_code=503, detail=detail) from e
    except UnknownProviderTypeError:
        logger.error(
            "Unknown provider_type: '{}'. Supported: {}",
            provider_type,
            ", ".join(f"'{key}'" for key in PROVIDER_DESCRIPTORS),
        )
        raise
    if should_log_init:
        logger.info("Provider initialized: {}", provider_type)
    return provider


def get_provider_for_type(provider_type: str) -> BaseProvider:
    """Get or create a provider in the process-level cache (no ``app``/Request).

    HTTP route handlers should call :func:`resolve_provider` with the active
    :attr:`request.app` (via :class:`~api.runtime.AppRuntime`) instead of this
    process-wide cache.
    """
    return resolve_provider(provider_type, app=None, settings=get_settings())


def require_api_key(
    request: Request, settings: Settings = Depends(get_settings)
) -> None:
    """Require a server API key (Anthropic-style).

    Checks `x-api-key` header or `Authorization: Bearer ...` against
    `Settings.anthropic_auth_token`. If `ANTHROPIC_AUTH_TOKEN` is empty, this is a no-op.
    """
    anthropic_auth_token = settings.anthropic_auth_token
    header = (
        request.headers.get("x-api-key")
        or request.headers.get("authorization")
        or request.headers.get("anthropic-auth-token")
    )

    if header:
        from loguru import logger
        logger.error(f"DEBUG require_api_key: header={header}")
        # Store provider key for resolution before we do any auth checks
        if ":" in header:
            request.state.provider_key = header.split(":", 1)[1]
            logger.error(f"DEBUG require_api_key: set provider_key={request.state.provider_key}")
        elif header.lower().startswith("bearer ") and ":" in header:
            request.state.provider_key = header.split(":", 1)[1]

    if not anthropic_auth_token:
        # No API key configured -> allow
        return

    if not header:
        raise HTTPException(status_code=401, detail="Missing API key")

    # Support both raw key in X-API-Key and Bearer token in Authorization
    token = header
    if header.lower().startswith("bearer "):
        token = header.split(" ", 1)[1]

    # Strip anything after the first colon to handle tokens with appended model names
    if token and ":" in token:
        token = token.split(":", 1)[0]

    if token != anthropic_auth_token:
        raise HTTPException(status_code=401, detail="Invalid API key")


def get_provider() -> BaseProvider:
    """Get or create the default provider (``MODEL`` / ``provider_type``).

    Process-cache helper for scripts, unit tests, and non-FastAPI callers. HTTP
    handlers must use :func:`resolve_provider` with :attr:`request.app` so the
    app-scoped :class:`~providers.registry.ProviderRegistry` is used.
    """
    return get_provider_for_type(get_settings().provider_type)


async def cleanup_provider():
    """Cleanup all provider resources."""
    global _providers
    await ProviderRegistry(_providers).cleanup()
    _providers = {}
    logger.debug("Provider cleanup completed")
