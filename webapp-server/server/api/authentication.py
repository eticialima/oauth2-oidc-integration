import logging

import jwt
import requests
from django.conf import settings
from django.contrib.auth.models import User
from django.core.cache import cache
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed

logger = logging.getLogger(__name__)


class KeycloakAuthentication(BaseAuthentication):
    """
    Validate Keycloak JWT tokens and create or update local Django users.
    """

    def authenticate(self, request):
        auth_header = request.META.get('HTTP_AUTHORIZATION')
        if not auth_header:
            logger.debug("No Authorization header found")
            return None

        try:
            token_type, token = auth_header.split()
            if token_type != 'Bearer':
                logger.debug(f"Invalid token type: {token_type}")
                return None
        except ValueError:
            logger.debug("Invalid Authorization header format")
            return None

        logger.info(f"Received Bearer token (length: {len(token)})")
        logger.debug(f"Token: {token[:50]}...{token[-10:]}")

        try:
            public_keys = self._get_keycloak_public_keys()

            unverified_header = jwt.get_unverified_header(token)
            kid = unverified_header.get('kid')
            logger.info(f"Token key ID (kid): {kid}")

            if not kid:
                raise AuthenticationFailed('Token header missing key ID (kid).')

            public_key = public_keys.get(kid)
            if not public_key:
                logger.error(f"Public key not found for kid: {kid}")
                logger.error(f"Available keys: {list(public_keys.keys())}")
                raise AuthenticationFailed(f'Public key not found for key ID: {kid}')

            unverified_payload = jwt.decode(token, options={"verify_signature": False})
            logger.info("Token claims (unverified):")
            logger.info(f"   - Issuer (iss): {unverified_payload.get('iss')}")
            logger.info(f"   - Audience (aud): {unverified_payload.get('aud')}")
            logger.info(f"   - Subject (sub): {unverified_payload.get('sub')}")
            logger.info(f"   - Username: {unverified_payload.get('preferred_username')}")
            logger.info(f"   - Email: {unverified_payload.get('email')}")
            logger.info(f"   - Expires: {unverified_payload.get('exp')}")

            logger.info("Django settings:")
            logger.info(f"   - Expected issuer: {settings.SIMPLE_JWT['ISSUER']}")
            logger.info(f"   - Expected audience: {settings.SIMPLE_JWT['AUDIENCE']}")
            logger.info(f"   - Algorithm: {settings.SIMPLE_JWT['ALGORITHM']}")

            token_issuer = unverified_payload.get('iss')
            expected_issuer = settings.SIMPLE_JWT['ISSUER']
            if token_issuer != expected_issuer:
                logger.error("ISSUER MISMATCH:")
                logger.error(f"   - Token issuer: '{token_issuer}'")
                logger.error(f"   - Expected issuer: '{expected_issuer}'")

            token_audience = unverified_payload.get('aud')
            expected_audience = settings.SIMPLE_JWT['AUDIENCE']
            audience_matches = False
            if isinstance(token_audience, list):
                audience_matches = expected_audience in token_audience
            else:
                audience_matches = token_audience == expected_audience

            if not audience_matches:
                logger.error("AUDIENCE MISMATCH:")
                logger.error(f"   - Token audience: '{token_audience}'")
                logger.error(f"   - Expected audience: '{expected_audience}'")

            logger.info("Starting token verification")
            decoded_token = jwt.decode(
                token,
                public_key,
                algorithms=[settings.SIMPLE_JWT['ALGORITHM']],
                audience=settings.SIMPLE_JWT['AUDIENCE'],
                issuer=settings.SIMPLE_JWT['ISSUER'],
                options={
                    'verify_signature': True,
                    'verify_exp': True,
                    'verify_aud': True,
                    'verify_iss': True,
                },
            )
            logger.info("Token verification successful")

            user = self._get_or_create_user(decoded_token)
            logger.info(f"Successfully authenticated user: {user.username}")
            return (user, token)

        except jwt.ExpiredSignatureError as e:
            logger.error(f"Token expired: {e}")
            raise AuthenticationFailed('Token expired.')
        except jwt.InvalidAudienceError as e:
            logger.error(f"Invalid audience in token: {e}")
            logger.error("The 'aud' claim in the token does not match SIMPLE_JWT['AUDIENCE']")
            raise AuthenticationFailed('Invalid audience.')
        except jwt.InvalidIssuerError as e:
            logger.error(f"Invalid issuer in token: {e}")
            logger.error("The 'iss' claim in the token does not match SIMPLE_JWT['ISSUER']")
            raise AuthenticationFailed('Invalid issuer.')
        except jwt.InvalidTokenError as e:
            logger.error(f"Invalid token: {e}")
            raise AuthenticationFailed(f'Invalid token: {e}')
        except requests.exceptions.RequestException as e:
            logger.error(f"Failed to fetch Keycloak public keys: {e}")
            raise AuthenticationFailed('Unable to verify token - authentication service unavailable.')
        except Exception as e:
            logger.error(f"Unexpected authentication error: {e}")
            logger.error(f"Error type: {type(e).__name__}")
            import traceback
            logger.error(f"Traceback: {traceback.format_exc()}")
            raise AuthenticationFailed('Authentication failed.')

    def _get_keycloak_public_keys(self):
        cache_key = 'keycloak_jwks_data'
        jwks_data = cache.get(cache_key)

        if jwks_data is None:
            jwks_url = settings.SIMPLE_JWT['JWK_URL']
            logger.debug(f"Fetching public keys from: {jwks_url}")

            response = requests.get(jwks_url, timeout=10)
            response.raise_for_status()

            jwks_data = response.json()
            cache.set(cache_key, jwks_data, 3600)
            logger.debug(f"Cached JWKS data with {len(jwks_data.get('keys', []))} keys")

        public_keys = {}
        for jwk in jwks_data.get('keys', []):
            kid = jwk.get('kid')
            if kid:
                try:
                    public_key = jwt.algorithms.RSAAlgorithm.from_jwk(jwk)
                    public_keys[kid] = public_key
                except Exception as e:
                    logger.warning(f"Failed to parse JWK for kid {kid}: {e}")

        return public_keys

    def _get_or_create_user(self, decoded_token):
        username = decoded_token.get('preferred_username') or decoded_token.get('sub')
        email = decoded_token.get('email', '')
        first_name = decoded_token.get('given_name', '')
        last_name = decoded_token.get('family_name', '')

        if not username:
            raise AuthenticationFailed('Username claim not found in token.')

        try:
            user = User.objects.get(username=username)

            updated = False
            if user.email != email:
                user.email = email
                updated = True
            if user.first_name != first_name:
                user.first_name = first_name
                updated = True
            if user.last_name != last_name:
                user.last_name = last_name
                updated = True

            if updated:
                user.save()
                logger.debug(f"Updated user information for: {username}")

        except User.DoesNotExist:
            user = User.objects.create_user(
                username=username,
                email=email,
                first_name=first_name,
                last_name=last_name,
            )
            logger.info(f"Created new user: {username}")

        return user
