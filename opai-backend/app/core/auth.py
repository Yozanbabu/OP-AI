"""Auth = a Supabase access token (JWT), verified on EVERY request.
Checks signature, expiry, issuer (your project), audience ("authenticated") and role.
The user id comes only from the verified token's `sub`; never from a body, query string or header."""
import uuid
import logging
from functools import lru_cache

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient

from .config import get_settings

_bearer = HTTPBearer(auto_error=False)
_ASYMMETRIC = {"ES256", "RS256"}


@lru_cache
def _jwks() -> PyJWKClient:
    return PyJWKClient(f"{get_settings().jwt_issuer}/.well-known/jwks.json", cache_keys=True, lifespan=600)


def verify_token(token: str) -> dict:
    s = get_settings()
    alg = jwt.get_unverified_header(token).get("alg")
    if alg == "HS256":  # legacy projects: shared secret
        if not s.supabase_jwt_secret:
            raise jwt.InvalidTokenError("HS256 token but no secret configured")
        key = s.supabase_jwt_secret
    elif alg in _ASYMMETRIC:  # current projects: public key from JWKS
        key = _jwks().get_signing_key_from_jwt(token).key
    else:  # rejects alg=none and anything unexpected
        raise jwt.InvalidTokenError("Unsupported algorithm")
    return jwt.decode(
        token, key, algorithms=[alg], audience="authenticated", issuer=s.jwt_issuer,
        options={"require": ["exp", "sub", "iss", "aud"]},
    )


def get_current_user(cred: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> dict:
    if cred is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing token")
    try:
        claims = verify_token(cred.credentials)
        uid = str(uuid.UUID(claims["sub"]))
        if claims.get("role") != "authenticated" or claims.get("is_anonymous"):
            raise ValueError("not a signed-in user")
    except Exception as exc:
        # Never log tokens, secrets, claims or raw exception text.
        logging.getLogger(__name__).warning("Supabase JWT rejected: %s", type(exc).__name__)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token") from None
    meta = claims.get("user_metadata") or {}
    return {"uid": uid, "email": claims.get("email"), "name": meta.get("full_name") or meta.get("name")}


def current_uid(user: dict = Depends(get_current_user)) -> str:
    return user["uid"]
