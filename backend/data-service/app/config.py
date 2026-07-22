from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Configuration du service de traitement de données BASAN."""

    app_name: str = "basan-data-service"
    database_url: str = "postgresql+psycopg2://basan:basan@localhost:5432/basan_contracts"
    service_token: str = "change-me-shared-service-token"
    max_upload_mb: int = 25

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
