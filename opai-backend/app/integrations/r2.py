from functools import lru_cache

import boto3
from botocore.config import Config

from ..core.config import get_settings


@lru_cache
def get_r2():
    """S3-compatible client for Cloudflare R2. The bucket stays PRIVATE; access is only via short-lived signed URLs."""
    s = get_settings()
    return boto3.client(
        "s3",
        endpoint_url=f"https://{s.r2_account_id}.r2.cloudflarestorage.com",
        aws_access_key_id=s.r2_access_key_id,
        aws_secret_access_key=s.r2_secret_access_key,
        region_name="auto",
        config=Config(signature_version="s3v4"),
    )


def get_r2_optional():
    """For routes where storage is optional (e.g. sending a Gmail WITHOUT an attachment must work even if R2 is unset)."""
    return get_r2() if get_settings().r2_account_id else None
