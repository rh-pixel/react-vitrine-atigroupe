from fastapi import Header, HTTPException, status

from .config import settings


def require_service_token(x_service_token: str = Header(default="")) -> None:
    """Authentification inter-services : l'API CodeIgniter transmet un
    jeton partagé dans le header X-Service-Token."""
    if x_service_token != settings.service_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Jeton de service invalide.",
        )
